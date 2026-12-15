import { getSession } from "./lib/session.js";
import { sql } from "./lib/db.js";

export default async function handler(req, res) {

    const s = getSession(req);

    if (!s) {
        return res.status(401).json({ error: "Not logged in" });
    }

    // GET NOTIFICATIONS
    if (req.method === "GET") {
        try {
            const notifications = await getNotifications(s);
            return res.status(200).json(notifications);

        } catch (err) {
            console.error("Notification error:", err);
            return res.status(500).json({
                error: "Failed to load notifications"
            });
        }
    }

    // MARK NOTIFICATION AS READ
    if (req.method === "POST") {
        try {
            const { notificationId } = req.body;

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
                        AND ${recipient.role} = 'member_companies'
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
                    ${recipient.userId},
                    ${recipient.userId},
                    ${recipient.role}
                )
                ON CONFLICT (notification_id, user_id, user_role)
                DO NOTHING
            `;

            return res.status(200).json({ success: true });

        } catch (err) {
            console.error("Mark read error:", err);
            return res.status(500).json({
                error: "Failed to mark notification as read"
            });
        }
    }

    return res.status(405).json({
        error: "Method not allowed"
    });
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
            CASE
                WHEN nr.id IS NOT NULL THEN TRUE
                ELSE FALSE
            END AS is_read

        FROM notifications n

        LEFT JOIN notification_reads nr
            ON nr.notification_id = n.id
            AND nr.user_id = ${recipient.userId}
            AND nr.user_role = ${recipient.role}

        WHERE
            (
                n.user_role = ${recipient.role}
                AND n.user_id = ${recipient.userId}
            )
            OR
            (
                ${recipient.role} = 'member_companies'
                AND n.user_role = 'member_companies'
                AND n.company_id = ${recipient.companyId}
            )

        ORDER BY n.created_at DESC
    `;
}