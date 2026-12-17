import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function MemberLogin() {
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const { setRole, setAdminRole } = useAuth();
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function tryLogin(url: string) {
        const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "login", email: email.trim(), password }),
        });
        const data = await res.json().catch(() => ({}));
        return { ok: res.ok, status: res.status, data };
    }
    
    async function handleLogin() {
        setError("");
        if (!email.trim() || !password) {
            setError("Please enter your email and password");
            return;
        }
    
        setLoading(true);
        try {
            // 1) try a member login
            const member = await tryLogin("/api/members");
            if (member.ok) {
                setRole("member");
                navigate("/Members/Homepage", { replace: true });
                return;
            }
            // anything other than "no match" (e.g. 403 pending approval, 500) is shown as-is
            if (member.status !== 401) {
                setError(member.data.error || "Login failed");
                return;
            }
    
            // 2) no member matched, so try an admin login
            const admin = await tryLogin("/api/admin");
            if (admin.ok) {
                setRole("admin");
                setAdminRole(admin.data.role ?? null);
                navigate("/Admin/Dashboard", { replace: true });
                return;
            }
     
            // neither matched: one generic message, so it doesn't reveal which side exists
            setError("Invalid email or password");
        } catch (e) {
            console.error("Login error:", e);
            setError("Something went wrong, please try again");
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

                {/* Login card */}
                <div className="bg-white/95 w-[clamp(280px,32vw,520px)] translate-y-12 rounded-[38px] px-[clamp(1.5rem,3vw,2.5rem)] py-[clamp(2rem,4vw,3.5rem)] text-center shadow-xl">

                    <h1 className="text-[#4B5563] text-[clamp(18px,1.8vw,26px)] font-bold leading-tight mb-[clamp(1.5rem,3vw,3rem)]">
                        Welcome Back!
                    </h1>

                    {/* Login buttons */}
                    <div className="flex flex-col gap-2">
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
                            Password
                        </label>

                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full border rounded-lg px-3 py-2"
                        />
{error && <p className="text-red-600 text-sm">{error}</p>}

<button
    onClick={handleLogin}
    disabled={loading}
    className="w-full bg-[#262261] hover:bg-[#393481] disabled:opacity-60 text-white py-[clamp(0.6rem,1vw,0.85rem)] rounded-xl text-[clamp(14px,1.3vw,18px)] transition-all duration-200 hover:-translate-y-0.5"
>
    {loading ? "Logging in..." : "Login"}
</button>

                        <p>Don't have an account? Register <Link to="/MemberRegister" className="underline">here</Link></p>

                    </div>

                </div>
            </main>

        </div>
    );
}