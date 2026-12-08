// NMIET Campus Connect — State Store, Persistence & Access Helpers
(function () {
  const C = window.NCC_CONFIG;
  const STORE_KEY = "ncc_store_v2";
  const USER_KEY = "ncc_me_v2";
  const THEME_KEY = "ncc_theme";

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function initialStore() {
    return {
      users: {},
      complaints: {},
      items: {},
      msgs: {},
      campus: clone(C.defaultCampus)
    };
  }

  const state = initialStore();

  // Load saved v2 store, or migrate v1 if present
  try {
    const rawV2 = localStorage.getItem(STORE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      if (parsed && typeof parsed === "object") {
        state.users = parsed.users || {};
        state.complaints = parsed.complaints || {};
        state.items = parsed.items || {};
        state.msgs = parsed.msgs || {};
        if (parsed.campus && Array.isArray(parsed.campus.wings) && parsed.campus.wings.length) {
          state.campus = parsed.campus;
        }
      }
    } else {
      const rawV1 = localStorage.getItem("ncc_store");
      if (rawV1) {
        const v1 = JSON.parse(rawV1);
        state.users = v1.users || {};
        state.complaints = v1.complaints || {};
        state.items = v1.items || {};
        state.msgs = v1.msgs || {};
      }
    }
  } catch (e) {
    console.warn("Could not load local store:", e);
  }

  // Ensure demo staff/admin/coordinator records exist in users lookup if needed
  Object.keys(C.demoUsers).forEach((mob) => {
    if (!state.users[mob]) {
      state.users[mob] = clone(C.demoUsers[mob]);
    }
  });

  function persist() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("Local storage quota/write issue:", e);
    }
  }

  let currentUser = null;
  try {
    const savedUser = JSON.parse(localStorage.getItem(USER_KEY) || "null");
    if (savedUser && savedUser.mobile && state.users[savedUser.mobile]) {
      currentUser = state.users[savedUser.mobile];
    } else if (savedUser && savedUser.mobile) {
      currentUser = savedUser;
    }
  } catch (e) {
    currentUser = null;
  }

  function setCurrentUser(user) {
    currentUser = user;
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  }

  function getCurrentUser() {
    if (!currentUser) return null;
    // Always sync from store so approval/role changes reflect immediately
    return state.users[currentUser.mobile] || currentUser;
  }

  function isSupabaseConfigured() {
    return Boolean(C.supabaseUrl && C.supabaseAnonKey);
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function suggestCategory(text) {
    const t = String(text || "");
    return Object.keys(C.categoryRules).find((k) => C.categoryRules[k].test(t)) || "General";
  }

  function normalizeText(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2);
  }

  function findDuplicateComplaints(wing, floor, locationLabel, desc) {
    if (window.NCC_INTEL) {
      return window.NCC_INTEL.findSimilarComplaints(
        { id: "_draft_", wing, floor, locationLabel, desc, t: Date.now() },
        state.complaints
      );
    }
    return [];
  }

  function ensureComplaintIntelligence(c) {
    if (!c || !window.NCC_INTEL) return c;
    if (c.status !== "Resolved" && c.status !== "Rejected") {
      const sims = window.NCC_INTEL.findSimilarComplaints(c, state.complaints);
      const evalRes = window.NCC_INTEL.evaluatePriority(c, sims.length);
      c.suggestedPriority = evalRes.suggestedPriority;
      c.priorityReason = evalRes.reason;
      c.safetyFlag = Boolean(evalRes.safetyFlag);
      if (!c.priorityManual && !c.priorityAccepted) {
        c.priority = evalRes.suggestedPriority;
      }
    } else if (!c.suggestedPriority || !c.priority) {
      const evalRes = window.NCC_INTEL.evaluatePriority(c, 0);
      c.suggestedPriority = c.suggestedPriority || evalRes.suggestedPriority;
      c.priority = c.priority || evalRes.suggestedPriority;
      c.priorityReason = c.priorityReason || evalRes.reason;
      c.safetyFlag = Boolean(c.safetyFlag || evalRes.safetyFlag);
    }
    return c;
  }

  function isRollDuplicate(year, division, roll, excludeMobile) {
    return Object.values(state.users).some(
      (u) =>
        u.role === "student" &&
        u.mobile !== excludeMobile &&
        u.year === year &&
        u.division === division &&
        u.roll === roll
    );
  }

  function updateUserProfile(oldMobile, updates) {
    const existing = state.users[oldMobile];
    if (!existing) return { error: "User record not found." };

    const name = String(updates.name || "").trim();
    const newMobile = String(updates.mobile || "").trim();
    if (!name || name.length < 2) return { error: "Please enter your full name." };
    if (!/^[6-9]\d{9}$/.test(newMobile) && !(existing.isDemo && newMobile === oldMobile)) {
      return { error: "Enter a valid 10-digit mobile number (starting with 6-9)." };
    }
    if (newMobile !== oldMobile && state.users[newMobile]) {
      return { error: "That mobile number is already registered to another user." };
    }

    const updated = {
      ...existing,
      name,
      mobile: newMobile,
      updatedAt: Date.now()
    };

    if (existing.role === "student") {
      const year = updates.year;
      const division = String(updates.division || "").trim().toUpperCase();
      const roll = String(updates.roll || "").trim();
      if (!C.academicYears.includes(year)) return { error: "Please select your Academic Year (First–Fourth)." };
      if (!/^[A-Z]$/.test(division)) return { error: "Enter a single division letter (e.g. A or B)." };
      if (!/^\d{2}$/.test(roll)) return { error: "Enter a 2-digit roll number (e.g. 07 or 24)." };
      if (isRollDuplicate(year, division, roll, oldMobile)) {
        return { error: `Roll number ${roll} in ${year} Year, Division ${division} is already registered.` };
      }
      updated.year = year;
      updated.division = division;
      updated.roll = roll;
    }

    if (newMobile !== oldMobile) {
      delete state.users[oldMobile];
      // Migrate ownership references cleanly so complaints, items, and chats remain linked
      Object.values(state.complaints).forEach((c) => {
        if (c.uid === oldMobile) c.uid = newMobile;
        if (c.staff === oldMobile) c.staff = newMobile;
      });
      Object.values(state.items).forEach((it) => {
        if (it.uid === oldMobile) it.uid = newMobile;
        if (it.claimedBy === oldMobile) it.claimedBy = newMobile;
      });
      Object.values(state.msgs).forEach((m) => {
        if (m.from === oldMobile) m.from = newMobile;
        if (m.to === oldMobile) m.to = newMobile;
      });
    }

    if (existing.role === "student") {
      Object.values(state.complaints).forEach((c) => {
        if (c.uid === newMobile) {
          c.studentName = updated.name;
          c.year = updated.year;
          c.div = updated.division;
          c.roll = updated.roll;
        }
      });
    }

    state.users[newMobile] = updated;
    setCurrentUser(updated);
    persist();
    return { user: updated };
  }

  function saveEntity(collection, id, record) {
    state[collection][id] = record;
    persist();
    return record;
  }

  function saveCampus(campusObj) {
    state.campus = clone(campusObj);
    state.campus.updatedAt = Date.now();
    persist();
  }

  function resetCampusDefaults() {
    state.campus = clone(C.defaultCampus);
    state.campus.updatedAt = Date.now();
    persist();
  }

  function getStaffList() {
    return Object.values(state.users).filter(
      (u) => u.role === "staff" && u.approved !== false
    );
  }

  function getVisibleComplaints(user) {
    if (!user) return [];
    const all = Object.values(state.complaints)
      .map(ensureComplaintIntelligence)
      .sort((a, b) => b.t - a.t);
    if (user.role === "student") {
      return all.filter((c) => c.uid === user.mobile);
    }
    if (user.role === "staff") {
      return all.filter((c) => c.staff === user.mobile);
    }
    if (user.role === "coordinator" || user.role === "admin") {
      return all;
    }
    return [];
  }

  // Never returns mobile number or email for student-facing Lost & Found / Chat
  function publicParticipantLabel(mobile) {
    const u = state.users[mobile];
    if (!u) return "Campus Member";
    if (u.role === "student") {
      const cohort = [u.year, u.division && u.roll ? `${u.division}-${u.roll}` : ""].filter(Boolean).join(" ");
      return `${u.name || "Student"}${cohort ? ` (${cohort})` : ""}`;
    }
    return `${u.name || "Staff"} (${u.role[0].toUpperCase() + u.role.slice(1)})`;
  }

  // Strictly scoped to messages where currentUser is sender or recipient
  function getThreadMessages(itemId, otherMobile, user) {
    if (!user) return [];
    return Object.values(state.msgs)
      .filter(
        (m) =>
          m.item === itemId &&
          ((m.from === user.mobile && m.to === otherMobile) ||
            (m.from === otherMobile && m.to === user.mobile))
      )
      .sort((a, b) => a.t - b.t);
  }

  function getMyConversations(user) {
    if (!user) return [];
    const threads = {};
    Object.values(state.msgs).forEach((m) => {
      if (m.from !== user.mobile && m.to !== user.mobile) return;
      const item = state.items[m.item];
      if (!item) return;
      const peer = m.from === user.mobile ? m.to : m.from;
      const key = `${m.item}::${peer}`;
      if (!threads[key]) {
        threads[key] = {
          key,
          itemId: m.item,
          item,
          peerMobile: peer,
          peerLabel: publicParticipantLabel(peer),
          messages: [],
          lastAt: 0
        };
      }
      threads[key].messages.push(m);
      if (m.t > threads[key].lastAt) threads[key].lastAt = m.t;
    });
    return Object.values(threads)
      .map((t) => {
        t.messages.sort((a, b) => a.t - b.t);
        return t;
      })
      .sort((a, b) => b.lastAt - a.lastAt);
  }

  function compressPhotoWithMeta(file) {
    return new Promise((resolve, reject) => {
      if (!file) return resolve({ dataUrl: "", photoSig: null });
      if (!/^image\/(jpeg|png)$/i.test(file.type)) {
        return reject(new Error("Photo must be a JPEG or PNG image."));
      }
      if (file.size > 2 * 1024 * 1024) {
        return reject(new Error("Photo must be 2 MB or smaller."));
      }
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const scale = Math.min(1, 720 / Math.max(img.width, img.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          // Sample average RGB tone for lightweight local visual similarity fallback
          let photoSig = null;
          try {
            const sample = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
            let r = 0, g = 0, b = 0, count = 0;
            const step = Math.max(4, Math.floor(sample.length / 400) * 4);
            for (let i = 0; i < sample.length; i += step) {
              r += sample[i];
              g += sample[i + 1];
              b += sample[i + 2];
              count += 1;
            }
            if (count > 0) {
              photoSig = [Math.round(r / count), Math.round(g / count), Math.round(b / count)];
            }
          } catch (sigErr) {
            photoSig = null;
          }

          const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
          URL.revokeObjectURL(objectUrl);
          resolve({ dataUrl, photoSig });
        } catch (err) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error("Could not process photo."));
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Could not read image file."));
      };
      img.src = objectUrl;
    });
  }

  function compressPhoto(file) {
    return compressPhotoWithMeta(file).then((r) => r.dataUrl);
  }

  function getTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function setTheme(theme) {
    localStorage.setItem(THEME_KEY, theme);
    document.documentElement.setAttribute("data-theme", theme);
  }

  // Initialize theme immediately
  document.documentElement.setAttribute("data-theme", getTheme());

  window.NCC_STORE = {
    state,
    persist,
    getCurrentUser,
    setCurrentUser,
    isSupabaseConfigured,
    uid,
    suggestCategory,
    findDuplicateComplaints,
    ensureComplaintIntelligence,
    isRollDuplicate,
    updateUserProfile,
    saveEntity,
    saveCampus,
    resetCampusDefaults,
    getStaffList,
    getVisibleComplaints,
    publicParticipantLabel,
    getThreadMessages,
    getMyConversations,
    compressPhoto,
    compressPhotoWithMeta,
    getTheme,
    setTheme
  };
})();
