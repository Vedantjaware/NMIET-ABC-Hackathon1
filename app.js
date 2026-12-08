// NMIET Campus Connect — App Router, Role Guards & Event Wiring
(function () {
  const C = window.NCC_CONFIG;
  const S = window.NCC_STORE;
  const UI = window.NCC_UI;
  const V = window.NCC_VIEWS;
  const esc = UI.esc;

  let page = "home";
  let flash = "";
  let pend = {};
  let activeThreadKey = null;
  let draftChat = null;
  let selectedComplaintId = null;
  let existingComplaintModal = null;
  let matchModal = null;
  let roleModal = null; // { user, isNewSignup }
  let mobileMenuOpen = false;

  const ROLE_ROUTES = {
    guest: ["home", "login"],
    student: ["home", "report", "mine", "lf", "messages", "profile"],
    coordinator: ["home", "coord", "lf", "profile"],
    staff: ["home", "tasks", "profile"],
    admin: ["home", "analytics", "coord", "admin", "users", "lf", "profile"]
  };

  function allowedPages(user) {
    if (!user) return ROLE_ROUTES.guest;
    return ROLE_ROUTES[user.role] || ROLE_ROUTES.guest;
  }

  function defaultHomeFor(user) {
    if (!user) return "home";
    return {
      student: "report",
      coordinator: "coord",
      staff: "tasks",
      admin: "analytics"
    }[user.role] || "home";
  }

  function navItems(user) {
    const msgCount = user && user.role === "student" ? S.getMyConversations(user).length : 0;
    const labels = {
      home: { label: "Home", icon: "🏠" },
      login: { label: "Login / Sign-Up", icon: "🔐" },
      report: { label: "Report Issue", icon: "🛠️" },
      mine: { label: "My Complaints", icon: "📋" },
      lf: { label: "Lost & Found", icon: "🎒" },
      messages: { label: `Messages${msgCount ? ` (${msgCount})` : ""}`, icon: "💬" },
      coord: { label: "Complaints", icon: "📥" },
      tasks: { label: "My Tasks", icon: "✅" },
      analytics: { label: "Analytics", icon: "📊" },
      admin: { label: "Campus Setup", icon: "🏛️" },
      users: { label: "Users", icon: "👥" },
      profile: { label: "Profile", icon: "👤" }
    };
    return allowedPages(user).map((id) => ({ id, ...labels[id] }));
  }

  function go(nextPage, opts = {}) {
    const me = S.getCurrentUser();
    const allowed = allowedPages(me);
    if (!allowed.includes(nextPage)) {
      flash = "!Access denied for your current role.";
      page = "home";
    } else {
      page = nextPage;
      if (!opts.keepFlash) flash = "";
    }
    mobileMenuOpen = false;
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderChrome() {
    const me = S.getCurrentUser();
    const items = navItems(me);
    const theme = S.getTheme();
    const nextThemeLabel = theme === "dark" ? "Light Mode" : "Dark Mode";
    const themeIcon = theme === "dark" ? "☀️" : "🌙";

    // Sidebar (Desktop) + Drawer (Mobile)
    const sidebar = document.getElementById("sidebar");
    if (sidebar) {
      sidebar.className = `sidebar ${mobileMenuOpen ? "open" : ""}`;
      sidebar.innerHTML = `
        <div class="sidebar-brand">
          ${UI.logoSvg(34)}
          <div>
            <div class="brand-title">NMIET</div>
            <div class="brand-sub">Campus Connect</div>
          </div>
          <button class="icon-btn mobile-only" id="closeDrawerBtn" aria-label="Close menu">✕</button>
        </div>
        <nav class="side-nav" aria-label="Primary Navigation">
          ${items.map((it) => `
            <button class="nav-link ${page === it.id ? "active" : ""}" data-nav="${it.id}" ${page === it.id ? 'aria-current="page"' : ""}>
              <span aria-hidden="true">${it.icon}</span>
              <span>${esc(it.label)}</span>
            </button>
          `).join("")}
        </nav>
        <div class="sidebar-footer">
          ${me ? `
            <button type="button" class="user-pill user-pill-btn ${page === "profile" ? "active" : ""}" data-nav="profile" title="Edit Profile">
              <span class="avatar-circle avatar-sm" aria-hidden="true">${esc(UI.avatarInitials(me.name))}</span>
              <span class="user-pill-text">
                <span class="user-name">${esc(me.name || "User")}</span>
                <span class="user-role">${esc(UI.roleLabel(me.role))}${me.year ? ` · ${esc(me.year)} ${esc(me.division)}-${esc(me.roll)}` : ""}</span>
              </span>
            </button>
            <button class="btn btn-ghost btn-sm full-w" id="logoutBtn">Logout</button>
          ` : `
            <button class="btn btn-primary btn-sm full-w" data-nav="login">Login / Sign-Up</button>
          `}
        </div>
      `;
    }

    // Top Header
    const topbar = document.getElementById("topbar");
    if (topbar) {
      const greet = UI.getGreeting(me);
      topbar.innerHTML = `
        <div class="topbar-left">
          <button class="icon-btn mobile-only" id="menuToggleBtn" aria-label="Open menu" aria-expanded="${mobileMenuOpen}">☰</button>
          <div class="topbar-brand mobile-only">
            ${UI.logoSvg(28)}
            <span>NMIET Campus Connect</span>
          </div>
          <span class="greeting-top desktop-only" ${me ? 'data-nav="profile" role="button" tabindex="0" title="View & Edit Profile"' : ""}>
            <span aria-hidden="true">${greet.icon}</span>
            <span>${esc(greet.text)}</span>
          </span>
        </div>
        <div class="topbar-right">
          ${me ? `<button type="button" class="btn btn-ghost btn-sm mobile-only" data-nav="profile" aria-label="My Profile">${esc(UI.avatarInitials(me.name))}</button>` : ""}
          ${me ? `<span class="role-chip hide-xs">${esc(UI.roleLabel(me.role))}</span>` : ""}
          <button class="btn btn-ghost btn-sm" id="themeToggle" aria-label="Switch to ${nextThemeLabel}">
            <span aria-hidden="true">${themeIcon}</span>
            <span class="hide-xs">${nextThemeLabel}</span>
          </button>
        </div>
      `;
    }

    // Mobile Bottom Navigation (up to 5 touch-friendly buttons)
    const bottomNav = document.getElementById("bottomNav");
    if (bottomNav) {
      const mobileItems = items.slice(0, 5);
      bottomNav.innerHTML = mobileItems.map((it) => `
        <button class="bnav-btn ${page === it.id ? "active" : ""}" data-nav="${it.id}" ${page === it.id ? 'aria-current="page"' : ""}>
          <span class="bnav-icon" aria-hidden="true">${it.icon}</span>
          <span class="bnav-text">${esc(it.label.replace(/\s*\(\d+\)/, ""))}</span>
        </button>
      `).join("");
    }

    // Modals: Role confirmation & Anonymized Existing Complaint Preview
    const modalRoot = document.getElementById("modalRoot");
    if (modalRoot) {
      if (roleModal) {
        const rName = UI.roleLabel(roleModal.user.role);
        modalRoot.innerHTML = `
          <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirmTitle">
            <div class="modal-card">
              <h3 id="confirmTitle">Confirm Role Continuation</h3>
              <p>Are you sure you want to continue as <strong>${esc(rName)}</strong>?</p>
              <p class="muted">Signed in profile: <strong>${esc(roleModal.user.name)}</strong></p>
              <div class="btn-row">
                <button class="btn btn-primary" id="confirmRoleYes">Yes, Continue as ${esc(rName)}</button>
                <button class="btn btn-ghost" id="confirmRoleNo">Cancel</button>
              </div>
            </div>
          </div>
        `;
      } else if (existingComplaintModal) {
        const ec = existingComplaintModal;
        modalRoot.innerHTML = `
          <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="existingCompTitle">
            <div class="modal-card modal-wide">
              <div class="modal-head">
                <h3 id="existingCompTitle">Existing Campus Complaint</h3>
                <button type="button" class="icon-btn" id="closeExistingModal" aria-label="Close">✕</button>
              </div>
              <p class="muted">${esc(ec.wing)} › ${esc(ec.floor)} › ${esc(ec.locationLabel || ec.room)} · Reported ${UI.formatTime(ec.t)}</p>
              <p class="body-text">${esc(ec.desc)}</p>
              ${UI.renderComplaintTimeline(ec)}
              <div class="btn-row">
                <button type="button" class="btn btn-primary btn-sm" id="closeExistingModalBtn">Close &amp; Continue</button>
              </div>
            </div>
          </div>
        `;
      } else if (matchModal) {
        const m = matchModal;
        const canChat = me && me.role === "student";
        const iAmInvolved = me && (m.lost.uid === me.mobile || m.found.uid === me.mobile);
        modalRoot.innerHTML = `
          <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="matchModalTitle">
            <div class="modal-card modal-wide">
              <div class="modal-head">
                <h3 id="matchModalTitle">Possible Match Details</h3>
                <button type="button" class="icon-btn" id="closeMatchModal" aria-label="Close">✕</button>
              </div>
              <div class="card-top">
                ${UI.confidenceBadge(m.confidence, m.score)}
                <span class="badge badge-info">${esc(m.engineMode)}</span>
              </div>
              <div class="match-pair-grid">
                <div class="match-side">
                  <div class="match-kind">Lost Report</div>
                  ${m.lost.photo ? `<img class="thumb" src="${m.lost.photo}" alt="Lost ${esc(m.lost.name)}">` : ""}
                  <strong>${esc(m.lost.name)}</strong>
                  <div class="muted">${esc(m.lost.wing)} › ${esc(m.lost.floor)} › ${esc(m.lost.locationLabel || "")} · ${esc(m.lost.date)}</div>
                  ${m.lost.color ? `<div class="muted">Colour: ${esc(m.lost.color)}</div>` : ""}
                  ${m.lost.characteristics ? `<div class="muted">Traits: ${esc(m.lost.characteristics)}</div>` : ""}
                  ${m.lost.desc ? `<p class="body-text">${esc(m.lost.desc)}</p>` : ""}
                </div>
                <div class="match-side">
                  <div class="match-kind">Found Report</div>
                  ${m.found.photo ? `<img class="thumb" src="${m.found.photo}" alt="Found ${esc(m.found.name)}">` : ""}
                  <strong>${esc(m.found.name)}</strong>
                  <div class="muted">${esc(m.found.wing)} › ${esc(m.found.floor)} › ${esc(m.found.locationLabel || "")} · ${esc(m.found.date)}</div>
                  ${m.found.color ? `<div class="muted">Colour: ${esc(m.found.color)}</div>` : ""}
                  ${m.found.characteristics ? `<div class="muted">Traits: ${esc(m.found.characteristics)}</div>` : ""}
                  ${m.found.desc ? `<p class="body-text">${esc(m.found.desc)}</p>` : ""}
                </div>
              </div>
              <div class="match-reasons">
                <strong>Matching Reasons:</strong>
                <ul>${m.reasons.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
              </div>
              <p class="muted">Note: Ownership is never auto-confirmed. Use private chat to ask/answer a verifying detail without sharing phone numbers.</p>
              <div class="btn-row">
                ${canChat && iAmInvolved ? `<button type="button" class="btn btn-primary btn-sm" id="matchModalChat" data-open-match="${esc(m.lost.id)}::${esc(m.found.id)}">Start Private Verification Chat</button>` : ""}
                ${canChat && !iAmInvolved ? `<button type="button" class="btn btn-primary btn-sm" id="matchModalFinderChat" data-open-chat="${esc(m.found.id)}">Message Finder Privately</button>` : ""}
                <button type="button" class="btn btn-ghost btn-sm" id="closeMatchModalBtn">Close</button>
              </div>
            </div>
          </div>
        `;
      } else {
        modalRoot.innerHTML = "";
      }
    }
  }

  function wireChrome() {
    document.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.onclick = () => go(btn.dataset.nav);
    });
    const themeBtn = document.getElementById("themeToggle");
    if (themeBtn) {
      themeBtn.onclick = () => {
        S.setTheme(S.getTheme() === "dark" ? "light" : "dark");
        render();
      };
    }
    const lo = document.getElementById("logoutBtn");
    if (lo) {
      lo.onclick = () => {
        S.setCurrentUser(null);
        pend = {};
        activeThreadKey = null;
        draftChat = null;
        flash = "You have been logged out.";
        page = "home";
        render();
      };
    }
    const openMenu = document.getElementById("menuToggleBtn");
    const closeMenu = document.getElementById("closeDrawerBtn");
    const backdrop = document.getElementById("drawerBackdrop");
    if (openMenu) openMenu.onclick = () => { mobileMenuOpen = true; render(); };
    if (closeMenu) closeMenu.onclick = () => { mobileMenuOpen = false; render(); };
    if (backdrop) {
      backdrop.classList.toggle("visible", mobileMenuOpen);
      backdrop.onclick = () => { mobileMenuOpen = false; render(); };
    }

    const yesBtn = document.getElementById("confirmRoleYes");
    const noBtn = document.getElementById("confirmRoleNo");
    if (yesBtn && roleModal) {
      yesBtn.onclick = () => {
        const { user, isNewSignup } = roleModal;
        if (isNewSignup) {
          S.saveEntity("users", user.mobile, user);
        }
        S.setCurrentUser(user);
        roleModal = null;
        pend = {};
        flash = "";
        page = defaultHomeFor(user);
        render();
      };
    }
    if (noBtn) {
      noBtn.onclick = () => {
        roleModal = null;
        render();
      };
    }
    const closeEx1 = document.getElementById("closeExistingModal");
    const closeEx2 = document.getElementById("closeExistingModalBtn");
    if (closeEx1) closeEx1.onclick = () => { existingComplaintModal = null; render(); };
    if (closeEx2) closeEx2.onclick = () => { existingComplaintModal = null; render(); };
    const closeM1 = document.getElementById("closeMatchModal");
    const closeM2 = document.getElementById("closeMatchModalBtn");
    if (closeM1) closeM1.onclick = () => { matchModal = null; render(); };
    if (closeM2) closeM2.onclick = () => { matchModal = null; render(); };
    const mChat = document.getElementById("matchModalChat");
    if (mChat) {
      mChat.onclick = () => {
        const [lostId, foundId] = mChat.dataset.openMatch.split("::");
        matchModal = null;
        if (window.__nccOpenMatchChat) window.__nccOpenMatchChat(lostId, foundId);
      };
    }
    const mfChat = document.getElementById("matchModalFinderChat");
    if (mfChat) {
      mfChat.onclick = () => {
        const itemId = mfChat.dataset.openChat;
        matchModal = null;
        if (window.__nccOpenItemChat) window.__nccOpenItemChat(itemId);
      };
    }
  }

  function wirePage() {
    const me = S.getCurrentUser();

    document.querySelectorAll("[data-go]").forEach((el) => {
      el.onclick = () => go(el.dataset.go);
    });

    if (page === "home") {
      document.querySelectorAll("[data-hero-tab]").forEach((b) => {
        b.onclick = () => { pend.heroTab = b.dataset.heroTab; render(); };
      });
      document.querySelectorAll("[data-quick-login]").forEach((b) => {
        b.onclick = () => {
          if (me) return;
          pend = { mob: b.dataset.quickLogin };
          go("login");
        };
      });
    }

    if (page === "profile") {
      const pfForm = document.getElementById("profileForm");
      if (pfForm) {
        pfForm.onsubmit = (e) => {
          e.preventDefault();
          const name = document.getElementById("pfName").value.trim();
          const mobile = document.getElementById("pfMob").value.trim();
          const year = document.getElementById("pfYear")?.value;
          const division = document.getElementById("pfDiv")?.value.trim().toUpperCase();
          const roll = document.getElementById("pfRoll")?.value.trim();

          pend.pfName = name;
          pend.pfMob = mobile;
          if (year !== undefined) pend.pfYear = year;
          if (division !== undefined) pend.pfDiv = division;
          if (roll !== undefined) pend.pfRoll = roll;

          const res = S.updateUserProfile(me.mobile, { name, mobile, year, division, roll });
          if (res.error) {
            flash = "!" + res.error;
            return render();
          }
          pend = {};
          flash = "Profile updated successfully!";
          render();
        };
      }
    }

    // LOGIN & REGISTRATION
    if (page === "login") {
      document.querySelectorAll("[data-demo]").forEach((b) => {
        b.onclick = () => {
          const mob = document.getElementById("mob");
          if (mob) mob.value = b.dataset.demo;
        };
      });

      const resetBtn = document.getElementById("authReset");
      if (resetBtn) {
        resetBtn.onclick = () => { pend = {}; flash = ""; render(); };
      }

      const authBtn = document.getElementById("authAction");
      if (authBtn) {
        authBtn.onclick = () => {
          const mob = document.getElementById("mob").value.trim();
          const existing = S.state.users[mob];
          if (!/^[6-9]\d{9}$/.test(mob) && !C.demoUsers[mob] && !existing) {
            flash = "!Enter a valid 10-digit mobile number (starting with 6-9).";
            return render();
          }

          if (!pend.otpSent) {
            if (existing && existing.approved === false) {
              flash = "!This staff/coordinator account is disabled or pending Admin approval.";
              return render();
            }
            pend = {
              mob,
              otpSent: true,
              isNew: !existing,
              existingRole: existing ? existing.role : "student",
              existingName: existing ? existing.name : ""
            };
            flash = `Demo OTP sent (Test mode: enter ${C.demoOtp}).`;
            return render();
          }

          // Save inputs before validation
          const otpEl = document.getElementById("otp");
          pend.otpVal = otpEl ? otpEl.value.trim() : "";

          if (pend.otpVal !== C.demoOtp) {
            flash = `!Incorrect OTP. Demo OTP is ${C.demoOtp}.`;
            return render();
          }

          if (pend.isNew) {
            const name = document.getElementById("sname").value.trim();
            const year = document.getElementById("syear").value;
            const division = document.getElementById("sdiv").value.trim().toUpperCase();
            const roll = document.getElementById("sroll").value.trim();

            pend.name = name;
            pend.year = year;
            pend.division = division;
            pend.roll = roll;

            if (!name || name.length < 2) {
              flash = "!Please enter your full name.";
              return render();
            }
            if (!C.academicYears.includes(year)) {
              flash = "!Please select your Academic Year (First–Fourth).";
              return render();
            }
            if (!/^[A-Z]$/.test(division)) {
              flash = "!Enter a single division letter (e.g. A or B).";
              return render();
            }
            if (!/^\d{2}$/.test(roll)) {
              flash = "!Enter a 2-digit roll number (e.g. 07 or 24).";
              return render();
            }
            if (S.isRollDuplicate(year, division, roll, mob)) {
              flash = `!Roll number ${roll} in ${year} Year, Division ${division} is already registered.`;
              return render();
            }

            const newStudent = {
              mobile: mob,
              name,
              role: "student",
              year,
              division,
              roll,
              approved: true,
              createdAt: Date.now()
            };
            roleModal = { user: newStudent, isNewSignup: true };
            return render();
          }

          if (existing.approved === false) {
            flash = "!Your account is awaiting Admin approval.";
            return render();
          }
          roleModal = { user: existing, isNewSignup: false };
          render();
        };
      }
    }

    // REPORT COMPLAINT
    if (page === "report") {
      const readPartialLoc = () => {
        const wings = S.state.campus.wings || [];
        const wEl = document.getElementById("c_w");
        const fEl = document.getElementById("c_f");
        const locEl = document.getElementById("c_loc");
        const roomEl = document.getElementById("c_room");
        const w = wEl ? wings[wEl.value] : null;
        const f = w && fEl ? w.floors[fEl.value] : null;
        return {
          wing: w ? w.name : "",
          floor: f ? f.name : "",
          locationType: locEl ? locEl.value : "",
          classroomNumber: roomEl ? roomEl.value.trim() : ""
        };
      };

      const updateDupePreview = () => {
        const loc = UI.readLocation("c_");
        const descEl = document.getElementById("cdesc");
        pend.desc = descEl ? descEl.value : "";
        pend.loc = loc.error ? readPartialLoc() : loc;
        pend.dupes = loc.error
          ? []
          : S.findDuplicateComplaints(loc.wing, loc.floor, loc.locationLabel, pend.desc);
        const preview = document.getElementById("dupePreview");
        if (preview) preview.innerHTML = V.renderDupeBanner(pend.dupes);
        const btn = document.getElementById("csubmit");
        if (btn) btn.textContent = pend.dupes.length ? "Continue Submitting New Complaint" : "Submit Complaint";
      };

      UI.wireLocationSelector("c_", updateDupePreview);

      const previewEl = document.getElementById("dupePreview");
      if (previewEl) {
        previewEl.onclick = (ev) => {
          const btn = ev.target.closest("[data-view-existing]");
          if (!btn) return;
          const comp = S.state.complaints[btn.dataset.viewExisting];
          if (comp) {
            existingComplaintModal = S.ensureComplaintIntelligence(comp);
            render();
          }
        };
      }

      const descEl = document.getElementById("cdesc");
      if (descEl) {
        descEl.oninput = (e) => {
          pend.desc = e.target.value;
          const loc = UI.readLocation("c_");
          if (!loc.error) {
            pend.dupes = S.findDuplicateComplaints(loc.wing, loc.floor, loc.locationLabel, pend.desc);
            if (previewEl) previewEl.innerHTML = V.renderDupeBanner(pend.dupes);
            const btn = document.getElementById("csubmit");
            if (btn) btn.textContent = pend.dupes.length ? "Continue Submitting New Complaint" : "Submit Complaint";
          }
        };
      }

      const form = document.getElementById("complaintForm");
      if (form) {
        form.onsubmit = async (e) => {
          e.preventDefault();
          const loc = UI.readLocation("c_");
          const desc = document.getElementById("cdesc").value.trim();
          pend.desc = desc;

          if (loc.error) {
            pend.loc = readPartialLoc();
            flash = "!" + loc.error;
            return render();
          }
          pend.loc = loc;
          if (!desc) {
            flash = "!Please enter a description of the issue.";
            return render();
          }

          const dupes = S.findDuplicateComplaints(loc.wing, loc.floor, loc.locationLabel, desc);
          const btn = document.getElementById("csubmit");
          if (btn) { btn.disabled = true; btn.textContent = "Submitting…"; }

          try {
            const file = document.getElementById("cphoto")?.files[0];
            const photo = await S.compressPhoto(file);
            const id = S.uid();
            const now = Date.now();
            const evalRes = window.NCC_INTEL
              ? window.NCC_INTEL.evaluatePriority(
                { wing: loc.wing, floor: loc.floor, locationLabel: loc.locationLabel, desc, t: now, status: "Submitted" },
                dupes.length
              )
              : { suggestedPriority: "Medium", safetyFlag: false, reason: "" };

            S.saveEntity("complaints", id, {
              id,
              uid: me.mobile,
              studentName: me.name,
              year: me.year,
              div: me.division,
              roll: me.roll,
              wing: loc.wing,
              floor: loc.floor,
              locationType: loc.locationType,
              classroomNumber: loc.classroomNumber,
              locationLabel: loc.locationLabel,
              desc,
              photo,
              status: "Submitted",
              cat: S.suggestCategory(desc),
              suggestedPriority: evalRes.suggestedPriority,
              priority: evalRes.suggestedPriority,
              priorityReason: evalRes.reason,
              priorityAccepted: false,
              safetyFlag: evalRes.safetyFlag,
              t: now,
              history: [{ s: "Submitted", t: now, by: me.name }]
            });
            pend = {};
            selectedComplaintId = id;
            flash = "Complaint submitted successfully!";
            page = "mine";
            render();
          } catch (err) {
            flash = "!" + (err.message || "Could not submit complaint.");
            render();
          }
        };
      }
    }

    // MY COMPLAINTS TIMELINE TOGGLE
    if (page === "mine") {
      document.querySelectorAll("[data-toggle-timeline]").forEach((btn) => {
        btn.onclick = () => {
          const cid = btn.dataset.toggleTimeline;
          selectedComplaintId = selectedComplaintId === cid ? null : cid;
          render();
        };
      });
    }

    // COORDINATOR & STAFF UPDATES
    document.querySelectorAll("[data-st]").forEach((sel) => {
      sel.onchange = () => {
        const c = S.state.complaints[sel.dataset.st];
        if (!c) return;
        const now = Date.now();
        S.saveEntity("complaints", c.id, {
          ...c,
          status: sel.value,
          history: [...(c.history || []), { s: sel.value, t: now, by: `${me.name} (${UI.roleLabel(me.role)})` }]
        });
        flash = `Status updated to "${sel.value}".`;
        render();
      };
    });

    document.querySelectorAll("[data-as]").forEach((sel) => {
      sel.onchange = () => {
        const c = S.state.complaints[sel.dataset.as];
        if (!c) return;
        const now = Date.now();
        const staffUser = sel.value ? S.state.users[sel.value] : null;
        const nextHistory = [...(c.history || [])];
        if (staffUser) {
          nextHistory.push({
            s: "Assigned to Staff",
            t: now,
            by: me.name,
            detail: staffUser.name
          });
        }
        S.saveEntity("complaints", c.id, { ...c, staff: sel.value, history: nextHistory });
        flash = staffUser ? `Assigned to ${staffUser.name}.` : "Staff assignment cleared.";
        render();
      };
    });

    document.querySelectorAll("[data-pr]").forEach((sel) => {
      sel.onchange = () => {
        const c = S.state.complaints[sel.dataset.pr];
        if (!c) return;
        S.saveEntity("complaints", c.id, {
          ...c,
          priority: sel.value,
          priorityManual: true,
          priorityAccepted: sel.value === c.suggestedPriority
        });
        flash = `Priority set to ${sel.value}.`;
        render();
      };
    });

    document.querySelectorAll("[data-accept-prio]").forEach((btn) => {
      btn.onclick = () => {
        const c = S.state.complaints[btn.dataset.acceptPrio];
        if (!c) return;
        S.saveEntity("complaints", c.id, {
          ...c,
          priority: c.suggestedPriority || c.priority || "Medium",
          priorityAccepted: true
        });
        flash = `Accepted suggested priority (${c.suggestedPriority || "Medium"}).`;
        render();
      };
    });

    document.querySelectorAll("[data-group-dupes]").forEach((btn) => {
      btn.onclick = () => {
        const [id1, id2] = btn.dataset.groupDupes.split("::");
        const c1 = S.state.complaints[id1];
        const c2 = S.state.complaints[id2];
        if (!c1 || !c2) return;
        const groupId = c1.duplicateGroupId || c2.duplicateGroupId || `DUP-${Date.now().toString(36).slice(-4).toUpperCase()}`;
        S.saveEntity("complaints", id1, { ...c1, duplicateGroupId: groupId });
        S.saveEntity("complaints", id2, { ...c2, duplicateGroupId: groupId });
        flash = `Grouped related reports under ${groupId} (originals preserved).`;
        render();
      };
    });

    document.querySelectorAll("[data-ct]").forEach((sel) => {
      sel.onchange = () => {
        const c = S.state.complaints[sel.dataset.ct];
        if (!c) return;
        S.saveEntity("complaints", c.id, { ...c, cat: sel.value });
        flash = `Category updated to "${sel.value}".`;
        render();
      };
    });

    document.querySelectorAll("[data-nt]").forEach((inp) => {
      inp.onchange = () => {
        const c = S.state.complaints[inp.dataset.nt];
        if (!c) return;
        S.saveEntity("complaints", c.id, { ...c, note: inp.value.trim().slice(0, 300) });
        flash = "Internal note saved.";
        render();
      };
    });

    document.querySelectorAll("[data-snt]").forEach((inp) => {
      inp.onchange = () => {
        const c = S.state.complaints[inp.dataset.snt];
        if (!c) return;
        S.saveEntity("complaints", c.id, { ...c, staffNote: inp.value.trim().slice(0, 300) });
        flash = "Work note saved.";
        render();
      };
    });

    if (page === "coord") {
      const cq = document.getElementById("cq");
      const cfs = document.getElementById("cfs");
      const cfp = document.getElementById("cfp");
      const cfw = document.getElementById("cfw");
      const csort = document.getElementById("csort");
      if (cq) {
        cq.oninput = (e) => {
          pend.cq = e.target.value;
          const pos = e.target.selectionStart;
          render();
          const next = document.getElementById("cq");
          if (next) { next.focus(); next.setSelectionRange(pos, pos); }
        };
      }
      if (cfs) cfs.onchange = (e) => { pend.cfs = e.target.value; render(); };
      if (cfp) cfp.onchange = (e) => { pend.cfp = e.target.value; render(); };
      if (cfw) cfw.onchange = (e) => { pend.cfw = e.target.value; render(); };
      if (csort) csort.onchange = (e) => { pend.csort = e.target.value; render(); };
      document.querySelectorAll("[data-prio-filter]").forEach((b) => {
        b.onclick = () => {
          const lvl = b.dataset.prioFilter;
          pend.cfp = pend.cfp === lvl ? "" : lvl;
          render();
        };
      });
    }

    // LOST & FOUND
    if (page === "lf") {
      document.querySelectorAll("[data-lftab]").forEach((b) => {
        b.onclick = () => { pend.lfTab = b.dataset.lftab; pend.lfFormOpen = false; render(); };
      });
      const toggleForm = document.getElementById("toggleItemForm");
      if (toggleForm) {
        toggleForm.onclick = () => { pend.lfFormOpen = !pend.lfFormOpen; render(); };
      }

      if (pend.lfFormOpen) {
        UI.wireLocationSelector("lf_", () => {
          const loc = UI.readLocation("lf_");
          if (!loc.error) pend.lfLocObj = loc;
        });
        const iname = document.getElementById("iname");
        const icolor = document.getElementById("icolor");
        const ichars = document.getElementById("ichars");
        const idesc = document.getElementById("idesc");
        const idate = document.getElementById("idate");
        if (iname) iname.oninput = (e) => { pend.iname = e.target.value; };
        if (icolor) icolor.oninput = (e) => { pend.icolor = e.target.value; };
        if (ichars) ichars.oninput = (e) => { pend.ichars = e.target.value; };
        if (idesc) idesc.oninput = (e) => { pend.idesc = e.target.value; };
        if (idate) idate.onchange = (e) => { pend.idate = e.target.value; };

        const itemForm = document.getElementById("itemForm");
        if (itemForm) {
          itemForm.onsubmit = async (e) => {
            e.preventDefault();
            const name = document.getElementById("iname").value.trim();
            const color = document.getElementById("icolor")?.value.trim() || "";
            const characteristics = document.getElementById("ichars")?.value.trim() || "";
            const date = document.getElementById("idate").value;
            const desc = document.getElementById("idesc").value.trim();
            const loc = UI.readLocation("lf_");
            pend.iname = name; pend.icolor = color; pend.ichars = characteristics; pend.idate = date; pend.idesc = desc;

            if (!name) { flash = "!Please enter an item name."; return render(); }
            if (loc.error) { flash = "!" + loc.error; return render(); }
            if (!date) { flash = "!Please select the date."; return render(); }

            const subBtn = document.getElementById("itemSubmitBtn");
            if (subBtn) { subBtn.disabled = true; subBtn.textContent = "Publishing…"; }

            try {
              const file = document.getElementById("iphoto")?.files[0];
              const { dataUrl, photoSig } = await S.compressPhotoWithMeta(file);
              const id = S.uid();
              S.saveEntity("items", id, {
                id,
                kind: pend.lfTab || "found",
                uid: me.mobile,
                name,
                color,
                characteristics,
                desc,
                date,
                wing: loc.wing,
                floor: loc.floor,
                locationType: loc.locationType,
                classroomNumber: loc.classroomNumber,
                locationLabel: loc.locationLabel,
                photo: dataUrl,
                photoSig,
                status: "Available",
                t: Date.now()
              });
              pend.lfFormOpen = false;
              pend.iname = ""; pend.icolor = ""; pend.ichars = ""; pend.idesc = ""; pend.lfLocObj = {};
              flash = "Item published to Lost & Found!";
              render();
            } catch (err) {
              flash = "!" + (err.message || "Could not publish item.");
              render();
            }
          };
        }
      }

      const lfQ = document.getElementById("lfQ");
      const lfWing = document.getElementById("lfWing");
      const lfLoc = document.getElementById("lfLoc");
      const lfStatus = document.getElementById("lfStatus");
      if (lfQ) {
        lfQ.oninput = (e) => {
          pend.lfQ = e.target.value;
          const pos = e.target.selectionStart;
          render();
          const next = document.getElementById("lfQ");
          if (next) { next.focus(); next.setSelectionRange(pos, pos); }
        };
      }
      if (lfWing) lfWing.onchange = (e) => { pend.lfWing = e.target.value; render(); };
      if (lfLoc) lfLoc.onchange = (e) => { pend.lfLoc = e.target.value; render(); };
      if (lfStatus) lfStatus.onchange = (e) => { pend.lfStatus = e.target.value; render(); };

      const openMatchChat = (lostId, foundId) => {
        const lost = S.state.items[lostId];
        const found = S.state.items[foundId];
        if (!lost || !found) return;
        const targetItem = me.mobile === lost.uid ? found : lost;
        const peerMobile = targetItem.uid;
        if (me.mobile === lost.uid && found.status === "Available") {
          S.saveEntity("items", found.id, { ...found, status: "Claimed", claimedBy: me.mobile });
        }
        const key = `${targetItem.id}::${peerMobile}`;
        const existingThread = S.getMyConversations(me).find((t) => t.key === key);
        if (existingThread) {
          activeThreadKey = key;
          draftChat = null;
        } else {
          activeThreadKey = null;
          draftChat = { itemId: targetItem.id, peerMobile };
        }
        go("messages");
      };

      const openItemChat = (itemId) => {
        const item = S.state.items[itemId];
        if (!item) return;
        if (item.kind === "found" && item.status === "Available") {
          S.saveEntity("items", item.id, { ...item, status: "Claimed", claimedBy: me.mobile });
        }
        const key = `${item.id}::${item.uid}`;
        const existingThread = S.getMyConversations(me).find((t) => t.key === key);
        if (existingThread) {
          activeThreadKey = key;
          draftChat = null;
        } else {
          activeThreadKey = null;
          draftChat = { itemId: item.id, peerMobile: item.uid };
        }
        go("messages");
      };

      window.__nccOpenMatchChat = openMatchChat;
      window.__nccOpenItemChat = openItemChat;

      document.querySelectorAll("[data-inspect-match]").forEach((btn) => {
        btn.onclick = () => {
          const [lostId, foundId] = btn.dataset.inspectMatch.split("::");
          const lost = S.state.items[lostId];
          const found = S.state.items[foundId];
          if (!lost || !found || !window.NCC_INTEL) return;
          const all = window.NCC_INTEL.findLostFoundMatches(S.state.items);
          const foundMatch = all.find((x) => x.lost.id === lost.id && x.found.id === found.id);
          if (foundMatch) {
            matchModal = foundMatch;
            render();
          }
        };
      });

      document.querySelectorAll("[data-open-match]").forEach((btn) => {
        btn.onclick = () => {
          const [lostId, foundId] = btn.dataset.openMatch.split("::");
          openMatchChat(lostId, foundId);
        };
      });

      document.querySelectorAll("[data-open-chat]").forEach((btn) => {
        btn.onclick = () => openItemChat(btn.dataset.openChat);
      });

      document.querySelectorAll("[data-owner-chats]").forEach((btn) => {
        btn.onclick = () => {
          const threads = S.getMyConversations(me).filter((t) => t.itemId === btn.dataset.ownerChats);
          if (threads.length) {
            activeThreadKey = threads[0].key;
            draftChat = null;
            go("messages");
          } else {
            flash = "?No one has messaged about this item yet.";
            render();
          }
        };
      });
    }

    // MARK ITEM RETURNED / CLOSED (Lost & Found + Messages)
    document.querySelectorAll("[data-mark-item]").forEach((btn) => {
      btn.onclick = () => {
        const it = S.state.items[btn.dataset.markItem];
        if (!it) return;
        const val = btn.dataset.val;
        S.saveEntity("items", it.id, { ...it, status: val });
        flash = `Item marked as ${val}.`;
        render();
      };
    });

    // PRIVATE MESSAGES
    if (page === "messages") {
      document.querySelectorAll("[data-thread]").forEach((btn) => {
        btn.onclick = () => {
          activeThreadKey = btn.dataset.thread;
          draftChat = null;
          render();
        };
      });

      const chatForm = document.getElementById("chatSendForm");
      if (chatForm) {
        chatForm.onsubmit = (e) => {
          e.preventDefault();
          const input = document.getElementById("chatInput");
          const text = input ? input.value.trim() : "";
          if (!text) return;
          const itemId = chatForm.dataset.item;
          const peer = chatForm.dataset.peer;
          const item = S.state.items[itemId];
          if (!item || item.status === "Returned" || item.status === "Closed") {
            flash = "!This conversation is closed.";
            return render();
          }
          const msgId = S.uid();
          S.saveEntity("msgs", msgId, {
            id: msgId,
            item: itemId,
            from: me.mobile,
            to: peer,
            text,
            t: Date.now()
          });
          activeThreadKey = `${itemId}::${peer}`;
          draftChat = null;
          render();
          const scroll = document.getElementById("chatScroll");
          if (scroll) scroll.scrollTop = scroll.scrollHeight;
        };
      }
      const scroll = document.getElementById("chatScroll");
      if (scroll) scroll.scrollTop = scroll.scrollHeight;
    }

    // ADMIN CAMPUS SETUP
    if (page === "admin") {
      const aw = document.getElementById("aw");
      const af = document.getElementById("af");
      if (aw) aw.onchange = (e) => { pend.aw = e.target.value; pend.af = 0; render(); };
      if (af) af.onchange = (e) => { pend.af = e.target.value; };

      const saveBtn = document.getElementById("saveCampusBtn");
      if (saveBtn) {
        saveBtn.onclick = () => {
          const campus = JSON.parse(JSON.stringify(S.state.campus));
          const nw = document.getElementById("nw").value.trim();
          const nf = document.getElementById("nf").value.trim();
          const nl = document.getElementById("nl").value.trim();
          const wi = Number(document.getElementById("aw").value || 0);
          const fi = Number(document.getElementById("af").value || 0);

          let changed = false;
          if (nw) {
            campus.wings.push({ name: nw, floors: [] });
            changed = true;
          }
          if (nf && campus.wings[wi]) {
            campus.wings[wi].floors.push({ name: nf, locations: [...C.locationPresets] });
            changed = true;
          }
          if (nl && campus.wings[wi] && campus.wings[wi].floors[fi]) {
            const locs = campus.wings[wi].floors[fi].locations || [];
            if (!locs.includes(nl)) locs.push(nl);
            campus.wings[wi].floors[fi].locations = locs;
            changed = true;
          }

          if (!changed) {
            flash = "!Enter a wing, floor, or location name to add.";
            return render();
          }
          S.saveCampus(campus);
          flash = "Campus structure updated.";
          render();
        };
      }

      const resetBtn = document.getElementById("resetCampus");
      if (resetBtn) {
        resetBtn.onclick = () => {
          S.resetCampusDefaults();
          pend.aw = 0; pend.af = 0;
          flash = "Campus reset to NMIET defaults (Wings A, B, C).";
          render();
        };
      }

      document.querySelectorAll("[data-del-wing]").forEach((btn) => {
        btn.onclick = () => {
          const campus = JSON.parse(JSON.stringify(S.state.campus));
          campus.wings.splice(Number(btn.dataset.delWing), 1);
          S.saveCampus(campus);
          pend.aw = 0; pend.af = 0;
          flash = "Wing removed.";
          render();
        };
      });

      document.querySelectorAll("[data-del-floor]").forEach((btn) => {
        btn.onclick = () => {
          const [wi, fi] = btn.dataset.delFloor.split(":").map(Number);
          const campus = JSON.parse(JSON.stringify(S.state.campus));
          if (campus.wings[wi]) campus.wings[wi].floors.splice(fi, 1);
          S.saveCampus(campus);
          pend.af = 0;
          flash = "Floor removed.";
          render();
        };
      });
    }

    // ADMIN USER MANAGEMENT
    if (page === "users") {
      const form = document.getElementById("createStaffForm");
      if (form) {
        form.onsubmit = (e) => {
          e.preventDefault();
          const name = document.getElementById("uname").value.trim();
          const mobile = document.getElementById("umob").value.trim();
          const role = document.getElementById("urole").value;
          if (!name) { flash = "!Enter full name."; return render(); }
          if (!/^[6-9]\d{9}$/.test(mobile)) { flash = "!Enter a valid 10-digit mobile number."; return render(); }
          if (S.state.users[mobile]) { flash = "!A user with this mobile number already exists."; return render(); }

          S.saveEntity("users", mobile, {
            mobile,
            name,
            role,
            approved: true,
            createdAt: Date.now()
          });
          flash = `${UI.roleLabel(role)} account created for ${name}.`;
          render();
        };
      }

      document.querySelectorAll("[data-toggle-approve]").forEach((btn) => {
        btn.onclick = () => {
          const u = S.state.users[btn.dataset.toggleApprove];
          if (!u) return;
          S.saveEntity("users", u.mobile, { ...u, approved: u.approved === false });
          flash = `Updated account status for ${u.name}.`;
          render();
        };
      });
    }
  }

  function render() {
    const me = S.getCurrentUser();
    const allowed = allowedPages(me);
    if (!allowed.includes(page)) {
      page = "home";
    }

    renderChrome();

    const main = document.getElementById("mainView");
    if (main) {
      main.innerHTML = `<div class="view-enter">${V[page]({
        me,
        pend,
        flash,
        activeThreadKey,
        draftChat,
        selectedComplaintId
      })}</div>`;
    }

    wireChrome();
    wirePage();
  }

  window.NCC_APP = { render, go };
  document.addEventListener("DOMContentLoaded", render);
})();
