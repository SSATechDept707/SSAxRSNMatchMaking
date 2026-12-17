import {useState} from "react";
import Announcments from "./Announcments";

import { Megaphone, Pin } from "lucide-react";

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

export default function NotificationsModal({
    notifications,
    onClose,
    onRead
}: Props) {
    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30">

            <div className="bg-white w-80 h-full shadow-xl p-5 flex flex-col">

                {/* Header */}
                <div className="flex justify-between items-center mb-5">
                    <h2 className="text-lg font-bold text-[#262261]">
                        Notifications
                    </h2>

                    <button
                        onClick={onClose}
                        className="text-[#262261]"
                    >
                        ✕
                    </button>
                </div>

                {/* Pinned Announcements */}
                <div className="mb-5">
                    <div className="flex items-center gap-2 mb-2">
                        <Pin size={14} className="text-[#262261]" />
                        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                            Pinned
                        </h3>
                    </div>

                    <div className="border border-[#262261]/20 bg-[#F5F4FC] rounded-lg p-3">
                        <div className="flex items-center gap-2 mb-2">
                            <Megaphone
                                size={20}
                                className="text-[#262261]"
                            />

                            <h3 className="font-semibold text-sm text-[#262261]">
                                Announcements
                            </h3>
                        </div>

                        <p className="text-sm text-gray-500">
                            Stay updated with the latest announcements.
                        </p>

                        <p className="text-xs text-gray-400 mt-2">
                            Announcement feature coming soon.
                        </p>
                    </div>
                </div>

                <div className="border-t mb-4" />

                {/* Notification list */}
                <div className="flex-1 space-y-3 overflow-y-auto">

                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                        Recent Notifications
                    </h3>

                    {notifications.length === 0 ? (
                        <p className="text-gray-500 text-sm">
                            No notifications yet.
                        </p>
                    ) : (
                        notifications.map((notification) => (
                            <div
                                key={notification.id}
                                onClick={() => onRead(notification.id)}
                                className={`border rounded-lg p-3 cursor-pointer hover:bg-gray-50 ${
                                    !notification.is_read
                                        ? "bg-[#F5F4FC] border-[#262261]/20"
                                        : ""
                                }`}
                            >
                                <div className="flex justify-between items-start gap-2">
                                    <h3 className="font-semibold text-sm">
                                        {notification.title}
                                    </h3>

                                    {!notification.is_read && (
                                        <span className="w-2 h-2 rounded-full bg-[#262261] mt-1 shrink-0" />
                                    )}
                                </div>

                                <p className="text-sm text-gray-600">
                                    {notification.message}
                                </p>

                                <p className="text-xs text-gray-400 mt-2">
                                    {new Date(notification.created_at).toLocaleString()}
                                </p>
                            </div>
                        ))
                    )}

                </div>
            </div>
        </div>
    );
}
