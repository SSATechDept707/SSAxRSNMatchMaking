
import { useState, useEffect } from "react";
import { ArrowLeft, Copy, Check } from "lucide-react";

type Announcement = {
    id: number;
    title: string;
    date: string;
    html: string;
    receiver: string;
};

type AnnouncementViewerProps = {
    announcementId: number;
    onBack: () => void;
};

export default function AnnouncementViewer({
    announcementId,
    onBack,
}: AnnouncementViewerProps) {
    const [announcement, setAnnouncement] =
        useState<Announcement | null>(null);

    const [loading, setLoading] = useState(true);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        let active = true;

        const fetchAnnouncement = async () => {
            setLoading(true);

            try {
                const res = await fetch(
                    `/api/announcements?id=${announcementId}`
                );

                if (!res.ok) {
                    throw new Error("Failed to load announcement.");
                }

                const data = await res.json();

                if (active) {
                    setAnnouncement(data);
                }

            } catch (error) {
                console.error("Failed to load announcement:", error);

                if (active) {
                    setAnnouncement(null);
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchAnnouncement();

        return () => {
            active = false;
        };
    }, [announcementId]);

    // Retrieve HTML
    const retrieveHTMLCode = async () => {
        if (!announcement) return;

        try {
            await navigator.clipboard.writeText(announcement.html);

            setCopied(true);
            setTimeout(() => setCopied(false), 2000);

        } catch (error) {
            console.error("Failed to copy HTML:", error);
        }
    };

    return (
        <div>

            {/* Back Button */}
            <button
                onClick={onBack}
                className="flex items-center gap-1.5 text-sm text-indigo-700 font-medium hover:text-indigo-900 mb-3"
            >
                <ArrowLeft size={16} />
                Back
            </button>

            {loading && (
                <p className="text-xs text-gray-400">
                    Loading announcement...
                </p>
            )}

            {!loading && !announcement && (
                <p className="text-xs text-red-500">
                    Couldn't load this announcement.
                </p>
            )}

            {announcement && (
                <>
                    {/* Announcement Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-3">

                        <div>
                            <h2 className="text-lg font-semibold text-gray-900">
                                {announcement.title}
                            </h2>

                            <p className="text-xs text-gray-500 mt-1">
                                Published on{" "}
                                {new Date(
                                    announcement.date
                                ).toLocaleDateString()}
                            </p>
                        </div>

                        {/* Retrieve HTML */}
                        <button
                            type="button"
                            onClick={retrieveHTMLCode}
                            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-white shadow-sm transition-colors ${
                                copied
                                    ? "bg-green-600 hover:bg-green-700"
                                    : "bg-indigo-700 hover:bg-indigo-800"
                            }`}
                        >
                            {copied ? (
                                <Check size={16} />
                            ) : (
                                <Copy size={16} />
                            )}

                            {copied ? "Copied!" : "Retrieve HTML"}
                        </button>

                    </div>

                    {/* Announcement HTML */}
                    <iframe
                        title="announcement"
                        srcDoc={announcement.html}
                        sandbox=""
                        className="w-full border border-gray-300 rounded bg-white"
                        style={{ height: "600px" }}
                    />
                </>
            )}

        </div>
    );
}
