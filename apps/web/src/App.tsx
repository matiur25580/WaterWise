import { useCallback, useEffect, useState } from "react";
import InfrastructureWorkspace from "./InfrastructureWorkspace.js";
import MaintenanceWorkspace from "./MaintenanceWorkspace.js";
import WaterIntelligenceWorkspace from "./WaterIntelligenceWorkspace.js";
import LeakAndLossWorkspace from "./LeakAndLossWorkspace.js";
import WaterQualityExcursionWorkspace from "./WaterQualityExcursionWorkspace.js";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000/api/v1";
type User = { id: string; email: string; displayName: string };
type Membership = { _id: string; role: string; organization: { _id: string; name: string; slug: string; status: string } };

async function api(path: string, token?: string, init: RequestInit = {}) {
  const response = await fetch(`${API}${path}`, {
    ...init, credentials: "include",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers }
  });
  if (response.status === 204) return null;
  const body = await response.json();
  if (!response.ok) throw new Error(body.error?.message || "Request failed");
  return body.data;
}

export default function App() {
  const [token, setToken] = useState<string>();
  const [user, setUser] = useState<User>();
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [selected, setSelected] = useState<Membership>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadProfile = useCallback(async (accessToken: string) => {
    const result = await api("/auth/me", accessToken);
    setUser(result.user);
    setMemberships(result.memberships || []);
    setSelected((result.memberships || [])[0]);
  }, []);

  useEffect(() => {
    let active = true;
    api("/auth/refresh", undefined, { method: "POST" })
      .then(result => { if (active) { setToken(result.accessToken); return loadProfile(result.accessToken); } })
      .catch(() => undefined);
    return () => { active = false; };
  }, [loadProfile]);

  async function submitAuth(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const result = await api(`/auth/${mode === "register" ? "register" : "login"}`, undefined, {
        method: "POST", body: JSON.stringify(mode === "register" ? { email, password, displayName } : { email, password })
      });
      setToken(result.accessToken); setUser(result.user); await loadProfile(result.accessToken);
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to sign in"); }
    finally { setBusy(false); }
  }

  async function createOrganization(event: React.FormEvent) {
    event.preventDefault(); if (!token) return; setBusy(true); setError("");
    try {
      await api("/organizations", token, { method: "POST", body: JSON.stringify({ name: organizationName }) });
      setOrganizationName(""); await loadProfile(token);
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to create workspace"); }
    finally { setBusy(false); }
  }

  async function logout() {
    try { await api("/auth/logout", undefined, { method: "POST" }); } catch { /* clear local state regardless */ }
    setToken(undefined); setUser(undefined); setMemberships([]); setSelected(undefined);
  }

  if (!user) return (
    <main className="auth-shell">
      <section className="auth-card">
        <div className="brand"><span className="brand-mark">W</span><span>WaterWise</span></div>
        <p className="eyebrow">UTILITY OPERATIONS PLATFORM</p>
        <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="lead">Secure access for municipal utilities, water districts and infrastructure teams.</p>
        <div className="auth-tabs">
          <button className={mode === "login" ? "selected" : ""} onClick={() => setMode("login")}>Sign in</button>
          <button className={mode === "register" ? "selected" : ""} onClick={() => setMode("register")}>Create account</button>
        </div>
        <form onSubmit={submitAuth}>
          {mode === "register" && <label>Full name<input autoComplete="name" value={displayName} onChange={e => setDisplayName(e.target.value)} required minLength={2} maxLength={100} /></label>}
          <label>Work email<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
          <label>Password<input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={e => setPassword(e.target.value)} required minLength={12} maxLength={128} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in securely" : "Create account"}</button>
        </form>
        <p className="security-note">Passwords use bcrypt. Refresh credentials are held in HttpOnly cookies, not browser storage.</p>
      </section>
    </main>
  );

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">W</span><span>WaterWise</span></div>
        <p className="nav-label">WORKSPACE</p>
        <a className="nav-item active" href="#overview">Overview</a>
        <a className="nav-item active" href="#infrastructure">Infrastructure <small>Registry</small></a>
        <a className="nav-item" href="#field-operations">Field operations <small>Work orders</small></a>
        <a className="nav-item" href="#water-quality">Water quality <small>Samples & readings</small></a>
        <div className="sidebar-foot"><span className="status-dot" /> Authenticated session</div>
      </aside>
      <section className="content" id="overview">
        <header className="topbar"><span>Utility operations workspace</span><button className="text-button" onClick={logout}>Sign out</button></header>
        <div className="intro">
          <p className="eyebrow">SECURE UTILITY WORKSPACE</p>
          <h1>Welcome, {user.displayName.split(" ")[0]}.</h1>
          <p className="lead">Your access is determined by active utility memberships and assigned roles.</p>
        </div>
        {error && <div className="notice"><strong>Action needed</strong><span>{error}</span></div>}
        <section className="panel workspace-panel">
          <div>
            <p className="eyebrow">YOUR UTILITIES</p><h2>Organization workspaces</h2>
            <p className="panel-copy">Create a utility workspace or select one where you already have active membership.</p>
            <form className="inline-form" onSubmit={createOrganization}>
              <input aria-label="Utility name" placeholder="e.g. North District Water" value={organizationName} onChange={e => setOrganizationName(e.target.value)} required minLength={2} maxLength={120} />
              <button className="primary-button" disabled={busy || !organizationName.trim()}>Create utility</button>
            </form>
          </div>
          <div className="workspace-list">
            {memberships.length === 0 ? <p className="empty-state">No utility memberships yet. Create your first workspace to become its owner.</p> :
              memberships.map(item => <button key={item._id} className={selected?._id === item._id ? "workspace-item active" : "workspace-item"} onClick={() => setSelected(item)}>
                <span className="workspace-icon">W</span><span><strong>{item.organization.name}</strong><small>{item.role.replaceAll("_", " ")}</small></span><span className="chevron">›</span>
              </button>)}
          </div>
        </section>
        {selected && <div className="notice"><strong>{selected.organization.name}</strong><span>Active role: {selected.role.replaceAll("_", " ")} · Tenant context is resolved by the API from your verified membership.</span></div>}
        {selected && token && <InfrastructureWorkspace token={token} organizationId={selected.organization._id} role={selected.role} />}
        {selected && token && <MaintenanceWorkspace token={token} organizationId={selected.organization._id} role={selected.role} />}
        {selected && token && selected.role !== "customer_service_agent" && <WaterIntelligenceWorkspace token={token} organizationId={selected.organization._id} role={selected.role} />}
        {selected && token && selected.role !== "customer_service_agent" && <WaterQualityExcursionWorkspace token={token} organizationId={selected.organization._id} role={selected.role} />}
        {selected && token && selected.role !== "customer_service_agent" && <LeakAndLossWorkspace token={token} organizationId={selected.organization._id} role={selected.role} />}
        <div className="metric-grid">
          <article className="metric"><p>Identity</p><strong>Verified</strong><span>{user.email}</span></article>
          <article className="metric"><p>Active memberships</p><strong>{memberships.length}</strong><span>Organization-scoped access</span></article>
          <article className="metric"><p>Session security</p><strong>Protected</strong><span>Rotating refresh session</span></article>
        </div>
        <section className="panel">
          <div><p className="eyebrow">PLATFORM ROADMAP</p><h2>Build the operational backbone</h2><p className="panel-copy">Identity and tenant access are now available. Operational records will be introduced in later milestones.</p></div>
          <ol className="roadmap">
            <li className="complete"><span>01</span><div><strong>Enterprise foundation</strong><small>Application structure, API conventions and CI</small></div><em>Complete</em></li>
            <li className="complete"><span>02</span><div><strong>Identity & utility access</strong><small>Authentication, memberships and role permissions</small></div><em>Complete</em></li>
            <li className="complete"><span>03</span><div><strong>Infrastructure registry</strong><small>Utility assets, service zones and tenant-scoped inventory</small></div><em>In review</em></li>
            <li className="complete"><span>04</span><div><strong>Field maintenance & work orders</strong><small>Asset-linked maintenance requests, assignment and work history</small></div><em>In review</em></li>
            <li className="complete"><span>05</span><div><strong>Water quality sampling</strong><small>Sample collection, lab results and reference-band assessment</small></div><em>Complete</em></li>
            <li className="complete"><span>06</span><div><strong>Meter reading intelligence</strong><small>Cumulative readings, interval consumption and utility summaries</small></div><em>Complete</em></li>
            <li className="complete"><span>07</span><div><strong>Leak incident & response management</strong><small>Incident triage, technician assignment, repair work orders and response metrics</small></div><em>Implemented</em></li>
            <li className="complete"><span>08</span><div><strong>Water loss & NRW intelligence</strong><small>Meter-based water balance, non-revenue water snapshots and coverage-aware reporting</small></div><em>Implemented</em></li>
          </ol>
        </section>
        <footer>WaterWise · Smart Water Utility & Infrastructure Operations</footer>
      </section>
    </main>
  );
}
