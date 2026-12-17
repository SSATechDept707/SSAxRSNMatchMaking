import { useCallback, useEffect, useState } from "react";
import { SquarePen, Bell, BellDot } from  "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import PostJobModal from "./PostJobModal";
import DOMPurify from "dompurify";
import ViewApplicantsModal from "./ViewApplicantsModal";
import NotificationsModal from "../shared/NotificationsModal";



type Posting = {
    id: number;
    title: string;
    description: string;
    pay_range: string;
    avail_opening: number;
    closing_date: string;
    posting_status: string;
    tech_skills?: string[];
    soft_skills?: string[];
    created_at: string;
};

// dd/mm/yyyy in Singapore time
const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Singapore" });

export default function Homepage() {
    const { setRole, logout } = useAuth();
    const [postings, setPostings] = useState<Posting[]>([]);
    const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
    const [viewingPosting, setViewingPosting] = useState<Posting | null>(null);
    const [showPostModal, setShowPostModal] = useState(false);
    const [editingJob, setEditingJob] = useState<Posting | null>(null);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [showNotifications, setShowNotifications] = useState(false);

    const loadPostings = useCallback(async () => {
        try {
            const res = await fetch(`/api/jobPostings?mine=true`);

            // session expired: clearing the role makes the route guard send them to login
            if (res.status === 401) {
                // setRole(null);
                setLoadState("error"); // don't leave the page stuck on "Loading..."
                return;
            }
            if (!res.ok) throw new Error("request failed");
            setPostings(await res.json());
            setLoadState("ready");
        } catch {
            setLoadState("error");
        }
    }, [setRole]);


    useEffect(() => {
        loadPostings();
    }, [loadPostings]);



    async function fetchNotifications() {

        try {
            const res = await fetch(`/api/notifications`);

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
        async function loadNotifications() {
            const data = await fetchNotifications();
            setNotifications(data);
        }

        loadNotifications();
    }, []);


    return (
        <div className="min-h-screen w-full bg-[#262261] text-white pb-12">
            {/* header section */}
            <header className="h-[64px] bg-white border-b border-gray-200 flex items-center justify-between px-[clamp(1.5rem,5vw,4.5rem)]">
                <div className="flex items-center gap-10">
                <img
                    src="/images/SSA-logo.png"
                    alt="Singapore Shipping Association"
                    className="w-[150px] h-[55px] object-contain"
                />
                <img
                    src="/images/MPA (logo).png"
                    alt="MPA"
                    className="w-[150px] h-[55px] object-contain"
                />
                <img
                    src="/images/SMOU logo.png"
                    alt="SMOU"
                    className="w-[150px] h-[55px] object-contain"
                />
                <img
                    src="/images/RSN logo.png"
                    alt="RSN"
                    className="w-[150px] h-[55px] object-contain"
                />

                    <nav className="hidden sm:flex items-center gap-6 text-sm">
                        <button
                            type="button"
                            onClick={() => {
                                setEditingJob(null);
                                setShowPostModal(true);
                            }}
                            className="text-[#262261] font-semibold"
                        >
                            Jobs posted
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
                    <Link
                        to="/Profile/Member"
                        className="text-sm font-medium text-gray-700 hover:text-[#262261]"
                    >
                        hello there!
                    </Link>
                    <button type="button" onClick={logout} className="text-[11px] underline text-gray-500">
                        Log out
                    </button>
                </div>
            </header>

            <main className="w-full min-w-0 px-[clamp(1rem,3vw,4.5rem)] mt-4">
                <h1 className="text-2xl md:text-3xl font-semibold text-white">Company Dashboard</h1>
                {viewingPosting ? (
    <div className="mt-6 w-full min-w-0">
        <ViewApplicantsModal
            postingId={viewingPosting.id}
            title={viewingPosting.title}
            onBack={() => setViewingPosting(null)}
        />
    </div>
) : (
                    <>
                        {/* page title + add button */}
                        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
                            <div>
                                <h4 className="text-lg md:text-3xl font-semibold text-white">
                                    Manage your job postings
                                </h4>
                                <p className="text-sm text-indigo-50 mt-2">
                                    Post roles, track openings and review applicants in one place.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    setEditingJob(null);
                                    setShowPostModal(true);
                                }}
                                className="h-11 px-6 bg-white hover:bg-indigo-50 text-[#262261] rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors shrink-0"
                            >
                                + Add posting
                            </button>
                        </div>

                        {/* section heading */}
                        <div className="flex items-center justify-between mb-3">
                            <h2 className="text-sm font-semibold text-white">Jobs posted</h2>
                            {loadState === "ready" && (
                                <span className="text-xs text-indigo-50">
                                    {postings.length} posting{postings.length === 1 ? "" : "s"}
                                </span>
                            )}
                        </div>

                        {/* states */}
                        {loadState === "loading" && (
                            <p className="text-sm text-indigo-50">Loading postings...</p>
                        )}
                        {loadState === "error" && (
                            <p className="text-sm text-red-300">
                                Couldn't load your postings. Please refresh the page.
                            </p>
                        )}
                        {loadState === "ready" && postings.length === 0 && (
                            <div className="bg-white border border-gray-200 rounded-xl p-10 text-center">
                                <h3 className="text-gray-800 font-semibold">No postings yet</h3>
                                <p className="text-sm text-gray-500 mt-2">
                                    Upload new jobs here using the "Add posting" button.
                                </p>
                            </div>
                        )}

                        {/* postings list */}
                        {loadState === "ready" && postings.length > 0 && (
                            <ul className="flex flex-col gap-4 w-full">
                                {postings.map((p) => (
                                    <li
                                        key={p.id}
                                        className="bg-white border border-gray-200 rounded-xl overflow-hidden"
                                    >
                                        <div className="p-6 flex flex-col gap-4">
                                            {/* TOP ROW: TITLE + PAY RANGE */}
                                            <div className="flex flex-wrap items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <h2 className="text-xl font-semibold text-gray-900">
                                                        {p.title}
                                                    </h2>
                                                    <p className="text-xs text-gray-500 mt-1">
                                                        {p.avail_opening} opening{p.avail_opening === 1 ? "" : "s"}
                                                        <span className="mx-2">•</span>
                                                        Closes {formatDate(p.closing_date)}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-xl font-bold text-[#262261] shrink-0">
                                                        {p.pay_range}
                                                        <span className="text-xs text-gray-500 font-normal">
                                                            {" "}/ month
                                                        </span>
                                                    </p>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setEditingJob(p);
                                                            setShowPostModal(true);
                                                        }}
                                                        className="text-[#262261] hover:text-[#5148A5]"
                                                    >
                                                        <SquarePen size={18} />
                                                    </button>
                                                </div>
                                            </div>

                                            {/* DESCRIPTION */}
                                            <div
                                                className="text-sm text-gray-600 leading-relaxed
                                                [&_a]:text-blue-700 [&_a]:underline [&_a]:break-all
                                                [&_p]:mb-2"
                                                dangerouslySetInnerHTML={{
                                                    __html: DOMPurify.sanitize(p.description || ""),
                                                }}
                                            />

                                            {/* SKILLS */}
                                            <div className="flex flex-wrap gap-2">
                                                {[...(p.tech_skills || []), ...(p.soft_skills || [])].map(
                                                    (skill, index) => (
                                                        <span
                                                            key={`${skill}-${index}`}
                                                            className="text-xs text-[#262261] bg-[#F1EFFB] border border-[#BDB1E4] rounded-full px-3 py-1"
                                                        >
                                                            {skill}
                                                        </span>
                                                    )
                                                )}
                                            </div>
                                        </div>

                                        <div className="border-t border-gray-100" />

                                        {/* FOOTER: DATE POSTED + ACTION */}
                                        <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                                            <p className="text-xs text-gray-400">
                                                Posted {formatDate(p.created_at)}
                                            </p>

                                            <button
                                                type="button"
                                                onClick={() => setViewingPosting(p)}
                                                className="px-5 py-2.5 bg-[#262261] hover:bg-[#39358A] text-white rounded-lg text-sm font-medium transition-colors"
                                            >
                                                View applicants →
                                            </button>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </>
                )}
            </main>
            {showNotifications && (
                <NotificationsModal
                    notifications={notifications}
                    onClose={() => setShowNotifications(false)}
                    onRead={(id) => {
                        // We'll implement marking notifications as read next.
                        console.log("Read notification:", id);
                    }}
                />
            )}
            {/* Popups */}
            {showPostModal && (
                <PostJobModal
                    job={editingJob}
                    onClose={() => setShowPostModal(false)}
                    onPosted={loadPostings}
                />
            )}
        </div>
    );
}