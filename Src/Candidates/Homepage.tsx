import { useEffect, useState } from "react";
import { BellDot, Bell, SlidersHorizontal, ChevronDown } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import PopUpModal from "./PopUpModal";
import DOMPurify from "dompurify";
import NotificationsModal, { type Notification } from "../shared/NotificationsModal";

const role = "candidate";
const VERIFIED = "verified"; // the value your admin sets when approving a candidate

type Job = {
    id: number;
    title: string;
    description: string;
    pay_range: string;
    soft_skills: string[] | null;
    tech_skills: string[] | null;
    avail_opening: number;
    closing_date: string;
    created_at: string;
    company_name: string;
    logo_url: string | null;
    is_prehire_attachment: boolean;
    is_permanent: boolean;
};

type Profile = {
    full_name: string;
    verification_status: string | null;
};

// dd/mm/yyyy in Singapore time
const formatDate = (iso: string) =>
    new Date(iso.replace(" ", "T")).toLocaleDateString("en-GB", {
        timeZone: "Asia/Singapore",
    });

export default function CandidateHome() {
    const { setRole, logout } = useAuth();
    const [jobs, setJobs] = useState<Job[]>([]);
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
    const [search, setSearch] = useState("");
    const [selectedJobId, setSelectedJobId] = useState<number | null>(null);
    const [appliedIds, setAppliedIds] = useState<Set<number>>(new Set());
    const [applicationStatus, setApplicationStatus] = useState<Map<Number, string>>(new Map())
    const [showModal, setShowModal] = useState(false);
    const [recipients, setRecipients] = useState<string[]>([]);
    const [savedId, setSavedId] = useState<Set<number>>(new Set());
    const [savingJob, setSavingJob] = useState(false);
    const [showSaved, setShowSaved] = useState(false);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [jobType, setJobType] = useState<string[]>([]);
    const [showFilters, setShowFilters] = useState(false);
    const [careerArea, setCareerArea] = useState("all");
    const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
    const [visibleJobCount, setVisibleJobCount] = useState(2);


    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                const [jobsRes, meRes, appsRes, savedRes] = await Promise.all([
                    fetch("/api/jobPostings"),
                    fetch("/api/candidates"),
                    fetch("/api/applications"),
                    fetch("/api/savedJobs"),

                ]);

                // session expired: clearing the role makes the route guard send them to login
                if (meRes.status === 401) {
                    setRole(null);
                    return;
                }
                if (!jobsRes.ok) throw new Error("jobs request failed");

                const jobsData: Job[] = await jobsRes.json();
                const meData: Profile | null = meRes.ok ? await meRes.json() : null;
                const appsData: { posting_id: number, application_status: string }[] = appsRes.ok ? await appsRes.json() : [];
                const savedData: { id: number }[] = savedRes.ok ? await savedRes.json() : [];

                if (!cancelled) {
                    setJobs(jobsData);
                    setProfile(meData);
                    setAppliedIds(new Set(appsData.map((a) => a.posting_id)));
                    setApplicationStatus(
                        new Map(appsData.map((a) => [a.posting_id, a.application_status]))
                    );
                    setLoadState("ready");
                    setSavedId(new Set(savedData.map((job) => job.id)));
                }
            } catch {
                if (!cancelled) setLoadState("error");
            }
        }

        load();
        return () => {
            cancelled = true;
        };
    }, [setRole]);

    const handleReadNotification = async (id: number) => {
        try {
            const res = await fetch("/api/notifications", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    notificationId: id,
                }),
            });

            if (!res.ok) {
                throw new Error("Failed to mark notifications as read");
            }

            setNotifications((prev) => prev.map((notification) => notification.id === id ? { ...notification, is_read: true } : notification));

        } catch (error) {
            console.error(error);
        }
    }
    async function fetchNotifications() {

        try {
            const res = await fetch("/api/notifications", {
                credentials: "include"
            });

            if (!res.ok) {
                throw new Error("Failed to fetch notifications");
            }

            const notifications = await res.json();
            return notifications;
        } catch (error) {
            console.error("Notification error:", error);
            return [];
        }
    }
    useEffect(() => {
        if (!showNotifications) return;

        async function loadNotifications() {
            const data = await fetchNotifications();
            setNotifications(data);
        }

        loadNotifications();
    }, [showNotifications]);


    useEffect(() => {
        setVisibleJobCount(2);
    }, [search, careerArea, selectedTypes, showSaved]);


    async function handleSubmitCv(job: Job) {
        try {
            const res = await fetch(
                `/api/applications?id=${job.id}&action=apply`,
                { method: "POST" }
            );

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error ?? "Something went wrong");
            }

            setJobType([
                ...(job.is_prehire_attachment ? ["Pre-hire Attachment"] : []),
                ...(job.is_permanent ? ["Permanent Position"] : []),
            ]);

            setSelectedJobId(job.id);
            setRecipients(data.recipients ?? []);
            setShowModal(true);

        } catch (e) {
            console.error(e);
        }
    }

    const isVerified = profile?.verification_status === VERIFIED;
    const firstName = profile?.preferred_name?.split(" ")[0] ?? "there";

    const q = search.trim().toLowerCase();
    const shown = jobs.filter((j) => {

        // Saved jobs
        if (showSaved && !savedId.has(j.id)) return false;

        // Search
        if (
            q &&
            ![
                j.title,
                j.company_name,
                ...(j.tech_skills ?? []),
                ...(j.soft_skills ?? []),
            ].some((s) => s.toLowerCase().includes(q))
        ) {
            return false;
        }

        // Position type
        if (selectedTypes.length > 0) {
            const matchesType =
                (selectedTypes.includes("prehire") && j.is_prehire_attachment) ||
                (selectedTypes.includes("permanent") && j.is_permanent);

            if (!matchesType) return false;
        }

        return true;
    });
    const selectedJob =
        shown.find((job) => job.id === selectedJobId) ?? shown[0] ?? null;



    async function handleSaveJob(jobId: number) {
        if (savingJob) return;

        setSavingJob(true);

        const isSaved = savedId.has(jobId);

        try {
            const res = await fetch(
                isSaved
                    ? `/api/savedJobs?id=${jobId}`
                    : "/api/savedJobs",
                {
                    method: isSaved ? "DELETE" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    ...(isSaved
                        ? {}
                        : { body: JSON.stringify({ postingId: jobId }) }),
                }
            );

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Unable to update saved job");
            }

            setSavedId((prev) => {
                const updated = new Set(prev);

                if (isSaved) {
                    updated.delete(jobId);
                } else {
                    updated.add(jobId);
                }

                return updated;
            });

        } catch (error) {
            console.error(error);
            alert("Unable to update saved job. Please try again.");
        } finally {
            setSavingJob(false);
        }
    }

    return (
        <div className="min-h-screen w-full bg-[#262261] text-white pb-12">
            {/* header section */}
            <header className="h-[64px]  bg-white border-b border-gray-200 flex items-center justify-between px-[clamp(1.5rem,5vw,4.5rem)]">

                {/* left side ish? let + center */}
                <div className="flex items-center gap-10">
                    <img
                        src="/images/Header Logos.png"
                        alt="header logos"
                        className="h-[65px] w-auto"
                    />
                    <nav className="hidden sm:flex items-center gap-6 text-sm">

                        <button
                            type="button"
                            onClick={() => setShowSaved(false)}
                            className={`py-5 border-b-2 transition-colors ${!showSaved
                                ? "text-[#262261] font-semibold border-[#262261]"
                                : "text-gray-500 border-transparent hover:text-[#262261]"
                                }`}
                        >
                            Find jobs
                        </button>

                        <button
                            type="button"
                            onClick={() => setShowSaved(true)}
                            className={`py-5 border-b-2 transition-colors ${showSaved
                                ? "text-[#262261] font-semibold border-[#262261]"
                                : "text-gray-500 border-transparent hover:text-[#262261]"
                                }`}
                        >
                            Saved jobs ({savedId.size})
                        </button>

                    </nav>
                </div>

                <div className="flex items-center gap-5">
                    <button
                        type="button"
                        onClick={() => setShowNotifications(true)}
                        className="text-gray-500 hover:text-[#262261] transition-colors"
                        aria-label="Notifications"
                    >
                        <BellDot size={14} />
                    </button>
                    <Link to="/Profile/Candidate" className="text-sm font-medium text-gray-700 hover:text-[#262261]">
                        hello, {firstName}!
                    </Link>
                    <button type="button" onClick={logout} className="text-[11px] underline text-gray-500">
                        Log out
                    </button>

                </div>
            </header>

            <main className="max-w-[1700px] mx-auto px-6 lg:px-10 py-6">
                <div className="mb-6">

                    <h1 className="text-2xl md:text-3xl font-semibold text-white">
                        Find your next maritime role
                    </h1>

                    <p className="text-sm text-indigo-50 mt-2">
                        Explore opportunities. Connect with employers. Move your career forward.
                    </p>

                </div>

                {/* serach / filters */}
                <div className="flex flex-col lg:flex-row gap-3 mb-8">

                    <div className="relative flex-1">

                        <svg
                            className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                        >
                            <circle cx="11" cy="11" r="7" />
                            <path d="M21 21l-4.3-4.3" />
                        </svg>

                        <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by job title, keyword or company..."
                            className="w-full h-11 bg-white border border-gray-200 rounded-lg pl-11 pr-4 text-sm text-gray-700 outline-none focus:border-[#262261] focus:ring-1 focus:ring-[#262261]"
                        />

                    </div>


                    {/* FILTER BUTTON */}
                    <div className="relative">

                        <button
                            type="button"
                            onClick={() => setShowFilters((prev) => !prev)}
                            className={`h-11 px-5 bg-white border rounded-lg text-sm flex items-center justify-center gap-2 transition-colors ${showFilters
                                ? "border-[#262261] text-[#262261]"
                                : "border-gray-200 text-gray-700 hover:bg-gray-50"
                                }`}
                        >
                            <SlidersHorizontal size={15} />
                            Filters

                            {(careerArea !== "all" || selectedTypes.length > 0) && (
                                <span className="bg-[#262261] text-white text-[10px] rounded-full h-5 w-5 flex items-center justify-center">
                                    {(careerArea !== "all" ? 1 : 0) + selectedTypes.length}
                                </span>
                            )}

                            <ChevronDown
                                size={14}
                                className={`transition-transform ${showFilters ? "rotate-180" : ""}`}
                            />
                        </button>

                        {showFilters && (
                            <div className="absolute right-0 top-full mt-2 w-72 bg-white border border-gray-200 rounded-xl shadow-xl p-4 z-30">

                                {/* CAREER AREA */}
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 mb-2">
                                        Career area
                                    </label>

                                    <select
                                        value={careerArea}
                                        onChange={(e) => setCareerArea(e.target.value)}
                                        className="w-full h-10 px-3 bg-white border border-gray-200 rounded-lg text-sm text-gray-700 outline-none focus:border-[#262261]"
                                    >
                                        <option value="all">All career areas</option>
                                        <option value="ship">Ship Management</option>
                                        <option value="operator">Shipping Operators</option>
                                        <option value="services">Marine Services</option>
                                        <option value="commercial">Commercial Management</option>
                                        <option value="societies">Classification Societies</option>
                                        <option value="insurance">Brokerage & Insurance</option>
                                        <option value="risk">HSSEQ & Risk Management</option>
                                        <option value="support">Technical & Engineering Support</option>
                                        <option value="training">Training and Development</option>
                                        <option value="corporate">Corporate Support Function</option>
                                    </select>
                                </div>

                                <div className="border-t border-gray-100 my-4" />

                                {/* POSITION TYPE */}
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 mb-3">
                                        Position type
                                    </label>

                                    <div className="space-y-3">

                                        {[
                                            { value: "prehire", label: "Pre-hire Attachment" },
                                            { value: "permanent", label: "Permanent Position" },
                                        ].map((type) => (
                                            <label
                                                key={type.value}
                                                className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={selectedTypes.includes(type.value)}
                                                    onChange={(e) => {
                                                        setSelectedTypes((prev) =>
                                                            e.target.checked
                                                                ? [...prev, type.value]
                                                                : prev.filter((v) => v !== type.value)
                                                        );
                                                    }}
                                                    className="accent-[#262261] h-4 w-4"
                                                />

                                                {type.label}
                                            </label>
                                        ))}

                                    </div>
                                </div>

                                <div className="border-t border-gray-100 mt-4 pt-3 flex justify-between">

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setCareerArea("all");
                                            setSelectedTypes([]);
                                        }}
                                        className="text-xs text-gray-500 hover:text-[#262261]"
                                    >
                                        Clear filters
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setShowFilters(false)}
                                        className="px-4 py-2 bg-[#262261] text-white text-xs rounded-lg"
                                    >
                                        Apply filters
                                    </button>

                                </div>

                            </div>
                        )}

                    </div>


                    <button
                        type="button"
                        className="h-11 px-6 bg-[#262261] hover:bg-[#39358A] text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors"
                    >

                        Search Jobs

                        <span>→</span>

                    </button>

                </div>

                {/* verification notice */}
                {loadState === "ready" && !isVerified && (
                    <div className="mt-6 max-w-[760px] rounded-xl bg-amber-100 text-amber-900 px-4 py-3 text-sm">
                        Your account is waiting for verification by an admin. You can browse positions, but you
                        can't submit a CV yet.
                    </div>
                )}

                {/*    jobs display */}
                <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-5 mt-6 items-stretch">


                    <section className="min-w-0 flex flex-col h-full">


                        <div className="flex items-center justify-between mb-3">

                            <h2 className="text-sm font-semibold text-white">
                                Available positions
                            </h2>



                        </div>


                        {/* JOB LISTINGS */}
                        <div className="flex flex-col">

                            {/* Scrollable job list */}
                            <div
                                className={`job-list-scroll flex flex-col gap-3 ${visibleJobCount > 2
                                        ? "max-h-[520px] overflow-y-auto pr-2"
                                        : ""
                                    }`}
                            >

                                {loadState === "loading" && (
                                    <p className="text-sm text-indigo-50">
                                        Loading positions...
                                    </p>
                                )}

                                {loadState === "error" && (
                                    <p className="text-sm text-red-300">
                                        Couldn't load positions. Please refresh the page.
                                    </p>
                                )}

                                {loadState === "ready" && shown.length === 0 && (
                                    <p className="text-sm text-white">
                                        {jobs.length === 0
                                            ? "No open positions right now."
                                            : "No positions match your search."}
                                    </p>
                                )}

                                {shown.slice(0, visibleJobCount).map((job) => {

                                    const selected = selectedJob?.id === job.id;
                                    const applied = appliedIds.has(job.id);

                                    return (
                                        <button
                                            key={job.id}
                                            type="button"
                                            onClick={() => setSelectedJobId(job.id)}
                                            className={`w-full shrink-0 text-left rounded-xl border p-3.5 transition-all ${selected
                                                ? "bg-[#F1EFFB] border-[#BDB1E4] shadow-sm"
                                                : "bg-white border-gray-200 hover:border-[#BDB1E4] hover:shadow-sm"
                                                }`}
                                        >

                                            <div className="flex items-start justify-between gap-2">
                                                <p className="text-xs text-gray-500">
                                                    {job.company_name}
                                                </p>
                                            </div>

                                            <h3 className="text-sm font-semibold text-gray-800 mt-2">
                                                {job.title}
                                            </h3>

                                            <p className="text-sm font-semibold text-[#262261] mt-2">
                                                {job.pay_range}
                                                <span className="text-xs text-gray-500 font-normal">
                                                    {" "} / month
                                                </span>
                                            </p>

                                            <p className="text-xs text-gray-500 mt-2">
                                                {job.avail_opening} opening
                                                {job.avail_opening === 1 ? "" : "s"}
                                            </p>

                                            <p className="text-xs text-gray-500 mt-1">
                                                Closes {formatDate(job.closing_date)}
                                            </p>

                                            <div className="flex items-center justify-between mt-4">
                                                {applied ? (
                                                    <span className="text-xs text-green-700 font-medium">
                                                        Applied
                                                    </span>
                                                ) : (
                                                    <span className="text-xs text-[#262261]">
                                                        View position
                                                    </span>
                                                )}

                                                <span className="text-xs text-gray-400">
                                                    →
                                                </span>
                                            </div>

                                        </button>
                                    );
                                })}

                            </div>

                            {/* LOAD MORE */}
                            {loadState === "ready" &&
                                visibleJobCount === 2 &&
                                shown.length > 2 && (
                                    <button
                                        type="button"
                                        onClick={() => setVisibleJobCount(5)}
                                        className="mt-3 w-full py-2.5 rounded-lg border border-indigo-300/40 bg-indigo-400/10 text-indigo-100 text-xs font-medium hover:bg-indigo-400/20 transition-colors"
                                    >
                                        Load more ↓
                                    </button>
                                )}

                            {visibleJobCount === 5 && shown.length > 5 && (
                                <p className="text-[10px] text-indigo-200 mt-2 text-center">
                                    Scroll to explore.
                                </p>
                            )}

                        </div>


                        {/* BEFORE YOU APPLY */}
                        <div className="sticky top-20 self-start w-full mt-5 z-10">
                            <div className="rounded-xl p-4 shadow-lg">

                                <h3 className="text-sm font-semibold text-indigo-50 mb-3">
                                    Before you apply
                                </h3>

                                <div className="space-y-3">
                                    {[
                                        "Check the role requirements",
                                        "Have your latest CV ready",
                                        "Note the application closing date",
                                    ].map((item) => (
                                        <div key={item} className="flex items-center gap-2">
                                            <span className="text-emerald-400 text-sm">✓</span>
                                            <span className="text-xs text-indigo-100">
                                                {item}
                                            </span>
                                        </div>
                                    ))}
                                </div>

                            </div>
                        </div>
                    </section>


                    {/* right info display */}
                    <section className="min-w-0">
                        {selectedJob ? (

                            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">

                                {/* JOB HEADER */}
                                <div className="p-5 lg:p-6">

                                    {/* STATUS AND DATE POSTED */}
                                    <div className="flex items-center justify-between gap-3 mb-5">

                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] font-semibold tracking-wide text-green-700 bg-green-50 px-3 py-1 rounded-full">
                                                JOB DETAILS
                                            </span>

                                            {selectedJob.is_prehire_attachment && (
                                                <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-3 py-1 rounded-full">
                                                    Pre-hire Attachment
                                                </span>
                                            )}

                                            {selectedJob.is_permanent && (
                                                <span className="text-[10px] font-semibold text-purple-700 bg-purple-50 px-3 py-1 rounded-full">
                                                    Permanent Position
                                                </span>
                                            )}
                                        </div>

                                        <span className="text-xs text-gray-400">
                                            Posted {formatDate(selectedJob.created_at)}
                                        </span>

                                    </div>


                                    {/* COMPANY LOGO AND JOB TITLE */}
                                    <div className="flex items-center gap-4">

                                        {selectedJob.logo_url ? (

                                            <img
                                                src={selectedJob.logo_url}
                                                alt={`${selectedJob.company_name} logo`}
                                                className="h-16 w-16 rounded-lg object-contain border border-gray-100 p-2 shrink-0"
                                            />

                                        ) : (

                                            <div className="h-24 w-24 rounded-lg bg-[#F1EFFB] flex items-center justify-center shrink-0">
                                                <span className="text-[#262261] font-bold text-lg">
                                                    {selectedJob.company_name.charAt(0).toUpperCase()}
                                                </span>
                                            </div>

                                        )}

                                        <div className="min-w-0">

                                            <h2 className="text-lg font-semibold text-gray-900">
                                                {selectedJob.title}
                                            </h2>

                                            <p className="text-sm text-gray-500 mt-1">
                                                {selectedJob.company_name}
                                            </p>

                                        </div>

                                    </div>


                                    {/* SALARY AND OPENINGS */}
                                    <div className="mt-5">

                                        <p className="text-xl font-bold text-[#262261] mt-1.5">
                                            {selectedJob.pay_range}
                                            <span className="text-xs text-gray-500 font-normal">
                                                {" "} / month
                                            </span>
                                        </p>

                                        <p className="text-xs text-gray-500 mt-1">
                                            {selectedJob.avail_opening} opening
                                            {selectedJob.avail_opening === 1 ? "" : "s"}
                                        </p>

                                    </div>


                                    {/* ACTION BUTTONS */}
                                    <div className="flex flex-wrap items-center gap-3 mt-5">

                                        {/* SUBMIT CV */}
                                        <button
                                            type="button"
                                            disabled={!isVerified || appliedIds.has(selectedJob.id)}
                                            onClick={() => handleSubmitCv(selectedJob)}
                                            title={
                                                appliedIds.has(selectedJob.id)
                                                    ? "You've already applied"
                                                    : !isVerified
                                                        ? "Your account must be verified first"
                                                        : undefined
                                            }
                                            className={`px-5 py-2.5 rounded-lg text-sm font-medium transition-colors ${appliedIds.has(selectedJob.id)
                                                ? "bg-green-700 text-white cursor-default"
                                                : isVerified
                                                    ? "bg-[#262261] hover:bg-[#39358A] text-white"
                                                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                                                }`}
                                        >
                                            {appliedIds.has(selectedJob.id)
                                                ? "Already Applied"
                                                : "Submit CV →"}
                                        </button>

                                        {/* SHOW APPLICATION STATUS */}
                                        {appliedIds.has(selectedJob.id) && (
                                            <span
                                                className={`px-3 py-2 rounded-full text-xs font-semibold ${applicationStatus.get(selectedJob.id) === "shortlisted"
                                                    ? "bg-blue-50 text-blue-700"
                                                    : applicationStatus.get(selectedJob.id) === "pending"
                                                        ? "bg-amber-50 text-amber-700"
                                                        : applicationStatus.get(selectedJob.id) === "rejected"
                                                            ? "bg-red-50 text-red-700"
                                                            : applicationStatus.get(selectedJob.id) === "hired"
                                                                ? "bg-green-50 text-green-700"
                                                                : "bg-gray-100 text-gray-600"
                                                    }`}
                                            >
                                                {applicationStatus.get(selectedJob.id) ?? "Pending"}
                                            </span>
                                        )}

                                        {/* SAVE JOB - WILL IMPLEMENT IN SECTION 5 */}
                                        <button
                                            type="button"
                                            disabled={savingJob}
                                            onClick={() => handleSaveJob(selectedJob.id)}
                                            className={`px-5 py-2.5 rounded-lg border text-sm font-medium transition-colors ${savedId.has(selectedJob.id)
                                                ? "bg-purple-50 border-purple-300 text-[#262261]"
                                                : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"
                                                }`}
                                        >
                                            {savedId.has(selectedJob.id)
                                                ? "♥ Saved"
                                                : "♡ Save job"}
                                        </button>

                                    </div>


                                    {/* CLOSING DATE */}
                                    <div className="flex items-center gap-2 mt-5 text-xs text-gray-500">

                                        <svg
                                            className="h-4 w-4"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.7"
                                        >
                                            <circle cx="12" cy="12" r="9" />
                                            <path d="M12 7v5l3 2" />
                                        </svg>

                                        Closes {formatDate(selectedJob.closing_date)}

                                    </div>

                                </div>


                                <div className="border-t border-gray-100" />


                                {/* JOB DESCRIPTION */}
                                <div className="p-6 space-y-6">

                                    {/* OVERVIEW */}
                                    <div>

                                        <h3 className="text-sm font-semibold text-gray-900 mb-3">
                                            Overview
                                        </h3>

                                        <div
                                            className="text-sm text-gray-600 leading-relaxed
    [&_a]:text-blue-700 [&_a]:underline [&_a]:break-all
    [&_p]:mb-2"
                                            dangerouslySetInnerHTML={{
                                                __html: DOMPurify.sanitize(
                                                    selectedJob.description || "No job description provided."
                                                ),
                                            }}
                                        />

                                    </div>


                                    {/* TECHNICAL SKILLS */}
                                    {(selectedJob.tech_skills ?? []).length > 0 && (

                                        <div>

                                            <h3 className="text-sm font-semibold text-gray-900 mb-3">
                                                Technical Skills
                                            </h3>

                                            <ul className="space-y-2">

                                                {selectedJob.tech_skills?.map((skill, index) => (

                                                    <li
                                                        key={`tech-${index}`}
                                                        className="flex items-start gap-2 text-sm text-gray-600"
                                                    >
                                                        <span className="text-[#262261]">•</span>
                                                        {skill}
                                                    </li>

                                                ))}

                                            </ul>

                                        </div>

                                    )}


                                    {/* SOFT SKILLS */}
                                    {(selectedJob.soft_skills ?? []).length > 0 && (

                                        <div>

                                            <h3 className="text-sm font-semibold text-gray-900 mb-3">
                                                Soft Skills
                                            </h3>

                                            <ul className="space-y-2">

                                                {selectedJob.soft_skills?.map((skill, index) => (

                                                    <li
                                                        key={`soft-${index}`}
                                                        className="flex items-start gap-2 text-sm text-gray-600"
                                                    >
                                                        <span className="text-[#262261]">•</span>
                                                        {skill}
                                                    </li>

                                                ))}

                                            </ul>

                                        </div>

                                    )}

                                </div>

                            </div>

                        ) : (

                            <div className="bg-white border border-gray-200 rounded-xl p-10 text-center">

                                <h3 className="text-gray-800 font-semibold">
                                    No position selected
                                </h3>

                                <p className="text-sm text-gray-500 mt-2">
                                    Select a job from the available positions to view its details.
                                </p>

                            </div>

                        )}


                        {/* APPLICATION MODAL */}
                        {showModal && selectedJobId !== null && (

                            <PopUpModal
                                jobId={selectedJobId}
                                jobType={jobType}
                                recipients={recipients}
                                onClose={() => setShowModal(false)}
                                onSubmitted={() => {
                                    setAppliedIds((prev) => new Set(prev).add(selectedJobId));
                                }}
                            />

                        )}

                    </section>
                    {showNotifications && (
                        <NotificationsModal
                            notifications={notifications}
                            onClose={() => setShowNotifications(false)}
                            onRead={handleReadNotification}
                            role={role}
                        />
                    )}
                    {/* {showBestMatch && (
                        <BestMatchPopUp
                            pastJob={pastJobRole}
                            onClose={() => {
                                setShowBestMatch(false);
                            }}
                        />
                    )} */}
                </div>

            </main>
        </div>
    );
}