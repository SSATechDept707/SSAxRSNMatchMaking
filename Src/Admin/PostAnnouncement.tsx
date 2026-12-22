
import { useState, useRef } from "react";
import {
    ClipboardPaste,
    Upload,
    Eye,
    Code2,
    RotateCcw,
    Save,
} from "lucide-react";

export default function PostAnnouncement() {
    const [html, setHtml] = useState("");
    const [showPreview, setShowPreview] = useState(true);
    const [message, setMessage] = useState("");

    const fileInputRef = useRef<HTMLInputElement>(null);

    // Paste HTML from clipboard
    const handlePaste = async () => {
        try {
            const clipboardText = await navigator.clipboard.readText();

            if (!clipboardText.trim()) {
                setMessage("Clipboard is empty.");
                return;
            }

            setHtml(clipboardText);
            setMessage("HTML pasted successfully.");
        } catch {
            setMessage("Unable to access clipboard. Please paste manually.");
        }
    };

    // Upload an HTML file
    const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];

        if (!file) return;

        const validFile =
            file.name.endsWith(".html") ||
            file.name.endsWith(".htm");

        if (!validFile) {
            setMessage("Please upload an HTML file.");
            return;
        }

        const reader = new FileReader();

        reader.onload = () => {
            setHtml(String(reader.result || ""));
            setMessage(`${file.name} uploaded successfully.`);
        };

        reader.onerror = () => {
            setMessage("Unable to read this file.");
        };

        reader.readAsText(file);

        // Allow uploading the same file again
        e.target.value = "";
    };

    const handleReset = () => {
        setHtml("");
        setMessage("");
    };

    const handlePublish = () => {
        if (!html.trim()) {
            setMessage("Please add your announcement HTML first.");
            return;
        }

        // Connect this to your announcement API later
        console.log("Announcement HTML:", html);

        setMessage("HTML is ready to publish.");
    };

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-6xl mx-auto">

                {/* Header */}
                <div className="mb-6">
                    <h1 className="text-2xl font-bold text-gray-900">
                        Post Announcement
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Create an announcement by pasting or uploading HTML.
                    </p>
                </div>

                {/* Editor */}
                <div className="bg-white border border-gray-200 rounded-xl p-5">

                    {/* Toolbar */}
                    <div className="flex flex-wrap gap-2 mb-4">

                        <button
                            onClick={handlePaste}
                            className="flex items-center gap-2 px-3 py-2 bg-indigo-800 text-white text-sm rounded-lg hover:bg-indigo-900"
                        >
                            <ClipboardPaste size={16} />
                            Paste HTML
                        </button>

                        <button
                            onClick={() => fileInputRef.current?.click()}
                            className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50"
                        >
                            <Upload size={16} />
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
                            onClick={() => setShowPreview(!showPreview)}
                            className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50"
                        >
                            <Eye size={16} />
                            {showPreview ? "Hide Preview" : "Show Preview"}
                        </button>

                        <button
                            onClick={handleReset}
                            className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50"
                        >
                            <RotateCcw size={16} />
                            Clear
                        </button>
                    </div>

                    {/* Message */}
                    {message && (
                        <p className="text-sm text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg p-3 mb-4">
                            {message}
                        </p>
                    )}

                    {/* HTML Editor */}
                    <div className="mb-5">
                        <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                            <Code2 size={16} />
                            Raw HTML
                        </label>

                        <textarea
                            value={html}
                            onChange={(e) => setHtml(e.target.value)}
                            placeholder="Paste your HTML code here..."
                            spellCheck={false}
                            className="w-full h-80 border border-gray-300 rounded-lg p-4 text-sm font-mono resize-y focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>

                    {/* Preview */}
                    {showPreview && (
                        <div>
                            <h2 className="text-sm font-semibold text-gray-700 mb-2">
                                Live Preview
                            </h2>

                            <iframe
                                title="Announcement Preview"
                                srcDoc={html}
                                sandbox=""
                                className="w-full h-[500px] border border-gray-300 rounded-lg bg-white"
                            />
                        </div>
                    )}

                    {/* Publish */}
                    <div className="flex justify-end mt-5">
                        <button
                            onClick={handlePublish}
                            disabled={!html.trim()}
                            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-800 text-white text-sm font-medium rounded-lg hover:bg-indigo-900 disabled:opacity-50 disabled:cursor-not-allowed"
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
