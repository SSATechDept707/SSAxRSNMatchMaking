import { neon } from "@neondatabase/serverless";
import { requireSession } from "./lib/session.js";

export default async function handler(req, res) {
  const sql = neon(process.env.DATABASE_URL);
  try {
    const { candidateId } = requireSession(req, "candidate");

    switch (req.method) {
      case "GET": {
        const rows = await sql`
          SELECT j.id, j.title, j.pay_range, j.closing_date, co.company_name, s.saved_at
          FROM saved_jobs s
          JOIN job_postings j      ON j.id = s.posting_id
          JOIN member_companies co ON co.id = j.company_id
          WHERE s.candidate_id = ${candidateId}
          ORDER BY s.saved_at DESC`;
        return res.status(200).json(rows);
      }

      case "POST": {
        const postingId = Number(req.body?.postingId);
        if (!Number.isInteger(postingId) || postingId < 1)
          return res.status(400).json({ error: "Invalid id" });
        await sql`
          INSERT INTO saved_jobs (candidate_id, posting_id)
          VALUES (${candidateId}, ${postingId})
          ON CONFLICT DO NOTHING`;
        return res.status(201).json({ saved: postingId });
      }

      case "DELETE": {
        const postingId = Number(req.query.id);
        if (!Number.isInteger(postingId) || postingId < 1)
    return res.status(400).json({ error: "Invalid id" });
        await sql`
          DELETE FROM saved_jobs
          WHERE candidate_id = ${candidateId} AND posting_id = ${postingId}`;
        return res.status(200).json({ removed: postingId });
      }

      default:
        return res.status(405).json({ error: "Method not allowed" });
    }
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    if (e.code === "23503") return res.status(404).json({ error: "Posting not found" });
    console.error(e);
    return res.status(500).json({ error: "Server error" });
  }
}