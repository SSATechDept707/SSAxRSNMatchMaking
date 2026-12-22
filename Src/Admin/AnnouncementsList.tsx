import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Archive, Plus } from "lucide-react";

type Announcement = {
    id: number;
    title: string;
    date: string;
    receiver: string;
};

type Props = {
    onSelect: (id: number) => void;
};

export default function AdminAnnouncements({ onSelect }: Props) {
    const [records, setRecords] = useState<Announcement[]>([]);
    const [loading, setLoading] = useState(true);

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

    return (
        <div className="p-6">
            <div className="max-w-6xl mx-auto">

                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">
                            Past Issues
                        </h1>

                        <p className="text-sm text-gray-500 mt-1">
                            Manage published announcements.
                        </p>
                    </div>

                    <button
                        onClick={() => navigate("/Admin/PostAnnouncement")}
                        className="flex items-center gap-2 px-4 py-2 bg-indigo-800 text-white text-sm rounded-md hover:bg-indigo-900"
                    >
                        <Plus size={16} />
                        Post New Announcement
                    </button>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg p-5">

                    <div className="flex items-center gap-2 mb-4">
                        <Archive size={17} className="text-gray-500" />

                        <h2 className="font-semibold text-gray-800">
                            Published Issues
                        </h2>
                    </div>

                    {loading && (
                        <p className="text-sm text-gray-400">
                            Loading issues...
                        </p>
                    )}

                    {!loading && records.length === 0 && (
                        <p className="text-sm text-gray-400">
                            No published issues yet.
                        </p>
                    )}

                    <div className="space-y-2">
                        {records.map((record) => (
                            <button
                                key={record.id}
                                onClick={() => onSelect(record.id)}
                                className="w-full text-left px-3 py-3 rounded-md border border-gray-200 hover:bg-gray-50 hover:border-indigo-200"
                            >
                                <div className="font-medium text-sm text-gray-800">
                                    {record.title}
                                </div>

                                <div className="text-xs text-gray-400 mt-1">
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