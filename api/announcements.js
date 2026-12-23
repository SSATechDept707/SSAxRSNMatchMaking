
import { neon } from "@neondatabase/serverless";
import { getSession, requireSession } from "./lib/session.js";

export default async function handler(req, res) {
    const sql = neon(process.env.DATABASE_URL);

    try {
        // Check session
        const s = getSession(req);

        if (!s) {
            return res.status(401).json({
                error: "Not logged in"
            });
        }

        // POST: Admin publishes announcement
        if (req.method === "POST") {
            requireSession(req, "admin");

            const row = await postAnnouncement(sql, req.body);

            return res.status(201).json({
                message: "Announcement published successfully",
                announcement: row
            });
        }

        // GET: Retrieve announcements for logged-in user
        if (req.method === "GET") {
            if (req.query?.latest === "true") {
                if (!["candidate", "member"].includes(s.role)) {
                    return res.status(403).json({ error: "Not allowed" });
                }
            
                const userId =
                    s.role === "candidate"
                        ? s.candidateId
                        : s.accountId;
            
                if (!userId) {
                    return res.status(401).json({ error: "Invalid session" });
                }
            
                const [latest] = await sql`
                    SELECT
                        a.id,
                        a.title,
                        a.date,
                        ar.is_read
            
                    FROM announcement_reads ar
            
                    INNER JOIN announcements a
                        ON a.id = ar.announcement_id
            
                    WHERE
                        ar.user_id = ${userId}
                        AND ar.user_role = ${s.role}
            
                    ORDER BY a.date DESC, a.id DESC
            
                    LIMIT 1
                `;
            
                return res.status(200).json(latest ?? null);
            }
            if (s.role === "admin") {
                const id = req.query?.id;
        
                if (id) {
                    const rows = await sql`
                        SELECT id, title, date, html, receiver
                        FROM announcements
                        WHERE id = ${Number(id)}
                    `;
        
                    if (rows.length === 0) {
                        return res.status(404).json({
                            error: "Announcement not found"
                        });
                    }
        
                    return res.status(200).json(rows);
                }
        
                const rows = await sql`
                    SELECT id, title, date, receiver
                    FROM announcements
                    ORDER BY date DESC, id DESC
                `;
        
                return res.status(200).json(rows);
            }
        
            if (!["candidate", "member"].includes(s.role)) {
                return res.status(403).json({ error: "Not allowed" });
            }
        
            const id = req.query?.id;
            const rows = await getAnnouncements(sql, s, id);
        
            return res.status(200).json(rows);
        }
        // PATCH: Mark announcement as read
        if (req.method === "PATCH") {
            if (!["candidate", "member"].includes(s.role)) {
                return res.status(403).json({
                    error: "Not allowed"
                });
            }

            const id = req.query?.id ?? req.body?.id;

            if (!id || !Number.isInteger(Number(id))) {
                return res.status(400).json({
                    error: "Valid announcement ID required"
                });
            }

            const row = await updateReadStatus(sql, s, Number(id));

            if (!row) {
                return res.status(404).json({
                    error: "Announcement not found"
                });
            }

            return res.status(200).json({
                message: "Announcement marked as read",
                announcement: row
            });
        }

        return res.status(405).json({
            error: "Method not allowed"
        });

    } catch (err) {
        console.error("Announcements API error:", err);

        return res.status(err?.status || 500).json({
            error: "Announcements request failed",
            message: err?.status ? err.message : "Internal server error"
        });
    }
}


// ==========================================
// POST: Create announcement (ADMIN ONLY)
// ==========================================

async function postAnnouncement(sql, body) {

    const {
        issueTitle,
        issueDate,
        html,
        receiverRole
    } = body ?? {};

    // Validate inputs
    if (
        !issueTitle?.trim() ||
        !issueDate ||
        !html?.trim() ||
        !["candidates", "member_companies", "both"].includes(receiverRole)
    ) {
        throw Object.assign(
            new Error("Invalid announcement details"),
            { status: 400 }
        );
    }

    if (Number.isNaN(new Date(issueDate).getTime())) {
        throw Object.assign(
            new Error("Invalid announcement date"),
            { status: 400 }
        );
    }

    // Insert announcement
    const [announcement] = await sql`
        INSERT INTO announcements (
            title,
            date,
            html,
            receiver
        )
        VALUES (
            ${issueTitle.trim()},
            ${issueDate},
            ${html},
            ${receiverRole}
        )
        RETURNING *
    `;

    // Create read records for candidates
    if (
        receiverRole === "candidates" ||
        receiverRole === "both"
    ) {
        await sql`
            INSERT INTO announcement_reads (
                announcement_id,
                user_id,
                user_role,
                is_read
            )
            SELECT
                ${announcement.id},
                id,
                'candidate',
                false
            FROM candidates
        `;
    }

    // Create read records for all member company accounts
    if (
        receiverRole === "member_companies" ||
        receiverRole === "both"
    ) {
        await sql`
            INSERT INTO announcement_reads (
                announcement_id,
                user_id,
                user_role,
                is_read
            )
            SELECT
                ${announcement.id},
                id,
                'member',
                false
            FROM company_accounts
        `;
    }

    return announcement;
}


// ==========================================
// GET: Retrieve announcements
// ==========================================

async function getAnnouncements(sql, s, id) {

    // Identify logged-in user
    const userId =
        s.role === "candidate"
            ? s.candidateId
            : s.accountId;

    const userRole = s.role;

    if (!userId) {
        throw Object.assign(
            new Error("Invalid session"),
            { status: 401 }
        );
    }

    // Retrieve all announcements belonging to user
    if (!id) {

        const rows = await sql`
            SELECT
                a.id,
                a.title,
                a.date,
                a.html,
                a.receiver,
                ar.is_read,
                ar.read_at

            FROM announcement_reads ar

            INNER JOIN announcements a
                ON a.id = ar.announcement_id

            WHERE
                ar.user_id = ${userId}
                AND ar.user_role = ${userRole}

            ORDER BY a.date DESC
        `;

        return rows;
    }

    // Retrieve one announcement
    const rows = await sql`
        SELECT
            a.id,
            a.title,
            a.date,
            a.html,
            a.receiver,
            ar.is_read,
            ar.read_at

        FROM announcement_reads ar

        INNER JOIN announcements a
            ON a.id = ar.announcement_id

        WHERE
            a.id = ${Number(id)}
            AND ar.user_id = ${userId}
            AND ar.user_role = ${userRole}

        LIMIT 1
    `;

    return rows;
}


// ==========================================
// PATCH: Mark announcement as read
// ==========================================

async function updateReadStatus(sql, s, id) {

    const userId =
        s.role === "candidate"
            ? s.candidateId
            : s.accountId;

    const userRole = s.role;

    if (!userId) {
        throw Object.assign(
            new Error("Invalid session"),
            { status: 401 }
        );
    }

    // Only update the logged-in user's own read record
    const [row] = await sql`
        UPDATE announcement_reads

        SET
            is_read = true,
            read_at = CURRENT_TIMESTAMP

        WHERE
            announcement_id = ${id}
            AND user_id = ${userId}
            AND user_role = ${userRole}

        RETURNING *
    `;

    return row;
}
