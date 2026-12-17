import {useState} from "react";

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
type ROLE = "candidates" | "member_companies" | "admins";


export default function NotificationsModal({
    notifications,
    onClose,
    onRead
}: Props) {
return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30">

    <div className="bg-white w-80 h-full shadow-xl p-5">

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

        {/* Notification list */}
        <div className="space-y-3 overflow-y-auto">

            {notifications.length === 0 ? (
                <p className="text-gray-500 text-sm">
                    No notifications yet.
                </p>
            ) : (
                notifications.map((notification) => (
                    <div
                        key={notification.id}
                        onClick={() => onRead(notification.id)}
                        className="border rounded-lg p-3 cursor-pointer hover:bg-gray-50"
                    >
                        <h3 className="font-semibold text-sm">
                            {notification.title}
                        </h3>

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