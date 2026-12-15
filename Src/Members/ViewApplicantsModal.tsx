
import { useState, useEffect } from "react";
import BookInterviewModal from "./BookInterviewModal";

type Status = "pending" | "shortlisted" | "hired" | "rejected";

const STATUS_OPTIONS: { value: Status; label: string }[] = [
    { value: "pending", label: "Pending" },
    { value: "shortlisted", label: "Shortlisted" },
    { value: "hired", label: "Selected" },
    { value: "rejected", label: "Rejected" },
];

type Applicant = {
    id: number;
    posting_id: number;
    full_name: string;
    email: string;
    job_title: string;
    company_name: string;
    number: number;
    past_role: string;
    headshot_url: string | null;

    application_status: Status;
    reason_for_rejection: string | null;
    have_interviewed: boolean;

    hired_fulltime: boolean | null;
    attachment_placed: boolean | null;
    attachment_period: string | null;
    attachment_retention: string | null;
};

type Filter = "all" | Status;

export default function ViewApplicantsModal({
    postingId,
    title,
    onBack,
}: {
    postingId: number;
    title: string;
    onBack: () => void;
}) {
    const [applicants, setApplicants] = useState<Applicant[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [scheduling, setScheduling] = useState<Applicant | null>(null);
    const [filter, setFilter] = useState<Filter>("all");
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [updating, setUpdating] = useState(false);
    const [showHeadshot, setShowHeadshot] = useState<string | null>(null);

    // LOAD APPLICANTS
    useEffect(() => {
        async function load() {
            setLoading(true);
            setError(null);

            try {
                const res = await fetch(
                    `/api/applications?postingId=${postingId}`
                );

                if (!res.ok) throw new Error(`HTTP ${res.status}`);

                const data: Applicant[] = await res.json();

                setApplicants(data);
                setSelectedIds(new Set());
            } catch (e) {
                console.error(e);
                setError("Failed to load applicants.");
            } finally {
                setLoading(false);
            }
        }

        load();
    }, [postingId]);

    // STATISTICS
    const counts = {
        total: applicants.length,
        pending: applicants.filter(
            a => a.application_status === "pending"
        ).length,
        shortlisted: applicants.filter(
            a => a.application_status === "shortlisted"
        ).length,
        hired: applicants.filter(
            a => a.application_status === "hired"
        ).length,
        rejected: applicants.filter(
            a => a.application_status === "rejected"
        ).length,
    };

    // FILTER
    const filteredApplicants = applicants.filter(a =>
        filter === "all" ? true : a.application_status === filter
    );

    // Only pending applicants can receive a new status decision
    const selectableApplicants = filteredApplicants.filter(
        a => a.application_status === "pending"
    );

    // SELECT APPLICANTS
    function toggleSelect(id: number) {
        setSelectedIds(prev => {
            const next = new Set(prev);

            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }

            return next;
        });
    }

    function toggleSelectAll() {
        const visibleIds = selectableApplicants.map(a => a.id);

        const allSelected =
            visibleIds.length > 0 &&
            visibleIds.every(id => selectedIds.has(id));

        setSelectedIds(prev => {
            const next = new Set(prev);

            visibleIds.forEach(id => {
                if (allSelected) {
                    next.delete(id);
                } else {
                    next.add(id);
                }
            });

            return next;
        });
    }

    // UPDATE APPLICANT
    async function patch(id: number, body: Record<string, unknown>) {
        try {
            const res = await fetch(`/api/applications?id=${id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(body),
            });

            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.error ?? "Update failed");
            }

            const updated: Applicant = await res.json();

            setApplicants(list =>
                list.map(a => a.id === id ? updated : a)
            );

            // Remove applicant from selection after a status decision
            if (body.applicationStatus !== undefined) {
                setSelectedIds(prev => {
                    const next = new Set(prev);
                    next.delete(id);
                    return next;
                });
            }

            return true;
        } catch (e) {
            console.error(e);
            alert(e instanceof Error ? e.message : "Update failed");
            return false;
        }
    }

    // CHANGE STATUS
    async function changeStatus(id: number, applicationStatus: Status) {
        const applicant = applicants.find(a => a.id === id);

        if (!applicant) return;

        // Status decisions can only be made once
        if (applicant.application_status !== "pending") {
            alert("This applicant's status has already been decided.");
            return;
        }

        if (applicationStatus === "pending") return;

        if (applicationStatus === "shortlisted") {
            const success = await patch(id, {
                applicationStatus: "shortlisted",
            });

            if (success) {
                setScheduling({
                    ...applicant,
                    application_status: "shortlisted",
                });
            }

            return;
        }

        let reason: string | undefined;

        if (applicationStatus === "rejected") {
            const answer = window.prompt("Reason for rejection?");

            if (!answer?.trim()) return;

            reason = answer.trim();
        }

        await patch(id, {
            applicationStatus,
            ...(reason ? { reason } : {}),
        });
    }

    // BULK ACTIONS
    async function updateSelected(applicationStatus: Status) {
        if (selectedIds.size === 0 || updating) return;

        if (applicationStatus === "pending") return;

        // Shortlisting requires an individual interview booking
        if (applicationStatus === "shortlisted") {
            if (selectedIds.size !== 1) {
                alert(
                    "Please select only one applicant to schedule an interview."
                );
                return;
            }

            const id = Array.from(selectedIds)[0];

            await changeStatus(id, "shortlisted");
            return;
        }

        let reason: string | undefined;

        if (applicationStatus === "rejected") {
            const answer = window.prompt(
                "Reason for rejecting the selected applicants?"
            );

            if (!answer?.trim()) return;

            reason = answer.trim();
        }

        const displayStatus =
            applicationStatus === "hired" ? "Selected" : applicationStatus;

        const confirmed = window.confirm(
            `Update ${selectedIds.size} applicant(s) to "${displayStatus}"?`
        );

        if (!confirmed) return;

        setUpdating(true);

        try {
            const results = await Promise.all(
                Array.from(selectedIds).map(id =>
                    patch(id, {
                        applicationStatus,
                        ...(reason ? { reason } : {}),
                    })
                )
            );

            if (results.every(Boolean)) {
                setSelectedIds(new Set());
            }
        } finally {
            setUpdating(false);
        }
    }

    // STATUS COLOURS
    function statusStyle(status: Status) {
        switch (status) {
            case "hired":
                return "bg-green-100 text-green-700";

            case "shortlisted":
                return "bg-purple-100 text-purple-700";

            case "rejected":
                return "bg-red-100 text-red-700";

            default:
                return "bg-amber-100 text-amber-700";
        }
    }

    // BOOLEAN DROPDOWN
    function booleanLabel(value: boolean | null) {
        if (value === null) return "Not decided";
        return value ? "Yes" : "No";
    }

    return (
        <div className="w-full max-w-[1600px] min-w-0 max-h-[90vh] overflow-y-auto px-2 sm:px-3 lg:px-5">

            {/* HEADER */}
            <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
                <div className="min-w-0">
                    <button
                        onClick={onBack}
                        className="text-white/70 hover:text-white text-sm mb-3 transition"
                    >
                        ← Back to jobs
                    </button>

                    <h1 className="text-[clamp(18px,1.5vw,26px)] font-semibold text-white break-words">
                        Applicants: {title}
                    </h1>
                </div>
            </div>

            {/* LOADING */}
            {loading && (
                <div className="bg-white rounded-xl p-10 text-center text-gray-500">
                    Loading applicants...
                </div>
            )}

            {/* ERROR */}
            {error && (
                <div className="bg-red-50 text-red-600 rounded-xl p-5">
                    {error}
                </div>
            )}

            {!loading && !error && (
                <div className="space-y-5">

                    {/* STATISTICS */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">

                        <div className="bg-white rounded-xl p-4 lg:p-5">
                            <p className="text-xs sm:text-sm text-gray-500">
                                Total Applicants
                            </p>
                            <h2 className="text-2xl lg:text-3xl font-bold text-[#262261] mt-1">
                                {counts.total}
                            </h2>
                        </div>

                        <div className="bg-amber-50 rounded-xl p-4 lg:p-5">
                            <p className="text-xs sm:text-sm text-amber-700">
                                Pending
                            </p>
                            <h2 className="text-2xl lg:text-3xl font-bold text-amber-700 mt-1">
                                {counts.pending}
                            </h2>
                        </div>

                        <div className="bg-purple-50 rounded-xl p-4 lg:p-5">
                            <p className="text-xs sm:text-sm text-purple-700">
                                Shortlisted
                            </p>
                            <h2 className="text-2xl lg:text-3xl font-bold text-purple-700 mt-1">
                                {counts.shortlisted}
                            </h2>
                        </div>

                        <div className="bg-green-50 rounded-xl p-4 lg:p-5">
                            <p className="text-xs sm:text-sm text-green-700">
                                Selected
                            </p>
                            <h2 className="text-2xl lg:text-3xl font-bold text-green-700 mt-1">
                                {counts.hired}
                            </h2>
                        </div>

                        <div className="bg-red-50 rounded-xl p-4 lg:p-5">
                            <p className="text-xs sm:text-sm text-red-700">
                                Rejected
                            </p>
                            <h2 className="text-2xl lg:text-3xl font-bold text-red-700 mt-1">
                                {counts.rejected}
                            </h2>
                        </div>

                    </div>

                    {/* APPLICANT TABLE CONTAINER */}
                    <div className="bg-white rounded-xl shadow-sm overflow-hidden">

                        {/* FILTERS */}
                        <div className="p-4 lg:p-5 border-b border-gray-100">
                            <div className="flex flex-wrap gap-2">

                                {([
                                    "all",
                                    "pending",
                                    "shortlisted",
                                    "hired",
                                    "rejected",
                                ] as const).map(s => {

                                    const count = s === "all"
                                        ? counts.total
                                        : counts[s];

                                    const label =
                                        s === "hired"
                                            ? "Selected"
                                            : s === "all"
                                                ? "All"
                                                : s.charAt(0).toUpperCase() + s.slice(1);

                                    return (
                                        <button
                                            key={s}
                                            onClick={() => setFilter(s)}
                                            className={`px-3 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition whitespace-nowrap
                                                ${filter === s
                                                    ? "bg-[#262261] text-white"
                                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                                }`}
                                        >
                                            {label} ({count})
                                        </button>
                                    );
                                })}

                            </div>
                        </div>

                        {/* SELECTION / BULK ACTIONS */}
                        {filteredApplicants.length > 0 && (
                            <div className="p-4 lg:p-5 bg-gray-50 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">

                                <div className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={
                                            selectableApplicants.length > 0 &&
                                            selectableApplicants.every(a =>
                                                selectedIds.has(a.id)
                                            )
                                        }
                                        disabled={selectableApplicants.length === 0}
                                        onChange={toggleSelectAll}
                                        className="accent-[#262261] w-4 h-4"
                                    />

                                    <span className="text-sm text-gray-600">
                                        {selectedIds.size} selected
                                    </span>

                                    {selectableApplicants.length === 0 && (
                                        <span className="text-xs text-gray-400">
                                            No pending applicants to select
                                        </span>
                                    )}
                                </div>

                                <div className="flex flex-wrap gap-2">

                                    <button
                                        disabled={!selectedIds.size || updating}
                                        onClick={() => updateSelected("shortlisted")}
                                        className="px-3 lg:px-4 py-2 rounded-lg bg-purple-100 text-purple-700 text-xs sm:text-sm font-semibold hover:bg-purple-200 disabled:opacity-40 disabled:cursor-not-allowed transition"
                                    >
                                        Shortlist for interview
                                    </button>

                                    <button
                                        disabled={!selectedIds.size || updating}
                                        onClick={() => updateSelected("hired")}
                                        className="px-3 lg:px-4 py-2 rounded-lg bg-green-100 text-green-700 text-xs sm:text-sm font-semibold hover:bg-green-200 disabled:opacity-40 disabled:cursor-not-allowed transition"
                                    >
                                        Select
                                    </button>

                                    <button
                                        disabled={!selectedIds.size || updating}
                                        onClick={() => updateSelected("rejected")}
                                        className="px-3 lg:px-4 py-2 rounded-lg bg-red-100 text-red-700 text-xs sm:text-sm font-semibold hover:bg-red-200 disabled:opacity-40 disabled:cursor-not-allowed transition"
                                    >
                                        Reject
                                    </button>

                                </div>
                            </div>
                        )}

                        {/* TABLE */}
                        <div className="w-full overflow-x-auto">

                            <table className="min-w-[1450px] w-full text-sm border-collapse">

                                <thead className="bg-gray-50 text-gray-500 uppercase text-[11px] lg:text-xs tracking-wider">
                                    <tr>
                                        <th className="px-4 py-4 text-left w-10">Select</th>
                                        <th className="px-4 py-4 text-left">Photo</th>
                                        <th className="px-4 py-4 text-left min-w-[180px]">Name</th>
                                        <th className="px-4 py-4 text-left min-w-[130px]">Phone Number</th>
                                        <th className="px-4 py-4 text-left min-w-[180px]">Current Designation</th>
                                        <th className="px-4 py-4 text-left min-w-[130px]">Status</th>
                                        <th className="px-4 py-4 text-left min-w-[120px]">Interviewed</th>
                                        <th className="px-4 py-4 text-left min-w-[130px]">Full-time</th>
                                        <th className="px-4 py-4 text-left min-w-[150px]">Attachment Placed</th>
                                        <th className="px-4 py-4 text-left min-w-[140px]">Placement Period</th>
                                        <th className="px-4 py-4 text-left min-w-[170px]">Attachment Retention</th>
                                        <th className="px-4 py-4 text-left min-w-[200px]">Rejection Reason</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredApplicants.map(a => (
                                        <tr
                                            key={a.id}
                                            className="hover:bg-purple-50/40 transition-colors"
                                        >

                                            {/* SELECT */}
                                            <td className="px-4 py-4 border-b border-gray-100">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedIds.has(a.id)}
                                                    disabled={a.application_status !== "pending"}
                                                    onChange={() => toggleSelect(a.id)}
                                                    className="accent-[#262261] w-4 h-4 disabled:opacity-30"
                                                />
                                            </td>

                                            {/* HEADSHOT */}
                                            <td className="px-4 py-4 border-b border-gray-100">
                                                {a.headshot_url ? (
                                                    <img
                                                        src={a.headshot_url}
                                                        alt={`${a.full_name} headshot`}
                                                        onClick={() => setShowHeadshot(a.headshot_url)}
                                                        className="h-10 w-10 lg:h-12 lg:w-12 rounded-full object-cover cursor-pointer hover:opacity-80 transition"
                                                    />
                                                ) : (
                                                    <div className="h-10 w-10 lg:h-12 lg:w-12 rounded-full bg-gray-100 flex items-center justify-center text-gray-400">
                                                        —
                                                    </div>
                                                )}
                                            </td>

                                            {/* NAME */}
                                            <td className="px-4 py-4 border-b border-gray-100 font-semibold text-[#262261]">
                                                {a.full_name}
                                            </td>

                                            {/* PHONE NUMBER */}
                                            <td className="px-4 py-4 border-b border-gray-100 text-[#262261]">
                                                {a.number || "—"}
                                            </td>

                                            {/* PAST ROLE */}
                                            <td className="px-4 py-4 border-b border-gray-100 text-[#262261]">
                                                {a.past_role || "—"}
                                            </td>

                                            {/* STATUS */}
                                            <td className="px-4 py-4 border-b border-gray-100">
                                                <select
                                                    value={a.application_status}
                                                    disabled={a.application_status !== "pending"}
                                                    onChange={e =>
                                                        changeStatus(
                                                            a.id,
                                                            e.target.value as Status
                                                        )
                                                    }
                                                    className={`rounded-full px-3 py-2 text-xs font-semibold border-0 outline-none capitalize
                                                        ${statusStyle(a.application_status)}
                                                        ${a.application_status !== "pending"
                                                            ? "opacity-70 cursor-not-allowed"
                                                            : "cursor-pointer"
                                                        }`}
                                                >
                                                    {STATUS_OPTIONS.map(option => (
                                                        <option
                                                            key={option.value}
                                                            value={option.value}
                                                        >
                                                            {option.label}
                                                        </option>
                                                    ))}
                                                </select>
                                            </td>

                                            {/* INTERVIEWED */}
                                            <td className="px-4 py-4 border-b border-gray-100">
                                                <label className="flex items-center gap-2">
                                                    <input
                                                        type="checkbox"
                                                        checked={a.have_interviewed}
                                                        disabled={a.have_interviewed}
                                                        onChange={e => {
                                                            if (e.target.checked) {
                                                                patch(a.id, {
                                                                    haveInterviewed: true,
                                                                });
                                                            }
                                                        }}
                                                        className="accent-[#262261] w-4 h-4"
                                                    />

                                                    <span className="text-xs text-gray-500">
                                                        {a.have_interviewed ? "Yes" : "No"}
                                                    </span>
                                                </label>
                                            </td>

                                            {/* FULL-TIME */}
                                            <td className="px-4 py-4 border-b border-gray-100">
                                                <select
                                                    value={
                                                        a.hired_fulltime === null
                                                            ? ""
                                                            : String(a.hired_fulltime)
                                                    }
                                                    disabled={a.hired_fulltime !== null}
                                                    onChange={e => {
                                                        if (e.target.value === "") return;

                                                        patch(a.id, {
                                                            hiredFulltime: e.target.value === "true",
                                                        });
                                                    }}
                                                    className="w-full max-w-[110px] border border-gray-200 rounded-lg px-2 py-2 text-xs disabled:bg-gray-100 disabled:cursor-not-allowed"
                                                >
                                                    <option value="">Select</option>
                                                    <option value="true">Yes</option>
                                                    <option value="false">No</option>
                                                </select>
                                            </td>

                                            {/* ATTACHMENT PLACED */}
                                            <td className="px-4 py-4 border-b border-gray-100">
                                                <select
                                                    value={
                                                        a.attachment_placed === null
                                                            ? ""
                                                            : String(a.attachment_placed)
                                                    }
                                                    disabled={a.attachment_placed !== null}
                                                    onChange={e => {
                                                        if (e.target.value === "") return;

                                                        patch(a.id, {
                                                            attachmentPlaced: e.target.value === "true",
                                                        });
                                                    }}
                                                    className="w-full max-w-[130px] border border-gray-200 rounded-lg px-2 py-2 text-xs disabled:bg-gray-100 disabled:cursor-not-allowed"
                                                >
                                                    <option value="">Select</option>
                                                    <option value="true">Yes</option>
                                                    <option value="false">No</option>
                                                </select>
                                            </td>

                                            {/* ATTACHMENT PERIOD */}
                                            <td className="px-4 py-4 border-b border-gray-100">
                                                <select
                                                    value={a.attachment_period ?? ""}
                                                    onChange={e =>
                                                        patch(a.id, {
                                                            attachmentPeriod: e.target.value || null,
                                                        })
                                                    }
                                                    className="w-full max-w-[130px] border border-gray-200 rounded-lg px-2 py-2 text-xs"
                                                >
                                                    <option value="">Select period</option>
                                                    <option value="60 days">60 days</option>
                                                    <option value="80 days">80 days</option>
                                                </select>
                                            </td>

                                            {/* ATTACHMENT RETENTION */}
                                            <td className="px-4 py-4 border-b border-gray-100">
                                                <select
                                                    value={a.attachment_retention ?? ""}
                                                    onChange={e =>
                                                        patch(a.id, {
                                                            attachmentRetention: e.target.value || null,
                                                        })
                                                    }
                                                    className="w-full max-w-[160px] border border-gray-200 rounded-lg px-2 py-2 text-xs"
                                                >
                                                    <option value="">Select retention</option>
                                                    <option value="TBC">To be confirmed</option>
                                                    <option value="Pending confirmation">
                                                        Pending confirmation
                                                    </option>
                                                </select>
                                            </td>

                                            {/* REJECTION REASON */}
                                            <td className="px-4 py-4 border-b border-gray-100 text-gray-500 max-w-[220px]">
                                                <span
                                                    className="block truncate"
                                                    title={a.reason_for_rejection || ""}
                                                >
                                                    {a.reason_for_rejection || "—"}
                                                </span>
                                            </td>

                                        </tr>
                                    ))}

                                    {/* EMPTY FILTER */}
                                    {filteredApplicants.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={12}
                                                className="text-center py-12 text-gray-400"
                                            >
                                                No applicants found in this category.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>

                            </table>
                        </div>

                        {/* TABLE FOOTER */}
                        {filteredApplicants.length > 0 && (
                            <div className="px-4 py-3 border-t border-gray-100 bg-gray-50 text-xs text-gray-500">
                                Showing {filteredApplicants.length} of {applicants.length} applicants
                                <span className="ml-2">
                                    · Scroll horizontally to view all columns
                                </span>
                            </div>
                        )}

                    </div>
                </div>
            )}

            {/* HEADSHOT PREVIEW */}
            {showHeadshot && (
                <div
                    className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4"
                    onClick={() => setShowHeadshot(null)}
                >
                    <div
                        className="relative bg-white rounded-2xl p-4 max-w-[95vw] max-h-[90vh]"
                        onClick={e => e.stopPropagation()}
                    >
                        <button
                            onClick={() => setShowHeadshot(null)}
                            className="absolute top-2 right-2 z-10 bg-white/90 rounded-full w-8 h-8 text-gray-500 hover:text-black"
                        >
                            ✕
                        </button>

                        <img
                            src={showHeadshot}
                            alt="Applicant headshot"
                            className="max-h-[75vh] max-w-[85vw] object-contain rounded-xl"
                        />
                    </div>
                </div>
            )}

            {/* INTERVIEW MODAL */}
            {scheduling && (
                <BookInterviewModal
                    applicant={scheduling}
                    onClose={() => setScheduling(null)}
                    onScheduled={(updated) => {
                        setApplicants(list =>
                            list.map(a =>
                                a.id === updated.id ? updated : a
                            )
                        );
                        setScheduling(null);
                    }}
                />
            )}
        </div>
    );
}
