
import { neon } from "@neondatabase/serverless";
import jwt from "jsonwebtoken";

const STATUSES = ["Open", "Closed"];

function httpError(status, message) {
    return Object.assign(new Error(message), { status });
}

function getCompanyId(req) {
    const token = req.cookies?.session;

    if (!token) {
        throw httpError(401, "No session cookie received");
    }

    try {
        const payload = jwt.verify(
            token,
            process.env.SESSION_SECRET_KEY
        );

        if (!payload.companyId) {
            throw httpError(401, "Token has no companyId");
        }

        return payload.companyId;
    } catch (e) {
        if (e.status) throw e;

        console.error("jwt error:", e.message);
        throw httpError(401, "Bad token: " + e.message);
    }
}

function parseId(value) {
    const id = Number(value);

    if (!Number.isInteger(id) || id < 1) {
        throw httpError(400, "Invalid id");
    }

    return id;
}

export default async function handler(req, res) {
    const sql = neon(process.env.DATABASE_URL);

    try {
        switch (req.method) {
            case "GET": {
                const { id, mine } = req.query;

                if (id) {
                    return res.status(200).json(
                        await getPostingById(sql, parseId(id))
                    );
                }

                if (mine) {
                    return res.status(200).json(
                        await getPostings(sql, getCompanyId(req))
                    );
                }

                return res.status(200).json(
                    await getPostings(sql)
                );
            }

            case "POST":
                return res.status(201).json(
                    await createPosting(
                        sql,
                        getCompanyId(req),
                        req.body
                    )
                );

            case "PATCH":
                return res.status(200).json(
                    await updatePostingById(
                        sql,
                        parseId(req.query.id),
                        getCompanyId(req),
                        req.body
                    )
                );

            case "DELETE":
                return res.status(200).json(
                    await deletePostingById(
                        sql,
                        parseId(req.query.id),
                        getCompanyId(req)
                    )
                );

            default:
                return res.status(405).json({
                    error: "Method not allowed",
                });
        }
    } catch (e) {
        if (e.status) {
            return res.status(e.status).json({
                error: e.message,
            });
        }

        if (e.code === "23503") {
            return res.status(409).json({
                error: "This posting has applicants. Close it instead of deleting.",
            });
        }

        console.error(e);

        return res.status(500).json({
            error: "Server error",
        });
    }
}


// VALIDATE AND CLEAN POSTING BODY
function parsePosting(b = {}, partial = false) {
    const has = (k) => b[k] !== undefined;

    const text = (k, label, max) => {
        if (!has(k)) {
            if (partial) return null;

            throw httpError(400, `${label} is required`);
        }

        const v = typeof b[k] === "string"
            ? b[k].trim()
            : "";

        if (!v) {
            throw httpError(400, `${label} can't be empty`);
        }

        if (v.length > max) {
            throw httpError(400, `${label} is too long`);
        }

        return v;
    };

    const skills = (k) => {
        if (!has(k)) return null;

        if (!Array.isArray(b[k])) {
            throw httpError(400, `${k} must be a list`);
        }

        const list = [
            ...new Set(
                b[k]
                    .map((s) => String(s).trim())
                    .filter(Boolean)
            ),
        ];

        if (list.length > 20) {
            throw httpError(400, `Too many items in ${k}`);
        }

        return list;
    };

    // POSITION TYPE CHECKBOXES
    const booleanField = (k, label) => {
        if (!has(k)) {
            if (partial) return null;

            throw httpError(400, `${label} is required`);
        }

        if (typeof b[k] !== "boolean") {
            throw httpError(400, `${label} must be true or false`);
        }

        return b[k];
    };

    const permPosition = booleanField(
        "isPermanent",
        "Permanent position"
    );

    const attachPlacement = booleanField(
        "isPrehireAttachment",
        "Attachment placement"
    );

    // At least one position type must be selected when creating.
    // For partial updates, validate the combination when both are supplied.
    if (
        (!partial || (has("isPermanent") && has("isPrehireAttachment"))) &&
        !permPosition &&
        !attachPlacement
    ) {
        throw httpError(
            400,
            "Please select at least one position type"
        );
    }

    let availOpening = null;

    if (has("availOpening")) {
        availOpening = Number(b.availOpening);

        if (!Number.isInteger(availOpening) || availOpening < 1) {
            throw httpError(
                400,
                "Openings must be a whole number of at least 1"
            );
        }
    } else if (!partial) {
        availOpening = 1;
    }

    let closingDate = null;

    if (has("closingDate")) {
        const d = new Date(b.closingDate);

        if (isNaN(d.getTime())) {
            throw httpError(400, "Invalid closing date");
        }

        if (d <= new Date()) {
            throw httpError(400, "Closing date must be in the future");
        }

        closingDate = d.toISOString();
    } else if (!partial) {
        throw httpError(400, "Closing date is required");
    }

    let status = null;

    if (partial && has("postingStatus")) {
        if (!STATUSES.includes(b.postingStatus)) {
            throw httpError(400, "Invalid status");
        }

        status = b.postingStatus;
    }

    return {
        title: text("title", "Title", 150),
        description: text("description", "Description", 100000),
        payRange: text("payRange", "Pay range", 100),

        softSkills: skills("softSkills"),
        techSkills: skills("techSkills"),

        availOpening,
        closingDate,
        status,

        permPosition,
        attachPlacement,
    };
}


// CREATE POSTING
async function createPosting(sql, companyId, body) {
    const p = parsePosting(body);

    const [row] = await sql`
        INSERT INTO job_postings (
            company_id,
            title,
            description,
            pay_range,
            soft_skills,
            tech_skills,
            avail_opening,
            closing_date,
            is_permanent,
            is_prehire_attachment
        )
        VALUES (
            ${companyId},
            ${p.title},
            ${p.description},
            ${p.payRange},
            ${p.softSkills ?? []}::text[],
            ${p.techSkills ?? []}::text[],
            ${p.availOpening},
            ${p.closingDate},
            ${p.permPosition},
            ${p.attachPlacement}
        )
        RETURNING *
    `;

    return row;
}


// GET POSTINGS
async function getPostings(sql, companyId) {
    if (companyId) {
        return await sql`
            SELECT *
            FROM job_postings
            WHERE company_id = ${companyId}
            ORDER BY created_at DESC
        `;
    }

    return await sql`
        SELECT
            j.*,
            c.company_name,
            c.logo_url
        FROM job_postings j
        JOIN member_companies c
            ON c.id = j.company_id
        WHERE j.posting_status = 'Open'
          AND j.closing_date > now()
        ORDER BY j.created_at DESC
    `;
}


// GET ONE POSTING
async function getPostingById(sql, id) {
    const [row] = await sql`
        SELECT
            j.*,
            c.company_name,
            c.logo_url
        FROM job_postings j
        JOIN member_companies c
            ON c.id = j.company_id
        WHERE j.id = ${id}
    `;

    if (!row) {
        throw httpError(404, "Posting not found");
    }

    return row;
}


// UPDATE POSTING
async function updatePostingById(sql, id, companyId, body) {
    const p = parsePosting(body, true);

    // Check the existing posting and its position types.
    const [existing] = await sql`
        SELECT
            is_permanent,
            is_prehire_attachment
        FROM job_postings
        WHERE id = ${id}
          AND company_id = ${companyId}
    `;

    if (!existing) {
        throw httpError(404, "Posting not found");
    }

    // Calculate the resulting checkbox values.
    const finalPermanent =
        p.permPosition ?? existing.is_permanent;

    const finalAttachment =
        p.attachPlacement ?? existing.is_prehire_attachment;

    if (!finalPermanent && !finalAttachment) {
        throw httpError(
            400,
            "At least one position type must be selected"
        );
    }

    const [row] = await sql`
        UPDATE job_postings SET
            title = COALESCE(${p.title}, title),

            description = COALESCE(
                ${p.description},
                description
            ),

            pay_range = COALESCE(
                ${p.payRange},
                pay_range
            ),

            soft_skills = COALESCE(
                ${p.softSkills}::text[],
                soft_skills
            ),

            tech_skills = COALESCE(
                ${p.techSkills}::text[],
                tech_skills
            ),

            avail_opening = COALESCE(
                ${p.availOpening}::int,
                avail_opening
            ),

            closing_date = COALESCE(
                ${p.closingDate}::timestamptz,
                closing_date
            ),

            posting_status = COALESCE(
                ${p.status},
                posting_status
            ),

            is_permanent = COALESCE(
                ${p.permPosition}::boolean,
                is_permanent
            ),

            is_prehire_attachment = COALESCE(
                ${p.attachPlacement}::boolean,
                is_prehire_attachment
            )

        WHERE id = ${id}
          AND company_id = ${companyId}

        RETURNING *
    `;

    if (!row) {
        throw httpError(404, "Posting not found");
    }

    return row;
}


// DELETE POSTING
async function deletePostingById(sql, id, companyId) {
    const [row] = await sql`
        DELETE FROM job_postings
        WHERE id = ${id}
          AND company_id = ${companyId}
        RETURNING id
    `;

    if (!row) {
        throw httpError(404, "Posting not found");
    }

    return {
        deleted: row.id,
    };
}
