// NMIET Campus Connect — Intelligent Matching, Duplicate Detection & Smart Prioritization Engine
// Note: Runs transparent rule-based & similarity fallback algorithms locally when no external AI API is configured.
(function () {
  const STOP_WORDS = new Set([
    "the", "is", "are", "was", "were", "in", "at", "on", "of", "for", "to", "a", "an",
    "and", "or", "with", "my", "our", "it", "this", "that", "from", "by", "please", "very",
    "has", "have", "been", "be", "not", "no", "near", "room", "floor", "wing"
  ]);

  const SYNONYMS = {
    functioning: "working",
    operating: "working",
    broken: "damaged",
    faulty: "damaged",
    cracked: "damaged",
    display: "screen",
    monitor: "screen",
    flask: "bottle",
    thermos: "bottle",
    sipper: "bottle",
    spectacles: "glasses",
    specs: "glasses",
    backpack: "bag",
    handbag: "bag",
    purse: "wallet",
    earphones: "earbuds",
    airpods: "earbuds",
    headphones: "earbuds",
    wristwatch: "watch",
    smartwatch: "watch",
    leakage: "leak",
    leaking: "leak",
    dripping: "leak",
    unclean: "dirty",
    smelly: "dirty",
    stinking: "dirty"
  };

  const COLORS = [
    "black", "blue", "navy", "red", "white", "silver", "grey", "gray",
    "green", "yellow", "pink", "purple", "brown", "orange", "gold", "transparent"
  ];

  const SAFETY_REGEX = /(spark|short\s*circuit|exposed\s*wire|live\s*wire|damaged\s*(electrical\s*)?socket|electric\s*shock|shock|fire|smoke|burning|burnt|gas\s*leak|collapse|falling\s*ceiling|broken\s*glass|flood(ing)?|unsafe|hazard|emergency)/i;
  const HIGH_REGEX = /(major\s*water|water\s*leak|pipe\s*burst|overflow|sewage|blocked\s*drain|no\s*water|power\s*outage|blackout|main\s*switch|projector\s*(not|no)|wifi\s*down|network\s*down|toilet\s*(dirty|unclean|blocked|broken))/i;
  const MEDIUM_REGEX = /(fan|light|bulb|tube|ac\b|air\s*conditioner|tap|flush|door|window|lock|printer|speaker|mic|dustbin|garbage)/i;
  const LOW_REGEX = /(bench|chair|desk|table|paint|whiteboard|blackboard|notice\s*board|minor|loose|creak|scratch)/i;

  function tokenize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 1 && !STOP_WORDS.has(w))
      .map((w) => SYNONYMS[w] || w);
  }

  function extractColors(text) {
    const tokens = new Set(tokenize(text));
    return COLORS.filter((c) => tokens.has(c));
  }

  function jaccard(tokensA, tokensB) {
    const setA = new Set(tokensA);
    const setB = new Set(tokensB);
    if (!setA.size || !setB.size) return 0;
    let inter = 0;
    setA.forEach((t) => {
      if (setB.has(t)) inter += 1;
      else {
        // Partial prefix stem check for words >= 4 chars
        for (const b of setB) {
          if (t.length >= 4 && b.length >= 4 && (t.startsWith(b.slice(0, 4)) || b.startsWith(t.slice(0, 4)))) {
            inter += 0.65;
            break;
          }
        }
      }
    });
    const union = setA.size + setB.size - inter;
    return union > 0 ? Math.min(1, inter / union) : 0;
  }

  function sharedKeywords(tokensA, tokensB) {
    const setB = new Set(tokensB);
    return [...new Set(tokensA)].filter((t) => setB.has(t));
  }

  function daysBetween(dateStrA, dateStrB) {
    const a = new Date(dateStrA || Date.now()).getTime();
    const b = new Date(dateStrB || Date.now()).getTime();
    if (Number.isNaN(a) || Number.isNaN(b)) return 99;
    return Math.abs(a - b) / (1000 * 60 * 60 * 24);
  }

  // 1. LOST & FOUND MATCHING ENGINE (Rule-Based + Similarity Fallback)
  function scoreLostFoundPair(lost, found) {
    const reasons = [];
    let score = 0;

    // Name similarity (up to 34 pts)
    const nameA = tokenize(lost.name);
    const nameB = tokenize(found.name);
    const nameSim = jaccard(nameA, nameB);
    const namePts = Math.round(nameSim * 34);
    if (namePts > 0) {
      score += namePts;
      const shared = sharedKeywords(nameA, nameB);
      if (shared.length) reasons.push(`Similar item name (${shared.join(", ")})`);
      else if (nameSim >= 0.3) reasons.push("Closely related item name");
    }

    // Description & identifiable characteristics similarity (up to 24 pts)
    const descA = tokenize(`${lost.desc || ""} ${lost.characteristics || ""}`);
    const descB = tokenize(`${found.desc || ""} ${found.characteristics || ""}`);
    const descSim = jaccard(descA, descB);
    const descPts = Math.round(descSim * 24);
    if (descPts > 0) {
      score += descPts;
      const sharedDesc = sharedKeywords(descA, descB);
      if (sharedDesc.length) reasons.push(`Matching details (${sharedDesc.slice(0, 4).join(", ")})`);
    }

    // Colour & appearance match (up to 16 pts)
    const colorsA = new Set([
      ...extractColors(lost.color || ""),
      ...extractColors(`${lost.name} ${lost.desc || ""} ${lost.characteristics || ""}`)
    ]);
    const colorsB = new Set([
      ...extractColors(found.color || ""),
      ...extractColors(`${found.name} ${found.desc || ""} ${found.characteristics || ""}`)
    ]);
    const matchedColors = [...colorsA].filter((c) => colorsB.has(c));
    if (matchedColors.length) {
      score += 16;
      reasons.push(`Matching colour (${matchedColors.join(", ")})`);
    }

    // Campus location proximity (up to 16 pts)
    if (lost.wing && found.wing && lost.wing === found.wing) {
      if (lost.floor === found.floor && (lost.locationLabel || "") === (found.locationLabel || "")) {
        score += 16;
        reasons.push(`Exact same location (${lost.wing} · ${lost.locationLabel})`);
      } else if (lost.floor === found.floor) {
        score += 12;
        reasons.push(`Same wing & floor (${lost.wing} · ${lost.floor})`);
      } else {
        score += 8;
        reasons.push(`Same campus wing (${lost.wing})`);
      }
    }

    // Date proximity (up to 10 pts)
    const dayDiff = daysBetween(lost.date, found.date);
    if (dayDiff <= 1.1) {
      score += 10;
      reasons.push("Reported within 24 hours of each other");
    } else if (dayDiff <= 3.1) {
      score += 7;
      reasons.push("Reported within 3 days");
    } else if (dayDiff <= 7.1) {
      score += 4;
      reasons.push("Reported within the same week");
    }

    // Optional photo RGB tone similarity (local canvas signature fallback, up to 6 pts)
    if (Array.isArray(lost.photoSig) && Array.isArray(found.photoSig)) {
      const dist = Math.hypot(
        lost.photoSig[0] - found.photoSig[0],
        lost.photoSig[1] - found.photoSig[1],
        lost.photoSig[2] - found.photoSig[2]
      );
      if (dist < 55) {
        score += 6;
        reasons.push("Similar photo colour tone (local image check)");
      }
    }

    const capped = Math.min(98, score);
    // Require at least some item/text/colour signal so unrelated items in the same wing don't match
    const hasItemSignal = namePts > 0 || descPts > 0 || matchedColors.length > 0;
    if (!hasItemSignal || capped < 28) return null;

    let confidence = "Low-confidence match";
    if (capped >= 64) confidence = "Strong possible match";
    else if (capped >= 42) confidence = "Potential match";

    return {
      id: `${lost.id}__${found.id}`,
      lost,
      found,
      score: capped,
      confidence,
      reasons,
      engineMode: "Fallback similarity engine (keyword, colour, location, date & tone)"
    };
  }

  function findLostFoundMatches(items, filterForUserMobile = null) {
    const active = Object.values(items || {}).filter(
      (i) => i.status === "Available" || i.status === "Claimed"
    );
    const lostItems = active.filter((i) => i.kind === "lost");
    const foundItems = active.filter((i) => i.kind === "found");
    const matches = [];

    lostItems.forEach((lost) => {
      foundItems.forEach((found) => {
        if (lost.uid === found.uid) return;
        if (filterForUserMobile && lost.uid !== filterForUserMobile && found.uid !== filterForUserMobile) return;
        const m = scoreLostFoundPair(lost, found);
        if (m) matches.push(m);
      });
    });

    return matches.sort((a, b) => b.score - a.score);
  }

  // 2. DUPLICATE COMPLAINT DETECTION ENGINE
  function scoreComplaintPair(a, b) {
    if (!a || !b || a.id === b.id) return null;
    if (a.status === "Rejected" || b.status === "Rejected") return null;

    const reasons = [];
    let score = 0;

    const locA = a.locationLabel || a.room || "";
    const locB = b.locationLabel || b.room || "";
    const sameWing = Boolean(a.wing && a.wing === b.wing);
    const sameFloor = sameWing && Boolean(a.floor && a.floor === b.floor);
    const sameExactLoc = sameFloor && Boolean(locA && locA === locB);

    if (sameExactLoc) {
      score += 42;
      reasons.push(`Same location (${a.wing} · ${a.floor} · ${locA})`);
    } else if (sameFloor) {
      score += 22;
      reasons.push(`Same wing & floor (${a.wing} · ${a.floor})`);
    } else if (sameWing) {
      score += 10;
      reasons.push(`Same wing (${a.wing})`);
    }

    const tokA = tokenize(a.desc);
    const tokB = tokenize(b.desc);
    const descSim = jaccard(tokA, tokB);
    const shared = sharedKeywords(tokA, tokB);
    const kwPts = Math.round(descSim * 44) + Math.min(12, shared.length * 4);
    score += Math.min(46, kwPts);
    if (shared.length) {
      reasons.push(`Shared keywords (${shared.slice(0, 4).join(", ")})`);
    }

    const dayDiff = Math.abs((a.t || Date.now()) - (b.t || Date.now())) / (1000 * 60 * 60 * 24);
    if (dayDiff <= 1) {
      score += 12;
      reasons.push("Submitted within 24 hours");
    } else if (dayDiff <= 4) {
      score += 8;
      reasons.push("Submitted within 4 days");
    } else if (dayDiff <= 7) {
      score += 4;
      reasons.push("Submitted within 7 days");
    }

    const capped = Math.min(99, score);
    // Flag when exact location + at least 1 shared keyword (or high text similarity), or very high cross-floor match
    const validMatch =
      (sameExactLoc && (shared.length >= 1 || descSim >= 0.2 || !tokA.length)) ||
      (sameFloor && shared.length >= 2 && capped >= 55);

    if (!validMatch || capped < 45) return null;

    return {
      score: capped,
      reasons,
      explanation: reasons.join(" · ")
    };
  }

  function findSimilarComplaints(candidate, allComplaints, includeResolved = false) {
    const list = Object.values(allComplaints || {});
    const results = [];
    list.forEach((other) => {
      if (other.id === candidate.id) return;
      if (!includeResolved && (other.status === "Resolved" || other.status === "Rejected")) return;
      const pair = scoreComplaintPair(candidate, other);
      if (pair) {
        results.push({
          complaint: other,
          score: pair.score,
          reasons: pair.reasons,
          explanation: pair.explanation
        });
      }
    });
    return results.sort((a, b) => b.score - a.score);
  }

  function buildDuplicateClusters(allComplaints) {
    const list = Object.values(allComplaints || {})
      .filter((c) => c.status !== "Rejected")
      .sort((a, b) => b.t - a.t);
    const pairs = [];
    const seenPairs = new Set();

    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        const pair = scoreComplaintPair(list[i], list[j]);
        if (pair) {
          const key = [list[i].id, list[j].id].sort().join("::");
          if (!seenPairs.has(key)) {
            seenPairs.add(key);
            pairs.push({
              id: key,
              primary: list[i],
              secondary: list[j],
              score: pair.score,
              explanation: pair.explanation
            });
          }
        }
      }
    }
    return pairs.sort((a, b) => b.score - a.score);
  }

  // 3. SMART COMPLAINT PRIORITIZATION ENGINE (Transparent Rule-Based Fallback)
  function evaluatePriority(complaint, similarCount = 0) {
    const desc = String(complaint.desc || "");
    const loc = String(complaint.locationLabel || complaint.room || "");
    const ageHours = ((Date.now() - (complaint.t || Date.now())) / (1000 * 60 * 60));
    const isCriticalLoc = /auditorium|library|toilet|lab/i.test(loc);

    const safetyMatch = desc.match(SAFETY_REGEX);
    if (safetyMatch) {
      return {
        suggestedPriority: "Urgent",
        safetyFlag: true,
        reason: `Suggested as Urgent Priority because potential safety risk ("${safetyMatch[0]}") was detected in ${loc || complaint.wing}. Verify promptly.`
      };
    }

    const highMatch = desc.match(HIGH_REGEX);
    if (highMatch || similarCount >= 2 || (ageHours >= 72 && complaint.status !== "Resolved")) {
      const why = [];
      if (highMatch) why.push(`severity indicator ("${highMatch[0]}")`);
      if (similarCount >= 2) why.push(`multiple reports (${similarCount + 1}) affect the same location`);
      if (ageHours >= 72 && complaint.status !== "Resolved") why.push(`unresolved for ${Math.floor(ageHours / 24)} days`);
      if (isCriticalLoc) why.push(`high-footfall facility (${loc})`);
      return {
        suggestedPriority: "High",
        safetyFlag: false,
        reason: `Suggested as High Priority because ${why.join(" and ")}.`
      };
    }

    const medMatch = desc.match(MEDIUM_REGEX);
    if (medMatch || similarCount === 1 || (ageHours >= 36 && complaint.status !== "Resolved") || isCriticalLoc) {
      const why = [];
      if (medMatch) why.push(`facility/utility issue ("${medMatch[0]}")`);
      if (similarCount === 1) why.push("a corroborating report exists nearby");
      if (isCriticalLoc) why.push(`shared campus area (${loc})`);
      if (!why.length) why.push("standard maintenance impact");
      return {
        suggestedPriority: "Medium",
        safetyFlag: false,
        reason: `Suggested as Medium Priority due to ${why.join(" and ")}.`
      };
    }

    const lowMatch = desc.match(LOW_REGEX);
    return {
      suggestedPriority: "Low",
      safetyFlag: false,
      reason: lowMatch
        ? `Suggested as Low Priority because "${lowMatch[0]}" indicates a minor non-urgent issue with no safety risk.`
        : "Suggested as Low Priority based on single report with no detected safety or outage keywords."
    };
  }

  function priorityRank(level) {
    return { Urgent: 4, High: 3, Medium: 2, Low: 1 }[level] || 0;
  }

  window.NCC_INTEL = {
    tokenize,
    extractColors,
    findLostFoundMatches,
    findSimilarComplaints,
    buildDuplicateClusters,
    evaluatePriority,
    priorityRank
  };
})();
