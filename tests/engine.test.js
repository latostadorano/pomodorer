const test = require("node:test"), assert = require("node:assert/strict");
const E = require("../pomodorer_web/engine.js"), A = E.actions;
const T0 = 1_800_000_000_000, s = n => T0 + n * 1000;
const def = (id = "a", w = 100, r = 20) => ({ id, name: "FOCUS", workDur: w, restDur: r, color: "rgb(255,0,0)" });
const begin = (w, r) => A.begin(E.emptyRoom(), T0, def("a", w, r));
const at = (room, n, id = "a") => E.viewAt(room.tracks[id], s(n));

test("full cycle", () => {
  const r = begin();
  for (const [n, ts, rem] of [[0,"work",100],[99,"work",1],[100,"done_work",0],[104,"done_work",0],[105,"rest",20],[125,"done_rest",0],[130,"work",100],[230,"done_work",0]])
    assert.deepEqual([at(r, n).ts, at(r, n).remaining], [ts, rem], "t=" + n);
  assert.equal(E.pomCount(r, s(99)), 0);
  assert.equal(E.pomCount(r, s(100)), 1);
  assert.equal(E.pomCount(r, s(230)), 2);
});
test("pause and resume keep the time left", () => {
  let r = A.pause(begin(), s(30), "a");
  assert.equal(at(r, 5000).remaining, 70); assert.equal(at(r, 5000).paused, true);
  assert.equal(A.pause(r, s(40), "a"), r, "second pause is a no-op");
  r = A.resume(r, s(5000), "a");
  assert.equal(at(r, 5010).remaining, 60); assert.equal(at(r, 5010).paused, false);
});
test("cannot pause during the glow", () => { const r = begin(); assert.equal(A.pause(r, s(102), "a"), r); });
test("rest 0 waits in done_work", () => {
  const r = begin(100, 0);
  assert.equal(at(r, 102).gradOn, true);
  assert.equal(at(r, 9999).ts, "done_work"); assert.equal(at(r, 9999).gradOn, false);
  assert.equal(E.pomCount(r, s(9999)), 1);
  assert.equal(at(A.rest(r, s(200), "a"), 201).ts, "work");
});
test("RESTART during the glow stays in work and keeps the count", () => {
  const r = A.start(begin(), s(102), "a");
  assert.equal(at(r, 110).ts, "work"); assert.equal(E.pomCount(r, s(110)), 1);
});
test("manual rest, then back to work", () => {
  const r = A.rest(begin(), s(102), "a");
  assert.equal(at(r, 110).ts, "rest"); assert.equal(at(r, 123).ts, "done_rest"); assert.equal(at(r, 128).ts, "work");
  assert.equal(E.pomCount(r, s(128)), 1);
});
test("several tracks: add, reorder, stop, remove", () => {
  let r = A.add(A.add(begin(), s(1), def("b")), s(2), def("c"));
  assert.deepEqual(E.list(r).map(t => t.id), ["a", "b", "c"]);
  r = A.reorder(r, s(3), ["b", "gone", "a"]);
  assert.deepEqual(E.list(r).map(t => t.id), ["b", "a", "c"]);
  r = A.stop(r, s(101), "a");
  assert.equal(at(r, 101).ts, "idle"); assert.equal(E.pomCount(r, s(101)), 1);
  r = A.remove(A.remove(r, s(102), "a"), s(103), "b");
  assert.equal(E.pomCount(r, s(103)), 1);
  assert.deepEqual(A.stop(r, s(104), "c").tracks, {});
});
test("START on an occupied room joins it", () => { const r = begin(); assert.equal(A.begin(r, s(5), def("z")), r); });
test("actions on a missing track do nothing", () => {
  const r = begin(); for (const a of ["start", "rest", "stop", "pause", "resume", "remove"]) assert.equal(A[a](r, s(1), "x"), r, a);
});
test("a clock slightly behind never shows more than the full time", () => assert.equal(at(begin(), -3).remaining, 100));
test("survives a Firebase round trip and bad data", () => {
  const r = A.add(begin(), s(1), def("b")), wire = JSON.parse(JSON.stringify(r));
  for (const t of Object.values(wire.tracks)) delete t.pausedAt; // Firebase drops nulls
  assert.deepEqual(E.normalize(wire), r);
  for (const bad of [null, 3, { tracks: { a: 1, b: { color: "red;x" } } }]) E.normalize(bad);
  assert.equal(E.normalize({ tracks: { b: { color: "url(x)" } } }).tracks.b.color, "rgb(255,0,0)");
});
test("idle room expires after 12 h", () => {
  const r = begin();
  assert.equal(E.isExpired(r, s(12 * 3600)), false); assert.equal(E.isExpired(r, s(12 * 3600 + 121)), true);
});
