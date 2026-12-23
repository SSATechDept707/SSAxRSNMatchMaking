import { useState, useEffect } from "react";
import { useAuth } from "../auth/AuthContext";
import { useNavigate } from "react-router-dom";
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

export default function AdminAnnouncements({ onSelect }: Props) {
    const { setRole, logout } = useAuth();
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
        <div className="min-h-screen w-full bg-[#262261] text-white pb-12">
            {/* header: logo left, greeting right */}
            <header className="h-[60px] shrink-0 bg-white flex items-center justify-between px-6 z-10">
                <img
                    src="/images/Header Logos.png"
                    alt="header logos"
                    className="h-[65px] w-auto"
                />
                <div className="flex flex-col text-black items-center gap-1">
                    <button type="button" onClick={logout} className="text-[11px] underline text-gray-500">
                        Log out
                    </button>
                </div>
            </header>
            <div className="p-6">
                <div className="max-w-6xl mx-auto">
                    <div className="flex flex-wrap items-center gap-3 mb-5">

                        <button
                            onClick={handleBacktoHome}
                            className="group flex items-center gap-2 px-3.5 py-2 rounded-lg
border border-white/30 bg-white/10 text-white text-sm font-medium
shadow-sm backdrop-blur-sm transition-all duration-200
hover:bg-white hover:text-[#262261] hover:border-white
hover:shadow-md"
                        >
                            <ArrowRight
                                size={16}
                                className="transition-transform group-hover:translate-x-1"
                            />
                            Homepage
                        </button>
                    </div>
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h1 className="text-2xl font-bold text-white">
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
        </div>
    );
}