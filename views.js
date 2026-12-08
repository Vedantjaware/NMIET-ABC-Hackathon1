// NMIET Campus Connect — Page Views
(function () {
  const C = window.NCC_CONFIG;
  const S = window.NCC_STORE;
  const UI = window.NCC_UI;
  const esc = UI.esc;

  function home(ctx) {
    const me = ctx.me;
    const greet = UI.getGreeting(me);
    const heroTab = ctx.pend.heroTab || "triage";
    const ctaTarget = !me
      ? "login"
      : { student: "report", coordinator: "coord", admin: "analytics", staff: "tasks" }[me.role];
    const ctaLabel = me ? `Open ${UI.roleLabel(me.role)} Dashboard` : "Get Started · Sign In";

    const complaintsCount = Object.keys(S.state.complaints).length;
    const resolvedCount = Object.values(S.state.complaints).filter((c) => c.status === "Resolved").length;
    const activeItemsCount = Object.values(S.state.items).filter((i) => i.status === "Available" || i.status === "Claimed").length;
    const matchesCount = window.NCC_INTEL ? window.NCC_INTEL.findLostFoundMatches(S.state.items).length : 0;

    const previewContent = heroTab === "triage" ? `
      <div class="showcase-body">
        <div class="card-top">
          ${UI.priorityBadge("Urgent", true)}
          ${UI.badge("Under Review")}
        </div>
        <div class="showcase-title">Wing A · Floor 2 · Classroom 204</div>
        <p class="muted">Smart engine flags safety keywords and warns students if a similar open report already exists nearby—without blocking anyone.</p>
      </div>
    ` : heroTab === "match" ? `
      <div class="showcase-body">
        <div class="card-top">
          ${UI.confidenceBadge("Strong possible match", 84)}
        </div>
        <div class="showcase-title">Blue Water Bottle · Wing C Library</div>
        <p class="muted">Compares item name, colour, traits, location &amp; date, then opens private verification chat—phone numbers stay hidden.</p>
      </div>
    ` : `
      <div class="showcase-body">
        <div class="showcase-title">5-Stage Resolution Timeline</div>
        <div class="mini-steps">
          <span class="mini-step done">✓ Submitted</span>
          <span class="mini-step done">✓ Under Review</span>
          <span class="mini-step done">✓ Assigned</span>
          <span class="mini-step current">● In Progress</span>
          <span class="mini-step">○ Resolved</span>
        </div>
        <p class="muted">Every stage records exact timestamps and who handled the update.</p>
      </div>
    `;

    return `<section class="card hero-card hero-creative">
      <div class="hero-grid">
        <div class="hero-main">
          <div class="greeting-pill"><span aria-hidden="true">${greet.icon}</span> ${esc(greet.text)}</div>
          <div class="hero-badge">NMIET Smart Campus Portal</div>
          <h1>NMIET <span class="gradient-text">Campus Connect</span></h1>
          <p class="lead">One intelligent campus workspace for structured issue reporting, smart urgency triage, Lost &amp; Found matching, and privacy-first student chat.</p>
          <div class="hero-actions">
            <button class="btn btn-primary" data-go="${ctaTarget}">${esc(ctaLabel)}</button>
            ${me ? `<button class="btn btn-secondary" data-go="profile">My Profile</button>` : ""}
            ${me && me.role === "student" ? `<button class="btn btn-ghost" data-go="lf">Lost &amp; Found</button>` : ""}
          </div>
          <div class="pulse-strip">
            <div class="pulse-item"><strong>${complaintsCount}</strong><span>Reports</span></div>
            <div class="pulse-item"><strong>${resolvedCount}</strong><span>Resolved</span></div>
            <div class="pulse-item"><strong>${activeItemsCount}</strong><span>L&amp;F Active</span></div>
            <div class="pulse-item"><strong>${matchesCount}</strong><span>Matches</span></div>
          </div>
        </div>

        <div class="showcase-card">
          <div class="showcase-head">
            <span class="showcase-dot"></span>
            <span class="showcase-label">Interactive Platform Preview</span>
          </div>
          <div class="showcase-tabs" role="tablist">
            <button type="button" class="stab ${heroTab === "triage" ? "active" : ""}" data-hero-tab="triage">Smart Triage</button>
            <button type="button" class="stab ${heroTab === "match" ? "active" : ""}" data-hero-tab="match">L&amp;F Match</button>
            <button type="button" class="stab ${heroTab === "timeline" ? "active" : ""}" data-hero-tab="timeline">Timeline</button>
          </div>
          ${previewContent}
        </div>
      </div>
    </section>

    <section class="grid-4-features">
      <article class="card feature-card feature-accent-blue">
        <div class="feature-icon" aria-hidden="true">🛠️</div>
        <h3>Duplicate-Aware Reporting</h3>
        <p class="muted">Wing → Floor → Location &amp; Classroom selectors with real-time duplicate alerts before you submit.</p>
      </article>
      <article class="card feature-card feature-accent-amber">
        <div class="feature-icon" aria-hidden="true">⚡</div>
        <h3>Smart Priority Triage</h3>
        <p class="muted">Rule-based Urgent/High/Medium/Low recommendations with safety highlights and coordinator overrides.</p>
      </article>
      <article class="card feature-card feature-accent-emerald">
        <div class="feature-icon" aria-hidden="true">🎒</div>
        <h3>Lost &amp; Found Matching</h3>
        <p class="muted">Finds possible item matches by name, colour, traits, wing &amp; date with private in-app verification chat.</p>
      </article>
      <article class="card feature-card feature-accent-purple">
        <div class="feature-icon" aria-hidden="true">📈</div>
        <h3>Live Resolution Timeline</h3>
        <p class="muted">Track every complaint across 5 transparent stages with timestamps and elapsed duration.</p>
      </article>
    </section>

    <section class="card demo-notice">
      <div class="intel-head">
        <div>
          <h3>Quick Role Access &amp; Demo Status</h3>
          <p class="muted">
            ${S.isSupabaseConfigured()
              ? "Connected to configured Supabase project."
              : "Running in local <strong>Demo Mode</strong> (browser storage, test OTP <code>123456</code>)."}
          </p>
        </div>
        ${!me ? `<button class="btn btn-secondary btn-sm" data-go="login">Student Sign-Up</button>` : ""}
      </div>
      <div class="demo-pills">
        <button type="button" class="chip chip-btn" data-quick-login="9000000001">Admin: <code>9000000001</code></button>
        <button type="button" class="chip chip-btn" data-quick-login="9000000002">Coordinator: <code>9000000002</code></button>
        <button type="button" class="chip chip-btn" data-quick-login="9000000003">Staff: <code>9000000003</code></button>
        <span class="chip">OTP: <code>123456</code></span>
      </div>
    </section>`;
  }

  function login(ctx) {
    const p = ctx.pend;
    return `<section class="card auth-card">
      <h2>Login / Student Sign-Up</h2>
      <p class="muted">Demo OTP Mode active (no SMS gateway configured): enter <code>123456</code> after requesting OTP.</p>
      ${UI.alertBanner(ctx.flash)}

      <div class="field">
        <label for="mob">10-Digit Mobile Number <span class="req">*</span></label>
        <input id="mob" inputmode="numeric" maxlength="10" placeholder="e.g. 9876543210" value="${esc(p.mob || "")}" ${p.otpSent ? "readonly" : ""}>
      </div>

      ${!p.otpSent ? `
        <div class="demo-quick">
          <span class="muted">Quick fill demo role:</span>
          <button type="button" class="btn btn-xs btn-ghost" data-demo="9000000001">Admin</button>
          <button type="button" class="btn btn-xs btn-ghost" data-demo="9000000002">Coordinator</button>
          <button type="button" class="btn btn-xs btn-ghost" data-demo="9000000003">Staff</button>
        </div>
      ` : `
        <div class="field">
          <label for="otp">One-Time Password (OTP) <span class="req">*</span></label>
          <input id="otp" inputmode="numeric" maxlength="6" placeholder="Enter 123456" value="${esc(p.otpVal || "")}">
        </div>

        ${p.isNew ? `
          <div class="divider-label">New Student Registration</div>
          <div class="field">
            <label for="sname">Full Name <span class="req">*</span></label>
            <input id="sname" maxlength="60" placeholder="e.g. Aarav Sharma" value="${esc(p.name || "")}">
          </div>
          <div class="form-grid">
            <div class="field">
              <label for="syear">Academic Year <span class="req">*</span></label>
              <select id="syear">
                <option value="">Select year</option>
                ${C.academicYears.map((y) => `<option value="${y}" ${p.year === y ? "selected" : ""}>${y} Year</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="sdiv">Division <span class="req">*</span></label>
              <input id="sdiv" maxlength="1" placeholder="e.g. B" value="${esc(p.division || "")}">
            </div>
            <div class="field">
              <label for="sroll">Roll Number (2 digits) <span class="req">*</span></label>
              <input id="sroll" maxlength="2" inputmode="numeric" placeholder="e.g. 07 or 24" value="${esc(p.roll || "")}">
            </div>
          </div>
        ` : `
          <p class="muted">Signing in as <strong>${esc(p.existingName || "Registered User")}</strong> (${esc(UI.roleLabel(p.existingRole))}).</p>
        `}
      `}

      <div class="btn-row">
        <button type="button" class="btn btn-primary" id="authAction">
          ${p.otpSent ? "Verify &amp; Continue" : "Send OTP"}
        </button>
        ${p.otpSent ? `<button type="button" class="btn btn-ghost" id="authReset">Change Number</button>` : ""}
      </div>
    </section>`;
  }

  function renderDupeBanner(dupes) {
    if (!dupes || !dupes.length) return "";
    return `<div class="alert alert-warn dup-box" role="alert">
      <strong>A similar issue may already have been reported at this location.</strong>
      <p>Would you like to view its status or submit a separate report?</p>
      <ul class="dupe-list">
        ${dupes.slice(0, 3).map((d) => {
          const item = d.complaint || d;
          return `<li class="dupe-item">
            <div>
              ${UI.badge(item.status)}
              ${d.score ? `<span class="badge badge-muted">${d.score}% similar</span>` : ""}
              <span>${esc(item.desc.slice(0, 100))}${item.desc.length > 100 ? "…" : ""}</span>
              <div class="muted">${esc(d.explanation || `${item.wing} · ${item.locationLabel || item.room} · ${UI.formatTime(item.t)}`)}</div>
            </div>
            <button type="button" class="btn btn-xs btn-secondary" data-view-existing="${esc(item.id)}">View Existing Complaint</button>
          </li>`;
        }).join("")}
      </ul>
    </div>`;
  }

  function report(ctx) {
    const p = ctx.pend;
    const dupes = p.dupes || [];
    return `<section class="card">
      <div class="section-head">
        <div>
          <h2>Report a Campus Issue</h2>
          <p class="muted">Select the exact location and describe the issue. Priority and category are analyzed automatically for coordinators.</p>
        </div>
      </div>
      ${UI.alertBanner(ctx.flash)}

      <form id="complaintForm" novalidate>
        ${UI.renderLocationSelector("c_", p.loc || {})}

        <div class="field">
          <label for="cdesc">Issue Description <span class="req">*</span></label>
          <textarea id="cdesc" rows="4" maxlength="600" placeholder="Describe what is broken, unclean, or needs attention...">${esc(p.desc || "")}</textarea>
        </div>

        ${UI.photoField("cphoto")}

        <div id="dupePreview">${renderDupeBanner(dupes)}</div>

        <div class="btn-row">
          <button type="submit" class="btn btn-primary" id="csubmit">
            ${dupes.length ? "Continue Submitting New Complaint" : "Submit Complaint"}
          </button>
        </div>
      </form>
    </section>`;
  }

  function mine(ctx) {
    const list = S.getVisibleComplaints(ctx.me);
    const selectedId = ctx.selectedComplaintId && list.some((c) => c.id === ctx.selectedComplaintId)
      ? ctx.selectedComplaintId
      : (list[0] ? list[0].id : null);

    return `<section class="page-head">
      <div>
        <h2>My Complaints</h2>
        <p class="muted">Select any complaint below to inspect its live resolution timeline and timestamps.</p>
      </div>
      <button class="btn btn-primary btn-sm" data-go="report">+ New Report</button>
    </section>
    ${UI.alertBanner(ctx.flash)}
    ${list.length ? `<div class="stack">${list.map((c) => {
      const isSelected = c.id === selectedId;
      return `<article class="card complaint-card ${isSelected ? "card-selected" : ""}">
        <div class="card-top">
          ${UI.badge(c.status)}
          ${UI.priorityBadge(c.priority || c.suggestedPriority, c.safetyFlag)}
          <span class="loc-crumb">${esc(c.wing)} › ${esc(c.floor)} › ${esc(c.locationLabel || c.room)}</span>
          <span class="muted time-right">${UI.formatTime(c.t)}</span>
        </div>
        <p class="body-text">${esc(c.desc)}</p>
        ${c.photo ? `<img class="thumb" src="${c.photo}" alt="Photo of reported issue">` : ""}
        <div class="btn-row">
          <button type="button" class="btn btn-sm ${isSelected ? "btn-secondary" : "btn-ghost"}" data-toggle-timeline="${esc(c.id)}">
            ${isSelected ? "Hide Timeline" : "View Resolution Timeline"}
          </button>
        </div>
        ${isSelected ? UI.renderComplaintTimeline(c) : ""}
      </article>`;
    }).join("")}</div>` : `<div class="card empty-state"><p>You haven't submitted any complaints yet.</p><button class="btn btn-primary" data-go="report">Report an Issue</button></div>`}`;
  }

  function coord(ctx) {
    const p = ctx.pend;
    const all = S.getVisibleComplaints(ctx.me);
    const staffList = S.getStaffList();
    const wings = (S.state.campus.wings || []).map((w) => w.name);

    const q = (p.cq || "").toLowerCase();
    const fs = p.cfs || "";
    const fp = p.cfp || "";
    const fw = p.cfw || "";
    const sortBy = p.csort || "urgency";

    // Priority counts across open complaints
    const prioCounts = { Urgent: 0, High: 0, Medium: 0, Low: 0 };
    all.filter((c) => c.status !== "Resolved" && c.status !== "Rejected").forEach((c) => {
      const pr = c.priority || c.suggestedPriority || "Medium";
      if (prioCounts[pr] !== undefined) prioCounts[pr] += 1;
    });

    const filtered = all
      .filter((c) => {
        if (fs && c.status !== fs) return false;
        if (fp && (c.priority || c.suggestedPriority) !== fp) return false;
        if (fw && c.wing !== fw) return false;
        if (q) {
          const hay = `${c.desc} ${c.wing} ${c.floor} ${c.locationLabel || c.room} ${c.studentName || ""} ${c.uid} ${c.priority || ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "urgency" && window.NCC_INTEL) {
          const diff = window.NCC_INTEL.priorityRank(b.priority || b.suggestedPriority) -
            window.NCC_INTEL.priorityRank(a.priority || a.suggestedPriority);
          if (diff !== 0) return diff;
        }
        return b.t - a.t;
      });

    // Hotspots & Duplicate Clusters
    const hot = {};
    all.filter((c) => c.status !== "Resolved" && c.status !== "Rejected").forEach((c) => {
      const key = `${c.wing} – ${c.floor}`;
      hot[key] = (hot[key] || 0) + 1;
    });
    const hotspots = Object.entries(hot).filter(([, count]) => count > 1).sort((a, b) => b[1] - a[1]);
    const dupeClusters = window.NCC_INTEL ? window.NCC_INTEL.buildDuplicateClusters(all) : [];

    return `<section class="page-head">
      <div>
        <h2>Coordinator Complaint Triage</h2>
        <p class="muted">Prioritize issues, review possible duplicate reports, assign staff, and track resolution timelines.</p>
      </div>
    </section>
    ${UI.alertBanner(ctx.flash)}

    <section class="grid-4">
      ${C.priorityLevels.map((lvl) => `
        <button type="button" class="card stat-card prio-stat ${fp === lvl ? "card-selected" : ""}" data-prio-filter="${lvl}">
          <span class="muted">${esc(lvl)} (Open)</span>
          <strong>${prioCounts[lvl]}</strong>
        </button>
      `).join("")}
    </section>

    <section class="card hotspot-card">
      <h3>Recurring Hotspots <span class="muted">(2+ open issues)</span></h3>
      ${hotspots.length
        ? `<div class="demo-pills">${hotspots.map(([loc, count]) => `<span class="badge badge-warn">⚠ ${esc(loc)}: ${count} open</span>`).join("")}</div>`
        : `<p class="muted">No recurring hotspots right now.</p>`}
    </section>

    <section class="card">
      <div class="section-head">
        <div>
          <h3>Possible Duplicate Reports (${dupeClusters.length})</h3>
          <p class="muted">Originals are always preserved with student identities intact. Review and optionally group related reports.</p>
        </div>
      </div>
      ${dupeClusters.length ? `<div class="stack">${dupeClusters.slice(0, 6).map((pair) => {
        const grouped = pair.primary.duplicateGroupId && pair.primary.duplicateGroupId === pair.secondary.duplicateGroupId;
        return `<div class="dupe-cluster">
          <div class="card-top">
            <span class="badge badge-warn">${pair.score}% Similarity</span>
            ${grouped ? `<span class="badge badge-info">Grouped: ${esc(pair.primary.duplicateGroupId)}</span>` : ""}
            <span class="muted">${esc(pair.explanation)}</span>
          </div>
          <div class="dupe-pair-grid">
            <div class="dupe-mini">
              <div>${UI.badge(pair.primary.status)} <strong>${esc(pair.primary.wing)} › ${esc(pair.primary.locationLabel || pair.primary.room)}</strong></div>
              <p>${esc(pair.primary.desc)}</p>
              <span class="muted">${esc(pair.primary.studentName || "Student")} · ${UI.formatTime(pair.primary.t)}</span>
            </div>
            <div class="dupe-mini">
              <div>${UI.badge(pair.secondary.status)} <strong>${esc(pair.secondary.wing)} › ${esc(pair.secondary.locationLabel || pair.secondary.room)}</strong></div>
              <p>${esc(pair.secondary.desc)}</p>
              <span class="muted">${esc(pair.secondary.studentName || "Student")} · ${UI.formatTime(pair.secondary.t)}</span>
            </div>
          </div>
          ${!grouped ? `<button type="button" class="btn btn-xs btn-secondary" data-group-dupes="${esc(pair.primary.id)}::${esc(pair.secondary.id)}">Group Duplicate Pair</button>` : ""}
        </div>`;
      }).join("")}</div>` : `<p class="muted">No duplicate complaint pairs detected.</p>`}
    </section>

    <section class="card filter-bar">
      <div class="form-grid">
        <div class="field">
          <label for="cq">Search</label>
          <input id="cq" placeholder="Keyword, student, room, wing..." value="${esc(p.cq || "")}">
        </div>
        <div class="field">
          <label for="cfs">Status</label>
          <select id="cfs">
            <option value="">All statuses</option>
            ${C.complaintStatuses.map((s) => `<option value="${esc(s)}" ${fs === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label for="cfp">Priority</label>
          <select id="cfp">
            <option value="">All priorities</option>
            ${C.priorityLevels.map((lvl) => `<option value="${esc(lvl)}" ${fp === lvl ? "selected" : ""}>${esc(lvl)}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label for="cfw">Wing</label>
          <select id="cfw">
            <option value="">All wings</option>
            ${wings.map((w) => `<option value="${esc(w)}" ${fw === w ? "selected" : ""}>${esc(w)}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label for="csort">Sort Order</label>
          <select id="csort">
            <option value="urgency" ${sortBy === "urgency" ? "selected" : ""}>Urgency (Urgent → Low)</option>
            <option value="newest" ${sortBy === "newest" ? "selected" : ""}>Newest First</option>
          </select>
        </div>
      </div>
    </section>

    ${filtered.length ? `<div class="stack">${filtered.map((c) => {
      const reporter = S.state.users[c.uid] || {};
      const simList = window.NCC_INTEL ? window.NCC_INTEL.findSimilarComplaints(c, S.state.complaints) : [];
      const activePrio = c.priority || c.suggestedPriority || "Medium";
      const isDiffFromSuggested = c.suggestedPriority && activePrio !== c.suggestedPriority;
      return `<article class="card complaint-card ${c.safetyFlag ? "card-safety" : ""}">
        <div class="card-top">
          ${UI.priorityBadge(activePrio, c.safetyFlag)}
          ${UI.badge(c.status)}
          ${c.duplicateGroupId ? `<span class="badge badge-info">Cluster ${esc(c.duplicateGroupId)}</span>` : ""}
          ${simList.length ? `<span class="badge badge-warn">⚠ ${simList.length} similar open</span>` : ""}
          <span class="loc-crumb">${esc(c.wing)} › ${esc(c.floor)} › ${esc(c.locationLabel || c.room)}</span>
          <span class="muted time-right">${UI.formatTime(c.t)}</span>
        </div>

        <p class="body-text">${esc(c.desc)}</p>
        ${c.photo ? `<img class="thumb" src="${c.photo}" alt="Complaint photo">` : ""}

        <div class="intel-box ${c.safetyFlag ? "intel-safety" : ""}">
          <div class="intel-head">
            <strong>Rule-Based Priority Recommendation: ${esc(c.suggestedPriority || activePrio)}</strong>
            ${c.priorityAccepted ? `<span class="badge badge-ok">Accepted</span>` : isDiffFromSuggested ? `<span class="badge badge-purple">Overridden to ${esc(activePrio)}</span>` : `<button type="button" class="btn btn-xs btn-secondary" data-accept-prio="${c.id}">Accept Suggested Priority</button>`}
          </div>
          <p class="muted">${esc(c.priorityReason || "Evaluated using configured campus priority rules.")}</p>
        </div>

        <div class="meta-box">
          <span><strong>Student:</strong> ${esc(c.studentName || reporter.name || "Unknown")}</span>
          <span><strong>Cohort:</strong> ${esc(c.year || reporter.year || "–")} Yr · ${esc(c.div || reporter.division || "?")}-${esc(c.roll || reporter.roll || "??")}</span>
          <span><strong>Mobile (Coordinator Only):</strong> <code>${esc(c.uid)}</code></span>
          <span><strong>Suggested Category:</strong> ${esc(c.cat || S.suggestCategory(c.desc))}</span>
        </div>

        <div class="form-grid">
          <div class="field">
            <label>Status</label>
            <select data-st="${c.id}">
              ${C.complaintStatuses.map((s) => `<option value="${esc(s)}" ${c.status === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label>Coordinator Priority</label>
            <select data-pr="${c.id}">
              ${C.priorityLevels.map((lvl) => `<option value="${esc(lvl)}" ${activePrio === lvl ? "selected" : ""}>${esc(lvl)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label>Assign Staff</label>
            <select data-as="${c.id}">
              <option value="">Unassigned</option>
              ${staffList.map((st) => `<option value="${esc(st.mobile)}" ${c.staff === st.mobile ? "selected" : ""}>${esc(st.name)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label>Category</label>
            <select data-ct="${c.id}">
              ${["General", ...Object.keys(C.categoryRules)].map((cat) => `<option value="${esc(cat)}" ${(c.cat || S.suggestCategory(c.desc)) === cat ? "selected" : ""}>${esc(cat)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label>Internal Note (Staff &amp; Coordinator)</label>
            <input data-nt="${c.id}" maxlength="300" value="${esc(c.note || "")}" placeholder="Add repair instruction...">
          </div>
        </div>

        <details class="history-details">
          <summary>Resolution Timeline (${(c.history || []).length} events)</summary>
          ${UI.renderComplaintTimeline(c)}
        </details>
      </article>`;
    }).join("")}</div>` : `<div class="card empty-state"><p>No complaints match the current filter.</p></div>`}`;
  }

  function tasks(ctx) {
    const list = S.getVisibleComplaints(ctx.me);
    return `<section class="page-head">
      <div>
        <h2>My Assigned Tasks</h2>
        <p class="muted">Showing only maintenance tasks assigned to ${esc(ctx.me.name)}.</p>
      </div>
    </section>
    ${UI.alertBanner(ctx.flash)}
    ${list.length ? `<div class="stack">${list.map((c) => `
      <article class="card complaint-card">
        <div class="card-top">
          ${UI.priorityBadge(c.priority || c.suggestedPriority, c.safetyFlag)}
          ${UI.badge(c.status)}
          <span class="loc-crumb">${esc(c.wing)} › ${esc(c.floor)} › ${esc(c.locationLabel || c.room)}</span>
          <span class="muted time-right">${UI.formatTime(c.t)}</span>
        </div>
        <p class="body-text">${esc(c.desc)}</p>
        ${c.photo ? `<img class="thumb" src="${c.photo}" alt="Issue photo">` : ""}
        <p class="muted"><strong>Coordinator Note:</strong> ${esc(c.note || "No internal note provided.")}</p>
        <div class="form-grid">
          <div class="field">
            <label>Update Task Status</label>
            <select data-st="${c.id}">
              ${C.staffStatuses.map((s) => `<option value="${esc(s)}" ${c.status === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label>Work Update / Note</label>
            <input data-snt="${c.id}" maxlength="300" value="${esc(c.staffNote || "")}" placeholder="e.g. Replaced capacitor">
          </div>
        </div>
      </article>
    `).join("")}</div>` : `<div class="card empty-state"><p>No tasks are currently assigned to you.</p></div>`}`;
  }

  function lf(ctx) {
    const p = ctx.pend;
    const tab = p.lfTab || "found";
    const q = (p.lfQ || "").toLowerCase();
    const fw = p.lfWing || "";
    const floc = p.lfLoc || "";
    const fstat = p.lfStatus || "active";
    const wings = (S.state.campus.wings || []).map((w) => w.name);

    const allItems = Object.values(S.state.items).sort((a, b) => b.t - a.t);
    const allMatches = window.NCC_INTEL ? window.NCC_INTEL.findLostFoundMatches(S.state.items) : [];
    const myMatches = ctx.me.role === "student" && window.NCC_INTEL
      ? window.NCC_INTEL.findLostFoundMatches(S.state.items, ctx.me.mobile)
      : allMatches;

    const items = allItems.filter((it) => {
      if (it.kind !== tab) return false;
      if (fstat === "active" && (it.status === "Returned" || it.status === "Closed")) return false;
      if (fstat !== "active" && fstat !== "all" && it.status !== fstat) return false;
      if (fw && it.wing !== fw) return false;
      if (floc && it.locationType !== floc) return false;
      if (q) {
        const hay = `${it.name} ${it.color || ""} ${it.characteristics || ""} ${it.desc || ""} ${it.wing} ${it.floor} ${it.locationLabel || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const isPostTab = tab === "found" || tab === "lost";

    return `<section class="page-head">
      <div>
        <h2>Lost &amp; Found</h2>
        <p class="muted">Smart item matching + private in-app messaging—phone numbers and emails are never displayed.</p>
      </div>
      ${isPostTab ? `<div class="btn-row">
        <button class="btn btn-primary btn-sm" id="toggleItemForm">${p.lfFormOpen ? "Close Form" : `+ Post ${tab === "found" ? "Found" : "Lost"} Item`}</button>
      </div>` : ""}
    </section>
    ${UI.alertBanner(ctx.flash)}

    ${myMatches.length && tab !== "matches" ? `
      <div class="alert alert-ok match-banner">
        <span>✨ <strong>${myMatches.length} Possible Match${myMatches.length > 1 ? "es" : ""}</strong> detected for your Lost &amp; Found activity (verify via private chat).</span>
        <button type="button" class="btn btn-xs btn-secondary" data-lftab="matches">View Possible Matches</button>
      </div>
    ` : ""}

    <div class="tabs" role="tablist">
      <button role="tab" aria-selected="${tab === "found"}" class="tab-btn ${tab === "found" ? "active" : ""}" data-lftab="found">Found Items</button>
      <button role="tab" aria-selected="${tab === "lost"}" class="tab-btn ${tab === "lost" ? "active" : ""}" data-lftab="lost">Lost Items</button>
      <button role="tab" aria-selected="${tab === "matches"}" class="tab-btn ${tab === "matches" ? "active" : ""}" data-lftab="matches">Possible Matches (${allMatches.length})</button>
    </div>

    ${isPostTab && p.lfFormOpen ? `
      <section class="card form-panel">
        <h3>Post a ${tab === "found" ? "Found" : "Lost"} Item</h3>
        <form id="itemForm" novalidate>
          <div class="form-grid">
            <div class="field">
              <label for="iname">Item Name <span class="req">*</span></label>
              <input id="iname" maxlength="60" placeholder="e.g. Black Casio Calculator" value="${esc(p.iname || "")}">
            </div>
            <div class="field">
              <label for="icolor">Colour / Appearance</label>
              <input id="icolor" maxlength="40" placeholder="e.g. Matte Black / Silver" value="${esc(p.icolor || "")}">
            </div>
            <div class="field">
              <label for="idate">Date ${tab === "found" ? "Found" : "Lost"} <span class="req">*</span></label>
              <input type="date" id="idate" value="${esc(p.idate || new Date().toISOString().slice(0, 10))}">
            </div>
          </div>

          ${UI.renderLocationSelector("lf_", p.lfLocObj || {})}

          <div class="field">
            <label for="ichars">Identifiable Characteristics (optional)</label>
            <input id="ichars" maxlength="120" placeholder="e.g. Scratch on back, sticker on cap, keychain attached" value="${esc(p.ichars || "")}">
          </div>

          <div class="field">
            <label for="idesc">Description (optional)</label>
            <textarea id="idesc" rows="2" maxlength="300" placeholder="Additional details (avoid sharing sensitive personal numbers)">${esc(p.idesc || "")}</textarea>
          </div>

          ${UI.photoField("iphoto")}

          <button type="submit" class="btn btn-primary" id="itemSubmitBtn">Publish ${tab === "found" ? "Found" : "Lost"} Item</button>
        </form>
      </section>
    ` : ""}

    ${tab === "matches" ? `
      <section class="card">
        <div class="section-head">
          <div>
            <h3>Possible Matches</h3>
            <p class="muted">Generated using our local <strong>Fallback Similarity Engine</strong> (item name, description, colour, location, date &amp; image colour tone). Ownership is never auto-confirmed—always verify via private chat.</p>
          </div>
        </div>
        ${allMatches.length ? `<div class="stack">${allMatches.map((m) => {
          const isStudent = ctx.me.role === "student";
          const iAmInvolved = m.lost.uid === ctx.me.mobile || m.found.uid === ctx.me.mobile;
          return `<article class="match-card">
            <div class="card-top">
              ${UI.confidenceBadge(m.confidence, m.score)}
              <span class="badge badge-info">${esc(m.engineMode)}</span>
            </div>

            <div class="match-pair-grid">
              <div class="match-side">
                <div class="match-kind">Lost Report</div>
                ${m.lost.photo ? `<img class="thumb" src="${m.lost.photo}" alt="Lost item ${esc(m.lost.name)}">` : ""}
                <strong>${esc(m.lost.name)}</strong>
                <div class="muted">${esc(m.lost.wing)} › ${esc(m.lost.floor)} › ${esc(m.lost.locationLabel || "")} · ${esc(m.lost.date)}</div>
                ${m.lost.color ? `<div class="muted">Colour: ${esc(m.lost.color)}</div>` : ""}
                ${m.lost.characteristics ? `<div class="muted">Traits: ${esc(m.lost.characteristics)}</div>` : ""}
                ${m.lost.desc ? `<p class="body-text">${esc(m.lost.desc)}</p>` : ""}
                <div class="muted">By: ${esc(S.publicParticipantLabel(m.lost.uid))}</div>
              </div>

              <div class="match-side">
                <div class="match-kind">Found Report</div>
                ${m.found.photo ? `<img class="thumb" src="${m.found.photo}" alt="Found item ${esc(m.found.name)}">` : ""}
                <strong>${esc(m.found.name)}</strong>
                <div class="muted">${esc(m.found.wing)} › ${esc(m.found.floor)} › ${esc(m.found.locationLabel || "")} · ${esc(m.found.date)}</div>
                ${m.found.color ? `<div class="muted">Colour: ${esc(m.found.color)}</div>` : ""}
                ${m.found.characteristics ? `<div class="muted">Traits: ${esc(m.found.characteristics)}</div>` : ""}
                ${m.found.desc ? `<p class="body-text">${esc(m.found.desc)}</p>` : ""}
                <div class="muted">By: ${esc(S.publicParticipantLabel(m.found.uid))}</div>
              </div>
            </div>

            <div class="match-reasons">
              <strong>Why it matched:</strong>
              <ul>${m.reasons.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
            </div>

            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-inspect-match="${esc(m.lost.id)}::${esc(m.found.id)}">Open Possible Match</button>
              ${isStudent && iAmInvolved ? `<button type="button" class="btn btn-primary btn-sm" data-open-match="${esc(m.lost.id)}::${esc(m.found.id)}">Chat Privately</button>` : ""}
              ${isStudent && !iAmInvolved ? `<button type="button" class="btn btn-primary btn-sm" data-open-chat="${esc(m.found.id)}">Message Finder Privately</button>` : ""}
            </div>
          </article>`;
        }).join("")}</div>` : `<div class="empty-state"><p>No matching lost and found posts detected yet. Post items with colour and location details to improve matching.</p></div>`}
      </section>
    ` : `
      <section class="card filter-bar">
        <div class="form-grid">
          <div class="field">
            <label for="lfQ">Search Items</label>
            <input id="lfQ" placeholder="Name, colour, description, classroom..." value="${esc(p.lfQ || "")}">
          </div>
          <div class="field">
            <label for="lfWing">Wing</label>
            <select id="lfWing">
              <option value="">All wings</option>
              ${wings.map((w) => `<option value="${esc(w)}" ${fw === w ? "selected" : ""}>${esc(w)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label for="lfLoc">Location Type</label>
            <select id="lfLoc">
              <option value="">All locations</option>
              ${C.locationPresets.map((l) => `<option value="${esc(l)}" ${floc === l ? "selected" : ""}>${esc(l)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label for="lfStatus">Status</label>
            <select id="lfStatus">
              <option value="active" ${fstat === "active" ? "selected" : ""}>Available &amp; Claimed</option>
              <option value="all" ${fstat === "all" ? "selected" : ""}>All Statuses</option>
              ${C.itemStatuses.map((s) => `<option value="${esc(s)}" ${fstat === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
            </select>
          </div>
        </div>
      </section>

      ${items.length ? `<div class="grid-cards">${items.map((it) => {
        const isOwner = it.uid === ctx.me.mobile;
        const isClosed = it.status === "Returned" || it.status === "Closed";
        const isStudent = ctx.me.role === "student";
        const isFinder = (it.kind === "found" && isOwner) || (it.kind === "lost" && !isOwner && S.getThreadMessages(it.id, it.uid, ctx.me).length > 0);
        return `<article class="card item-card">
          ${it.photo ? `<img class="thumb" src="${it.photo}" alt="Photo of ${esc(it.name)}">` : ""}
          <div class="card-top">
            ${UI.badge(it.status)}
            <span class="muted">${esc(it.date)}</span>
          </div>
          <h3>${esc(it.name)}</h3>
          <p class="loc-crumb">${esc(it.wing)} › ${esc(it.floor)} › ${esc(it.locationLabel || it.room)}</p>
          ${it.color ? `<p class="muted"><strong>Colour:</strong> ${esc(it.color)}</p>` : ""}
          ${it.characteristics ? `<p class="muted"><strong>Characteristics:</strong> ${esc(it.characteristics)}</p>` : ""}
          ${it.desc ? `<p class="body-text">${esc(it.desc)}</p>` : ""}
          <p class="muted">Posted by: ${esc(S.publicParticipantLabel(it.uid))}</p>

          <div class="btn-row">
            ${isStudent && !isOwner && !isClosed ? `
              <button class="btn btn-primary btn-sm" data-open-chat="${it.id}">
                ${it.kind === "found" ? (it.status === "Claimed" ? "Message Finder" : "Claim & Message Finder") : "I Found This · Message"}
              </button>
            ` : ""}
            ${isOwner ? `<button class="btn btn-secondary btn-sm" data-owner-chats="${it.id}">Messages</button>` : ""}
            ${(isOwner || isFinder) && !isClosed ? `<button class="btn btn-ghost btn-sm" data-mark-item="${it.id}" data-val="Returned">Mark Returned</button>` : ""}
            ${isOwner && !isClosed ? `<button class="btn btn-ghost btn-sm" data-mark-item="${it.id}" data-val="Closed">Close</button>` : ""}
          </div>
        </article>`;
      }).join("")}</div>` : `<div class="card empty-state"><p>No ${tab} items match your search.</p></div>`}
    `}`;
  }

  function messages(ctx) {
    const me = ctx.me;
    const threads = S.getMyConversations(me);
    const activeKey = ctx.activeThreadKey && threads.some((t) => t.key === ctx.activeThreadKey)
      ? ctx.activeThreadKey
      : (threads[0] ? threads[0].key : null);
    const active = threads.find((t) => t.key === activeKey) || null;

    // Also handle brand-new thread initiated from an item before first message is sent
    const draft = !active && ctx.draftChat ? ctx.draftChat : null;
    const targetItem = active ? active.item : (draft ? S.state.items[draft.itemId] : null);
    const peerMobile = active ? active.peerMobile : (draft ? draft.peerMobile : null);
    const threadMessages = active ? active.messages : (targetItem && peerMobile ? S.getThreadMessages(targetItem.id, peerMobile, me) : []);
    const isClosed = targetItem && (targetItem.status === "Returned" || targetItem.status === "Closed");
    const canMarkReturned = targetItem && !isClosed && (
      targetItem.uid === me.mobile ||
      (targetItem.kind === "lost" && peerMobile === targetItem.uid)
    );

    return `<section class="page-head">
      <div>
        <h2>Private Messages</h2>
        <p class="muted">Conversations are strictly private between the item poster and claimant/finder. Phone numbers are never shared.</p>
      </div>
      <button class="btn btn-secondary btn-sm" data-go="lf">Back to Lost &amp; Found</button>
    </section>
    ${UI.alertBanner(ctx.flash)}

    <div class="chat-layout">
      <aside class="card thread-list" aria-label="Conversations">
        <h3>Your Threads (${threads.length})</h3>
        ${threads.length ? threads.map((t) => `
          <button class="thread-item ${t.key === activeKey ? "active" : ""}" data-thread="${esc(t.key)}">
            <div class="thread-top">
              <strong>${esc(t.item.name)}</strong>
              ${UI.badge(t.item.status)}
            </div>
            <div class="muted">${esc(t.peerLabel)}</div>
            <div class="thread-preview">${esc(t.messages[t.messages.length - 1]?.text || "")}</div>
          </button>
        `).join("") : `<p class="muted">No conversations yet. Claim a found item or message an owner from Lost &amp; Found.</p>`}
      </aside>

      <section class="card chat-panel">
        ${targetItem ? `
          <div class="chat-header">
            <div>
              <h3>${esc(targetItem.name)} ${UI.badge(targetItem.status)}</h3>
              <p class="muted">Chatting with <strong>${esc(S.publicParticipantLabel(peerMobile))}</strong> · ${esc(targetItem.wing)} › ${esc(targetItem.locationLabel || "")}</p>
            </div>
            ${canMarkReturned ? `<button class="btn btn-secondary btn-sm" data-mark-item="${targetItem.id}" data-val="Returned">Mark Returned</button>` : ""}
          </div>

          <div class="chat-box" id="chatScroll">
            ${threadMessages.length ? threadMessages.map((m) => `
              <div class="bubble ${m.from === me.mobile ? "me" : "them"}">
                <div class="bubble-text">${esc(m.text)}</div>
                <div class="bubble-time">${UI.formatTime(m.t)}</div>
              </div>
            `).join("") : `<p class="muted">Start the conversation below—for security, ask a verifying detail (like color or mark) and meet on campus.</p>`}
          </div>

          ${isClosed ? `
            <div class="alert alert-ok">Item marked as <strong>${esc(targetItem.status)}</strong>. This chat thread is closed.</div>
          ` : `
            <form id="chatSendForm" class="chat-compose" data-item="${esc(targetItem.id)}" data-peer="${esc(peerMobile)}">
              <input id="chatInput" maxlength="400" placeholder="Write a private message..." aria-label="Message" required>
              <button type="submit" class="btn btn-primary">Send</button>
            </form>
          `}
        ` : `<div class="empty-state"><p>Select a conversation or start one from Lost &amp; Found.</p></div>`}
      </section>
    </div>`;
  }

  function admin(ctx) {
    const wings = S.state.campus.wings || [];
    const p = ctx.pend;
    const selW = Math.min(Number(p.aw || 0), Math.max(0, wings.length - 1));
    const floors = wings[selW]?.floors || [];
    const selF = Math.min(Number(p.af || 0), Math.max(0, floors.length - 1));

    return `<section class="page-head">
      <div>
        <h2>Campus Structure Setup</h2>
        <p class="muted">Configure NMIET wings, floors, and location choices without hardcoding.</p>
      </div>
      <button class="btn btn-ghost btn-sm" id="resetCampus">Reset NMIET Defaults</button>
    </section>
    ${UI.alertBanner(ctx.flash)}

    <section class="card">
      <h3>Add Wing / Floor / Location</h3>
      <div class="form-grid">
        <div class="field">
          <label for="nw">New Wing Name</label>
          <input id="nw" maxlength="40" placeholder="e.g. Wing D">
        </div>
        <div class="field">
          <label for="aw">Target Wing (for Floor/Location)</label>
          <select id="aw">
            ${wings.map((w, i) => `<option value="${i}" ${i === selW ? "selected" : ""}>${esc(w.name)}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label for="nf">New Floor Name (in Target Wing)</label>
          <input id="nf" maxlength="40" placeholder="e.g. Floor 4">
        </div>
        <div class="field">
          <label for="af">Target Floor (for Location)</label>
          <select id="af">
            ${floors.map((f, i) => `<option value="${i}" ${i === selF ? "selected" : ""}>${esc(f.name)}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label for="nl">New Location / Room Preset</label>
          <input id="nl" maxlength="40" placeholder="e.g. Seminar Hall">
        </div>
      </div>
      <button class="btn btn-primary" id="saveCampusBtn">Add Selected Items</button>
    </section>

    <section class="card">
      <h3>Current Campus Hierarchy</h3>
      <div class="campus-tree">
        ${wings.map((w, wi) => `
          <div class="wing-box">
            <div class="wing-head">
              <strong>${esc(w.name)}</strong>
              ${wings.length > 1 ? `<button class="btn btn-xs btn-ghost" data-del-wing="${wi}">Remove Wing</button>` : ""}
            </div>
            <ul>
              ${w.floors.map((f, fi) => `
                <li>
                  <div class="floor-row">
                    <span><strong>${esc(f.name)}:</strong> ${(f.locations || []).map(esc).join(", ") || "None"}</span>
                    <button class="btn btn-xs btn-ghost" data-del-floor="${wi}:${fi}">Remove Floor</button>
                  </div>
                </li>
              `).join("") || `<li class="muted">No floors added yet.</li>`}
            </ul>
          </div>
        `).join("")}
      </div>
    </section>`;
  }

  function users(ctx) {
    const allUsers = Object.values(S.state.users);
    const staffAndCoord = allUsers.filter((u) => u.role !== "student");
    const students = allUsers.filter((u) => u.role === "student");

    return `<section class="page-head">
      <div>
        <h2>User &amp; Role Management</h2>
        <p class="muted">Only Admins can create or approve Coordinator, Staff, and Admin accounts.</p>
      </div>
    </section>
    ${UI.alertBanner(ctx.flash)}

    <section class="card">
      <h3>Create Coordinator / Staff Account</h3>
      <form id="createStaffForm" class="form-grid" novalidate>
        <div class="field">
          <label for="uname">Full Name <span class="req">*</span></label>
          <input id="uname" maxlength="60" placeholder="e.g. Rajesh Kulkarni" required>
        </div>
        <div class="field">
          <label for="umob">10-Digit Mobile <span class="req">*</span></label>
          <input id="umob" maxlength="10" inputmode="numeric" placeholder="e.g. 9822001122" required>
        </div>
        <div class="field">
          <label for="urole">Role <span class="req">*</span></label>
          <select id="urole">
            <option value="coordinator">Coordinator</option>
            <option value="staff">Maintenance Staff</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <div class="field align-end">
          <button type="submit" class="btn btn-primary">Create Account</button>
        </div>
      </form>
    </section>

    <section class="card">
      <h3>Coordinators, Staff &amp; Admins (${staffAndCoord.length})</h3>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Mobile</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            ${staffAndCoord.map((u) => `
              <tr>
                <td>${esc(u.name)} ${u.isDemo ? `<span class="badge badge-info">Demo</span>` : ""}</td>
                <td><code>${esc(u.mobile)}</code></td>
                <td>${esc(UI.roleLabel(u.role))}</td>
                <td>${u.approved !== false ? UI.badge("Available").replace("Available", "Approved") : UI.badge("Rejected").replace("Rejected", "Disabled")}</td>
                <td>
                  ${u.mobile !== ctx.me.mobile ? `<button class="btn btn-xs btn-secondary" data-toggle-approve="${esc(u.mobile)}">${u.approved !== false ? "Disable" : "Approve"}</button>` : `<span class="muted">You</span>`}
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </section>

    <section class="card">
      <h3>Registered Students (${students.length})</h3>
      ${students.length ? `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Academic Year</th><th>Division</th><th>Roll</th><th>Mobile</th></tr></thead>
            <tbody>
              ${students.map((u) => `
                <tr>
                  <td>${esc(u.name || "–")}</td>
                  <td>${esc(u.year || "–")}</td>
                  <td>${esc(u.division || "–")}</td>
                  <td>${esc(u.roll || "–")}</td>
                  <td><code>${esc(u.mobile)}</code></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      ` : `<p class="muted">No students registered yet.</p>`}
    </section>`;
  }

  function analytics() {
    const complaints = Object.values(S.state.complaints);
    const items = Object.values(S.state.items);
    const open = complaints.filter((c) => c.status !== "Resolved" && c.status !== "Rejected");
    const resolved = complaints.filter((c) => c.status === "Resolved");

    const byCat = {};
    const byWing = {};
    const byStaff = {};

    complaints.forEach((c) => {
      const cat = c.cat || S.suggestCategory(c.desc);
      byCat[cat] = (byCat[cat] || 0) + 1;
      byWing[c.wing] = (byWing[c.wing] || 0) + 1;
    });

    open.forEach((c) => {
      const staffName = c.staff && S.state.users[c.staff] ? S.state.users[c.staff].name : "Unassigned";
      byStaff[staffName] = (byStaff[staffName] || 0) + 1;
    });

    function bars(map) {
      const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
      if (!entries.length) return `<p class="muted">No data yet.</p>`;
      const max = Math.max(...entries.map((e) => e[1]), 1);
      return entries.map(([label, val]) => `
        <div class="bar-row">
          <div class="bar-label"><span>${esc(label)}</span><strong>${val}</strong></div>
          <div class="bar-track"><div class="bar-fill" style="width:${Math.round((val / max) * 100)}%"></div></div>
        </div>
      `).join("");
    }

    return `<section class="page-head">
      <div>
        <h2>Campus Analytics</h2>
        <p class="muted">Live overview of complaints, staff workload, and Lost &amp; Found resolution.</p>
      </div>
    </section>

    <section class="grid-4">
      <div class="card stat-card"><span class="muted">Total Complaints</span><strong>${complaints.length}</strong></div>
      <div class="card stat-card"><span class="muted">Open / Active</span><strong>${open.length}</strong></div>
      <div class="card stat-card"><span class="muted">Resolved</span><strong>${resolved.length}</strong></div>
      <div class="card stat-card"><span class="muted">Lost &amp; Found Returned</span><strong>${items.filter((i) => i.status === "Returned").length} / ${items.length}</strong></div>
    </section>

    <section class="grid-3">
      <div class="card"><h3>Complaints by Category</h3>${bars(byCat)}</div>
      <div class="card"><h3>Complaints by Wing</h3>${bars(byWing)}</div>
      <div class="card"><h3>Outstanding Tasks by Staff</h3>${bars(byStaff)}</div>
    </section>`;
  }

  function profile(ctx) {
    const me = ctx.me;
    const greet = UI.getGreeting(me);
    const isStudent = me.role === "student";
    const initials = UI.avatarInitials(me.name);
    const p = ctx.pend;

    return `<section class="page-head">
      <div>
        <h2>My Profile</h2>
        <p class="muted">Manage your personal details, mobile number${isStudent ? ", academic year, division, and roll number" : ""}.</p>
      </div>
    </section>
    ${UI.alertBanner(ctx.flash)}

    <section class="card profile-banner">
      <div class="avatar-circle avatar-lg" aria-hidden="true">${esc(initials)}</div>
      <div class="profile-summary">
        <div class="greeting-line"><span aria-hidden="true">${greet.icon}</span> ${esc(greet.text)}</div>
        <h3>${esc(me.name || "Campus User")}</h3>
        <div class="card-top">
          ${UI.badge(UI.roleLabel(me.role))}
          ${isStudent ? `<span class="chip">${esc(me.year || "–")} Year · Div ${esc(me.division || "–")} · Roll ${esc(me.roll || "–")}</span>` : ""}
          <span class="chip">Mobile: <code>${esc(me.mobile)}</code></span>
        </div>
      </div>
    </section>

    <section class="card">
      <h3>Edit Profile Details</h3>
      <form id="profileForm" novalidate>
        <div class="form-grid">
          <div class="field">
            <label for="pfName">Full Name <span class="req">*</span></label>
            <input id="pfName" maxlength="60" value="${esc(p.pfName !== undefined ? p.pfName : (me.name || ""))}" required>
          </div>
          <div class="field">
            <label for="pfMob">10-Digit Mobile Number <span class="req">*</span></label>
            <input id="pfMob" inputmode="numeric" maxlength="10" value="${esc(p.pfMob !== undefined ? p.pfMob : (me.mobile || ""))}" required>
            ${me.isDemo ? `<span class="hint">Demo account mobile number (you can still update your display name).</span>` : `<span class="hint">Updating your mobile number automatically preserves your existing reports and chats.</span>`}
          </div>
          <div class="field">
            <label for="pfRole">Account Role (Read-Only)</label>
            <input id="pfRole" value="${esc(UI.roleLabel(me.role))}" readonly>
          </div>
        </div>

        ${isStudent ? `
          <div class="divider-label">Student Academic Information</div>
          <div class="form-grid">
            <div class="field">
              <label for="pfYear">Academic Year <span class="req">*</span></label>
              <select id="pfYear" required>
                ${C.academicYears.map((y) => `<option value="${y}" ${(p.pfYear !== undefined ? p.pfYear : me.year) === y ? "selected" : ""}>${y} Year</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="pfDiv">Division <span class="req">*</span></label>
              <input id="pfDiv" maxlength="1" value="${esc(p.pfDiv !== undefined ? p.pfDiv : (me.division || ""))}" required>
            </div>
            <div class="field">
              <label for="pfRoll">Roll Number (2 digits) <span class="req">*</span></label>
              <input id="pfRoll" maxlength="2" inputmode="numeric" value="${esc(p.pfRoll !== undefined ? p.pfRoll : (me.roll || ""))}" required>
            </div>
          </div>
        ` : ""}

        <div class="btn-row">
          <button type="submit" class="btn btn-primary">Save Profile Changes</button>
        </div>
      </form>
    </section>`;
  }

  window.NCC_VIEWS = {
    home,
    login,
    profile,
    report,
    renderDupeBanner,
    mine,
    coord,
    tasks,
    lf,
    messages,
    admin,
    users,
    analytics
  };
})();
