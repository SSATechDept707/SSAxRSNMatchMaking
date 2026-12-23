//this is to view a singular issue
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowRight, ArrowLeft, Copy, Check } from "lucide-react";

type Announcement = {
    id: number;
    title: string;
    date: string;
    html: string;
    receiver: string;
};

type Props = {
    role: "admin" | "candidate" | "member";
};

export default function ViewAnnouncements({ role }: Props) {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [announcement, setAnnouncement] = useState<Announcement | null>(null);
    const [loading, setLoading] = useState(true);
    const [copied, setCopied] = useState(false);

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
        <div className="p-6">
            <div className="max-w-6xl mx-auto">

                <div className="flex items-center justify-between mb-6">
                    <div>
                        <button
                            onClick={handleBack}
                            className="flex items-center gap-2 text-sm text-white hover:text-indigo-700 mb-3"
                        >
                            <ArrowLeft size={16} />
                            Back to Past Issues
                        </button>
                        <button
                            onClick={handleBacktoHome}
                            className="flex items-center gap-2 text-sm text-white hover:text-indigo-700 mb-3"
                        >
                            <ArrowRight size={16} />
                            Back to Homepage
                        </button>

                        <h1 className="text-2xl font-bold text-White">
                            {announcement.title}
                        </h1>

                        <p className="text-sm text-gray-500 mt-1">
                            {new Date(announcement.date).toLocaleDateString()}
                        </p>
                    </div>

                    {role === "admin" && (
                        <button
                            onClick={handleCopyHTML}
                            className="flex items-center gap-2 px-4 py-2 bg-indigo-800 text-white text-sm rounded-md hover:bg-indigo-900"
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
    );
}
