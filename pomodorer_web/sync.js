// Where the room lives: in this tab (local) or in Firebase (synced).
// Firebase is only downloaded when this device has saved a private room code.
(function () {
  // Web config is public by design; access is controlled by the database rules
  // (firebase/database.rules.json). Room codes are the secret: never commit one.
  const FIREBASE_CONFIG = { databaseURL: "https://pomodorer-1435b-default-rtdb.firebaseio.com" };
  const SDK = "https://www.gstatic.com/firebasejs/13.5.1/";
  const CODE_RE = /^[A-Za-z0-9_-]{20,64}$/;
  const E = window.Engine;

  const ls = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem("pomodorer." + k)); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("pomodorer." + k, JSON.stringify(v)); } catch (e) {} },
  };

  // An iPhone home screen icon has its own storage, separate from Safari's. The only thing
  // it receives is the address, so in Safari the address keeps the active room.
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), installed = !!navigator.standalone;

  let rooms = ls.get("rooms", []);      // [{ code, name }]
  let active = ls.get("active", null);  // code, or null for local
  let muted = ls.get("muted", false);
  let room = E.emptyRoom(), status = "local", offset = 0, epoch = 0;
  let pending = [], conn = null, sdk = null, onChange = () => {};

  if (!Array.isArray(rooms)) rooms = [];
  if (!rooms.some(r => r.code === active)) active = null;
  const now = () => Date.now() + (active ? offset : 0);
  const save = () => { ls.set("rooms", rooms); ls.set("active", active); };

  // …/pomodorer_web/#room=CODE&name=US saves the room here and cleans the address bar.
  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1)), code = p.get("room");
    if (!code) return false;
    history.replaceState(null, "", location.pathname + location.search);
    if (!CODE_RE.test(code)) return false;
    const name = (p.get("name") || "SYNC").trim().toUpperCase().slice(0, 14);
    const known = rooms.find(r => r.code === code);
    if (known) known.name = name; else rooms.push({ code, name });
    // The icon opens with the room every time: don't undo a later choice of LOCAL or another room
    if (!(known && ios && installed)) active = code;
    save();
    return true;
  }

  function keepInAddress() {
    if (ios && !installed) history.replaceState(null, "", location.pathname + location.search + (active ? hashFor(active) : ""));
  }
  function hashFor(code) { const r = rooms.find(r => r.code === code); return "#room=" + r.code + "&name=" + encodeURIComponent(r.name); }

  function loadSdk() {
    if (!sdk) sdk = Promise.all([import(SDK + "firebase-app.js"), import(SDK + "firebase-database.js")])
      .then(([app, db]) => ({ db, database: db.getDatabase(app.initializeApp(FIREBASE_CONFIG)) }))
      .catch(e => { sdk = null; throw e; });
    return sdk;
  }

  function transact(c, fn) {
    c.db.runTransaction(c.ref, cur => fn(current(E.normalize(cur))))
      .catch(e => console.warn("Pomodorer sync:", e.message));
  }
  // Nobody touched the shared room for hours: treat it as empty.
  function current(r) { return active && E.isExpired(r, now()) ? E.emptyRoom() : r; }

  async function connect() {
    const mine = ++epoch;
    if (conn) { conn.off.forEach(f => f()); conn = null; }
    room = E.emptyRoom(); pending = []; keepInAddress();
    if (!active) { status = "local"; onChange(true); return; }
    status = "connecting"; onChange(true);
    if (!FIREBASE_CONFIG) { status = "unavailable"; onChange(); return; }
    let s;
    try { s = await loadSdk(); }
    catch (e) {
      if (mine !== epoch) return;
      status = "offline"; onChange();
      setTimeout(() => { if (mine === epoch) retry(); }, 10000);
      return;
    }
    if (mine !== epoch) return;
    attach(s, mine);
  }
  // Same as connect, but keeps what was done while the SDK could not load.
  async function retry() {
    const mine = epoch;
    try { const s = await loadSdk(); if (mine === epoch && !conn) attach(s, mine); }
    catch (e) { setTimeout(() => { if (mine === epoch) retry(); }, 10000); }
  }

  function attach({ db, database }, mine) {
    const c = conn = { db, ref: db.ref(database, "rooms/" + active), off: [], loaded: false, online: false };
    const refresh = () => { if (status !== "denied") status = c.online ? (c.loaded ? "online" : "connecting") : "offline"; };
    c.off.push(db.onValue(db.ref(database, ".info/serverTimeOffset"), s => { offset = s.val() || 0; }));
    c.off.push(db.onValue(db.ref(database, ".info/connected"), s => { c.online = !!s.val(); refresh(); onChange(); }));
    c.off.push(db.onValue(c.ref, s => {
      if (mine !== epoch) return;
      const first = !c.loaded; c.loaded = true; refresh();
      const mineWhileLoading = first && pending.length > 0;
      room = E.normalize(s.val());
      if (first) { const q = pending; pending = []; q.forEach(fn => transact(c, fn)); }
      onChange(first && !mineWhileLoading);
    }, () => { if (mine === epoch) { status = "denied"; onChange(); } }));
  }

  // action: name in Engine.actions. The time is the moment of the tap, even if it is sent later.
  function dispatch(action, ...args) {
    const at = now(), fn = r => E.actions[action](r, at, ...args);
    if (active && conn && conn.loaded) transact(conn, fn);
    else { room = fn(current(room)); if (active) pending.push(fn); }
    onChange();
  }

  readHash();
  window.addEventListener("hashchange", () => { if (readHash()) connect(); });

  window.Sync = {
    now, dispatch, ios,
    room: () => current(room),
    expired: () => !!active && E.isExpired(room, now()),
    status: () => status,
    rooms: () => rooms, active: () => active,
    muted: () => muted, setMuted(v) { muted = v; ls.set("muted", v); onChange(); },
    use(code) { active = code; save(); connect(); },
    forget(code) { rooms = rooms.filter(r => r.code !== code); if (active === code) { active = null; save(); connect(); } else { save(); onChange(); } },
    link(code) { return location.origin + location.pathname + hashFor(code); },
    // cb(reset): reset is true when the whole room was swapped, so it should not make sounds
    start(cb) { onChange = cb; connect(); },
  };
})();
