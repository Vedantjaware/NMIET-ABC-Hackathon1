// NMIET Campus Connect — Shared UI Components & Location Widget
(function () {
  const C = window.NCC_CONFIG;
  const S = window.NCC_STORE;

  function esc(val) {
    return String(val ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[ch]));
  }

  function formatTime(ts) {
    if (!ts) return "";
    return new Date(ts).toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function logoSvg(size = 32) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" fill="none" aria-hidden="true" class="ncc-logo">
      <rect width="40" height="40" rx="11" fill="url(#nccGrad)"/>
      <path d="M11 28V13l9-4 9 4v15" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M16 28v-6h8v6" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="20" cy="15.5" r="2.2" fill="#fbbf24"/>
      <defs>
        <linearGradient id="nccGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop stop-color="#2563eb"/>
          <stop offset="1" stop-color="#1e40af"/>
        </linearGradient>
      </defs>
    </svg>`;
  }

  function statusClass(status) {
    const map = {
      "Submitted": "badge-info",
      "Under Review": "badge-warn",
      "Assigned to Staff": "badge-progress",
      "In Progress": "badge-progress",
      "Resolved": "badge-ok",
      "Rejected": "badge-err",
      "More Info Needed": "badge-purple",
      "Available": "badge-ok",
      "Claimed": "badge-warn",
      "Returned": "badge-info",
      "Closed": "badge-muted"
    };
    return map[status] || "badge-info";
  }

  function badge(label) {
    return `<span class="badge ${statusClass(label)}">${esc(label)}</span>`;
  }

  function priorityBadge(level, safetyFlag = false) {
    const clsMap = {
      Urgent: "prio-urgent",
      High: "prio-high",
      Medium: "prio-medium",
      Low: "prio-low"
    };
    const cls = clsMap[level] || "prio-medium";
    const icon = level === "Urgent" ? "🚨 " : level === "High" ? "⚡ " : "";
    return `<span class="badge ${cls}">${icon}${esc(level || "Medium")} Priority${safetyFlag ? " · Safety" : ""}</span>`;
  }

  function confidenceBadge(label, score) {
    const cls = label === "Strong possible match"
      ? "badge-ok"
      : label === "Potential match"
        ? "badge-warn"
        : "badge-muted";
    return `<span class="badge ${cls}">${esc(label)} (${score}%)</span>`;
  }

  function formatDuration(startTs, endTs = Date.now()) {
    const diff = Math.max(0, endTs - startTs);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    const remM = mins % 60;
    if (hrs < 24) return `${hrs}h ${remM}m`;
    const days = Math.floor(hrs / 24);
    const remH = hrs % 24;
    return `${days}d ${remH}h`;
  }

  function renderComplaintTimeline(c) {
    const history = Array.isArray(c.history) ? c.history : [];
    const stageMap = {};
    history.forEach((h) => {
      if (h && h.s) stageMap[h.s] = h;
    });
    // Ensure Submitted always has initial timestamp
    if (!stageMap["Submitted"]) {
      stageMap["Submitted"] = { s: "Submitted", t: c.t, by: c.studentName || "Student" };
    }
    // Check if staff was assigned even if status moved straight to In Progress
    if (c.staff && !stageMap["Assigned to Staff"]) {
      const staffUser = S.state.users[c.staff];
      stageMap["Assigned to Staff"] = {
        s: "Assigned to Staff",
        t: stageMap["In Progress"]?.t || c.t,
        by: "Coordinator",
        staffName: staffUser ? staffUser.name : "Assigned Staff"
      };
    }

    const stages = C.timelineStages; // Submitted, Under Review, Assigned to Staff, In Progress, Resolved
    const currentStatus = c.status;
    const isRejected = currentStatus === "Rejected";
    const isMoreInfo = currentStatus === "More Info Needed";

    // Determine highest reached index along the 5 canonical stages
    let activeIdx = 0;
    if (currentStatus === "Resolved") activeIdx = 4;
    else if (currentStatus === "In Progress") activeIdx = 3;
    else if (stageMap["Assigned to Staff"] || c.staff) activeIdx = 2;
    else if (currentStatus === "Under Review" || stageMap["Under Review"]) activeIdx = 1;
    else activeIdx = 0;

    // If Under Review happened after assignment or More Info Needed, preserve completed markers
    const resolvedEntry = stageMap["Resolved"];
    const totalElapsed = formatDuration(c.t, resolvedEntry ? resolvedEntry.t : Date.now());
    const staffUser = c.staff ? S.state.users[c.staff] : null;

    return `<div class="timeline-card">
      <div class="timeline-title"><strong>Complaint:</strong> ${esc(c.wing)} › ${esc(c.locationLabel || c.room)} — ${esc(c.desc.slice(0, 70))}${c.desc.length > 70 ? "…" : ""}</div>
      <div class="timeline-meta">
        <div><strong>Current Stage:</strong> ${badge(currentStatus)}</div>
        <div><strong>Elapsed Time:</strong> ${esc(totalElapsed)}${resolvedEntry ? " (to resolution)" : " since submission"}</div>
        ${staffUser ? `<div><strong>Assigned Staff:</strong> ${esc(staffUser.name)}</div>` : ""}
      </div>

      ${(isRejected || isMoreInfo) ? `
        <div class="alert ${isRejected ? "alert-err" : "alert-warn"}">
          <strong>${isRejected ? "Complaint Rejected" : "More Information Required"}:</strong>
          ${stageMap[currentStatus] ? `${formatTime(stageMap[currentStatus].t)}${stageMap[currentStatus].by ? ` · updated by ${esc(stageMap[currentStatus].by)}` : ""}` : ""}
        </div>
      ` : ""}

      <ol class="stepper" aria-label="Complaint Resolution Timeline">
        ${stages.map((st, idx) => {
          const entry = stageMap[st.key];
          const isCompleted = Boolean(entry) && (idx < activeIdx || currentStatus === "Resolved" || st.key === "Submitted");
          const isCurrent = !isRejected && !isMoreInfo && idx === activeIdx && currentStatus !== "Resolved";
          const isFinalResolved = st.key === "Resolved" && currentStatus === "Resolved";
          const stateCls = (isCompleted || isFinalResolved)
            ? "done"
            : isCurrent
              ? "current"
              : "upcoming";
          const marker = (isCompleted || isFinalResolved) ? "✓" : isCurrent ? "●" : "○";
          return `<li class="step-item ${stateCls}">
            <span class="step-marker" aria-hidden="true">${marker}</span>
            <div class="step-body">
              <div class="step-title">${esc(st.label)}</div>
              <div class="step-sub">
                ${entry
                  ? `${esc(formatTime(entry.t))}${entry.by ? ` · by ${esc(entry.by)}` : ""}${entry.detail ? ` (${esc(entry.detail)})` : ""}`
                  : isCurrent
                    ? "In progress"
                    : "Pending"}
              </div>
            </div>
          </li>`;
        }).join("")}
      </ol>
    </div>`;
  }

  function roleLabel(role) {
    if (!role) return "Guest";
    return role.charAt(0).toUpperCase() + role.slice(1);
  }

  function getGreeting(user) {
    const h = new Date().getHours();
    const phrase = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
    const icon = h < 12 ? "🌅" : h < 17 ? "☀️" : "🌆";
    const displayName = user && user.name ? user.name : "";
    return {
      phrase,
      icon,
      text: displayName ? `${phrase}, ${displayName}` : `${phrase}, Welcome to NMIET`
    };
  }

  function avatarInitials(name) {
    const parts = String(name || "NC").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "NC";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function renderLocationSelector(prefix, initial = {}) {
    const wings = S.state.campus.wings || [];
    const selWingIdx = wings.findIndex((w) => w.name === initial.wing);
    const wingObj = selWingIdx >= 0 ? wings[selWingIdx] : null;
    const floors = wingObj ? wingObj.floors : [];
    const selFloorIdx = floors.findIndex((f) => f.name === initial.floor);
    const floorObj = selFloorIdx >= 0 ? floors[selFloorIdx] : null;
    const locs = floorObj && floorObj.locations && floorObj.locations.length
      ? floorObj.locations
      : C.locationPresets;
    const isClass = initial.locationType === "Classroom (enter number)";

    return `<div class="form-grid">
      <div class="field">
        <label for="${prefix}w">Wing <span class="req">*</span></label>
        <select id="${prefix}w" required>
          <option value="">Select wing</option>
          ${wings.map((w, i) => `<option value="${i}" ${i === selWingIdx ? "selected" : ""}>${esc(w.name)}</option>`).join("")}
        </select>
      </div>
      <div class="field">
        <label for="${prefix}f">Floor <span class="req">*</span></label>
        <select id="${prefix}f" ${wingObj ? "" : "disabled"} required>
          <option value="">Select floor</option>
          ${floors.map((f, i) => `<option value="${i}" ${i === selFloorIdx ? "selected" : ""}>${esc(f.name)}</option>`).join("")}
        </select>
      </div>
      <div class="field">
        <label for="${prefix}loc">Location <span class="req">*</span></label>
        <select id="${prefix}loc" ${floorObj ? "" : "disabled"} required>
          <option value="">Select location</option>
          ${floorObj ? locs.map((loc) => `<option value="${esc(loc)}" ${initial.locationType === loc ? "selected" : ""}>${esc(loc)}</option>`).join("") : ""}
        </select>
      </div>
      <div class="field" id="${prefix}roomWrap" ${isClass ? "" : "hidden"}>
        <label for="${prefix}room">Classroom Number <span class="req">*</span></label>
        <input id="${prefix}room" maxlength="20" placeholder="e.g. 101, 204, Lab 2" value="${esc(initial.classroomNumber || "")}">
      </div>
    </div>`;
  }

  function wireLocationSelector(prefix, onChange) {
    const wEl = document.getElementById(`${prefix}w`);
    const fEl = document.getElementById(`${prefix}f`);
    const locEl = document.getElementById(`${prefix}loc`);
    const roomWrap = document.getElementById(`${prefix}roomWrap`);
    const roomEl = document.getElementById(`${prefix}room`);
    if (!wEl || !fEl || !locEl) return;

    const wings = S.state.campus.wings || [];

    wEl.onchange = () => {
      const w = wings[wEl.value];
      fEl.disabled = !w;
      fEl.innerHTML = `<option value="">Select floor</option>` +
        (w ? w.floors.map((f, i) => `<option value="${i}">${esc(f.name)}</option>`).join("") : "");
      locEl.disabled = true;
      locEl.innerHTML = `<option value="">Select location</option>`;
      if (roomWrap) roomWrap.hidden = true;
      if (roomEl) roomEl.value = "";
      if (onChange) onChange();
    };

    fEl.onchange = () => {
      const w = wings[wEl.value];
      const f = w ? w.floors[fEl.value] : null;
      const locs = f && f.locations && f.locations.length ? f.locations : C.locationPresets;
      locEl.disabled = !f;
      locEl.innerHTML = `<option value="">Select location</option>` +
        (f ? locs.map((l) => `<option value="${esc(l)}">${esc(l)}</option>`).join("") : "");
      if (roomWrap) roomWrap.hidden = true;
      if (roomEl) roomEl.value = "";
      if (onChange) onChange();
    };

    locEl.onchange = () => {
      const isClass = locEl.value === "Classroom (enter number)";
      if (roomWrap) roomWrap.hidden = !isClass;
      if (!isClass && roomEl) roomEl.value = "";
      if (isClass && roomEl) roomEl.focus();
      if (onChange) onChange();
    };

    if (roomEl) {
      roomEl.oninput = () => { if (onChange) onChange(); };
    }
  }

  function readLocation(prefix) {
    const wEl = document.getElementById(`${prefix}w`);
    const fEl = document.getElementById(`${prefix}f`);
    const locEl = document.getElementById(`${prefix}loc`);
    const roomEl = document.getElementById(`${prefix}room`);
    const wings = S.state.campus.wings || [];
    const w = wEl ? wings[wEl.value] : null;
    const f = w && fEl ? w.floors[fEl.value] : null;
    const locType = locEl ? locEl.value : "";

    if (!w || !f || !locType) {
      return { error: "Please select Wing, Floor, and Location." };
    }

    let classroomNumber = "";
    let locationLabel = locType;
    if (locType === "Classroom (enter number)") {
      classroomNumber = roomEl ? roomEl.value.trim() : "";
      if (!classroomNumber) {
        return { error: "Please enter the classroom number." };
      }
      locationLabel = `Classroom ${classroomNumber}`;
    }

    return {
      wing: w.name,
      floor: f.name,
      locationType: locType,
      classroomNumber,
      locationLabel
    };
  }

  function photoField(id) {
    return `<div class="field">
      <label for="${id}">Photo (optional — JPEG/PNG, max 2 MB)</label>
      <div class="photo-input-row">
        <input type="file" id="${id}" accept="image/jpeg,image/png" capture="environment">
      </div>
      <span class="hint">Supports camera capture on mobile or file upload. Compressed automatically.</span>
    </div>`;
  }

  function alertBanner(flash) {
    if (!flash) return "";
    const isErr = flash.startsWith("!");
    const isWarn = flash.startsWith("?");
    const text = flash.replace(/^[!?]/, "");
    const cls = isErr ? "alert-err" : isWarn ? "alert-warn" : "alert-ok";
    return `<div role="alert" class="alert ${cls}">${esc(text)}</div>`;
  }

  window.NCC_UI = {
    esc,
    formatTime,
    logoSvg,
    badge,
    priorityBadge,
    confidenceBadge,
    formatDuration,
    renderComplaintTimeline,
    roleLabel,
    getGreeting,
    avatarInitials,
    renderLocationSelector,
    wireLocationSelector,
    readLocation,
    photoField,
    alertBanner
  };
})();
