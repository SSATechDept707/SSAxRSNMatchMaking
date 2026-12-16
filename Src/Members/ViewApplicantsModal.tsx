
import { useState, useEffect } from "react";
import BookInterviewModal from "./BookInterviewModal";

type Status = "pending" | "shortlisted" | "hired" | "rejected";
type Filter = "all" | Status;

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
    attachment_retention_other: string | null;
};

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
    const [retentionOtherDrafts, setRetentionOtherDrafts] =
        useState<Record<number, string>>({});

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

                setRetentionOtherDrafts(
                    Object.fromEntries(
                        data.map(a => [
                            a.id,
                            a.attachment_retention_other ?? "",
                        ])
                    )
                );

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
        pending: applicants.filter(a => a.application_status === "pending").length,
        shortlisted: applicants.filter(a => a.application_status === "shortlisted").length,
        hired: applicants.filter(a => a.application_status === "hired").length,
        rejected: applicants.filter(a => a.application_status === "rejected").length,
    };

    // FILTER
    const filteredApplicants = applicants.filter(a =>
        filter === "all" ? true : a.application_status === filter
    );

    // Pending and shortlisted applicants can still receive decisions.
    const selectableApplicants = filteredApplicants.filter(
        a =>
            a.application_status === "pending" ||
            a.application_status === "shortlisted"
    );

    const allVisibleSelected =
        selectableApplicants.length > 0 &&
        selectableApplicants.every(a => selectedIds.has(a.id));

    // SELECT ONE APPLICANT
    function toggleSelect(id: number) {
        const applicant = applicants.find(a => a.id === id);

        if (
            !applicant ||
            !["pending", "shortlisted"].includes(applicant.application_status)
        ) return;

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

    // SELECT ALL
    function toggleSelectAll() {
        const visibleIds = selectableApplicants.map(a => a.id);

        setSelectedIds(prev => {
            const next = new Set(prev);

            if (allVisibleSelected) {
                visibleIds.forEach(id => next.delete(id));
            } else {
                visibleIds.forEach(id => next.add(id));
            }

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

            return true;
        } catch (e) {
            console.error(e);
            alert(e instanceof Error ? e.message : "Update failed");
            return false;
        }
    }

    // CHANGE STATUS
    async function changeStatus(id: number, applicationStatus: Status) {
        if (applicationStatus === "pending") return;

        const applicant = applicants.find(a => a.id === id);

        if (!applicant) return;

        const currentStatus = applicant.application_status;

        // Only pending applicants can be shortlisted for an interview.
        if (applicationStatus === "shortlisted") {
            if (currentStatus !== "pending") return;

            setScheduling(applicant);
            return;
        }

        // Pending and shortlisted applicants can be selected or rejected.
        if (!["pending", "shortlisted"].includes(currentStatus)) return;

        // REJECTION REASON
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

        const selectedApplicants = applicants.filter(a =>
            selectedIds.has(a.id)
        );

        if (applicationStatus === "shortlisted") {
            if (selectedIds.size !== 1) {
                alert("Please select only one applicant to schedule an interview.");
                return;
            }

            const applicant = selectedApplicants[0];

            if (applicant.application_status !== "pending") {
                alert("Only pending applicants can be shortlisted for an interview.");
                return;
            }

            await changeStatus(applicant.id, "shortlisted");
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

        const confirmed = window.confirm(
            `Update ${selectedIds.size} applicant(s) to "${
                applicationStatus === "hired" ? "Selected" : "Rejected"
            }"?`
        );

        if (!confirmed) return;

        setUpdating(true);

        try {
            const ids = Array.from(selectedIds);

            const results = await Promise.all(
                ids.map(id =>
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

    function statusLabel(status: Status) {
        return STATUS_OPTIONS.find(option => option.value === status)?.label ?? status;
    }

    // REUSABLE BOOLEAN DROPDOWN
    function decisionDropdown(
        value: boolean | null,
        onChange: (value: boolean) => void
    ) {
        return (
            <select
                value={value === null ? "" : String(value)}
                disabled={value !== null}
                onChange={e => onChange(e.target.value === "true")}
                className="w-full min-w-[85px] max-w-[120px] rounded-lg border border-gray-200 bg-white px-2 py-2 text-xs text-gray-700 disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed"
            >
                <option value="">Select</option>
                <option value="true">Yes</option>
                <option value="false">No</option>
            </select>
        );
    }

    return (
        <div className="w-full max-w-none min-w-0 max-h-[90vh] overflow-y-auto">

            {/* HEADER */}
            <button
                onClick={onBack}
                className="mb-4 text-sm text-white/70 hover:text-white"
            >
                ← Back to jobs
            </button>

            <h1 className="mb-5 text-lg sm:text-xl lg:text-2xl font-semibold text-white break-words">
                Applicants: {title}
            </h1>

            {/* LOADING */}
            {loading && (
                <div className="rounded-xl bg-white p-10 text-center text-gray-500">
                    Loading applicants...
                </div>
            )}

            {/* ERROR */}
            {error && (
                <div className="rounded-xl bg-red-50 p-5 text-red-600">
                    {error}
                </div>
            )}

            {!loading && !error && (
                <div className="w-full min-w-0 space-y-5">

                    {/* STATISTICS */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
                        <div className="min-w-0 rounded-xl bg-white p-4">
                            <p className="text-xs text-gray-500">Total Applicants</p>
                            <h2 className="text-2xl font-bold text-[#262261]">{counts.total}</h2>
                        </div>

                        <div className="min-w-0 rounded-xl bg-amber-50 p-4">
                            <p className="text-xs text-amber-700">Pending</p>
                            <h2 className="text-2xl font-bold text-amber-700">{counts.pending}</h2>
                        </div>

                        <div className="min-w-0 rounded-xl bg-purple-50 p-4">
                            <p className="text-xs text-purple-700">Shortlisted</p>
                            <h2 className="text-2xl font-bold text-purple-700">{counts.shortlisted}</h2>
                        </div>

                        <div className="min-w-0 rounded-xl bg-green-50 p-4">
                            <p className="text-xs text-green-700">Selected</p>
                            <h2 className="text-2xl font-bold text-green-700">{counts.hired}</h2>
                        </div>

                        <div className="min-w-0 rounded-xl bg-red-50 p-4">
                            <p className="text-xs text-red-700">Rejected</p>
                            <h2 className="text-2xl font-bold text-red-700">{counts.rejected}</h2>
                        </div>
                    </div>

                    {/* APPLICANTS TABLE */}
                    <div className="w-full min-w-0 overflow-hidden rounded-xl bg-white shadow-sm">

                        {/* FILTERS */}
                        <div className="border-b border-gray-100 p-3 sm:p-4">
                            <div className="flex flex-wrap gap-2">
                                {([
                                    "all",
                                    "pending",
                                    "shortlisted",
                                    "hired",
                                    "rejected",
                                ] as Filter[]).map(s => {
                                    const count = s === "all" ? counts.total : counts[s];

                                    return (
                                        <button
                                            key={s}
                                            onClick={() => setFilter(s)}
                                            className={`rounded-full px-3 sm:px-4 py-2 text-xs font-semibold transition ${
                                                filter === s
                                                    ? "bg-[#262261] text-white"
                                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                            }`}
                                        >
                                            {s === "hired" ? "Selected" : s === "all" ? "All" : statusLabel(s as Status)}
                                            {" "}({count})
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* BULK ACTIONS */}
                        {selectableApplicants.length > 0 && (
                            <div className="flex flex-col gap-3 border-b border-gray-100 bg-gray-50 p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">

                                <div className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={allVisibleSelected}
                                        onChange={toggleSelectAll}
                                        className="h-4 w-4 accent-[#262261]"
                                    />

                                    <span className="text-sm text-gray-600">
                                        {selectedIds.size} selected
                                    </span>
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    <button
                                        disabled={
                                            !selectedIds.size ||
                                            updating ||
                                            selectedApplicants.some(a => a.application_status !== "pending") ||
                                            selectedIds.size !== 1
                                        }
                                        onClick={() => updateSelected("shortlisted")}
                                        className="rounded-lg bg-purple-100 px-3 py-2 text-xs font-semibold text-purple-700 hover:bg-purple-200 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        Shortlist for interview
                                    </button>

                                    <button
                                        disabled={!selectedIds.size || updating}
                                        onClick={() => updateSelected("hired")}
                                        className="rounded-lg bg-green-100 px-3 py-2 text-xs font-semibold text-green-700 hover:bg-green-200 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        Select
                                    </button>

                                    <button
                                        disabled={!selectedIds.size || updating}
                                        onClick={() => updateSelected("rejected")}
                                        className="rounded-lg bg-red-100 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-200 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        Reject
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* TABLE */}
                        <div className="w-full min-w-0 overflow-x-auto">
                            <table className="w-full min-w-[1450px] 2xl:min-w-0 table-auto border-collapse text-sm">
                                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                                    <tr>
                                        <th className="w-12 px-3 py-4 text-left">Select</th>
                                        <th className="w-20 px-3 py-4 text-left">Photo</th>
                                        <th className="min-w-[160px] px-3 py-4 text-left">Name</th>
                                        <th className="min-w-[120px] px-3 py-4 text-left">Phone Number</th>
                                        <th className="min-w-[150px] px-3 py-4 text-left">Current Designation</th>
                                        <th className="min-w-[130px] px-3 py-4 text-left">Status</th>
                                        <th className="min-w-[120px] px-3 py-4 text-left">Interviewed</th>
                                        <th className="min-w-[120px] px-3 py-4 text-left">Full-time</th>
                                        <th className="min-w-[140px] px-3 py-4 text-left">Attachment Placed</th>
                                        <th className="min-w-[130px] px-3 py-4 text-left">Placement Period</th>
                                        <th className="min-w-[160px] px-3 py-4 text-left">Attachment Retention</th>
                                        <th className="min-w-[180px] px-3 py-4 text-left">Rejection Reason</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredApplicants.map(a => {
                                        const canChangeStatus =
                                            a.application_status === "pending" ||
                                            a.application_status === "shortlisted";

                                        const availableStatuses =
                                            a.application_status === "pending"
                                                ? STATUS_OPTIONS
                                                : STATUS_OPTIONS.filter(option =>
                                                    ["shortlisted", "hired", "rejected"].includes(option.value)
                                                );

                                        return (
                                            <tr
                                                key={a.id}
                                                className="border-b border-gray-100 transition-colors hover:bg-purple-50/40"
                                            >
                                                {/* SELECT */}
                                                <td className="px-3 py-4">
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedIds.has(a.id)}
                                                        disabled={!canChangeStatus}
                                                        onChange={() => toggleSelect(a.id)}
                                                        className="h-4 w-4 accent-[#262261] disabled:cursor-not-allowed disabled:opacity-30"
                                                    />
                                                </td>

                                                {/* PHOTO */}
                                                <td className="px-3 py-4">
                                                    {a.headshot_url ? (
                                                        <img
                                                            src={a.headshot_url}
                                                            alt={`${a.full_name} headshot`}
                                                            onClick={() => setShowHeadshot(a.headshot_url)}
                                                            className="h-10 w-10 cursor-pointer rounded-full object-cover hover:opacity-80"
                                                        />
                                                    ) : (
                                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                                                            —
                                                        </div>
                                                    )}
                                                </td>

                                                {/* NAME */}
                                                <td className="px-3 py-4 font-semibold text-[#262261]">
                                                    <span className="block min-w-[130px] break-words">
                                                        {a.full_name}
                                                    </span>
                                                </td>

                                                {/* PHONE */}
                                                <td className="whitespace-nowrap px-3 py-4 text-[#262261]">
                                                    {a.number}
                                                </td>

                                                {/* DESIGNATION */}
                                                <td className="px-3 py-4 text-[#262261]">
                                                    <span className="block min-w-[120px] break-words">
                                                        {a.past_role || "—"}
                                                    </span>
                                                </td>

                                                {/* STATUS */}
                                                <td className="px-3 py-4">
                                                    <select
                                                        value={a.application_status}
                                                        disabled={!canChangeStatus}
                                                        onChange={e =>
                                                            changeStatus(a.id, e.target.value as Status)
                                                        }
                                                        className={`rounded-full border-0 px-3 py-2 text-xs font-semibold outline-none ${statusStyle(a.application_status)} ${
                                                            !canChangeStatus
                                                                ? "cursor-not-allowed opacity-70"
                                                                : "cursor-pointer"
                                                        }`}
                                                    >
                                                        {availableStatuses.map(option => (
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
                                                <td className="px-3 py-4">
                                                    <label className="flex items-center gap-2 whitespace-nowrap">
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
                                                            className="h-4 w-4 accent-[#262261]"
                                                        />
                                                        <span className="text-xs text-gray-500">
                                                            {a.have_interviewed ? "Yes" : "No"}
                                                        </span>
                                                    </label>
                                                </td>

                                                {/* FULL-TIME */}
                                                <td className="px-3 py-4">
                                                    {decisionDropdown(
                                                        a.hired_fulltime,
                                                        value => patch(a.id, {
                                                            hiredFulltime: value,
                                                        })
                                                    )}
                                                </td>

                                                {/* ATTACHMENT PLACED */}
                                                <td className="px-3 py-4">
                                                    {decisionDropdown(
                                                        a.attachment_placed,
                                                        value => patch(a.id, {
                                                            attachmentPlaced: value,
                                                        })
                                                    )}
                                                </td>

                                                {/* PLACEMENT PERIOD */}
                                                <td className="px-3 py-4">
                                                    <select
                                                        value={a.attachment_period ?? ""}
                                                        onChange={e =>
                                                            patch(a.id, {
                                                                attachmentPeriod: e.target.value || null,
                                                            })
                                                        }
                                                        className="w-full min-w-[110px] rounded-lg border border-gray-200 bg-white px-2 py-2 text-xs text-gray-700"
                                                    >
                                                        <option value="">Select period</option>
                                                        <option value="60 days">60 days</option>
                                                        <option value="80 days">80 days</option>
                                                    </select>
                                                </td>

                                                {/* ATTACHMENT RETENTION */}
                                                <td className="px-3 py-4">
                                                    <div className="flex min-w-[160px] flex-col gap-2">
                                                        <select
                                                            value={a.attachment_retention ?? ""}
                                                            onChange={e => {
                                                                const value = e.target.value;

                                                                patch(a.id, {
                                                                    attachmentRetention: value || null,
                                                                    ...(value !== "other"
                                                                        ? { attachmentRetentionOther: "" }
                                                                        : {}),
                                                                });
                                                            }}
                                                            className="w-full rounded-lg border border-gray-200 bg-white px-2 py-2 text-xs text-gray-700"
                                                        >
                                                            <option value="">Select Option</option>
                                                            <option value="1">Completed as Contracted</option>
                                                            <option value="2">Completed Under Expedited Arrangement</option>
                                                            <option value="3">Partially Completed – Early Termination</option>
                                                            <option value="4">Mutually Terminated</option>
                                                            <option value="other">Others, please specify</option>
                                                        </select>

                                                        {a.attachment_retention === "other" && (
                                                            <input
                                                                type="text"
                                                                value={retentionOtherDrafts[a.id] ?? ""}
                                                                onChange={e => {
                                                                    const value = e.target.value;

                                                                    setRetentionOtherDrafts(prev => ({
                                                                        ...prev,
                                                                        [a.id]: value,
                                                                    }));
                                                                }}
                                                                onBlur={() => {
                                                                    const value = retentionOtherDrafts[a.id] ?? "";

                                                                    if (value !== (a.attachment_retention_other ?? "")) {
                                                                        patch(a.id, {
                                                                            attachmentRetentionOther: value,
                                                                        });
                                                                    }
                                                                }}
                                                                placeholder="Please specify..."
                                                                className="w-full rounded-lg border border-gray-200 px-2 py-2 text-xs text-gray-700"
                                                            />
                                                        )}
                                                    </div>
                                                </td>

                                                {/* REJECTION REASON */}
                                                <td className="px-3 py-4 text-gray-500">
                                                    <span className="block max-w-[200px] break-words">
                                                        {a.reason_for_rejection || "—"}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}

                                    {/* EMPTY STATE */}
                                    {filteredApplicants.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={12}
                                                className="px-4 py-12 text-center text-gray-400"
                                            >
                                                No applicant have applied for this posting yet.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* TABLE FOOTER */}
                        <div className="border-t border-gray-100 bg-gray-50 px-4 py-3 text-xs text-gray-500">
                            Showing {filteredApplicants.length} of {applicants.length} applicants.
                            <span className="ml-1">
                                Scroll horizontally to view all columns on smaller screens.
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* HEADSHOT PREVIEW */}
            {showHeadshot && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
                    onClick={() => setShowHeadshot(null)}
                >
                    <div
                        className="relative rounded-2xl bg-white p-4"
                        onClick={e => e.stopPropagation()}
                    >
                        <button
                            onClick={() => setShowHeadshot(null)}
                            className="absolute right-2 top-2 text-gray-500 hover:text-black"
                        >
                            ✕
                        </button>

                        <img
                            src={showHeadshot}
                            alt="Applicant headshot"
                            className="max-h-[75vh] max-w-[85vw] rounded-xl object-contain"
                        />
                    </div>
                </div>
            )}

            {/* INTERVIEW MODAL */}
            {scheduling && (
                <BookInterviewModal
                    applicant={scheduling}
                    onClose={() => setScheduling(null)}
                    onScheduled={updated => {
                        setApplicants(list =>
                            list.map(a => a.id === updated.id ? updated : a)
                        );
                    }}
                />
            )}
        </div>
    );
}
