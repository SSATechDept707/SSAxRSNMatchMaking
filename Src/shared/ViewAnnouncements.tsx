//this is to view a singular issue
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowRight, ArrowLeft, Copy, Check } from "lucide-react";
import { useAuth } from "../auth/AuthContext";

type Announcement = {
    id: number;
    title: string;
    date: string;
    html: string;
    receiver: string;
};

type Props = {
    role: "admin" | "candidate" | "member";
    id?: number;
    onBack?: () => void
};

export default function ViewAnnouncements({ role, id: propId, onBack }: Props) {
    const { id: routeId } = useParams<{ id: string }>();
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [announcement, setAnnouncement] = useState<Announcement | null>(null);
    const [loading, setLoading] = useState(true);
    const [copied, setCopied] = useState(false);
    const { setRole, logout } = useAuth();

    useEffect(() => {
        const loadAnnouncement = async () => {
            try {
                const res = await fetch(`/api/announcements?id=${id}`);

                if (!res.ok) {
                    throw new Error("Failed to load announcement");
                }

                const data = await res.json();

                // The API returns an array of announcement records.
                setAnnouncement(Array.isArray(data) ? data[0] ?? null : data);
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };

        if (id) loadAnnouncement();
    }, [id]);

    const handleCopyHTML = async () => {
        if (!announcement) return;

        try {
            await navigator.clipboard.writeText(announcement.html);
            setCopied(true);

            setTimeout(() => setCopied(false), 2000);
        } catch (error) {
            console.error("Failed to copy HTML:", error);
        }
    };

    const handleBack = () => {
        if (role === "admin" && onBack) {
            onBack();
            return;
        }
        if (role === "admin") {
            navigate("/Admin/Announcements");
        } else if (role === "candidate") {
            navigate("/Candidates/Announcements");
        } else {
            navigate("/Members/Announcements");
        }
    };

    const handleBacktoHome = () => {
        if (role === "admin") {
            navigate("/Admin/Dashboard");
        } else if (role === "candidate") {
            navigate("/Candidates/Homepage");
        } else {
            navigate("/Members/Homepage");
        }
    }

    if (loading) {
        return <div className="p-6 text-sm text-gray-500">Loading announcement...</div>;
    }

    if (!announcement) {
        return (
            <div className="p-6">
                <p className="text-white mb-4">Announcement not found.</p>
                <button onClick={handleBack} className="text-white">
                    Back to Past Issues
                </button>

                <button onClick={handleBacktoHome} className="text-white">
                    Back to Homepage
                </button>
            </div>
        );
    }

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

                    <div className="flex items-start justify-between mb-6">
                        <div>
                            {/* Navigation buttons */}
                            <div className="flex flex-wrap items-center gap-3 mb-5">
                                <button
                                    onClick={handleBack}
                                    className="group flex items-center gap-2 px-3.5 py-2 rounded-lg
                border border-white/30 bg-white/10 text-white text-sm font-medium
                shadow-sm backdrop-blur-sm transition-all duration-200
                hover:bg-white hover:text-[#262261] hover:border-white
                hover:shadow-md"
                                >
                                    <ArrowLeft
                                        size={16}
                                        className="transition-transform group-hover:-translate-x-1"
                                    />
                                    Past Issues
                                </button>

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

                            <h1 className="text-2xl font-bold text-white">
                                {announcement.title}
                            </h1>

                            <p className="text-sm text-white/60 mt-1">
                                {new Date(announcement.date).toLocaleDateString()}
                            </p>
                        </div>

                        {role === "admin" && (
                            <button
                                onClick={handleCopyHTML}
                                className="flex items-center gap-2 px-4 py-2.5
            bg-white text-[#262261] text-sm font-semibold rounded-lg
            shadow-md transition-all duration-200
            hover:bg-indigo-50 hover:shadow-lg active:scale-95"
                            >
                                {copied ? <Check size={16} /> : <Copy size={16} />}
                                {copied ? "Copied!" : "Copy HTML"}
                            </button>
                        )}
                    </div>

                    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                        <iframe
                            title="Announcement Preview"
                            srcDoc={announcement.html}
                            sandbox=""
                            className="w-full min-h-[800px] border-0"
                        />
                    </div>

                </div>
            </div>
        </div>
    );
}
