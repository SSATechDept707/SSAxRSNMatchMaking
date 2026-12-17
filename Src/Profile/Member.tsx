import { useState, useEffect, useRef } from "react";
import { Building2 } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import CreateAccountModal from "./createAssociateAcc";

interface Profile {
  id: number;
  email: string;
  is_rep: boolean;
  company_id: number;
  uen: string;
  company_name: string;
  location: string;
  logo_url: string | null;
  company_rep_name: string;
  company_rep_email: string;
}

interface Account {
  id: number;
  email: string;
  is_rep: boolean;
}

type Msg = { ok: boolean; text: string } | null;

const MAX_LOGO_BYTES = 2 * 1024 * 1024;

const labelClass = "text-sm text-[#4B5563]";
const inputClass = "w-full rounded-xl border border-gray-300 px-3 py-2 text-black";
const readOnlyClass = `${inputClass} bg-gray-100 text-gray-500 cursor-not-allowed`;
const cardClass = "bg-white rounded-[28px] p-6 mt-6 flex flex-col gap-3";

function Note({ msg }: { msg: Msg }) {
  if (!msg) return null;
  return <p className={`text-sm ${msg.ok ? "text-green-600" : "text-red-600"}`}>{msg.text}</p>;
}

// asks the API for a short-lived upload link, PUTs the file to it, returns the public URL
async function uploadImage(file: File, kind: "logo"): Promise<string> {
  const res = await fetch("/api/uploadUrl", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind, contentType: file.type, size: file.size }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Could not start upload");

  const put = await fetch(data.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });
  if (!put.ok) throw new Error("Upload failed");
  return data.publicUrl as string;
}

export default function Member() {
  const { setRole, logout } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [showCreate, setShowCreate] = useState(false);

  const [company, setCompany] = useState({ companyName: "", location: "", repName: "" });
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState({ current: "", next: "" });
  const [transfer, setTransfer] = useState({ targetId: "", repName: "", password: "" });

  const [companyMsg, setCompanyMsg] = useState<Msg>(null);
  const [loginMsg, setLoginMsg] = useState<Msg>(null);
  const [transferMsg, setTransferMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState<"" | "company" | "login" | "transfer" | "logo">("");
  const fileRef = useRef<HTMLInputElement>(null);

  function fillForm(p: Profile) {
    setProfile(p);
    setCompany({ companyName: p.company_name, location: p.location, repName: p.company_rep_name });
    setEmail(p.email);
  }

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const meRes = await fetch("/api/members");
        if (meRes.status === 401) {
          setRole(null);
          return;
        }
        if (!meRes.ok) throw new Error("request failed");
        const me: Profile = await meRes.json();

        let accs: Account[] = [];
        if (me.is_rep) {
          const aRes = await fetch("/api/members?accounts=true");
          if (aRes.ok) accs = await aRes.json();
        }

        if (!cancelled) {
          fillForm(me);
          setAccounts(accs);
          setLoadState("ready");
        }
      } catch (e) {
        console.error(e);
        if (!cancelled) setLoadState("error");
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [setRole]);


  async function refreshAccounts() {
    const res = await fetch("/api/members?accounts=true");
    if (res.ok) setAccounts(await res.json());
  }


  async function patch(payload: Record<string, unknown>) {
    const res = await fetch("/api/members", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    // a 401 from a wrong password shouldn't log the user out
    const sendsPassword = "currentPassword" in payload || "password" in payload;
    if (res.status === 401 && !sendsPassword) setRole(null);
    if (!res.ok) throw new Error(data.error || "Couldn't save changes");
    return data as Profile;
  }

  // rep: company details
  async function handleSaveCompany(e: React.FormEvent) {
    e.preventDefault();
    setCompanyMsg(null);
    if (!profile) return;

    const payload: Record<string, unknown> = {};
    if (company.companyName.trim() !== profile.company_name) payload.companyName = company.companyName.trim();
    if (company.location.trim() !== profile.location) payload.location = company.location.trim();
    if (company.repName.trim() !== profile.company_rep_name) payload.repName = company.repName.trim();

    if (!Object.keys(payload).length) {
      setCompanyMsg({ ok: false, text: "Nothing to update" });
      return;
    }

    setBusy("company");
    try {
      fillForm(await patch(payload));
      setCompanyMsg({ ok: true, text: "Company details updated" });
    } catch (err) {
      setCompanyMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy("");
    }
  }

  async function handleLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;

    setCompanyMsg(null);
    if (file.size > MAX_LOGO_BYTES) {
      setCompanyMsg({ ok: false, text: "Logo must be 2 MB or smaller" });
      input.value = "";
      return;
    }

    setBusy("logo");
    try {
      const url = await uploadImage(file, "logo");
      setProfile(await patch({ logoUrl: url })); // setProfile only, so unsaved typing isn't wiped
      setCompanyMsg({ ok: true, text: "Logo updated" });
    } catch (err) {
      setCompanyMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy("");
      input.value = "";
    }
  }

  // any member: own email + password
  async function handleSaveLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginMsg(null);
    if (!profile) return;

    const payload: Record<string, unknown> = {};
    if (email.trim().toLowerCase() !== profile.email.toLowerCase()) payload.email = email.trim();

    if (pw.current || pw.next) {
      if (!pw.current || !pw.next) {
        setLoginMsg({ ok: false, text: "Fill in both password fields" });
        return;
      }
      payload.currentPassword = pw.current;
      payload.newPassword = pw.next;
    }

    if (!Object.keys(payload).length) {
      setLoginMsg({ ok: false, text: "Nothing to update" });
      return;
    }

    setBusy("login");
    try {
      fillForm(await patch(payload));
      setPw({ current: "", next: "" });
      setLoginMsg({ ok: true, text: "Login details updated" });
    } catch (err) {
      setLoginMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy("");
    }
  }

  // rep: hand the rep role to someone else
  async function handleTransfer(e: React.FormEvent) {
    e.preventDefault();
    setTransferMsg(null);
    if (!transfer.targetId || !transfer.repName.trim() || !transfer.password) {
      setTransferMsg({ ok: false, text: "Pick an account, enter their name and confirm your password" });
      return;
    }
    if (!window.confirm("You will lose rep access. This can't be undone by you. Continue?")) return;

    setBusy("transfer");
    try {
      const updated = await patch({
        transferTo: Number(transfer.targetId),
        repName: transfer.repName.trim(),
        password: transfer.password,
      });
      fillForm(updated); // is_rep is now false, so the rep-only sections disappear
      setAccounts([]);
      setTransfer({ targetId: "", repName: "", password: "" });
    } catch (err) {
      setTransferMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy("");
    }
  }


  const isRep = !!profile?.is_rep;
  const greetName = isRep
    ? profile?.company_rep_name.split(" ")[0]
    : profile?.email.split("@")[0];
  const others = accounts.filter((a) => !a.is_rep);

  return (
    <div className="min-h-screen w-full bg-[#262261] text-white pb-12">
      <header className="h-[60px] shrink-0 bg-white flex items-center justify-between px-6 z-10">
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
        <div className="flex flex-col text-black items-center gap-1">
          <span className="text-xs font-semibold">hello, {greetName ?? "there"}!</span>
          <button type="button" onClick={logout} className="text-[11px] underline text-gray-500">
            Log out
          </button>
        </div>
      </header>

      <main className="px-[clamp(1.5rem,5vw,4.5rem)] mt-6 max-w-[900px]">
        <button
          type="button"
          onClick={() => window.history.back()}
          className="text-sm text-white/70 hover:text-white underline"
        >
          ← Back
        </button>
        <h1 className="text-[clamp(22px,2.4vw,32px)] font-medium mt-2">My Profile</h1>

        {loadState === "loading" && <p className="text-white/60 mt-6">Loading...</p>}
        {loadState === "error" && (
          <p className="text-white/60 mt-6">Couldn't load your profile. Please refresh the page.</p>
        )}

        {loadState === "ready" && profile && (
          <>
            {/* 1. company details: editable for the rep, read-only for everyone else */}
            <form onSubmit={handleSaveCompany} className={cardClass}>
              <h2 className="text-[#4B5563] text-lg font-bold">Company details</h2>

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={!isRep || busy === "logo"}
                  aria-label="Change company logo"
                  className="shrink-0 rounded-xl disabled:opacity-60"
                >
                  {profile.logo_url ? (
                    <img src={profile.logo_url} alt="Company logo" className="h-28 w-28 rounded-xl object-contain" />
                  ) : (
                    <Building2 className="h-28 w-28 text-[#4B5563]" />
                  )}
                </button>
                <input
                  type="file"
                  hidden
                  ref={fileRef}
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogo}
                />
                {isRep && (
                  <p className="text-sm text-gray-500">
                    {busy === "logo" ? "Uploading..." : "Click the logo to change it (JPG, PNG or WebP, max 2 MB)"}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <label className={labelClass}>UEN</label>
                <input type="text" disabled value={profile.uen} className={readOnlyClass} />
              </div>
              <div className="flex flex-col gap-2">
                <label className={labelClass}>Company name</label>
                <input
                  type="text"
                  disabled={!isRep}
                  value={company.companyName}
                  onChange={(e) => setCompany((c) => ({ ...c, companyName: e.target.value }))}
                  className={isRep ? inputClass : readOnlyClass}
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className={labelClass}>Location</label>
                <input
                  type="text"
                  disabled={!isRep}
                  value={company.location}
                  onChange={(e) => setCompany((c) => ({ ...c, location: e.target.value }))}
                  className={isRep ? inputClass : readOnlyClass}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-2">
                  <label className={labelClass}>Representative name</label>
                  <input
                    type="text"
                    disabled={!isRep}
                    value={company.repName}
                    onChange={(e) => setCompany((c) => ({ ...c, repName: e.target.value }))}
                    className={isRep ? inputClass : readOnlyClass}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label className={labelClass}>Representative email</label>
                  <input type="text" disabled value={profile.company_rep_email} className={readOnlyClass} />
                </div>
              </div>

              <Note msg={companyMsg} />
              {isRep && (
                <button
                  type="submit"
                  disabled={busy === "company" || busy === "logo"}
                  className="self-start bg-[#262261] hover:bg-[#393481] disabled:opacity-60 text-white px-6 py-2 rounded-xl transition-colors"
                >
                  {busy === "company" ? "Saving..." : "Save company details"}
                </button>
              )}
            </form>
            <button>
            </button>

            {/* 2. own login: everyone */}
            <form onSubmit={handleSaveLogin} className={cardClass}>
              <h2 className="text-[#4B5563] text-lg font-bold">Login Details</h2>
              <div className="flex flex-col gap-2">
                <label className={labelClass}>Email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-2">
                  <label className={labelClass}>Current password</label>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={pw.current}
                    onChange={(e) => setPw((p) => ({ ...p, current: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label className={labelClass}>New password (min 8 characters)</label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={pw.next}
                    onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>
              <Note msg={loginMsg} />
              <button
                type="submit"
                disabled={busy === "login"}
                className="self-start bg-[#262261] hover:bg-[#393481] disabled:opacity-60 text-white px-6 py-2 rounded-xl transition-colors"
              >
                {busy === "login" ? "Saving..." : "Save login details"}
              </button>
            </form>
            {isRep && (
  <div className={cardClass}>
    <div className="flex items-center justify-between">
      <h2 className="text-[#4B5563] text-lg font-bold">
        Company accounts
      </h2>
      <span className="text-sm text-gray-500">
        {accounts.length} accounts
      </span>
    </div>

    <p className="text-sm text-gray-500">
      Manage login accounts registered under your company.
    </p>

    <div className="border border-gray-200 rounded-xl overflow-hidden mt-2">
      {accounts.map((account) => (
        <div
          key={account.id}
          className="flex items-center justify-between gap-3 p-4 border-b last:border-b-0 border-gray-200"
        >
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-800 break-all">
              {account.email}
            </p>

            <p className="text-xs text-gray-500 mt-1">
              {account.is_rep
                ? "Company Representative"
                : "Associate Account"}
            </p>
          </div>

          <span
            className={`shrink-0 text-xs px-3 py-1 rounded-full ${
              account.is_rep
                ? "bg-purple-100 text-purple-700"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            {account.is_rep ? "Representative" : "Associate"}
          </span>
        </div>
      ))}
    </div>

    <button
      type="button"
      onClick={() => setShowCreate(true)}
      className="self-start bg-[#262261] hover:bg-[#393481] text-white px-6 py-2 rounded-xl transition-colors mt-2"
    >
      + Create account
    </button>
  </div>
)}
            {/* 3. transfer rep: rep only */}
            {isRep && (
              <form onSubmit={handleTransfer} className={cardClass}>
                <h2 className="text-[#4B5563] text-lg font-bold">Transfer representative role</h2>
                {others.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    Create another account for your company first, then you can hand the role over to it.
                  </p>
                ) : (
                  <>
                    <div className="flex flex-col gap-2">
                      <label className={labelClass}>New representative account</label>
                      <select
                        value={transfer.targetId}
                        onChange={(e) => setTransfer((t) => ({ ...t, targetId: e.target.value }))}
                        className={inputClass}
                      >
                        <option value="">Select an account</option>
                        {others.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.email}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="flex flex-col gap-2">
                        <label className={labelClass}>Their full name</label>
                        <input
                          type="text"
                          value={transfer.repName}
                          onChange={(e) => setTransfer((t) => ({ ...t, repName: e.target.value }))}
                          className={inputClass}
                        />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className={labelClass}>Your password</label>
                        <input
                          type="password"
                          autoComplete="current-password"
                          value={transfer.password}
                          onChange={(e) => setTransfer((t) => ({ ...t, password: e.target.value }))}
                          className={inputClass}
                        />
                      </div>
                    </div>
                    <Note msg={transferMsg} />
                    <button
                      type="submit"
                      disabled={busy === "transfer"}
                      className="self-start border border-red-600 text-red-600 hover:bg-red-50 disabled:opacity-60 px-6 py-2 rounded-xl transition-colors"
                    >
                      {busy === "transfer" ? "Transferring..." : "Transfer role"}
                    </button>
                  </>
                )}
              </form>
            )}
          </>
        )}
      </main>
      {showCreate && (
  <CreateAccountModal
    onClose={() => setShowCreate(false)}
    onSuccess={() => {
      setShowCreate(false);
      refreshAccounts();
    }}
  />
)}
    </div>
  );
}