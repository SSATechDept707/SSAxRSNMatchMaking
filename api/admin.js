import { neon } from "@neondatabase/serverless";
import { timingSafeEqual } from "node:crypto";
import { setSession, requireSession } from "./lib/session.js";
import { encrypt, decrypt, hashEmail } from "./lib/crypto.js";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";

const VERIFIED = "verified";
const STATUSES = ["unverified", "verified", "rejected"]; // same list as candidates.js

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw httpError(400, "Invalid id");
  return id;
}

const normEmail = (e) => String(e ?? "").trim().toLowerCase();


const optionalId = (v) => (v === undefined || v === null || v === "" ? null : parseId(v));

function optionalBool(v) {
  if (v === undefined || v === null || v === "") return null;
  if (v === true || v === "true") return true;
  if (v === false || v === "false") return false;
  throw httpError(400, "Expected true or false");
}

const likePattern = (s) => (s && String(s).trim() ? `%${String(s).trim()}%` : null);

/////////////////////////////////////////////////////////////////////////////////////////////
// Legacy support: rows may have a plaintext email/password (old) or an encrypted email /
// bcrypt password (new). email_lookup is only set on rows whose email is encrypted.
/////////////////////////////////////////////////////////////////////////////////////////////
const isBcrypt = (s) => /^\$2[aby]\$/.test(String(s ?? ""));
const readEmail = (row) => (row.email_lookup ? decrypt(row.email) : row.email);

async function verifyPassword(stored, given) {
  if (isBcrypt(stored)) return bcrypt.compare(given, stored);
  const a = Buffer.from(String(stored ?? ""));
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b); // legacy plaintext, constant-time
}

function publicAdmin(row) {
  const { passwd, email_lookup, ...rest } = row;
  return { ...rest, email: readEmail(row) };
}

function publicCandidate(row) {
  const { passwd, email_lookup, ...rest } = row;
  return { ...rest, email: readEmail(row) };
}

function checkPassword(p) {
  if (String(p ?? "").length < 8) throw httpError(400, "Password must be at least 8 characters");
}

function checkEmail(e) {
  const email = String(e ?? "").trim().toLowerCase();
  if (!email.includes("@")) throw httpError(400, "Invalid email");
  return email;
}

/////////////////////////////////////////////////////////////////////////////////////////////

export default async function handler(req, res) {
  const sql = neon(process.env.DATABASE_URL);


  try {
    if (req.method === "GET") {
      await requireAdmin(sql, req); // admins only

      if (req.query.companies) {
        return res.status(200).json(await getListOfCompanyNames(sql));
      }

      if (req.query.analytics) {
        const data = await getUsersSentApplications(sql);
        return res.status(200).json(data);
      }

      return res.status(400).json({ error: "Unknown request" });
    }

    if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

    const { action, ...body } = req.body ?? {};
    if (action === "login") {
      const admin = await loginAdmin(sql, body);
      setSession(res, { role: "admin", adminId: admin.id, adminRole: admin.role ?? null });
      return res.status(200).json(admin);
    }
    if (action === "createAdmin") {
      requireSession(req, "admin");
      return res.status(201).json(await createAdmin(sql, body));
    }
    const adminId = await requireAdmin(sql, req);
    const fn = ACTIONS[action];
    if (!fn) return res.status(400).json({ error: "Unknown action" });
    return res.status(200).json(await fn(sql, body, adminId));


  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    if (e.code === "23505") return res.status(409).json({ error: "That email or username is already in use" });
    console.error(e);
    return res.status(500).json({ error: "Server error" });
  }
}

// checks the session AND that the admin still exists, so a deleted admin is locked out at once
async function requireAdmin(sql, req) {
  let adminId;
  try {
    ({ adminId } = requireSession(req, "admin"));
  } catch {
    throw httpError(401, "Not logged in");
  }
  const [row] = await sql`SELECT id FROM admins WHERE id = ${adminId}`;
  if (!row) throw httpError(401, "Not logged in");
  return row.id;
}

async function loginAdmin(sql, { email, password }) {
  if (typeof email !== "string" || typeof password !== "string") {
    throw httpError(400, "Email and password are required");
  }
  const e = email.trim().toLowerCase();

  const [admin] = await sql`
    SELECT * FROM admins
    WHERE email_lookup = ${hashEmail(e)}
       OR (email_lookup IS NULL AND lower(email) = ${e})`;

  if (!admin || !(await verifyPassword(admin.passwd, password))) {
    throw httpError(401, "Invalid email or password");
  }

  // upgrade old plaintext rows the first time that admin logs in
  const legacyEmail = !admin.email_lookup;
  const legacyPass = !isBcrypt(admin.passwd);
  if (legacyEmail || legacyPass) {
    try {
      await sql`
        UPDATE admins SET
          email        = ${legacyEmail ? encrypt(e) : admin.email},
          email_lookup = ${legacyEmail ? hashEmail(e) : admin.email_lookup},
          passwd       = ${legacyPass ? await bcrypt.hash(password, 10) : admin.passwd}
        WHERE id = ${admin.id}`;
    } catch (err) {
      console.error("admin upgrade failed:", err.message); // never block the login
    }
  }
  return { ...publicAdmin(admin), email: e };
}



async function getListOfCompanyNames(sql) {
  return await sql`
    SELECT id, company_name
    FROM member_companies
    ORDER BY company_name`;
}

async function createAdmin(sql, { email, password, role, username }) {
  if (!email || !password || !username) throw httpError(400, "Missing fields");
  checkPassword(password);

  const normalized = normEmail(email);
  if (!normalized.includes("@")) throw httpError(400, "Invalid email");

  const hash = await bcrypt.hash(password, 10);


  const [row] = await sql`
    INSERT INTO admins (email, passwd, role, username)
    VALUES (
      ${normalized},
      ${hash},
      'Admin',
      ${username.trim()}
    )
    RETURNING id, email, role, username`;
  return row;
}





/////////////////////////////////////////////////////////////////////////////////////////////
/////////////////////////////////////////////////////////////////////////////////////////////
// Shared queries
/////////////////////////////////////////////////////////////////////////////////////////////
// View Data tab
/////////////////////////////////////////////////////////////////////////////////////////////
// filters are all optional. SELECT * already includes the candidate's phone number (number).
async function listCandidates(sql, { status = null, verified = null, search = null } = {}) {
  if (status !== null && !STATUSES.includes(status)) throw httpError(400, "Invalid status");
  const pattern = likePattern(search);
  const rows = await sql`
  SELECT * FROM candidates
    WHERE (${status}::text IS NULL OR verification_status = ${status})
      AND (${verified}::boolean IS NULL OR (COALESCE(verification_status, '') = ${VERIFIED}) = ${verified})
      AND (${pattern}::text IS NULL OR full_name ILIKE ${pattern})
    ORDER BY id DESC`;
  return rows.map(publicCandidate);
}

async function fetchApplications(sql, { id = null, verifiedOnly = false, interviewed = null, postingId = null, companyId = null }) {
  const rows = await sql`
    SELECT a.id, a.candidate_id, a.posting_id, a.company_id,
           a.application_status, a.reason_for_rejection, a.have_interviewed,
           j.title AS job_title, co.company_name,
           cand.full_name, cand.email, cand.email_lookup, cand.number, cand.past_role,
           cand.verification_status
    FROM applications_made a
    JOIN job_postings j      ON j.id = a.posting_id
    JOIN member_companies co ON co.id = a.company_id
    JOIN candidates cand     ON cand.id = a.candidate_id
    WHERE (${id}::int IS NULL OR a.id = ${id})
      AND (${verifiedOnly}::boolean = false OR cand.verification_status = ${VERIFIED})
      AND (${interviewed}::boolean IS NULL OR a.have_interviewed = ${interviewed})
      AND (${postingId}::int IS NULL OR a.posting_id = ${postingId})
      AND (${companyId}::int IS NULL OR a.company_id = ${companyId})
    ORDER BY a.id DESC`;
  return rows.map(({ email_lookup, ...r }) => ({ ...r, email: readEmail({ email: r.email, email_lookup }) }));
}

// { verified: true | false, search? }
async function getCandidatesByVerified(sql, body) {
  const verified = optionalBool(body.verified);
  if (verified === null) throw httpError(400, "verified must be true or false");
  return listCandidates(sql, { verified, search: body.search });
}

// applications made by verified candidates, links posting + company + candidate
// optional: { postingId, companyId }
async function getApprCandidatesApplied(sql, body) {
  return fetchApplications(sql, {
    verifiedOnly: true,
    postingId: optionalId(body.postingId),
    companyId: optionalId(body.companyId),
  });
}

// { interviewed: true | false, postingId?, companyId? }
async function getApplicationsByInterviewed(sql, body) {
  const interviewed = optionalBool(body.interviewed);
  if (interviewed === null) throw httpError(400, "interviewed must be true or false");
  return fetchApplications(sql, {
    interviewed,
    postingId: optionalId(body.postingId),
    companyId: optionalId(body.companyId),
  });
}

// { id, interviewed? }: one application (optionally only if its interview flag matches)
async function getSpecificApplicationByInterviewed(sql, body) {
  const [row] = await fetchApplications(sql, {
    id: parseId(body.id),
    interviewed: optionalBool(body.interviewed),
  });
  if (!row) throw httpError(404, "Application not found");
  return row;
}


/////////////////////////////////////////////////////////////////////////////////////////////
// Manage Users tab
// For one member or candidate (view/update/delete) use the existing APIs:
//   candidates.js: GET/PATCH/DELETE /api/candidates?id=
//   members.js:    see the admin patch below, using ?companyId=
/////////////////////////////////////////////////////////////////////////////////////////////

// { companyId?, approved?, search? }: company accounts with their company details
async function getMembers(sql, body) {
  const pattern = likePattern(body.search);
  return await sql`
    SELECT a.id, a.email, a.is_rep, a.approved,
           c.id AS company_id, c.uen, c.company_name, c.location, c.logo_url,
           c.company_rep_name, c.company_rep_email
    FROM company_accounts a
    JOIN member_companies c ON c.id = a.company_id
    WHERE (${optionalId(body.companyId)}::int IS NULL OR a.company_id = ${optionalId(body.companyId)})
      AND (${optionalBool(body.approved)}::boolean IS NULL OR a.approved = ${optionalBool(body.approved)})
      AND (${pattern}::text IS NULL OR c.company_name ILIKE ${pattern} OR a.email ILIKE ${pattern})
    ORDER BY c.company_name, a.is_rep DESC, a.id`;
}

// { status?, search? }
async function getCandidates(sql, body) {
  return listCandidates(sql, { status: body.status ?? null, search: body.search });
}


///////////////////////////////
//Account management request 
//////////////////////////////
//for member companies and candidates

async function applyForDergistration(sql, me, reason) {
  //to give request 
  const [row] = await sql`
INSERT INTO requests (candidate_id, member_id, reason_to_deregister, status, request_type)
VALUES (  
${me.role === "candidate" ? me.id : null},
${me.role === "member" ? me.id : null},
${reason || null},
'pending',
'deregister'
)
RETURNING *
`;

  return row
}

async function validateDeregister(sql, requestId) {

  const [request] = await sql`
      SELECT *
      FROM requests
      WHERE id = ${requestId}
      AND request_type = 'deregister'
      AND status = 'pending'
  `;

  if (!request) {
    throw new Error("Invalid or already processed request.");
  }

  if (request.candidate_id) {
    await sql`
          UPDATE candidates
          SET is_deregistered = TRUE
          WHERE id = ${request.candidate_id}
      `;
  }
  else if (request.member_id) {
    await sql`
          UPDATE company_accounts
          SET is_deregistered = TRUE
          WHERE id = ${request.member_id}
      `;
  }

  await sql`
      UPDATE requests
      SET status = 'approved'
      WHERE id = ${requestId}
  `;

  return { success: true };
}

async function resetPasswordRequest(sql, requestId) {
  const [request] = await sql`
  SELECT *
  FROM requests
  WHERE id = ${requestId}
  AND request_type = 'deregister'
  AND status = 'pending'
`;

  if (!request) {
    throw new Error("Invalid or already processed request.");
  }

  if (request.candidate_id) {
    await sql`
      UPDATE candidates
      SET is_deregistered = TRUE
      WHERE id = ${request.candidate_id}
  `;
  }
  else if (request.member_id) {
    await sql`
      UPDATE company_accounts
      SET is_deregistered = TRUE
      WHERE id = ${request.member_id}
  `;
  }

  await sql`
  UPDATE requests
  SET status = 'approved'
  WHERE id = ${requestId}
`;

  return { success: true };
}

async function resetPassword(sql, requestId) {

  const [request] = await sql`
      SELECT *
      FROM requests
      WHERE id = ${requestId}
      AND request_type = 'reset_password'
      AND status = 'pending'
  `;

  if (!request) {
      throw new Error("Invalid or already processed request.");
  }

  // Generate temporary password
  const temporaryPassword = randomBytes(12).toString("base64url");

  // Hash password
  const hashedPassword = await bcrypt.hash(temporaryPassword, 10);

  // Update candidate account
  if (request.candidate_id) {

      await sql`
          UPDATE candidates
          SET passwd = ${hashedPassword}
          WHERE id = ${request.candidate_id}
          AND is_deregistered = FALSE
      `;

  } 
  // Update member account
  else if (request.member_id) {

      await sql`
          UPDATE company_accounts
          SET passwd = ${hashedPassword}
          WHERE id = ${request.member_id}
          AND is_deregistered = FALSE
      `;
  }

  // Mark request as approved
  await sql`
      UPDATE requests
      SET status = 'approved'
      WHERE id = ${requestId}
  `;

  return {
      success: true,
      temporaryPassword
  };
}

/////////////////////////////////////////////////////////////////////////////////////////////
// Verify user tab
/////////////////////////////////////////////////////////////////////////////////////////////

// { status } e.g. "unverified"
async function getCandidateByStatus(sql, body) {
  if (!body.status) throw httpError(400, "status is required");
  return listCandidates(sql, { status: body.status });
}

// { candidateId, status }
async function updateCandidateVerification(sql, body) {
  if (!STATUSES.includes(body.status)) throw httpError(400, "Invalid status");
  const [row] = await sql`
    UPDATE candidates SET verification_status = ${body.status}
    WHERE id = ${parseId(body.candidateId)}
    RETURNING *`;
  if (!row) throw httpError(404, "Candidate not found");
  return publicCandidate(row);
}

/////////////////////////////////////////////////////////////////////////////////////////////
// Admin accounts 
/////////////////////////////////////////////////////////////////////////////////////////////

async function listAdmins(sql) {
  const rows = await sql`SELECT * FROM admins ORDER BY id`;
  return rows.map(publicAdmin);
}

//for update. including pwd verification(e.g enter current pwd first , enter new pwd)
async function updateAdmin(sql, body, myId) {
  const id = parseId(body.adminId);
  const username = body.username === undefined ? null : String(body.username).trim();
  if (body.username !== undefined && !username) throw httpError(400, "Username can't be empty");

  let encEmail = null;
  let lookup = null;
  if (body.email !== undefined) {
    const e = checkEmail(body.email);
    encEmail = encrypt(e);
    lookup = hashEmail(e);
  }

  let hash = null;
  if (body.newPassword !== undefined) {
    checkPassword(body.newPassword);
    if (id === myId) {
      const [me] = await sql`SELECT passwd FROM admins WHERE id = ${id}`;
      if (!me || !(await verifyPassword(me.passwd, String(body.currentPassword ?? "")))) {
        throw httpError(401, "Current password is incorrect");
      }
    }
    hash = await bcrypt.hash(String(body.newPassword), 10);
  }

  const [row] = await sql`
    UPDATE admins SET
      username     = COALESCE(${username}, username),
      email        = COALESCE(${encEmail}, email),
      email_lookup = COALESCE(${lookup}, email_lookup),
      passwd       = COALESCE(${hash}, passwd),
      role         = COALESCE(${body.role ?? null}, role)
    WHERE id = ${id}
    RETURNING *`;
  if (!row) throw httpError(404, "Admin not found");
  return publicAdmin(row);
}

// { adminId } auth only staff/superadminn
async function deleteAdmin(sql, body, myId) {
  const id = parseId(body.adminId);
  if (id === myId) throw httpError(400, "You can't delete your own account");
  const [row] = await sql`DELETE FROM admins WHERE id = ${id} RETURNING id`;
  if (!row) throw httpError(404, "Admin not found");
  return { deleted: row.id };
}

/////////////////////////////////////////////////////////////////////////////////////////////
// Analytics
/////////////////////////////////////////////////////////////////////////////////////////////

// Applications made + count of how many // bar graph

async function getUsersSentApplications(sql) {

  const applications = await sql`
    SELECT n_apps AS applications,
           COUNT(*)::int AS candidates
    FROM (
      SELECT c.id,
             COUNT(a.id)::int AS n_apps
      FROM candidates c
      LEFT JOIN applications_made a
        ON a.candidate_id = c.id
      GROUP BY c.id
    ) per_candidate
    GROUP BY n_apps
    ORDER BY n_apps
  `;


  const [breakdown] = await sql`
    SELECT

      -- Application types
      COUNT(*) FILTER (
        WHERE type_applied_for ILIKE '%pre%hire%'
          AND type_applied_for ILIKE '%permanent%'
      )::int AS both_types,

      COUNT(*) FILTER (
        WHERE type_applied_for ILIKE '%pre%hire%'
          AND type_applied_for NOT ILIKE '%permanent%'
      )::int AS prehire_only,

      COUNT(*) FILTER (
        WHERE type_applied_for ILIKE '%permanent%'
          AND type_applied_for NOT ILIKE '%pre%hire%'
      )::int AS permanent_only,

      COUNT(*) FILTER (
        WHERE type_applied_for IS NULL
           OR (
             type_applied_for NOT ILIKE '%pre%hire%'
             AND type_applied_for NOT ILIKE '%permanent%'
           )
      )::int AS unclassified,

      -- Employment outcomes
      COUNT(*) FILTER (
        WHERE hired_fulltime = TRUE
          AND attachment_placed = TRUE
      )::int AS both_outcomes,

      COUNT(*) FILTER (
        WHERE hired_fulltime = TRUE
          AND attachment_placed = FALSE
      )::int AS fulltime_only,

      COUNT(*) FILTER (
        WHERE attachment_placed = TRUE
          AND hired_fulltime = FALSE
      )::int AS attachment_only,

      COUNT(*) FILTER (
        WHERE hired_fulltime = FALSE
          AND attachment_placed = FALSE
      )::int AS neither_outcome,

      COUNT(*) FILTER (
        WHERE hired_fulltime IS NULL
           OR attachment_placed IS NULL
      )::int AS outcome_not_recorded

    FROM applications_made
  `;

  return { applications, breakdown };
}

const ACTIONS = {
  getCandidatesByVerified,
  getApprCandidatesApplied,
  getApplicationsByInterviewed,
  getSpecificApplicationByInterviewed,
  getMembers,
  getCandidates,
  getCandidateByStatus,
  updateCandidateVerification,
  listAdmins,
  createAdmin,
  updateAdmin,
  deleteAdmin,
};