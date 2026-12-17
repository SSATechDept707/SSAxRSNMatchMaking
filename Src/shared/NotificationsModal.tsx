import { useEffect } from "react";
import { Bell, Megaphone, Pin, X } from "lucide-react";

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

type Props = {
    notifications: Notification[];
    onClose: () => void;
    onRead: (id: number) => void;
};

function timeAgo(dateString: string): string {
    const seconds = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);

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

export default function NotificationsModal({
    notifications,
    onClose,
    onRead,
}: Props) {
    const unreadCount = notifications.filter((n) => !n.is_read).length;

    // Close on Escape
    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [onClose]);

    return (
        <div
            className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]"
            onClick={onClose}
        >
            <aside
                role="dialog"
                aria-modal="true"
                aria-label="Notifications"
                onClick={(e) => e.stopPropagation()}
                className="flex h-full w-full max-w-sm flex-col bg-white shadow-2xl"
            >
                {/* Header */}
                <header className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <div className="flex items-center gap-2.5">
                        <h2 className="text-lg font-bold text-[#262261]">
                            Notifications
                        </h2>

                        {unreadCount > 0 && (
                            <span className="rounded-full bg-[#262261] px-2 py-0.5 text-xs font-semibold text-white">
                                {unreadCount} new
                            </span>
                        )}
                    </div>

                    <button
                        onClick={onClose}
                        aria-label="Close notifications"
                        className="rounded-full p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-[#262261] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#262261]"
                    >
                        <X size={20} />
                    </button>
                </header>

                {/* Scrollable body */}
                <div className="flex-1 overflow-y-auto px-5 py-4">
                    {/* Pinned announcements */}
                    <section className="mb-6">
                        <div className="mb-2 flex items-center gap-1.5 text-gray-500">
                            <Pin size={13} />
                            <h3 className="text-sm font-medium">Pinned</h3>
                        </div>

                        <div className="flex items-start gap-3 rounded-xl border border-[#262261]/15 bg-gradient-to-br from-[#F5F4FC] to-white p-4">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#262261] text-white">
                                <Megaphone size={20} />
                            </div>

                            <div className="min-w-0">
                                <h4 className="text-sm font-semibold text-[#262261]">
                                    Announcements
                                </h4>
                                <p className="mt-0.5 text-sm text-gray-600">
                                    Stay updated with the latest announcements.
                                </p>
                                <span className="mt-2 inline-block rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-gray-500 ring-1 ring-gray-200">
                                    Coming soon
                                </span>
                            </div>
                        </div>
                    </section>

                    {/* Recent notifications */}
                    <section>
                        <h3 className="mb-3 text-sm font-medium text-gray-500">
                            Recent
                        </h3>

                        {notifications.length === 0 ? (
                            <div className="flex flex-col items-center rounded-xl border border-dashed border-gray-200 px-6 py-10 text-center">
                                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F4FC] text-[#262261]">
                                    <Bell size={22} />
                                </div>
                                <p className="text-sm font-semibold text-gray-800">
                                    You're all caught up
                                </p>
                                <p className="mt-1 text-sm text-gray-500">
                                    New notifications will show up here.
                                </p>
                            </div>
                        ) : (
                            <ul className="space-y-2.5">
                                {notifications.map((notification) => (
                                    <li key={notification.id}>
                                        <button
                                            onClick={() => onRead(notification.id)}
                                            className={`group relative flex w-full items-start gap-3 overflow-hidden rounded-xl border p-3.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#262261] ${
                                                notification.is_read
                                                    ? "border-gray-200 bg-white hover:bg-gray-50"
                                                    : "border-[#262261]/15 bg-[#F5F4FC] hover:bg-[#EEECFA]"
                                            }`}
                                        >
                                            {/* Unread accent bar */}
                                            {!notification.is_read && (
                                                <span className="absolute inset-y-0 left-0 w-1 bg-[#262261]" />
                                            )}

                                            <div
                                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                                                    notification.is_read
                                                        ? "bg-gray-100 text-gray-400"
                                                        : "bg-[#262261] text-white"
                                                }`}
                                            >
                                                <Bell size={16} />
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-start justify-between gap-2">
                                                    {/* Explicit colour so global styles can't turn the title white */}
                                                    <h4
                                                        className={`text-sm text-gray-900 ${
                                                            notification.is_read
                                                                ? "font-medium"
                                                                : "font-semibold"
                                                        }`}
                                                    >
                                                        {notification.title}
                                                    </h4>

                                                    <time
                                                        dateTime={notification.created_at}
                                                        title={new Date(
                                                            notification.created_at
                                                        ).toLocaleString()}
                                                        className="shrink-0 text-xs text-gray-400"
                                                    >
                                                        {timeAgo(notification.created_at)}
                                                    </time>
                                                </div>

                                                {notification.message && (
                                                    <p className="mt-1 text-sm leading-snug text-gray-600">
                                                        {notification.message}
                                                    </p>
                                                )}
                                            </div>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
            </aside>
        </div>
    );
}