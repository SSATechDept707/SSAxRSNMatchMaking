import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import TermsAndConditions from "./TermsCondModal";
import PasswordValidation from "../shared/PasswordValidation";

// Mirrors the server-side check: optional leading +, digits/spaces/dashes/dots/brackets, 8-15 digits.
function validateNumber(value: string): string | null {
    const raw = value.trim();
    if (!raw) return "Phone number is required";
    if (raw.length > 20) return "Phone number is too long";
    if (!/^\+?[\d\s\-().]+$/.test(raw)) {
        return "Phone number can only contain digits, spaces, dashes, brackets and an optional leading +";
    }
    const digits = raw.replace(/\D/g, "");
    if (digits.length < 8 || digits.length > 15) {
        return "Phone number must have between 8 and 15 digits";
    }
    if (raw.startsWith("+") && digits.startsWith("0")) {
        return "Phone number has an invalid country code";
    }
    return null;
}


export default function CandidateRegister() {
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [name, setName] = useState("");
    const [number, setNumber] = useState("");
    const [pastJobRole, setpastJobRole] = useState("");
    const [prefName, setPrefName] = useState("");
    const [candCat, setCandCat] = useState<"retiree" | "referral" | "">("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const { setRole } = useAuth();
    const [showTerms, setShowTerms] = useState(false);
    const [acceptedTerms, setAcceptedTerms] = useState(false);

    const passwordChecks = PasswordValidation(password);

    async function handleRegister() {
        setError("");

        if (!Object.values(passwordChecks).every(Boolean)) {
            setError("Please meet all passwords requirements.");
            return;
        }

        const passwordError = PasswordValidation(password)

        if (passwordError) {
            setError(passwordError);
            return;
        }

        const numberError = validateNumber(number);
        if (numberError) {
            setError(numberError);
            return;
        }

        setLoading(true);
        try {
            const res = await fetch("/api/candidates", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, password, number: number.trim(), pastJobRole, prefName, candCat }),
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data.error || "Registration failed");
                return;
            }
            setRole("candidate");
            navigate("/Candidates/Homepage", { replace: true });

        } catch {
            setError("Network error, please try again");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="min-h-screen w-full flex flex-col">

            {/* White top navigation bar */}
            <header className="h-[60px] shrink-0 bg-white flex items-center px-6 z-10">
                <img
                    src="/images/SSA-logo.png"
                    alt="Singapore Shipping Association"
                    className="w-[150px] h-[55px] object-contain"
                />
                <img
                    src="/images/MPA (logo).png"
                    alt="MPA"
                    className="w-[150px] h-[55px] object-contain"
                />
                <img
                    src="/images/SMOU logo.png"
                    alt="SMOU"
                    className="w-[150px] h-[55px] object-contain"
                />
                <img
                    src="/images/RSN logo.png"
                    alt="RSN"
                    className="w-[150px] h-[55px] object-contain"
                />
            </header>

            {/* Purple background with image overlay */}
            <main
                className="flex-1 min-h-[calc(100vh-60px)] flex items-center justify-center bg-[#262261] bg-cover bg-center bg-no-repeat px-5"
                style={{
                    backgroundImage: `
            linear-gradient(
              rgba(38, 34, 97, 0.35),
              rgba(38, 34, 97, 0.45)
            ),
            url('/images/Background.png')
          `
                }}
            >

                {/* Registration card */}
                <div className="bg-white/95 w-[clamp(280px,32vw,520px)] translate-y-12 rounded-[38px] px-[clamp(1.5rem,3vw,2.5rem)] py-[clamp(2rem,4vw,3.5rem)] text-center shadow-xl">

                    <h1 className="text-[#4B5563] text-[clamp(18px,1.8vw,26px)] font-bold leading-tight mb-[clamp(1.5rem,3vw,3rem)]">
                        Register as a Candidate
                    </h1>

                    <div className="flex flex-col gap-2">
                        <label className="block text-xs font-semibold text-gray-600">
                            Full Name As Per NRIC
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full border rounded-lg px-3 py-2"
                        />
                        <label className="block text-xs font-semibold text-gray-600">
                            Preferred Name
                        </label>
                        <input
                            type="text"
                            value={prefName}
                            onChange={(e) => setPrefName(e.target.value)}
                            className="w-full border rounded-lg px-3 py-2"
                        />

                        <label className="block text-xs font-semibold text-gray-600">
                            Email
                        </label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full border rounded-lg px-3 py-2"
                        />

                        <label className="block text-xs font-semibold text-gray-600">
                            Phone Number
                        </label>
                        <input
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            placeholder=""
                            maxLength={20}
                            value={number}
                            onChange={(e) => setNumber(e.target.value)}
                            className="w-full border rounded-lg px-3 py-2"
                        />
                        <label className="block text-xs font-semibold text-gray-600">
                            Current Designation
                        </label>
                        <input
                            type="text"
                            value={pastJobRole}
                            onChange={(e) => setpastJobRole(e.target.value)}
                            className="w-full border rounded-lg px-3 py-2"
                        />
                        <div className="flex flex-col gap-2 text-sm text-gray-600">
                            <span  className="block text-xs font-semibold text-gray-600">Candidate Category</span>

                            <label htmlFor="isRetiree" className="flex items-start gap-2.5 cursor-pointer">
                                <input
                                    type="radio"
                                    id="isRetiree"
                                    name="candidateCategory"
                                    value="retiree"
                                    checked={candCat === "retiree"}
                                    onChange={() => setCandCat("retiree")}
                                    className="mt-1 accent-[#262261] cursor-pointer"
                                />
                                Senior Retirees Transition (Age 45–55)
                            </label>

                            <label htmlFor="isReferral" className="flex items-start gap-2.5 cursor-pointer">
                                <input
                                    type="radio"
                                    id="isReferral"
                                    name="candidateCategory"
                                    value="referral"
                                    checked={candCat === "referral"}
                                    onChange={() => setCandCat("referral")}
                                    className="mt-1 accent-[#262261] cursor-pointer"
                                />
                                RSN Referrals (Age under 45)
                            </label>
                        </div>

                        <label className="block text-xs font-semibold text-gray-600">
                            Password
                        </label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full border rounded-lg px-3 py-2"
                        />
                        <div className="space-y-0.5 text-left">

                            {[
                                {
                                    label: "At least 8 characters",
                                    valid: passwordChecks.hasLength
                                },
                                {
                                    label: "At least one uppercase letter",
                                    valid: passwordChecks.hasUppercase
                                },
                                {
                                    label: "At least one lowercase letter",
                                    valid: passwordChecks.hasLowercase
                                },
                                {
                                    label: "At least one number",
                                    valid: passwordChecks.hasNumber
                                },
                                {
                                    label: "At least one special character",
                                    valid: passwordChecks.hasSpecial
                                }
                            ].map((item) => (

                                <div key={item.label} className="flex items-center gap-2">

                                    <span className={item.valid ? "text-emerald-600" : "text-red-400"}>
                                        {item.valid ? "✓" : "x"}
                                    </span>

                                    <span className={`text-xs ${item.valid ? "text-emerald-600" : "text-red-500"}`}>
                                        {item.label}
                                    </span>

                                </div>

                            ))}

                        </div>

                        {error && <p className="text-red-600 text-sm">{error}</p>}


                        <div className="flex items-start gap-2.5 text-sm text-gray-700">

                            <input
                                type="checkbox"
                                id="terms"
                                checked={acceptedTerms}
                                onChange={(e) => setAcceptedTerms(e.target.checked)}
                                className="mt-1 accent-[#262261] cursor-pointer"
                            />

                            <label htmlFor="terms">
                                I have read and agree to the{" "}
                                <button
                                    type="button"
                                    onClick={() => setShowTerms(true)}
                                    className="text-[#393481] font-semibold underline hover:text-[#5b55a5]"
                                >
                                    Terms & Conditions
                                </button>.
                            </label>

                        </div>

                        <button
                            onClick={handleRegister}
                            disabled={loading || !acceptedTerms}
                            className="w-full bg-[#262261] hover:bg-[#393481] disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-[clamp(0.6rem,1vw,0.85rem)] rounded-xl text-[clamp(14px,1.3vw,18px)] transition-all duration-200 hover:-translate-y-0.5"
                        >
                            {loading ? "Registering..." : "Register"}
                        </button>

                        {showTerms && (
                            <TermsAndConditions
                                onClose={() => setShowTerms(false)}
                            />
                        )}

                        <p>Already have an account? Login <Link to="/CandidateLogin" className="underline">here</Link></p>
                    </div>

                </div>
            </main>
        </div>
    );
}