import { neon } from "@neondatabase/serverless";
import { getSession } from "./lib/session.js";

const ROLE_MAP = {
    candidate: "candidates",
    admin: "admins",
    member: "member_companies"
};



export default async function handler(req, res) {
    const sql = neon(process.env.DATABASE_URL);
    try {
        const s = await getSession(req);

        if (!s) {
            return res.status(401).json({ error: "Not logged in" });
        }

        const recipient = getRecipient(s);

        if (req.method === "GET") {
            const rows = await getNotifications(sql, recipient);
            return res.status(200).json(rows);
        }

        if (req.method === "POST") {
            const notificationId = Number(req.body?.notificationId);

            if (!Number.isInteger(notificationId)) {
                return res.status(400).json({ error: "Valid notification ID is required" });
            }

            const ok = await markAsRead(sql, recipient, notificationId);

            if (!ok) {
                return res.status(404).json({ error: "Notification not found" });
            }

            return res.status(200).json({ success: true });
        }

        res.setHeader("Allow", "GET, POST");
        return res.status(405).json({ error: "Method not allowed" });

    } catch (err) {
        console.error("Notifications error:", err);
        // TEMPORARY: remove `message` once it works
        return res.status(500).json({
            error: "Notifications request failed",
            message: err?.message
        });
    }
}

function getRecipient(s) {
    const role = ROLE_MAP[s.role];
    if (!role) throw new Error(`Invalid user role: ${s.role}`);

    // member sessions use accountId; the others are guesses until you check them
    const rawId = s.accountId ?? s.userId ?? s.candidateId ?? s.adminId ?? s.id;
    const userId = Number(rawId);
    if (!Number.isInteger(userId)) {
        throw new Error("User ID missing from session: " + JSON.stringify(s));
    }

    const companyId = s.companyId != null ? Number(s.companyId) : null;

    return { role, userId, companyId };
}

async function getNotifications(sql, r) {
    // Member companies share notifications by company_id
    if (r.role === "member_companies") {
        if (r.companyId === null) return [];

        return await sql`
            SELECT
                n.id, n.user_id, n.user_role, n.company_id,
                n.title, n.message, n.created_at,
                EXISTS (
                    SELECT 1 FROM notification_reads nr
                    WHERE nr.notification_id = n.id
                      AND nr.user_id = ${r.userId}
                      AND nr.user_role = ${r.role}
                ) AS is_read
            FROM notifications n
            WHERE n.user_role = 'member_companies'
              AND n.company_id = ${r.companyId}
            ORDER BY n.created_at DESC
        `;
    }

    // Candidates and admins get their own notifications
    return await sql`
        SELECT
            n.id, n.user_id, n.user_role, n.company_id,
            n.title, n.message, n.created_at,
            EXISTS (
                SELECT 1 FROM notification_reads nr
                WHERE nr.notification_id = n.id
                  AND nr.user_id = ${r.userId}
                  AND nr.user_role = ${r.role}
            ) AS is_read
        FROM notifications n
        WHERE n.user_role = ${r.role}
          AND n.user_id = ${r.userId}
        ORDER BY n.created_at DESC
    `;
}


// mark
async function markAsRead(sql, r, notificationId) {
    // Make sure the notification belongs to this user / company
    const owned =
        r.role === "member_companies"
            ? await sql`
                SELECT id FROM notifications
                WHERE id = ${notificationId}
                  AND user_role = 'member_companies'
                  AND company_id = ${r.companyId}
            `
            : await sql`
                SELECT id FROM notifications
                WHERE id = ${notificationId}
                  AND user_role = ${r.role}
                  AND user_id = ${r.userId}
            `;

    if (owned.length === 0) return false;

    await sql`
        INSERT INTO notification_reads (notification_id, user_id, user_role)
        SELECT ${notificationId}, ${r.userId}, ${r.role}
        WHERE NOT EXISTS (
            SELECT 1 FROM notification_reads
            WHERE notification_id = ${notificationId}
              AND user_id = ${r.userId}
              AND user_role = ${r.role}
        )
    `;

    return true;
}
