// Pomodorer engine: pure functions, no DOM, no network.
// A track only stores when its phase began. Everything else (time left, focus or
// rest, pomodoros done) is worked out from the clock, so every device that shares
// a room reaches the same answer and nobody has to write when a timer ends.
(function (root) {
  const GRAD = 5;                       // seconds of "done" glow between phases
  const EXPIRE_MS = 12 * 3600 * 1000;   // a shared room with no actions goes back to home
  const COLOR_RE = /^rgb\(\d{1,3},\d{1,3},\d{1,3}\)$/;

  const emptyRoom = () => ({ tracks: {}, pomBase: 0, updatedAt: 0 });
  const num = (v, d = 0) => (typeof v === "number" && isFinite(v) ? v : d);

  // Accepts anything (null, partial data from the network) and returns a valid room.
  function normalize(raw) {
    const room = emptyRoom();
    if (!raw || typeof raw !== "object") return room;
    room.pomBase = Math.max(0, num(raw.pomBase));
    room.updatedAt = num(raw.updatedAt);
    for (const [id, t] of Object.entries(raw.tracks || {})) {
      if (!t || typeof t !== "object") continue;
      const phase = ["work", "rest"].includes(t.phase) ? t.phase : "idle";
      room.tracks[id] = {
        id, order: num(t.order), name: String(t.name || "FOCUS").slice(0, 40),
        workDur: Math.max(0, num(t.workDur)), restDur: Math.max(0, num(t.restDur)),
        color: COLOR_RE.test(t.color) ? t.color : "rgb(255,0,0)",
        phase, startedAt: num(t.startedAt),
        pausedAt: phase !== "idle" && typeof t.pausedAt === "number" ? t.pausedAt : null,
      };
    }
    return room;
  }

  function list(room) {
    return Object.values(room.tracks).sort((a, b) => a.order - b.order || (a.id < b.id ? -1 : 1));
  }

  // What a track looks like at a given moment (ms).
  function viewAt(t, now) {
    const W = t.workDur, R = t.restDur;
    const out = (ts, remaining, duration, since, seg, poms) => ({
      ts, remaining, duration, paused: t.pausedAt !== null, poms, since, seg,
      gradOn: (ts === "done_work" || ts === "done_rest") && since < GRAD,
    });
    if (t.phase === "idle") return out("idle", W, W, 0, "idle", 0);
    let el = Math.max(0, ((t.pausedAt !== null ? t.pausedAt : now) - t.startedAt) / 1000);
    if (t.phase === "rest") {
      if (el < R) return out("rest", R - el, R, el, "rest", 0);
      el -= R;
      if (el < GRAD) return out("done_rest", 0, R, el, "done_rest", 0);
      el -= GRAD;
    }
    let n = 0;
    if (R > 0) { const cycle = W + GRAD + R + GRAD; n = Math.floor(el / cycle); el -= n * cycle; }
    if (el < W) return out("work", W - el, W, el, n + ":work", n);
    el -= W;
    if (R <= 0 || el < GRAD) return out("done_work", 0, W, el, n + ":done_work", n + 1);
    el -= GRAD;
    if (el < R) return out("rest", R - el, R, el, n + ":rest", n + 1);
    return out("done_rest", 0, R, el - R, n + ":done_rest", n + 1);
  }

  function pomCount(room, now) {
    return list(room).reduce((s, t) => s + viewAt(t, now).poms, room.pomBase);
  }

  function isExpired(room, now) {
    const ts = list(room); if (!ts.length) return false;
    const longest = Math.max(...ts.map(t => t.workDur + t.restDur)) * 1000;
    return now - room.updatedAt > EXPIRE_MS + longest;
  }

  // ── Actions: (room, now, ...) → new room ─────────
  function edit(room, now, fn) {
    const r = normalize(JSON.parse(JSON.stringify(room)));
    fn(r); r.updatedAt = now;
    return r;
  }
  function editTrack(room, now, id, fn) {
    if (!room.tracks[id]) return room;
    return edit(room, now, r => fn(r.tracks[id], r));
  }
  // Changing the start moves the clock, so bank the pomodoros already done.
  function setPhase(room, now, id, phase) {
    return editTrack(room, now, id, (t, r) => {
      r.pomBase += viewAt(t, now).poms;
      t.phase = phase; t.startedAt = now; t.pausedAt = null;
    });
  }
  const makeTrack = (d, order) => ({ ...d, order, phase: "idle", startedAt: 0, pausedAt: null });

  const actions = {
    // START on home. If someone else already started this room, join theirs.
    begin: (room, now, def) => list(room).length ? room : setPhase(
      normalize({ tracks: { [def.id]: makeTrack(def, 0) } }), now, def.id, "work"),
    start: (room, now, id) => setPhase(room, now, id, "work"),
    rest: (room, now, id) => setPhase(room, now, id, room.tracks[id] && room.tracks[id].restDur > 0 ? "rest" : "work"),
    stop: (room, now, id) => {
      if (!room.tracks[id]) return room;
      return list(room).length === 1 ? { ...emptyRoom(), updatedAt: now } : setPhase(room, now, id, "idle");
    },
    pause: (room, now, id) => {
      const t = room.tracks[id]; if (!t || t.pausedAt !== null) return room;
      const ts = viewAt(t, now).ts; if (ts !== "work" && ts !== "rest") return room;
      return editTrack(room, now, id, t => { t.pausedAt = Math.max(now, t.startedAt); });
    },
    resume: (room, now, id) => {
      if (!room.tracks[id] || room.tracks[id].pausedAt === null) return room;
      return editTrack(room, now, id, t => { t.startedAt += Math.max(0, now - t.pausedAt); t.pausedAt = null; });
    },
    add: (room, now, def) => edit(room, now, r => {
      r.tracks[def.id] = makeTrack(def, Math.max(-1, ...list(r).map(t => t.order)) + 1);
    }),
    remove: (room, now, id) => {
      if (!room.tracks[id]) return room;
      if (list(room).length === 1) return { ...emptyRoom(), updatedAt: now };
      return editTrack(room, now, id, (t, r) => { r.pomBase += viewAt(t, now).poms; delete r.tracks[id]; });
    },
    // Tracks added meanwhile by another device keep their place after the known ones.
    reorder: (room, now, ids) => edit(room, now, r => {
      const rest = list(r).map(t => t.id).filter(id => !ids.includes(id));
      ids.filter(id => r.tracks[id]).concat(rest).forEach((id, i) => { r.tracks[id].order = i; });
    }),
  };

  const Engine = { GRAD, EXPIRE_MS, emptyRoom, normalize, list, viewAt, pomCount, isExpired, actions };
  if (typeof module !== "undefined" && module.exports) module.exports = Engine;
  else root.Engine = Engine;
})(typeof self !== "undefined" ? self : this);
