// ================================================================
//  🌍 OPEN WORLD extras (page 13 only) — you don't need to edit this file.
//  Adds: 🎲 random fields, ✏️ a map painter, 🏆 a scoreboard,
//  🐢/🐇/🚀 speed, and level names. Loaded AFTER sprite.js.
// ================================================================

window.SPRITE_TRAIL = true;          // leave footprints on squares you've walked

// ---- Level name under the board ----------------------------------
function updateLevelName() {
  var el = document.querySelector(".levelname");
  if (!el || !mapList) { return; }
  var name = WORLD.name || "Mystery level";
  el.textContent = "Level " + (mapIndex + 1) + " of " + mapList.length + " · " + name;
}
// sprite.js calls loadMapByIndex() whenever the map changes; wrap it so the name updates too.
var _loadMapByIndex = loadMapByIndex;
loadMapByIndex = function (i) { _loadMapByIndex(i); updateLevelName(); };

// ---- 🎲 A random open field: rocks, bushes, ponds, sometimes a hedge or a cup ----
function makeField(cols, rows) {
  var tries, x, y;
  for (tries = 0; tries < 200; tries++) {
    var g = [];
    for (y = 0; y < rows; y++) { g.push([]); for (x = 0; x < cols; x++) { g[y].push("."); } }
    var put = function (px, py, ch) { if (px >= 0 && py >= 0 && px < cols && py < rows) { g[py][px] = ch; } };
    var rnd = function (n) { return Math.floor(Math.random() * n); };
    // scattered rocks + bushes
    var n = Math.floor(cols * rows * (0.06 + Math.random() * 0.08)), k;
    for (k = 0; k < n; k++) { put(rnd(cols), rnd(rows), Math.random() < 0.5 ? "R" : "b"); }
    // a pond or two
    var ponds = 1 + rnd(2);
    for (k = 0; k < ponds; k++) {
      var pw = 2 + rnd(3), ph = 2 + rnd(2), px = rnd(cols - pw), py = rnd(rows - ph), i, j;
      for (j = 0; j < ph; j++) { for (i = 0; i < pw; i++) { put(px + i, py + j, "o"); } }
    }
    // sometimes a long hedge
    if (Math.random() < 0.6) {
      var len = 5 + rnd(6), hx = rnd(cols), hy = rnd(rows), across = Math.random() < 0.5;
      for (k = 0; k < len; k++) { put(across ? hx + k : hx, across ? hy : hy + k, "b"); }
    }
    // start + goal, far apart
    var s = { x: rnd(cols), y: rnd(rows) }, t = { x: rnd(cols), y: rnd(rows) };
    if (Math.abs(s.x - t.x) + Math.abs(s.y - t.y) < (cols + rows) / 2) { continue; }
    // sometimes a cup (a U of bushes) around the goal, opening away from the start
    if (Math.random() < 0.35) {
      var up = s.y > t.y;    // start is below → the cup's bottom faces the start
      for (k = -2; k <= 2; k++) { put(t.x + k, t.y + (up ? 1 : -1), "b"); }
      for (k = 0; k <= 1; k++) { put(t.x - 2, t.y - (up ? k : -k), "b"); put(t.x + 2, t.y - (up ? k : -k), "b"); }
    }
    put(s.x, s.y, "S"); put(t.x, t.y, "*");
    var map = g.map(function (r) { return r.join(""); });
    if (!reachable(map, s, t)) { continue; }
    var faces = ["up", "down", "left", "right"];
    return { name: "🎲 Random field", facing: faces[rnd(4)], map: map };
  }
  return mapList[0];
}
// can you actually walk from s to t? (a flood fill)
function reachable(map, s, t) {
  var rows = map.length, cols = map[0].length, seen = {}, q = [s], ok = ".,S*";
  seen[s.x + "," + s.y] = true;
  while (q.length) {
    var c = q.shift();
    if (c.x === t.x && c.y === t.y) { return true; }
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
      var nx = c.x + d[0], ny = c.y + d[1], key = nx + "," + ny;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || seen[key]) { return; }
      if (ok.indexOf(map[ny].charAt(nx)) < 0) { return; }
      seen[key] = true; q.push({ x: nx, y: ny });
    });
  }
  return false;
}

// ---- ✏️ The map painter ----------------------------------------------
var editing = false, tool = "R", painting = false;

function setTile(x, y, ch) {
  var row = WORLD.map[y];
  WORLD.map[y] = row.slice(0, x) + ch + row.slice(x + 1);
}
function paintAt(cell) {
  if (!boardEl || !cell || cell.parentNode !== boardEl) { return; }
  var idx = Array.prototype.indexOf.call(boardEl.children, cell);
  var x = idx % COLS, y = Math.floor(idx / COLS);
  var here = WORLD.map[y].charAt(x);
  if (tool === "S" || tool === "*") {
    if (here === "S" || here === "*") { return; }          // don't stack start + goal
    var old = (tool === "S") ? START : GOAL;
    if (old) { setTile(old.x, old.y, "."); }
    setTile(x, y, tool);
  } else {
    if (here === "S" || here === "*") { return; }          // move those with their own tools
    if (here === tool) { return; }
    setTile(x, y, tool);
  }
  WORLD.name = WORLD.name && WORLD.name.indexOf("✏️") === 0 ? WORLD.name : "✏️ " + (WORLD.name || "My level");
  START = null; GOAL = null;
  parseWorld();
  resetSim();
  buildBoard();
  updateLevelName();
}

// ---- 🏆 Scoreboard: run walk() on every level, count wins + steps -----
function bestKey() { return "spriteLab13Best-" + mapList.length; }   // one record per number of levels
function readBest() { try { return JSON.parse(localStorage.getItem(bestKey()) || "null"); } catch (e) { return null; } }
function saveBest(b) { try { localStorage.setItem(bestKey(), JSON.stringify(b)); } catch (e) { /* fine */ } }

function runScoreboard(msg) {
  var box = document.querySelector(".scores");
  if (typeof window.walk !== "function") {
    if (msg) { msg.textContent = "⚠️ I can't find your walk() function — check the .js file."; }
    return;
  }
  var rows = [], solved = 0, total = 0, i;
  for (i = 0; i < mapList.length; i++) {
    var ok = false, steps = 0;
    try { ok = solvesMap(window.walk, mapList[i]); steps = stepCount; } catch (e) { ok = false; steps = stepCount; }
    if (ok) { solved++; total += steps; }
    rows.push({ name: mapList[i].name || ("Level " + (i + 1)), ok: ok, steps: steps });
  }
  loadMapByIndex(mapIndex);   // put the current level back on screen

  var best = readBest(), beat = false;
  if (!best || solved > best.solved || (solved === best.solved && total < best.total)) {
    beat = !!best || solved > 0;
    best = { solved: solved, total: total, of: mapList.length };
    saveBest(best);
  }
  if (box) {
    var html = "<table><tr><th>Level</th><th>Result</th><th>Steps</th></tr>";
    rows.forEach(function (r, k) {
      html += "<tr><td>" + (k + 1) + ". " + escapeHtml(r.name) + "</td><td>" +
        (r.ok ? "✅ solved" : "❌ stuck") + "</td><td>" + (r.ok ? r.steps : "—") + "</td></tr>";
    });
    html += "<tr class='total'><td>Total</td><td>" + solved + " / " + rows.length + "</td><td>" + total + "</td></tr></table>";
    html += "<p class='best'>🏅 Your best on " + rows.length + " levels: " + best.solved + " solved, " + best.total + " steps" +
      (beat ? " — NEW RECORD!" : "") + "</p>";
    box.innerHTML = html;
  }
  if (solved === rows.length) { runCelebration(); }
  if (msg) {
    msg.textContent = solved === rows.length
      ? "🏆 Every level solved in " + total + " steps! Can you do it in fewer?"
      : "Solved " + solved + " / " + rows.length + ". Find the ❌ levels and watch where it gets stuck.";
    msg.className = solved === rows.length ? "msg win" : "msg";
  }
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
}

// ---- Wire up the extra buttons -----------------------------------
document.addEventListener("DOMContentLoaded", function () {
  var msg = document.querySelector(".msg");
  updateLevelName();

  var fieldBtn = document.querySelector(".newfield");
  if (fieldBtn) {
    fieldBtn.addEventListener("click", function () {
      var sz = window.SPRITE_FIELD_SIZE || [18, 10];
      mapList.push(makeField(sz[0], sz[1]));
      loadMapByIndex(mapList.length - 1);
      if (msg) { msg.textContent = "🎲 A brand-new field! It's added to the scoreboard too."; msg.className = "msg"; }
    });
  }
  // name random mazes from sprite.js's 🧩 button too
  var mazeBtn = document.querySelector(".newmaze");
  if (mazeBtn) {
    mazeBtn.addEventListener("click", function () {
      if (mapList[mapList.length - 1] && !mapList[mapList.length - 1].name) {
        mapList[mapList.length - 1].name = "🧩 Random maze";
        updateLevelName();
      }
    });
  }

  var speeds = [["🐢 Slow", 260], ["🐇 Fast", 90], ["🚀 Zoom", 25]], sp = 0;
  var speedBtn = document.querySelector(".speed");
  if (speedBtn) {
    speedBtn.addEventListener("click", function () {
      sp = (sp + 1) % speeds.length;
      STEP_MS = speeds[sp][1];
      speedBtn.textContent = speeds[sp][0];
    });
  }

  var scoreBtn = document.querySelector(".scoreboard");
  if (scoreBtn) { scoreBtn.addEventListener("click", function () { runScoreboard(msg); }); }

  // ✏️ painter
  var editBtn = document.querySelector(".edit");
  var palette = document.querySelector(".palette");
  var stage = document.querySelector(".stage");
  if (editBtn && palette && stage) {
    editBtn.addEventListener("click", function () {
      editing = !editing;
      resetWalk();
      palette.hidden = !editing;
      stage.classList.toggle("editing", editing);
      editBtn.textContent = editing ? "✅ Done editing" : "✏️ Edit level";
      if (msg) {
        msg.textContent = editing ? "✏️ Pick a tile below, then click or drag on the map. Build a level to stump a friend!" : "";
        msg.className = "msg";
      }
    });
    palette.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-tile]") : null;
      if (!b) { return; }
      tool = b.getAttribute("data-tile");
      var all = palette.querySelectorAll("[data-tile]"), k;
      for (k = 0; k < all.length; k++) { all[k].classList.toggle("on", all[k] === b); }
    });
    stage.addEventListener("mousedown", function (e) {
      if (!editing) { return; }
      painting = true; e.preventDefault(); paintAt(e.target);
    });
    stage.addEventListener("mouseover", function (e) {
      if (editing && painting && tool !== "S" && tool !== "*") { paintAt(e.target); }
    });
    window.addEventListener("mouseup", function () { painting = false; });
    var newBtn = document.querySelector(".blank");
    if (newBtn) {
      newBtn.addEventListener("click", function () {
        var sz = window.SPRITE_FIELD_SIZE || [18, 10], g = [], y;
        for (y = 0; y < sz[1]; y++) { g.push(new Array(sz[0] + 1).join(".")); }
        g[sz[1] - 1] = "S" + g[sz[1] - 1].slice(1);
        g[0] = g[0].slice(0, sz[0] - 1) + "*";
        mapList.push({ name: "✏️ My level", facing: "up", map: g });
        loadMapByIndex(mapList.length - 1);
      });
    }
  }
});
