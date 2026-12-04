import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import PopUpModal from "./PopUpModal";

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

    const [showModal, setShowModal] = useState(false);
    const [recipients, setRecipients] = useState<string[]>([]);

    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                const [jobsRes, meRes, appsRes] = await Promise.all([
                    fetch("/api/jobPostings"),
                    fetch("/api/candidates"),
                    fetch("/api/applications"),

                ]);

                // session expired: clearing the role makes the route guard send them to login
                if (meRes.status === 401) {
                    setRole(null);
                    return;
                }
                if (!jobsRes.ok) throw new Error("jobs request failed");

                const jobsData: Job[] = await jobsRes.json();
                const meData: Profile | null = meRes.ok ? await meRes.json() : null;
                const appsData: { posting_id: number }[] = appsRes.ok ? await appsRes.json() : [];

                if (!cancelled) {
                    setJobs(jobsData);
                    setProfile(meData);
                    setAppliedIds(new Set(appsData.map((a) => a.posting_id)));
                    setLoadState("ready");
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


    async function handleSubmitCv(job: Job) {

        try {
            const res = await fetch(`/api/applications?id=${job.id}&action=apply`, {
                method: "POST",
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error ?? "Something went Wrong")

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
    const shown = jobs.filter(
        (j) =>
            !q ||
            [j.title, j.company_name, ...(j.tech_skills ?? []), ...(j.soft_skills ?? [])].some((s) =>
                s.toLowerCase().includes(q)
            )
    );

    return (
        <div className="min-h-screen w-full bg-[#262261] text-white pb-12">
            {/* header section */}
            <header className="h-[64px]  bg-indigo-50 border-b border-gray-200 flex items-center justify-between px-[clamp(1.5rem,5vw,4.5rem)]">

                {/* left side ish? let + center */}
                <div className="flex items-center gap-10">
                    <img
                        src="/images/SSA-logo.png"
                        alt="Singapore Shipping Association"
                        className="h-[48px] w-auto object-contain"
                    />

                    <nav classname="hidden sm:flex item-center gap-6 text-sm">
                        <span className="text-[#262261] font-semibold">
                            Find jobs
                        </span>

                        <span className="text-gray-500 hover:text-[#262261] cursor-pointer">
                            Saved jobs
                        </span>

                    </nav>
                </div>

                {/* right + center right */}

                <div className="flex items-center gap-5">
                    <button
                        type="button"
                        className="text-gray-500 hover:text-[#262261]"
                        aria-label="Notifications"
                    >
                        <svg
                            className="h-5 w-5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                        >
                            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                            <path d="M10 21h4" />
                        </svg>
                    </button>
                    <Link to="/Profile/Candidate" className="text-xs font-semibold hover:underline">
                        hello, {firstName}!
                    </Link>
                    <button type="button" onClick={logout} className="text-[11px] underline text-gray-500">
                        Log out
                    </button>

                </div>
            </header>

            <main className="px-[clamp(1.5rem,5vw,4.5rem)] mt-4">
                <h1 className="text-[clamp(22px,2.4vw,32px)] font-medium">Find Your Next Maritime Role</h1>
                <p>Explore new opportunities. Connect with employers, Move your career forward</p>

                {/* search + filter */}
                <div className="flex items-center gap-4 mt-4 max-w-[760px]">
                    <div className="relative flex-1">
                        <svg
                            className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500"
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
                            placeholder="Search"
                            className="w-full rounded-full bg-gray-200 text-gray-700 pl-10 pr-4 py-2 outline-none"
                        />
                    </div>
                    <button type="button" aria-label="Filter" className="text-white">
                        {/* TODO: decide what to filter by */}
                        <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M3 4h18l-7 8v6l-4 2v-8L3 4z" />
                        </svg>
                    </button>
                </div>

                {/* verification notice */}
                {loadState === "ready" && !isVerified && (
                    <div className="mt-6 max-w-[760px] rounded-xl bg-amber-100 text-amber-900 px-4 py-3 text-sm">
                        Your account is waiting for verification by an admin. You can browse positions, but you
                        can't submit a CV yet.
                    </div>
                )}

                {/* job list */}
                <div className="mt-6">
                    {loadState === "loading" && <p className="text-white/60">Loading positions...</p>}
                    {loadState === "error" && (
                        <p className="text-white/60">Couldn't load positions. Please refresh the page.</p>
                    )}
                    {loadState === "ready" && shown.length === 0 && (
                        <p className="text-white/60">
                            {jobs.length === 0 ? "No open positions right now." : "No positions match your search."}
                        </p>
                    )}


                    <ul className="flex flex-col gap-6">
                        {shown.map((job) => {
                            const skills = [
                                ...(job.tech_skills ?? []),
                                ...(job.soft_skills ?? []),
                            ];
                            const applied = appliedIds.has(job.id);
                            return (
                                <li
                                    key={job.id}
                                    className="flex flex-col md:flex-row md:items-center gap-4"
                                >
                                    <article className="flex-1 bg-white/20 backdrop-blur-sm border border-white/10 rounded-2xl px-5 py-5 flex flex-col gap-4">

                                        {/* TOP ROW: COMPANY NAME + PAY RANGE */}
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div className="flex items-center gap-3 min-w-0">
                                                {job.logo_url ? (
                                                    <img
                                                        src={job.logo_url}
                                                        alt={job.title}
                                                        className="h-16 w-16 rounded-md object-contain p-1 shrink-0"
                                                    />
                                                ) : (
                                                    <div className="h-10 w-10 rounded-md bg-white/15 shrink-0" />
                                                )}


                                                <h2 className="text-lg font-semibold text-white">
                                                    {job.title}
                                                </h2>
                                            </div>

                                            <p className="text-sm font-semibold text-white shrink-0">
                                                {job.pay_range}
                                            </p>
                                        </div>

                                        {/* JOB TITLE + OPENINGS + CLOSING DATE */}
                                        <div>
                                            <p className="text-sm font-semibold text-white">
                                                {job.company_name}
                                            </p>
                                            <p className="text-xs text-white/70 mt-1">
                                                {job.avail_opening} opening
                                                {job.avail_opening === 1 ? "" : "s"}
                                                <span className="mx-2">•</span>
                                                Closes {formatDate(job.closing_date)}
                                            </p>
                                        </div>

                                        {/* DESCRIPTION */}
                                        <p className="text-sm text-white/85 leading-relaxed whitespace-pre-line">
                                            {job.description}
                                        </p>

                                        {/* SKILLS */}
                                        {skills.length > 0 && (
                                            <div className="flex flex-wrap gap-2">
                                                {skills.map((skill, index) => (
                                                    <span
                                                        key={`${skill}-${index}`}
                                                        className="text-xs text-white/90 bg-white/15 border border-white/10 rounded-full px-3 py-1"
                                                    >
                                                        {skill}
                                                    </span>
                                                ))}
                                            </div>
                                        )}

                                        {/* DATE POSTED */}
                                        <div className="flex justify-end mt-1">
                                            <p className="text-[11px] text-white/50">
                                                Posted {formatDate(job.created_at)}
                                            </p>
                                        </div>
                                    </article>

                                    {/* SUBMIT CV BUTTON */}
                                    <button
                                        type="button"
                                        disabled={!isVerified || applied}
                                        onClick={() => handleSubmitCv(job)}
                                        title={applied ? "You've already applied" : isVerified ? undefined : "Your account must be verified first"}
                                        className={`md:w-[170px] rounded-2xl py-4 text-lg font-medium transition-colors ${applied
                                            ? "bg-green-700/60 text-white/80 cursor-default"
                                            : isVerified
                                                ? "bg-[#0e7490] hover:bg-[#0891b2] text-white"
                                                : "bg-[#0f4f5f] text-white/40 cursor-not-allowed"
                                            }`}
                                    >
                                        {applied ? "Applied" : "Submit CV"}
                                    </button>
                                    {showModal && selectedJobId !== null && (
                                        <PopUpModal
                                            jobId={selectedJobId}
                                            recipients={recipients}
                                            onClose={() => setShowModal(false)}
                                            onSubmitted={() =>
                                                setAppliedIds((prev) => new Set(prev).add(selectedJobId))
                                            }
                                        />
                                    )}
                                </li>
                            );
                        })}
                    </ul>

                </div>
            </main>
        </div>
    );
}