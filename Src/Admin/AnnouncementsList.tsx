
import { useState, useEffect } from "react";
import PostAnnouncement from "./PostAnnouncement";
import { useNavigate } from "react-router-dom";
import ViewAnnouncements from "../shared/ViewAnnouncements";
import { Archive, Plus, ArrowLeft } from "lucide-react"; 

type Announcement = {
    id: number;
    title: string;
    date: string;
    receiver: string;
};

type Props = {
    onSelect: (id: number) => void;
};

export default function AnnouncementsList() {
    const [records, setRecords] = useState<Announcement[]>([]);
    const [loading, setLoading] = useState(true);
    const [showPostPage, setShowPostPage] = useState(false);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const navigate = useNavigate();
    const loadAnnouncements = async () => {
        setLoading(true);

        try {
            const res = await fetch("/api/announcements");

            if (!res.ok) {
                throw new Error("Failed to load announcements");
            }

            const data = await res.json();
            setRecords(data);

        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAnnouncements();
    }, []);

    const handleSelect = (id: number) => {
        const basePath = "/Candidates/Announcements"
         

        navigate(`${basePath}/${id}`);
    };


    if (selectedId !== null) {
        return (
            <ViewAnnouncements
                role="admin"
                id={handleSelect(selectedId)}
                onBack={() => setSelectedId(null)}
            />
        );
    }

    // Show Post Announcement page
    if (showPostPage) {
        return (
            <PostAnnouncement
                onBack={() => setShowPostPage(false)}
                onSuccess={() => {
                    setShowPostPage(false);
                    loadAnnouncements();
                }}
            />
        );
    }

    return (
        <div className="w-full">
            <div className="max-w-6xl mx-auto">

                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">
                            Announcements
                        </h1>

                        <p className="text-sm text-gray-500 mt-1">
                            Manage and publish announcements.
                        </p>
                    </div>

                    <button
                        onClick={() => setShowPostPage(true)}
                        className="flex items-center gap-2 px-4 py-2.5
                        bg-[#262261] text-white text-sm font-semibold
                        rounded-lg shadow-sm transition-all
                        hover:bg-indigo-900 hover:shadow-md active:scale-95"
                    >
                        <Plus size={17} />
                        Post New Announcement
                    </button>
                </div>

                {/* Published Issues */}
                <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">

                    <div className="flex items-center gap-2 mb-5">
                        <Archive size={18} className="text-[#262261]" />

                        <h2 className="font-semibold text-gray-800">
                            Published Issues
                        </h2>

                        <span className="ml-auto text-xs text-gray-400">
                            {records.length} issues
                        </span>
                    </div>

                    {loading && (
                        <p className="text-sm text-gray-400 py-4">
                            Loading announcements...
                        </p>
                    )}

                    {!loading && records.length === 0 && (
                        <div className="flex flex-col items-center py-12 text-center">
                            <Archive size={32} className="text-gray-300 mb-3" />

                            <p className="text-sm font-semibold text-gray-700">
                                No announcements yet
                            </p>

                            <p className="text-sm text-gray-400 mt-1">
                                Publish your first announcement to get started.
                            </p>
                        </div>
                    )}

                    <div className="space-y-2">
                        {records.map((record) => (
                            <button
                                key={record.id}
                                onClick={() => setSelectedId(record.id)}
                                className="w-full text-left px-4 py-4 rounded-lg
                                border border-gray-200 transition-all
                                hover:bg-indigo-50/50 hover:border-indigo-200"
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <span className="font-medium text-sm text-gray-800">
                                        {record.title}
                                    </span>

                                    <ArrowLeft
                                        size={15}
                                        className="rotate-180 text-gray-400"
                                    />
                                </div>

                                <div className="text-xs text-gray-400 mt-2">
                                    {new Date(record.date).toLocaleDateString()}
                                    {" · "}
                                    {record.receiver === "both"
                                        ? "All Users"
                                        : record.receiver === "candidates"
                                            ? "Candidates"
                                            : "Member Companies"}
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

            </div>
        </div>
    );
}
