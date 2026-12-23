
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Megaphone, Pin, X, CheckCheck } from "lucide-react";

type Notification = {
    id: number;
    user_id: number | null;
    user_role: string;
    company_id: number | null;
    title: string;
    message: string | null;
    created_at: string;
    is_read: boolean;
};

type LatestAnnouncements = {
    id: string;
    title: string;
    date: string;
    html: string;
    receiver: string;
    is_read: boolean;
}

type Props = {
    notifications: Notification[];
    onClose: () => void;
    onRead: (id: number) => void;
    role: "candidate" | "member";
};

function timeAgo(dateString: string): string {
    const seconds = Math.floor(
        (Date.now() - new Date(dateString).getTime()) / 1000
    );

    if (seconds < 60) return "Just now";

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;

    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;

    return new Date(dateString).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

export default function NotificationsModal({ notifications, onClose, onRead, role}: Props) {
    const navigate = useNavigate();

    const [latestAnnouncement, setLatestAnnouncement] = useState<LatestAnnouncements  | null>(null);
    const [announcementLoading, setAnnouncementLoading] = useState(true);
    const unreadCount = notifications.filter((n) => !n.is_read).length;


    useEffect(() => {
        let cancelled = false;
    
        const loadLatestAnnouncement = async () => {
            try {
                const res = await fetch("/api/announcements?latest=true");
    
                if (!res.ok) {
                    throw new Error("Failed to load latest announcement");
                }
    
                const data = await res.json();
    
                if (!cancelled) {
                    setLatestAnnouncement(data);
                }
    
            } catch (error) {
                if (!cancelled) {
                    console.error(error);
                }
            } finally {
                if (!cancelled) {
                    setAnnouncementLoading(false);
                }
            }
        };
    
        loadLatestAnnouncement();
    
        return () => {
            cancelled = true;
        };
    }, []);


    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };

        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [onClose]);


    const handleViewLatest = () => {
        if (!latestAnnouncement) return;
    
        onClose();
    
        const basePath =
            role === "candidate"
                ? "/Candidates/Announcements"
                : "/Members/Announcements";
    
        navigate(`${basePath}/${latestAnnouncement.id}`);
    };
    
    const handleViewPastIssues = () => {
        onClose();
    
        navigate(
            role === "candidate"
                ? "/Candidates/Announcements"
                : "/Members/Announcements"
        );
    };

    return (
        <div
            className="fixed inset-0 z-50 bg-black/30"
            onClick={onClose}
        >
            <aside
                role="dialog"
                aria-modal="true"
                aria-label="Notifications"
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-0 flex h-full w-full max-w-[420px] flex-col bg-white shadow-2xl"
            >
                {/* Header */}
                <header className="border-b border-gray-100 px-6 pb-5 pt-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-xl font-bold tracking-tight text-gray-900">
                                Activity
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                                Your latest updates and notifications
                            </p>
                        </div>

                        <button
                            onClick={onClose}
                            aria-label="Close notifications"
                            className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <div className="mt-5 flex items-center justify-between">
                        <span className="text-sm font-semibold text-gray-700">
                            All activity
                        </span>

                        {unreadCount > 0 && (
                            <span className="flex items-center gap-1.5 text-xs font-medium text-[#262261]">
                                <span className="h-2 w-2 rounded-full bg-[#262261]" />
                                {unreadCount} unread
                            </span>
                        )}
                    </div>
                </header>

                {/* Notification list */}
                <div className="flex-1 overflow-y-auto px-6 py-5">

                    {/* Pinned announcements */}
              <section className="mb-8">
    <div className="mb-3 flex items-center gap-2">
        <Pin size={14} className="text-[#262261]" />
        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">
            Announcements
        </h3>
    </div>

    <div className="rounded-lg border border-gray-200 p-4">
        {announcementLoading ? (
            <p className="text-sm text-gray-400">
                Loading latest issue...
            </p>
        ) : latestAnnouncement && !latestAnnouncement.is_read ? (
            <button
                onClick={handleViewLatest}
                className="w-full text-left"
            >
                <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F1F0F9] text-[#262261]">
                        <Megaphone size={18} />
                    </div>

                    <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-semibold text-gray-900">
                            {latestAnnouncement.title}
                        </h4>

                        <p className="mt-1 text-xs text-gray-500">
                            {new Date(latestAnnouncement.date).toLocaleDateString()}
                        </p>

                        <span className="mt-3 inline-flex items-center rounded-md bg-[#F1F0F9] px-2 py-1 text-[11px] font-semibold text-[#262261]">
                            New issue available
                        </span>
                    </div>
                </div>
            </button>
        ) : (
            <div>
                <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500">
                        <CheckCheck size={18} />
                    </div>

                    <div>
                        <h4 className="text-sm font-semibold text-gray-900">
                            You're all caught up!
                        </h4>

                        <p className="mt-1 text-sm text-gray-500">
                            {latestAnnouncement
                                ? "You've read the latest announcement."
                                : "There are no published announcements yet."}
                        </p>

                        <button
                            onClick={handleViewPastIssues}
                            className="mt-3 text-xs font-semibold text-[#262261] hover:underline"
                        >
                            Read past announcements →
                        </button>
                    </div>
                </div>
            </div>
        )}
    </div>
</section>
                    {/* Recent notifications */}
                    <section>
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                                Recent activity
                            </h3>

                            <span className="text-xs text-gray-400">
                                {notifications.length} updates
                            </span>
                        </div>

                        {notifications.length === 0 ? (
                            <div className="flex flex-col items-center py-14 text-center">
                                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-50">
                                    <Bell size={24} className="text-gray-400" />
                                </div>

                                <p className="text-sm font-semibold text-gray-800">
                                    You're all caught up!
                                </p>

                                <p className="mt-1 max-w-[220px] text-sm leading-relaxed text-gray-400">
                                    We'll let you know when there's something new.
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-gray-100">
                                {notifications.map((notification) => (
                                    <button
                                        key={notification.id}
                                        onClick={() => onRead(notification.id)}
                                        className="flex w-full gap-3 py-4 text-left transition hover:bg-gray-50"
                                    >
                                        {/* Icon */}
                                        <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                                            notification.is_read
                                                ? "bg-gray-100 text-gray-400"
                                                : "bg-[#F1F0F9] text-[#262261]"
                                        }`}>
                                            <Bell size={16} />
                                        </div>

                                        {/* Content */}
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex min-w-0 items-center gap-2">
                                                    <h4 className={`truncate text-sm text-gray-900 ${
                                                        notification.is_read
                                                            ? "font-medium"
                                                            : "font-bold"
                                                    }`}>
                                                        {notification.title}
                                                    </h4>

                                                    {!notification.is_read && (
                                                        <span className="h-2 w-2 shrink-0 rounded-full bg-[#262261]" />
                                                    )}
                                                </div>
                                            </div>

                                            {notification.message && (
                                                <p className="mt-1 text-sm leading-relaxed text-gray-500">
                                                    {notification.message}
                                                </p>
                                            )}

                                            <time
                                                dateTime={notification.created_at}
                                                title={new Date(
                                                    notification.created_at
                                                ).toLocaleString()}
                                                className="mt-2 block text-xs text-gray-400"
                                            >
                                                {timeAgo(notification.created_at)}
                                            </time>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            </aside>
        </div>
    );
}
