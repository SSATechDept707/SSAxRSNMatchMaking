import { neon } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";
import { encrypt, decrypt, hashEmail } from "./lib/crypto.js";
import { setSession, requireSession } from "./lib/session.js";

const sql = neon(process.env.DATABASE_URL);

const STATUSES = ["unverified", "verified", "rejected"]; // adjust to the values your admin uses

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw httpError(400, "Invalid id");
  return id;
}

function normEmail(email) {
  return String(email).trim().toLowerCase();
}

// optional field: returns null when not sent, throws when sent but invalid.
// Accepts digits with optional spaces, dashes, dots, brackets and a leading +.
// Stored normalised: digits only, with a leading + if one was given (e.g. "+6591234567").
// Length follows E.164: 8 to 15 digits.
function parsePhoneNumber(value) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" && typeof value !== "number") {
    throw httpError(400, "Phone number is invalid");
  }
  const raw = String(value).trim();
  if (raw.length > 20) throw httpError(400, "Phone number is too long");
  if (!/^\+?[\d\s\-().]+$/.test(raw)) {
    throw httpError(
      400,
      "Phone number can only contain digits, spaces, dashes, brackets and an optional leading +"
    );
  }
  const hasPlus = raw.startsWith("+");
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) {
    throw httpError(400, "Phone number must have between 8 and 15 digits");
  }
  if (hasPlus && digits.startsWith("0")) {
    throw httpError(400, "Phone number has an invalid country code");
  }
  return `${hasPlus ? "+" : ""}${digits}`;
}

// required version, used at signup
function requirePhoneNumber(value) {
  const parsed = parsePhoneNumber(value);
  if (parsed === null) throw httpError(400, "Phone number is required");
  return parsed;
}

function parsePastJobRole(value) {
  if (value === undefined || value === null) return null;
  const role = String(value).trim();
  if (!role) throw httpError(400, "Past job role can't be empty");
  if (role.length > 150) throw httpError(400, "Past job role is too long");
  return role;
}

// Assumes your admin session is { role: "admin", ... }. Adjust if yours differs.
function getActor(req) {
  try {
    const s = requireSession(req, "candidate");
    return { role: "candidate", candidateId: s.candidateId };
  } catch {
    /* not a candidate, try admin */
  }
  try {
    requireSession(req, "admin");
    return { role: "admin" };
  } catch {
    throw httpError(401, "Not logged in");
  }
}

// Candidates can only touch themselves. Admins pass ?id= to pick one.
function resolveTargetId(req, actor) {
  if (actor.role === "admin") return parseId(req.query.id);
  if (req.query.id && Number(req.query.id) !== actor.candidateId) {
    throw httpError(403, "Not allowed");
  }
  return actor.candidateId;
}

// removes secrets and decrypts the email before sending to the client
function toPublic(row) {
  const { passwd, email_lookup, ...rest } = row;
  return { ...rest, email: decrypt(row.email) };
}

export default async function handler(req, res) {
  try {
    if (req.method === "POST") {
      const { action } = req.body;

      // Candidate login
      if (action === "login") {
        const { email, password } = req.body;
        const candidate = await candidateLogin(email, password);
        if (!candidate) {
          return res.status(401).json({ error: "Invalid email or password" });
        }
        setSession(res, { role: "candidate", candidateId: candidate.id });
        return res.status(200).json({ candidate });
      } else {
        const candidate = await createCandidate(req.body);
        setSession(res, { role: "candidate", candidateId: candidate.id });
        return res.status(200).json({ candidate });
      }
    }

    if (req.method === "GET") {
      const actor = getActor(req);

      // candidate: their own applications (?postings=1). Must come before the return below.
      if (req.query.postings && actor.role === "candidate") {
        return res.status(200).json(await getApplicationsByCandidate(actor.candidateId));
      }

      // admin: list candidates (optionally ?status=unverified) or fetch one with ?id=
      if (actor.role === "admin" && !req.query.id) {
        return res.status(200).json(await listCandidates(req.query.status));
      }

      const candidate = await getCandidateById(resolveTargetId(req, actor));
      if (!candidate) return res.status(404).json({ error: "Candidate not found" });
      return res.status(200).json(candidate);
    }

    if (req.method === "PATCH") {
      const actor = getActor(req);
      const id = resolveTargetId(req, actor);

      // admin only: approve / reject
      if (req.body.verificationStatus !== undefined) {
        if (actor.role !== "admin") throw httpError(403, "Admins only");
        return res.status(200).json(await updateCandidateStatus(id, req.body.verificationStatus));
      }

      return res.status(200).json(await updateCandidate(id, req.body, actor));
    }

    if (req.method === "DELETE") {
      const actor = getActor(req);
      return res.status(200).json(await deleteCandidateById(resolveTargetId(req, actor)));
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    if (e.code === "23505") return res.status(409).json({ error: "That email is already registered" });
    if (e.code === "23503") {
      return res.status(409).json({ error: "This candidate has applications and can't be deleted" });
    }
    console.error(e);
    return res.status(500).json({ error: "Server error" });
  }
}

async function checkExisting(email) {
  if (!email?.trim()) {
    throw httpError(400, "Error: Cannot detect email");
  }

  const normalized = normEmail(email);

  const rows = await sql`
    SELECT 1 FROM candidates
    WHERE email_lookup = ${hashEmail(normalized)}
    UNION
    SELECT 1 FROM company_accounts
    WHERE lower(email) = ${normalized}
    LIMIT 1
  `;

  return rows.length > 0;
}

async function createCandidate({ name, email, password, number, pastJobRole, prefName, candCat }) {
  if (!name?.trim() || !email?.trim() || !password || !prefName?.trim()) {
    throw httpError(400, "Name, email, password and preferred name are required");
  }
  const normalizedEmail = normEmail(email);
  if (!normalizedEmail.includes("@")) throw httpError(400, "Invalid email");
  if (String(password).length < 8) throw httpError(400, "Password must be at least 8 characters");

  const parsedNumber = requirePhoneNumber(number);
  const parsedRole = parsePastJobRole(pastJobRole);

  if (await checkExisting(email)) {
    throw httpError(409, "Account already exists");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const encryptedEmail = encrypt(normalizedEmail);
  const emailLookup = hashEmail(normalizedEmail);

  const rows = await sql`
      INSERT INTO candidates (full_name, email, passwd, email_lookup, number, past_role, preferred_name, category)
      VALUES (${name.trim()}, ${encryptedEmail}, ${passwordHash}, ${emailLookup},
              ${parsedNumber}, ${parsedRole}, ${prefName.trim()}, ${candCat})
      RETURNING id, full_name`;
  return rows[0];
}

async function candidateLogin(email, password) {
  if (!email || !password) return null;
  const emailLookup = hashEmail(normEmail(email));

  const rows = await sql`SELECT * FROM candidates WHERE email_lookup = ${emailLookup}`;
  if (!rows[0]) return null;

  const validPassword = await bcrypt.compare(password, rows[0].passwd);
  if (!validPassword) return null;

  return toPublic(rows[0]);
}

async function getCandidateById(id) {
  const rows = await sql`SELECT * FROM candidates WHERE id = ${id}`;
  return rows[0] ? toPublic(rows[0]) : null;
}

// admin: all candidates, optionally filtered by verification_status
async function listCandidates(status) {
  const rows = status
    ? await sql`SELECT id, full_name, preferred_name, email, number, past_role,
    verification_status, created_at
    FROM candidates WHERE verification_status = ${status} ORDER BY id DESC`
    : await sql`SELECT * FROM candidates ORDER BY id DESC`;
  return rows.map(toPublic);
}

// candidate (own) or admin: change name, email, phone number, past job role, headshot or password
async function updateCandidate(id, body = {}, actor) {
  const { name, email, number, pastJobRole, prefName, newPassword, currentPassword, headshotUrl } = body;

  const fullName = name === undefined ? null : String(name).trim();
  const preferName = prefName === undefined ? null : String(prefName).trim();
  if (name !== undefined && !fullName) throw httpError(400, "Name can't be empty");
  if (prefName !== undefined && !preferName) throw httpError(400, "Name can't be empty");
  const parsedNumber = parsePhoneNumber(number);
  const parsedRole = parsePastJobRole(pastJobRole);

  let encryptedEmail = null;
  let emailLookup = null;
  if (email !== undefined) {
    const normalized = normEmail(email);
    if (!normalized.includes("@")) throw httpError(400, "Invalid email");
    encryptedEmail = encrypt(normalized);
    emailLookup = hashEmail(normalized);
  }

  let passwordHash = null;
  if (newPassword !== undefined) {
    if (String(newPassword).length < 8) throw httpError(400, "Password must be at least 8 characters");
    if (actor.role === "candidate") {
      // candidates must prove they know the current password
      const [row] = await sql`SELECT passwd FROM candidates WHERE id = ${id}`;
      if (!row || !(await bcrypt.compare(String(currentPassword ?? ""), row.passwd))) {
        throw httpError(401, "Current password is incorrect");
      }
    }
    passwordHash = await bcrypt.hash(String(newPassword), 10);
  }

  // headshot: null means "not sent, leave it alone". Only URLs inside this
  // candidate's own folder in the bucket are accepted.
  const parsedHeadshot = headshotUrl === undefined ? null : String(headshotUrl).trim();
  const allowedPrefix = `${process.env.AWS_ENDPOINT_URL_S3}/company-logos-and-headshots/headshots/${id}/`;
  if (parsedHeadshot !== null && !parsedHeadshot.startsWith(allowedPrefix)) {
    throw httpError(400, "Invalid image URL");
  }

  const [row] = await sql`
      UPDATE candidates SET
          full_name      = COALESCE(${fullName}, full_name),
          email          = COALESCE(${encryptedEmail}, email),
          email_lookup   = COALESCE(${emailLookup}, email_lookup),
          passwd         = COALESCE(${passwordHash}, passwd),
          number         = COALESCE(${parsedNumber}, number),
          past_role      = COALESCE(${parsedRole}, past_role),
          preferred_name = COALESCE(${preferName}, preferred_name),
          headshot_url   = COALESCE(${parsedHeadshot}, headshot_url)
      WHERE id = ${id}
      RETURNING *`;
  if (!row) throw httpError(404, "Candidate not found");
  return toPublic(row);
}

async function deleteCandidateById(id) {
  const [row] = await sql`DELETE FROM candidates WHERE id = ${id} RETURNING id`;
  if (!row) throw httpError(404, "Candidate not found");
  return { deleted: row.id };
}

// admin only (enforced in the handler)
async function updateCandidateStatus(id, status) {
  if (!STATUSES.includes(status)) throw httpError(400, "Invalid status");

  const [row] = await sql`
      UPDATE candidates SET verification_status = ${status}
      WHERE id = ${id}
      RETURNING *`;
  if (!row) throw httpError(404, "Candidate not found");

  await sql`
      INSERT INTO notifications (user_id, user_role, title, message)
      VALUES (
        ${row.id},
        'candidates',
        ${"Verification Status Update"},
        ${`Your verification status has been updated to: ${status}`}
      )`;

  return toPublic(row);
}
async function getApplicationsByCandidate(candidateId) {
  return await sql`
    SELECT a.id AS application_id, a.application_status, a.reason_for_rejection, a.have_interviewed,
           j.id AS posting_id, j.title, j.description, j.pay_range, j.soft_skills, j.tech_skills,
           j.avail_opening, j.closing_date, j.posting_status, j.created_at,
           c.company_name, c.logo_url
    FROM applications_made a
    JOIN job_postings j      ON j.id = a.posting_id
    JOIN member_companies c  ON c.id = j.company_id
    WHERE a.candidate_id = ${candidateId}
    ORDER BY a.id DESC`;
}