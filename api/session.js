
// import { getSession, clearSession } from "./lib/session.js";
// import { sql } from "./lib/db.js";

// export default async function handler(req, res) {

//     const s = getSession(req);

//     if (req.method === "DELETE") {
//         clearSession(res);
//         return res.status(200).json({ ok: true });
//     }

//     if (req.method === "GET") {

//         if (!s) {
//             return res.status(401).json({ error: "Not logged in" });
//         }

//         // GET NOTIFICATIONS
//         if (req.query.notifications === "true") {
//             try {
//                 const notifications = await getNotifications(s);

//                 return res.status(200).json(notifications);

//             } catch (err) {
//                 console.error("Notification error:", err);
//                 return res.status(500).json({
//                     error: "Failed to load notifications"
//                 });
//             }
//         }

//         // GET SESSION
//         return res.status(200).json({
//             role: s.role,
//             adminRole: s.adminRole ?? null
//         });
//     }

//     return res.status(405).json({
//         error: "Method not allowed"
//     });
// }


// async function getNotifications(s) {

//     const notifRole = {
//         candidate: "candidates",
//         admin: "admins",
//         member: "member_Company"
//     }[s.role];

//     if (!notifRole) {
//         throw new Error("Invalid User Role");
//     }

//     const userId = s.userId;
//     const companyId = s.companyId ?? null;

//     if (!userId) {
//         throw new Error("User ID missing from session");
//     }

//     const rows = await sql`
//         SELECT
//             n.*,
//             CASE
//                 WHEN nr.id IS NOT NULL THEN TRUE
//                 ELSE FALSE
//             END AS is_read

//         FROM notifications n

//         LEFT JOIN notification_reads nr
//             ON nr.notification_id = n.id
//             AND nr.user_id = ${userId}
//             AND nr.user_role = ${notifRole}

//         WHERE
//             (
//                 n.user_role = ${notifRole}
//                 AND n.user_id = ${userId}
//             )
//             OR
//             (
//                 ${notifRole} = 'member_Company'
//                 AND n.user_role = 'member_Company'
//                 AND n.company_id = ${companyId}
//             )

//         ORDER BY n.created_at DESC
//     `;

//     return rows;
// }
import { getSession, clearSession } from "./lib/session.js";

export default function handler(req, res) {

 if (req.method === "GET") {
        const s = getSession(req);
        if (!s) return res.status(401).json({ error: "Not logged in" });
        return res.status(200).json({ role: s.role, adminRole: s.adminRole ?? null });
    }
    if (req.method === "DELETE") {
        clearSession(res);
        return res.status(200).json({ ok: true });
    }
    return res.status(405).json({ error: "Method not allowed" });
}

