
import { useState, useRef } from "react";
import {
    Copy,
    Check,
    Save,
    RotateCcw,
    Code2,
    Upload,
} from "lucide-react";

type Receiver = "candidates" | "member_companies" | "both";

type Props = {
    onBack: () => void;
    onSuccess: () => void;
}


export default function PostAnnouncement({onBack, onSuccess}: Props) {
    const [title, setTitle] = useState("");
    const [date, setDate] = useState(
        new Date().toISOString().split("T")[0]
    );
    const [receiver, setReceiver] = useState<Receiver>("both");

    const [html, setHtml] = useState("");
    const [copied, setCopied] = useState(false);
    const [isEdited, setIsEdited] = useState(false);
    const [syncMessage, setSyncMessage] = useState<{
        type: "success" | "error";
        text: string;
    } | null>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);

    // Paste HTML from clipboard
    const handleCopy = async () => {
        try {
            const clipboardText = await navigator.clipboard.readText();

            if (!clipboardText.trim()) {
                setSyncMessage({
                    type: "error",
                    text: "Your clipboard is empty.",
                });
                return;
            }

            setHtml(clipboardText);
            setIsEdited(false);
            setCopied(true);
            setSyncMessage(null);

            setTimeout(() => setCopied(false), 2000);
        } catch (error) {
            console.error("Failed to paste HTML:", error);

            setSyncMessage({
                type: "error",
                text: "Unable to access clipboard. Please paste your HTML manually.",
            });
        }
    };

    // Upload HTML file
    const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (!/\.(html|htm)$/i.test(file.name)) {
            setSyncMessage({
                type: "error",
                text: "Please upload a valid HTML file.",
            });
            e.target.value = "";
            return;
        }

        const reader = new FileReader();

        reader.onload = () => {
            setHtml(String(reader.result || ""));
            setIsEdited(false);
            setSyncMessage({
                type: "success",
                text: `${file.name} uploaded successfully.`,
            });
        };

        reader.onerror = () => {
            setSyncMessage({
                type: "error",
                text: "Unable to read the uploaded file.",
            });
        };

        reader.readAsText(file);
        e.target.value = "";
    };

    // Reset HTML
    const handleResetHtml = () => {
        setHtml("");
        setIsEdited(false);
        setSyncMessage(null);
    };

    // Publish announcement
    const handlePublish = async () => {
        if (!title.trim() || !html.trim()) {
            setSyncMessage({
                type: "error",
                text: "Please enter an announcement title and HTML content.",
            });
            return;
        }

        try {
            const res = await fetch("/api/announcements", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    issueTitle: title,
                    issueDate: date,
                    html,
                    receiverRole: receiver,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Failed to publish announcement.");
            }

            setSyncMessage({
                type: "success",
                text: "Announcement published successfully!",
            });

            setTitle("");
            setHtml("");
            setIsEdited(false);

        } catch (error) {
            console.error("Failed to publish announcement:", error);

            setSyncMessage({
                type: "error",
                text:
                    error instanceof Error
                        ? error.message
                        : "Something went wrong.",
            });
        }
    };

    return (
        <div className="p-6">
            <div className="max-w-6xl mx-auto">

                {/* Header */}
                <div className="mb-6">
                    <h1 className="text-2xl font-bold text-gray-900">
                        Post Announcement
                    </h1>
                    <p className="text-sm text-gray-300 mt-1">
                        Create and publish announcements to portal users.
                    </p>
                </div>

                {/* Announcement Details */}
                <div className="bg-white border border-gray-200 rounded-lg p-5 mb-5">
                    <h2 className="font-semibold text-white mb-4">
                        Announcement Details
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Announcement Title
                            </label>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Enter announcement title"
                                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Announcement Date
                            </label>
                            <input
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Recipients
                            </label>
                            <select
                                value={receiver}
                                onChange={(e) =>
                                    setReceiver(e.target.value as Receiver)
                                }
                                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                            >
                                <option value="both">All Users</option>
                                <option value="candidates">Candidates</option>
                                <option value="member_companies">Member Companies</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* HTML Builder */}
                <div className="bg-white border border-gray-200 rounded-lg p-5">

                    <h2 className="font-semibold text-gray-800 mb-4">
                        Announcement Content
                    </h2>

                    {/* Toolbar */}
                    <div className="flex flex-wrap items-center gap-2 mb-3">

                        <button
                            type="button"
                            onClick={handleCopy}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-800 text-white text-sm rounded font-medium hover:bg-indigo-900"
                        >
                            {copied ? <Check size={15} /> : <Copy size={15} />}
                            {copied ? "Pasted!" : "Paste HTML"}
                        </button>

                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-300 text-gray-700 text-sm rounded font-medium hover:bg-gray-50"
                        >
                            <Upload size={15} />
                            Upload HTML
                        </button>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".html,.htm,text/html"
                            onChange={handleUpload}
                            className="hidden"
                        />

                        <button
                            type="button"
                            onClick={handleResetHtml}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-300 text-gray-700 text-sm rounded font-medium hover:bg-gray-50"
                        >
                            <RotateCcw size={15} />
                            Clear HTML
                        </button>

                    </div>

                    {isEdited && (
                        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1.5 mb-3">
                            You have manually edited the HTML.
                        </p>
                    )}

                    {syncMessage && (
                        <p
                            className={`text-xs rounded px-2 py-1.5 mb-3 border ${
                                syncMessage.type === "success"
                                    ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                                    : "text-red-700 bg-red-50 border-red-200"
                            }`}
                        >
                            {syncMessage.text}
                        </p>
                    )}

                    {/* Preview */}
                    <p className="text-xs text-gray-500 mb-2">
                        Live Preview:
                    </p>

                    <iframe
                        title="Announcement Preview"
                        srcDoc={html}
                        sandbox=""
                        className="w-full border border-gray-300 rounded"
                        style={{ height: "500px" }}
                    />

                    {/* Raw HTML */}
                    <p className="text-xs text-gray-500 mt-4 mb-2 flex items-center gap-1">
                        <Code2 size={13} />
                        Raw HTML (editable — changes update the preview):
                    </p>

                    <textarea
                        className="w-full border border-gray-300 rounded p-2 text-xs font-mono"
                        style={{ height: "220px" }}
                        value={html}
                        onChange={(e) => {
                            setHtml(e.target.value);
                            setIsEdited(true);
                            setSyncMessage(null);
                        }}
                        spellCheck={false}
                        placeholder="Paste or upload your HTML here..."
                    />

                    {/* Publish */}
                    <div className="flex justify-end mt-5">
                        <button
                            type="button"
                            onClick={handlePublish}
                            className="flex items-center gap-1.5 px-5 py-2 bg-indigo-800 text-white text-sm rounded font-medium hover:bg-indigo-900"
                        >
                            <Save size={16} />
                            Publish Announcement
                        </button>
                    </div>

                </div>
            </div>
        </div>
    );
}
