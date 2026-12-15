import { getSession, clearSession } from "./lib/session.js";
import { sql } from "./lib/db.js";

export default async function handler(req, res) {

    // LOGOUT
    if (req.method === "DELETE") {
        clearSession(res);
        return res.status(200).json({ ok: true });
    }

    // GET SESSION OR NOTIFICATIONS
    if (req.method === "GET") {

        const s = getSession(req);

        if (!s) {
            return res.status(401).json({ error: "Not logged in" });
        }

        // Only fetch notifications when specifically requested
        if (req.query.notifications === "true") {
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

        // ORIGINAL SESSION RESPONSE — KEEP THIS
        return res.status(200).json({
            role: s.role,
            adminRole: s.adminRole ?? null
        });
    }

    return res.status(405).json({
        error: "Method not allowed"
    });
}