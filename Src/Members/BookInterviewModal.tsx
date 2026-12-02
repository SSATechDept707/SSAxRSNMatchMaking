import { useState } from "react";
import { Loader2, X, MailOpen } from "lucide-react";

type Applicant = {
    id: number;
    full_name: string;
    email: string;
    job_title: string;
    company_name: string;
};

type Props = {
    applicant: Applicant;
    onClose: () => void;
    onScheduled: (updated: any) => void; // gets the updated application back
};

type Mode = "in_person" | "online";

const inputClass =
    "w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-black placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-600";

function buildInviteMailto(
    a: Applicant,
    i: { scheduledAt: Date; mode: Mode; venue?: string; platform?: string }
) {
    const when = i.scheduledAt.toLocaleString("en-SG", {
        dateStyle: "full",
        timeStyle: "short",
        timeZone: "Asia/Singapore",
    });

    const where =
        i.mode === "in_person"
            ? `at ${i.venue}`
            : `online via ${i.platform}. We will send you the meeting link closer to the date`;

    const body = [
        `Dear ${a.full_name},`,
        ``,
        `Thank you for your application for the ${a.job_title} position at ${a.company_name}.`,
        `We are pleased to invite you to an interview on ${when}, ${where}.`,
        ``,
        `Please reply to this email to confirm your availability.`,
        ``,
        `Best regards,`,
        a.company_name,
    ].join("\r\n");

    return `mailto:${a.email}?subject=${encodeURIComponent(
        `Interview Invitation – ${a.job_title}`
    )}&body=${encodeURIComponent(body)}`;
}

export default function BookInterviewModal({ applicant, onClose, onScheduled }: Props) {
    const [form, setForm] = useState({
        scheduledAt: "",
        mode: "in_person" as Mode,
        venue: "",
        platform: "Microsoft Teams",
        customPlatform: "",
    });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [mailto, setMailto] = useState<string | null>(null); // set after a successful save

    function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
        setForm((f) => ({ ...f, [key]: value }));
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError("");

        const date = new Date(form.scheduledAt);
        if (isNaN(date.getTime()) || date <= new Date()) {
            setError("Pick a date and time in the future");
            return;
        }

        const venue = form.venue.trim();
        // "Other" uses the typed value instead of the dropdown
        const platform =
            form.platform === "other" ? form.customPlatform.trim() : form.platform;

        if (form.mode === "in_person" && !venue) {
            setError("Enter the venue");
            return;
        }
        if (form.mode === "online" && !platform) {
            setError("Enter the interview platform");
            return;
        }

        setSaving(true);
        try {
            const res = await fetch(`/api/applications?id=${applicant.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    applicationStatus: "shortlisted",
                    interview: {
                        scheduledAt: date.toISOString(),
                        mode: form.mode,
                        venue: form.mode === "in_person" ? venue : null,
                        platform: form.mode === "online" ? platform : null,
                    },
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error ?? "Something went wrong");

            onScheduled(data);

            // saved first, then open the email draft
            const link = buildInviteMailto(applicant, {
                scheduledAt: date,
                mode: form.mode,
                venue,
                platform,
            });
            setMailto(link);
            window.location.href = link;
        } catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong");
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="relative bg-white text-black rounded-2xl shadow-lg p-8 w-full max-w-md">
                <button
                    type="button"
                    onClick={onClose}
                    disabled={saving}
                    className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
                    aria-label="Close"
                >
                    <X className="w-5 h-5" />
                </button>

                {mailto ? (
                    <>
                        <div className="flex items-center gap-3">
                            <MailOpen className="w-6 h-6 text-purple-600" />
                            <p className="text-lg font-semibold text-gray-800">Interview scheduled</p>
                        </div>
                        <p className="mt-4 text-sm text-gray-500">
                            {applicant.full_name} has been shortlisted. Send the invite from the email
                            draft that just opened.
                        </p>
                        <p className="mt-4 text-xs text-gray-400">
                            Nothing happening?{" "}
                            <a href={mailto} className="text-purple-600 underline">
                                Open your email app
                            </a>
                        </p>
                        <button
                            type="button"
                            onClick={onClose}
                            className="mt-6 w-full rounded-xl bg-purple-600 px-4 py-2 text-sm text-white hover:bg-purple-700"
                        >
                            Done
                        </button>
                    </>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <h2 className="text-lg font-semibold text-gray-800">Schedule interview</h2>
                            <p className="text-sm text-gray-500 mt-1">{applicant.full_name}</p>
                        </div>

                        <div className="space-y-1">
                            <label className="text-sm text-gray-600">Date and time</label>
                            <input
                                type="datetime-local"
                                required
                                value={form.scheduledAt}
                                onChange={(e) => set("scheduledAt", e.target.value)}
                                className={inputClass}
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-sm text-gray-600">Mode</label>
                            <div className="flex gap-2">
                                {(["in_person", "online"] as const).map((m) => (
                                    <button
                                        key={m}
                                        type="button"
                                        onClick={() => set("mode", m)}
                                        className={`flex-1 rounded-xl px-4 py-2 text-sm border transition ${
                                            form.mode === m
                                                ? "bg-purple-600 text-white border-purple-600"
                                                : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"
                                        }`}
                                    >
                                        {m === "in_person" ? "In person" : "Online"}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {form.mode === "in_person" ? (
                            <div className="space-y-1">
                                <label className="text-sm text-gray-600">Venue</label>
                                <input
                                    type="text"
                                    value={form.venue}
                                    onChange={(e) => set("venue", e.target.value)}
                                    placeholder="Address or meeting room"
                                    className={inputClass}
                                />
                            </div>
                        ) : (
                            <div className="space-y-2">
                                <label className="text-sm text-gray-600">Platform</label>
                                <select
                                    value={form.platform}
                                    onChange={(e) => set("platform", e.target.value)}
                                    className={inputClass}
                                >
                                    <option value="Microsoft Teams">Microsoft Teams</option>
                                    <option value="Zoom">Zoom</option>
                                    <option value="Google Meet">Google Meet</option>
                                    <option value="other">Other (please specify)</option>
                                </select>

                                {form.platform === "other" && (
                                    <input
                                        type="text"
                                        value={form.customPlatform}
                                        onChange={(e) => set("customPlatform", e.target.value)}
                                        placeholder="Enter mode of interview"
                                        className={inputClass}
                                    />
                                )}
                            </div>
                        )}

                        {error && <p className="text-sm text-red-600">{error}</p>}

                        <div className="flex gap-3 pt-2">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={saving}
                                className="flex-1 rounded-xl border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="flex-1 rounded-xl bg-purple-600 px-4 py-2 text-sm text-white hover:bg-purple-700 disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                                {saving ? "Saving..." : "Shortlist & draft email"}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}