import { getSession } from "./lib/session.js";
import { sql } from "./lib/db.js";

export default async function handler(req, res) {
    try {
        const s = getSession(req);

        // TEMPORARY: remove once the bug is found
        if (req.query?.debug === "session") {
            return res.status(200).json({ session: s });
        }

        if (!s) {
            return res.status(401).json({ error: "Not logged in" });
        }

        // GET NOTIFICATIONS
        if (req.method === "GET") {
            const notifications = await getNotifications(s);
            return res.status(200).json(notifications);
        }

        // MARK NOTIFICATION AS READ
        if (req.method === "POST") {
            const { notificationId } = req.body ?? {};

            if (!notificationId) {
                return res.status(400).json({
                    error: "Notification ID is required"
                });
            }

            const recipient = getRecipient(s);

            // Check that this notification belongs to the user
            const [notification] = await sql`
                SELECT id
                FROM notifications
                WHERE id = ${notificationId}
                AND (
                    (
                        user_role = ${recipient.role}
                        AND user_id = ${recipient.userId}
                    )
                    OR
                    (
                        user_role = 'member_companies'
                        AND company_id = ${recipient.companyId}
                        AND ${recipient.role}::text = 'member_companies'
                    )
                )
            `;

            if (!notification) {
                return res.status(404).json({
                    error: "Notification not found"
                });
            }

            await sql`
                INSERT INTO notification_reads (
                    notification_id,
                    user_id,
                    user_role
                )
                VALUES (
                    ${notificationId},
                    ${recipient.userId},
                    ${recipient.role}
                )
                ON CONFLICT (notification_id, user_id, user_role)
                DO NOTHING
            `;

            return res.status(200).json({ success: true });
        }

        return res.status(405).json({ error: "Method not allowed" });

    } catch (err) {
        console.error("Notifications handler error:", err);
        // TEMPORARY: return the real message while debugging.
        // Remove `message` and `stack` before going to production.
        return res.status(500).json({
            error: "Notifications request failed",
            message: err.message,
            stack: err.stack
        });
    }
}


// GET RECIPIENT INFORMATION
function getRecipient(s) {

    const roleMap = {
        candidate: "candidates",
        admin: "admins",
        member: "member_companies"
    };

    const role = roleMap[s.role];

    if (!role) {
        throw new Error("Invalid user role");
    }

    return {
        role,
        userId: s.userId,
        companyId: s.companyId ?? null
    };
}


// FETCH NOTIFICATIONS
async function getNotifications(s) {

    const recipient = getRecipient(s);

    if (!recipient.userId) {
        throw new Error("User ID missing from session");
    }

    return await sql`
        SELECT
            n.*,
            EXISTS (
                SELECT 1
                FROM notification_reads nr
                WHERE nr.notification_id = n.id
                  AND nr.user_id = ${recipient.userId}
                  AND nr.user_role = ${recipient.role}
            ) AS is_read
        FROM notifications n
        WHERE
            (
                n.user_role = ${recipient.role}
                AND n.user_id = ${recipient.userId}
            )
            OR
            (
                n.user_role = 'member_companies'
                AND ${recipient.role}::text = 'member_companies'
                AND n.company_id = ${recipient.companyId}
            )
        ORDER BY n.created_at DESC
    `;
}