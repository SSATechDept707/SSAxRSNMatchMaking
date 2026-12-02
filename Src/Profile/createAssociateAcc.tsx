import { useState } from "react";
import { X, PartyPopper } from "lucide-react";

type CreateUserProps = {
    onClose: () => void;
    onSuccess: () => void;
};

const inputClass =
    "w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-black placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#262261]";

export default function CreateUserModal({ onClose, onSuccess }: CreateUserProps) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [form, setForm] = useState({
        preferredName: "",
        email: "",
        password: "",
    });

    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
    }

    async function createUser(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setLoading(true);
        setError("");
        setSuccess("");

        try {
            const res = await fetch("/api/members", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "registerAccount",
                    preferredName: form.preferredName,
                    email: form.email,
                    password: form.password,
                }),
            });

            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                throw new Error(data.error || "Failed to create user");
            }

            setSuccess("Account created successfully!");
            setTimeout(onSuccess, 1500);
        } catch (e) {
            setError(e instanceof Error ? e.message : "Something went wrong");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white text-black rounded-2xl shadow-xl w-full max-w-[550px] max-h-[90vh] overflow-y-auto">

                {/* HEADER */}
                <div className="flex justify-between items-center p-6 border-b">
                    <div>
                        <h2 className="text-xl font-bold text-[#262261]">
                            Create Company Account
                        </h2>
                        <p className="text-sm text-gray-500 mt-1">
                            Add a new account under your company.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="text-gray-500 hover:text-gray-700"
                    >
                        <X size={20} />
                    </button>
                </div>

                {success ? (
                    <div className="p-10 flex flex-col items-center text-center gap-3">
                        <div className="h-16 w-16 rounded-full bg-green-100 flex items-center justify-center">
                            <PartyPopper size={36} className="text-green-600" />
                        </div>
                        <h3 className="text-lg font-bold text-[#262261]">
                            Account Created
                        </h3>
                        <p className="text-sm text-gray-500">{success}</p>
                    </div>
                ) : (
                    <form onSubmit={createUser} className="p-6 space-y-5">

                        <div className="space-y-4">
                            <input
                                name="preferredName"
                                value={form.preferredName}
                                onChange={handleChange}
                                placeholder="Preferred Name (optional)"
                                className={inputClass}
                            />

                            <input
                                name="email"
                                type="email"
                                value={form.email}
                                onChange={handleChange}
                                placeholder="Email Address"
                                required
                                className={inputClass}
                            />

                            <input
                                name="password"
                                type="password"
                                minLength={8}
                                value={form.password}
                                onChange={handleChange}
                                placeholder="Temporary Password (min 8 characters)"
                                required
                                className={inputClass}
                            />
                        </div>

                        {error && (
                            <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
                                {error}
                            </p>
                        )}

                        <div className="flex justify-end gap-3 pt-3 border-t">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-600 hover:bg-gray-50 text-sm"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={loading}
                                className="px-5 py-2.5 rounded-xl bg-[#262261] hover:bg-[#393481] text-white text-sm font-medium disabled:opacity-50 transition-colors"
                            >
                                {loading ? "Creating..." : "Create Account"}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}