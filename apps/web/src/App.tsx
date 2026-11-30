const metrics = [
  { label: "Registered assets", value: "—", note: "Asset registry is a future milestone" },
  { label: "Open leak incidents", value: "—", note: "Incident workflows are not connected" },
  { label: "Quality exceptions", value: "—", note: "No sampling data has been ingested" }
];

export default function App() {
  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">W</span><span>WaterWise</span></div>
        <p className="nav-label">WORKSPACE</p>
        <a className="nav-item active" href="#overview">Overview</a>
        <a className="nav-item" href="#infrastructure">Infrastructure <small>Planned</small></a>
        <a className="nav-item" href="#field-operations">Field operations <small>Planned</small></a>
        <a className="nav-item" href="#water-quality">Water quality <small>Planned</small></a>
        <div className="sidebar-foot"><span className="status-dot" /> Foundation environment</div>
      </aside>
      <section className="content" id="overview">
        <header className="topbar"><span>Utility operations workspace</span><span className="environment">DEVELOPMENT</span></header>
        <div className="intro">
          <p className="eyebrow">SMART WATER INFRASTRUCTURE</p>
          <h1>Operational clarity starts here.</h1>
          <p className="lead">A unified workspace for water utility teams, infrastructure assets and field operations.</p>
        </div>
        <div className="notice"><strong>Foundation preview</strong><span>Live utility data, authentication and operational modules are not enabled in this milestone.</span></div>
        <div className="metric-grid">{metrics.map((metric) => <article className="metric" key={metric.label}><p>{metric.label}</p><strong>{metric.value}</strong><span>{metric.note}</span></article>)}</div>
        <section className="panel">
          <div><p className="eyebrow">PLATFORM ROADMAP</p><h2>Build the operational backbone</h2><p className="panel-copy">WaterWise is being developed in dependency-ordered milestones. The current release establishes the application and delivery foundation.</p></div>
          <ol className="roadmap">
            <li className="complete"><span>01</span><div><strong>Enterprise foundation</strong><small>Application structure, API conventions and CI</small></div><em>In progress</em></li>
            <li><span>02</span><div><strong>Identity & utility access</strong><small>Organizations, memberships and role permissions</small></div><em>Planned</em></li>
            <li><span>03</span><div><strong>Infrastructure registry</strong><small>Assets, service zones and operational ownership</small></div><em>Planned</em></li>
          </ol>
        </section>
        <footer>WaterWise · Smart Water Utility & Infrastructure Operations</footer>
      </section>
    </main>
  );
}
