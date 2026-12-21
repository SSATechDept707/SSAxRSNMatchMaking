import { useState, useEffect } from "react";

export default function PostAnnouncement() {
    return(
        <div>
                                <div>
                                    <div className="flex flex-wrap items-center gap-2 mb-3">
                                        <button onClick={handleCopy} className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-800 text-white text-sm rounded font-medium hover:bg-indigo-900">
                                            {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? "Pasted!" : "Paste HTML"}
                                        </button>
                                        {isEdited && (
                                            <button
                                                onClick={handleApplyHtmlToFields}
                                                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 text-white text-sm rounded font-medium hover:bg-emerald-800"
                                            >
                                                <Save size={15} /> Apply HTML changes to fields
                                            </button>
                                        )}
                                        {isEdited && (
                                            <button
                                                onClick={handleResetHtml}
                                                className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-300 text-gray-700 text-sm rounded font-medium hover:bg-gray-50"
                                            >
                                                <RotateCcw size={15} /> Discard edits
                                            </button>
                                        )}
                                    </div>
                                    {isEdited && !syncMessage && (
                                        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1.5 mb-3">
                                            Showing your manual edits. The Announcements tabs won't reflect this until you click — text edits inside existing fields sync fine, but new blocks you hand-write from scratch won't be recognized.
                                        </p>
                                    )}
                                    {syncMessage && (
                                        <p className={`text-xs rounded px-2 py-1.5 mb-3 border ${syncMessage.type === "success" ? "text-emerald-700 bg-emerald-50 border-emerald-200" : "text-red-700 bg-red-50 border-red-200"}`}>
                                            {syncMessage.text}
                                        </p>
                                    )}
                                    <p className="text-xs text-gray-500 mb-2">Live preview:</p>
                                    <iframe title="preview" srcDoc={html} className="w-full border border-gray-300 rounded" style={{ height: "500px" }} />
                                    <p className="text-xs text-gray-500 mt-4 mb-2 flex items-center gap-1">
                                        <Code2 size={13} /> Raw HTML (editable — changes here update the preview and copy button above):
                                    </p>
                                    <textarea
                                        className="w-full border border-gray-300 rounded p-2 text-xs font-mono"
                                        style={{ height: "220px" }}
                                        value={html}
                                        onChange={(e) => {
                                            setRawHtmlEdit(e.target.value);
                                            setSyncMessage(null);
                                        }}
                                        spellCheck={false}
                                    />
                                </div>
                    
        </div>
    )
}