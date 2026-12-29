import { useCallback, useEffect, useState } from "react";
import { SquarePen, Bell, BellDot } from  "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import PostJobModal from "./PostJobModal";
import DOMPurify from "dompurify";
import ViewApplicantsModal from "./ViewApplicantsModal";
import NotificationsModal, {type Notification} from "../shared/NotificationsModal";

const role = "member";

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
    const [viewFullJob, setViewFullJob] = useState<Posting | null>(null);
    const [editingJob, setEditingJob] = useState<Posting | null>(null);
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

////////////////////////////////////////////////////////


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

        setNotifications((prev) => prev.map((notification) => notification.id === id ? {...notification, is_read: true} : notification));
    
    } catch(error) {
        console.error(error);
    }
}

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
        if (!showNotifications) return;
    
        async function loadNotifications() {
            const data = await fetchNotifications();
            setNotifications(data);
        }
    
        loadNotifications();
    }, [showNotifications]);



    
    return (
        <div className="min-h-screen w-full bg-[#262261] text-white pb-12">
            {/* header section */}
            <header className="h-[64px] bg-white border-b border-gray-200 flex items-center justify-between px-[clamp(1.5rem,5vw,4.5rem)]">
                <div className="flex items-center gap-10">
                <img
                    src="/images/Header Logos.png"
                    alt="header logos"
                    className="h-[65px] w-auto"
                />
                    <nav className="hidden sm:flex items-center gap-6 text-sm">
                        <p className="text-[#262261] font-semibold">
                            Company Dashboard
                        </p>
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
            {viewingPosting ? (
    // VIEW APPLICANTS
    <div className="mt-6 w-full min-w-0">
        <ViewApplicantsModal
            postingId={viewingPosting.id}
            title={viewingPosting.title}
            onBack={() => setViewingPosting(null)}
        />
    </div>

) : viewFullJob ? (
    // VIEW FULL JOB DETAILS
    <div className="mt-6 w-full max-w-5xl mx-auto">

        <button
            type="button"
            onClick={() => setViewFullJob(null)}
            className="text-sm text-white hover:text-indigo-200 mb-5"
        >
            ← Back to job postings
        </button>

        <div className="bg-white rounded-xl overflow-hidden text-gray-800">

            {/* HEADER */}
            <div className="p-6 md:p-8 border-b border-gray-200">
                <div className="flex justify-between items-start gap-4">

                    <div>
                        <h2 className="text-2xl font-bold text-[#262261]">
                            {viewFullJob.title}
                        </h2>

                        <p className="text-sm text-gray-500 mt-2">
                            Posted {formatDate(viewFullJob.created_at)}
                            <span className="mx-2">•</span>
                            Closes {formatDate(viewFullJob.closing_date)}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            setEditingJob(viewFullJob);
                            setShowPostModal(true);
                        }}
                        className="text-[#262261] hover:text-[#5148A5]"
                        title="Edit posting"
                    >
                        <SquarePen size={20} />
                    </button>

                </div>
            </div>

            {/* JOB INFORMATION */}
            <div className="p-6 md:p-8 space-y-7">

                <div>
                    <h3 className="font-semibold text-gray-900 mb-2">
                        Salary
                    </h3>
                    <p className="text-[#262261] font-semibold">
                        {viewFullJob.pay_range} / month
                    </p>
                </div>

                <div>
                    <h3 className="font-semibold text-gray-900 mb-2">
                        Available openings
                    </h3>
                    <p className="text-sm text-gray-600">
                        {viewFullJob.avail_opening}
                    </p>
                </div>

                <div>
                    <h3 className="font-semibold text-gray-900 mb-3">
                        Job Description
                    </h3>

                    <div
                        className="text-sm text-gray-600 leading-relaxed
                        [&_a]:text-blue-700 [&_a]:underline [&_a]:break-all
                        [&_p]:mb-2"
                        dangerouslySetInnerHTML={{
                            __html: DOMPurify.sanitize(
                                viewFullJob.description || ""
                            )
                        }}
                    />
                </div>

                <div>
                    <h3 className="font-semibold text-gray-900 mb-3">
                        Technical Skills
                    </h3>

                    <div className="flex flex-wrap gap-2">
                        {(viewFullJob.tech_skills || []).map((skill, index) => (
                            <span
                                key={`${skill}-${index}`}
                                className="text-xs text-[#262261] bg-[#F1EFFB] border border-[#BDB1E4] rounded-full px-3 py-1"
                            >
                                {skill}
                            </span>
                        ))}
                    </div>
                </div>

                <div>
                    <h3 className="font-semibold text-gray-900 mb-3">
                        Soft Skills
                    </h3>

                    <div className="flex flex-wrap gap-2">
                        {(viewFullJob.soft_skills || []).map((skill, index) => (
                            <span
                                key={`${skill}-${index}`}
                                className="text-xs text-[#262261] bg-[#F1EFFB] border border-[#BDB1E4] rounded-full px-3 py-1"
                            >
                                {skill}
                            </span>
                        ))}
                    </div>
                </div>

            </div>

            {/* FOOTER */}
            <div className="border-t border-gray-200 p-6 flex justify-end">
                <button
                    type="button"
                    onClick={() => {
                        setViewFullJob(null);
                        setViewingPosting(viewFullJob);
                    }}
                    className="px-5 py-2.5 bg-[#262261] hover:bg-[#39358A] text-white rounded-lg text-sm font-medium"
                >
                    View applicants →
                </button>
            </div>

        </div>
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
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">

            {/* CLICKABLE JOB DETAILS */}
            <button
                type="button"
                onClick={() => setViewFullJob(p)}
                className="flex-1 min-w-0 text-left group"
            >
                <h3 className="text-base font-semibold text-gray-900 group-hover:text-[#5148A5] transition-colors">
                    {p.title}
                </h3>

                <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2 text-xs text-gray-500">
                    <span>
                        Closing date: {formatDate(p.closing_date)}
                    </span>

                    <span>
                        Date posted: {formatDate(p.created_at)}
                    </span>
                </div>
            </button>

            {/* ACTIONS */}
            <div className="flex items-center gap-3 shrink-0">

                <button
                    type="button"
                    onClick={() => {
                        setEditingJob(p);
                        setShowPostModal(true);
                    }}
                    className="p-2 text-[#262261] hover:bg-indigo-50 rounded-lg"
                    title="Edit posting"
                >
                    <SquarePen size={18} />
                </button>

                <button
                    type="button"
                    onClick={() => setViewingPosting(p)}
                    className="px-4 py-2.5 bg-[#262261] hover:bg-[#39358A] text-white rounded-lg text-sm font-medium"
                >
                    Applicants →
                </button>

            </div>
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
                    onRead={handleReadNotification}
                    role={role}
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