//This is that records list
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Archive } from "lucide-react";

type Announcement = {
    id: number;
    title: string;
    date: string;
    receiver: string;
    is_read: boolean;
};

type Props = {
    role: "candidate" | "member";
};

export default function PastAnnouncements({ role }: Props) {
    const [records, setRecords] = useState<Announcement[]>([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const loadAnnouncements = async () => {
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

        loadAnnouncements();
    }, []);

    const handleSelect = (id: number) => {
        const basePath =
            role === "candidate"
                ? "/Candidates/Announcements"
                : "/Members/Announcements";

        navigate(`${basePath}/${id}`);
    };

    return (
        <div className="p-6">
            <div className="max-w-6xl mx-auto">

                <div className="mb-6">
                    <h1 className="text-2xl font-bold text-gray-900">
                        Past Issues
                    </h1>

                    <p className="text-sm text-gray-500 mt-1">
                        View previously published announcements.
                    </p>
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
                                onClick={() => handleSelect(record.id)}
                                className="w-full text-left px-3 py-3 rounded-md border border-gray-200 hover:bg-gray-50 hover:border-indigo-200"
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <span className="font-medium text-sm text-gray-800">
                                        {record.title}
                                    </span>

                                    {!record.is_read && (
                                        <span className="text-xs text-indigo-700 font-medium">
                                            New
                                        </span>
                                    )}
                                </div>

                                <div className="text-xs text-gray-400 mt-1">
                                    {new Date(record.date).toLocaleDateString()}
                                </div>
                            </button>
                        ))}
                    </div>

                </div>
            </div>
        </div>
    );
}
