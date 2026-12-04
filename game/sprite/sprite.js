// ================================================================
//  🚶 THE SPRITE MACHINE  —  you don't need to edit this file.
//  It draws the map and walks the character for you. On every page
//  you get these commands to use inside walk():
//
//     forward()            take one step the way you're facing
//     turnLeft()           turn left  (stay on the same square)
//     turnRight()          turn right (stay on the same square)
//     go("forward")        same as forward()  ("left" / "right" turn)
//     wait(ms)             pause for a moment
//     celebrate()          throw a party! (call it when you reach the goal)
//
//  Peeking commands — "senses" that answer yes/no (used in Part 2):
//     isWallAhead()        is there a wall/water right in front?
//     isWallLeft()  isWallRight()
//     isAtGoal()           are you standing on the ⭐ yet?
//     facing()             "up" / "down" / "left" / "right"
//  (The older names wallAhead() / atGoal() still work too.)
//
//  Goal senses (Part 3) — which way is the ⭐ from where you face?
//     isGoalAhead()        is the ⭐ somewhere in front of you?
//     isGoalLeft()  isGoalRight()
//
//  Open-world senses (13 · Open world):
//     distanceToGoal()     how many squares away is the ⭐? (a number)
//     goalDirection()      "up" / "down" / "left" / "right" — the ⭐'s main direction
//     isVisitedAhead()     have I already stood on the square in front? (breadcrumbs)
//     isVisitedLeft()  isVisitedRight()
//     visitsAhead()        HOW MANY times have I stood there? (a number)
//     visitsLeft()  visitsRight()
//     coinFlip()           a random true/false — let luck decide!
//
//  Help!
//     imStuck("why")       stop right here and pop up EVERYTHING the robot can
//                          sense on this square. Put it where you don't know what
//                          to do yet, e.g.  else { imStuck("pond in the way"); }
//
//  The code YOU write goes in the matching .js file (like
//  02-turn-and-walk.js), inside a function called walk().
// ================================================================

// --- The ONE map everybody walks. An open grassy field with a few
//     obstacles to walk around. 16 wide, 8 tall. Tiles:
//        .  grass (walk here)        o  water  (can't cross)
//        R  rock   (obstacle)        b  bush   (obstacle)
//        S  start (bottom-left)      *  goal (the ⭐) -------------
var WORLD = {
  facing: "up",           // the character starts facing this way
  map: [
    "................",
    "..........oo..*.",
    "...R....b.......",
    "......ooo.......",
    "...b..ooo....R..",
    "...........b....",
    ".S.........RR...",
    "................"
  ]
};

// --- Safety limit (so a runaway loop can't freeze the page) -------
var MAX_STEPS = 400;     // can't make more than this many moves in one go (a page may raise it)
var STEP_MS = 260;       // how long each step/turn takes to animate

// --- Directions: name <-> vector {dx,dy}. y grows DOWN the screen,
//     exactly like the real game (engine.js). -----------------------
var DIRS = {
  up:    { dx: 0, dy: -1 },
  right: { dx: 1, dy: 0 },
  down:  { dx: 0, dy: 1 },
  left:  { dx: -1, dy: 0 }
};
function dirName(v) {
  if (v.dx === 0 && v.dy === -1) { return "up"; }
  if (v.dx === 1 && v.dy === 0) { return "right"; }
  if (v.dx === 0 && v.dy === 1) { return "down"; }
  return "left";
}

// --- The parsed world: where the start and goal are, which squares
//     you can walk on. Built once from WORLD. ----------------------
var GRID = null, COLS = 0, ROWS = 0, START = null, GOAL = null;

function parseWorld() {
  GRID = WORLD.map.slice();
  ROWS = GRID.length;
  COLS = GRID[0].length;
  var x, y;
  for (y = 0; y < ROWS; y++) {
    for (x = 0; x < COLS; x++) {
      var ch = GRID[y].charAt(x);
      if (ch === "S") { START = { x: x, y: y }; }
      if (ch === "*") { GOAL = { x: x, y: y }; }
    }
  }
  if (!START) { START = { x: 1, y: 1 }; }
}

function tileAt(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) { return "#"; }  // off the map = wall
  return GRID[y].charAt(x);
}
// grass '.', sand ',', the start 'S' and the goal '*' are all walkable.
function isWalkable(x, y) {
  var ch = tileAt(x, y);
  return ch === "." || ch === "," || ch === "S" || ch === "*";
}

// --- The live "pretend walk" the student's code drives -------------
// sim is where the character IS as walk() runs; every command pushes
// a frame onto `frames`, and then we animate the frames one by one.
var sim = null;      // { x, y, dir:{dx,dy} }
var frames = [];     // list of { x, y, dir, bump }
var stepCount = 0;
var thinkCount = 0;  // how many questions (senses) were asked — catches loops that never move
var visits = {};     // "x,y" -> how many times the character has stood there (breadcrumbs)
var pendingSenses = [], pendingExtra = 0;   // questions asked since the last step (for the console log)

function resetSim() {
  sim = { x: START.x, y: START.y, dir: DIRS[WORLD.facing] || DIRS.right };
  frames = [];
  stepCount = 0;
  thinkCount = 0;
  visits = {};
  visits[START.x + "," + START.y] = 1;
  pendingSenses = [];
  pendingExtra = 0;
}

function stopForSafety(reason) {
  var e = new Error(reason);
  e.limit = true;    // marks this as a "safety" stop, not a real bug
  throw e;
}
function countStep() {
  stepCount++;
  if (stepCount > (window.SPRITE_MAX_STEPS || MAX_STEPS)) {
    stopForSafety("Whoa! That kept going and going, so I stopped it. " +
      "Check your loop — maybe it never stops, or try smaller numbers.");
  }
}

// Every command adds a frame. The questions (senses) asked since the last
// frame ride along with it, so the console log can show them in order.
function addFrame(f) {
  f.senses = pendingSenses; f.extra = pendingExtra;
  pendingSenses = []; pendingExtra = 0;
  frames.push(f);
}

// ---- The commands the student calls ------------------------------
function forward() {
  countStep();
  var nx = sim.x + sim.dir.dx, ny = sim.y + sim.dir.dy;
  if (isWalkable(nx, ny)) {
    sim.x = nx; sim.y = ny;
    visits[nx + "," + ny] = (visits[nx + "," + ny] || 0) + 1;
    addFrame({ x: sim.x, y: sim.y, dir: sim.dir, bump: false, act: "forward" });
  } else {
    // walked into a wall/water or off the map: stay put, bump.
    addFrame({ x: sim.x, y: sim.y, dir: sim.dir, bump: true, act: "forward" });
  }
}
function turnRight() {
  countStep();
  sim.dir = { dx: -sim.dir.dy, dy: sim.dir.dx };   // same math as the game
  addFrame({ x: sim.x, y: sim.y, dir: sim.dir, bump: false, act: "turnRight" });
}
function turnLeft() {
  countStep();
  sim.dir = { dx: sim.dir.dy, dy: -sim.dir.dx };
  addFrame({ x: sim.x, y: sim.y, dir: sim.dir, bump: false, act: "turnLeft" });
}
function go(which) {
  if (which === "left") { turnLeft(); }
  else if (which === "right") { turnRight(); }
  else { forward(); }
}
function wait(ms) {
  countStep();
  var f = { x: sim.x, y: sim.y, dir: sim.dir, bump: false, wait: ms || STEP_MS, act: "wait" };
  addFrame(f);
}
// 🎉 Throw a party! Call this yourself when you reach the goal.
function celebrate() {
  countStep();
  addFrame({ x: sim.x, y: sim.y, dir: sim.dir, bump: false, party: true, act: "celebrate" });
}

// ---- Peeking / "sensing" commands (used in later lessons) --------
// Every question counts as a "think". A loop that only asks questions and never
// moves would freeze the page, so after a LOT of thinking we stop it kindly.
function think() {
  thinkCount++;
  if (thinkCount > 200000) {
    stopForSafety("Your robot kept thinking but never moved, so I stopped it. " +
      "Does every trip around your loop do forward() or a turn?");
  }
}
function wallAhead() { think(); return !isWalkable(sim.x + sim.dir.dx, sim.y + sim.dir.dy); }
function canGoForward() { return !wallAhead(); }
function wallRight() { think(); var d = { dx: -sim.dir.dy, dy: sim.dir.dx }; return !isWalkable(sim.x + d.dx, sim.y + d.dy); }
function wallLeft() { think(); var d = { dx: sim.dir.dy, dy: -sim.dir.dx }; return !isWalkable(sim.x + d.dx, sim.y + d.dy); }
function onGoal() { return !!GOAL && sim.x === GOAL.x && sim.y === GOAL.y; }   // (the machine's own check)
function atGoal() { think(); return onGoal(); }
function facing() { return dirName(sim.dir); }

// Friendlier "question" names — used in the Part 2 (if / while) lessons.
// (Same answers as the ones above; read them out loud: "is the wall ahead?")
function isAtGoal() { return atGoal(); }
function isWallAhead() { return wallAhead(); }
function isWallLeft() { return wallLeft(); }
function isWallRight() { return wallRight(); }

// Goal senses (Part 3): is the ⭐ in front of you / to your left / right?
// "In front" means anywhere on the far side of you, not just straight ahead.
function goalDot(d) {
  think();
  if (!GOAL) { return 0; }
  return (GOAL.x - sim.x) * d.dx + (GOAL.y - sim.y) * d.dy;
}
function isGoalAhead() { return goalDot(sim.dir) > 0; }
function isGoalRight() { return goalDot({ dx: -sim.dir.dy, dy: sim.dir.dx }) > 0; }
function isGoalLeft() { return goalDot({ dx: sim.dir.dy, dy: -sim.dir.dx }) > 0; }

// Open-world senses (13): distance, compass, breadcrumbs, luck.
function distanceToGoal() {
  think();
  if (!GOAL) { return 0; }
  return Math.abs(GOAL.x - sim.x) + Math.abs(GOAL.y - sim.y);
}
function goalDirection() {
  think();
  if (!GOAL) { return facing(); }
  var dx = GOAL.x - sim.x, dy = GOAL.y - sim.y;
  if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) { return dx > 0 ? "right" : "left"; }
  return dy > 0 ? "down" : "up";
}
function visitsAt(d) { think(); return visits[(sim.x + d.dx) + "," + (sim.y + d.dy)] || 0; }
function visitsAhead() { return visitsAt(sim.dir); }
function visitsRight() { return visitsAt({ dx: -sim.dir.dy, dy: sim.dir.dx }); }
function visitsLeft() { return visitsAt({ dx: sim.dir.dy, dy: -sim.dir.dx }); }
function isVisitedAhead() { return visitsAhead() > 0; }
function isVisitedRight() { return visitsRight() > 0; }
function isVisitedLeft() { return visitsLeft() > 0; }
function coinFlip() { think(); return Math.random() < 0.5; }

// 🤔 imStuck("why") — the student says "I don't know what to do here".
// Snapshot every sense on this square, add a frame that pops up the
// "here's everything I can sense" box, and stop the walk.
function senseSnapshot() {
  senseDepth++;            // asking these for the box shouldn't fill the console log
  try {
    return {
      x: sim.x, y: sim.y, steps: stepCount,
      facing: facing(), isAtGoal: isAtGoal(),
      distanceToGoal: distanceToGoal(), goalDirection: goalDirection(),
      wall:    { left: isWallLeft(),    ahead: isWallAhead(),    right: isWallRight() },
      goal:    { left: isGoalLeft(),    ahead: isGoalAhead(),    right: isGoalRight() },
      visited: { left: isVisitedLeft(), ahead: isVisitedAhead(), right: isVisitedRight() },
      visits:  { left: visitsLeft(),    ahead: visitsAhead(),    right: visitsRight() }
    };
  } finally { senseDepth--; }
}
function imStuck(why) {
  var snap = senseSnapshot();
  snap.why = (why === undefined || why === null) ? "" : String(why);
  addFrame({ x: sim.x, y: sim.y, dir: sim.dir, bump: false, act: "imStuck", stuck: snap });
  var e = new Error("🤔 You said you're stuck at (" + sim.x + ", " + sim.y + ")" +
    (snap.why ? ": " + snap.why : "") + ". Read the box to see what the robot can sense there.");
  e.limit = true;          // a friendly stop, not a crash
  e.stuck = true;
  throw e;
}

// 📝 Record every sense the student's code asks, with its answer, for the
// console log. (Only the outer question counts: isWallAhead() asking
// wallAhead() inside it is logged once.)
var senseDepth = 0;
["wallAhead", "canGoForward", "wallLeft", "wallRight", "atGoal", "facing",
 "isAtGoal", "isWallAhead", "isWallLeft", "isWallRight",
 "isGoalAhead", "isGoalLeft", "isGoalRight", "distanceToGoal", "goalDirection",
 "isVisitedAhead", "isVisitedLeft", "isVisitedRight",
 "visitsAhead", "visitsLeft", "visitsRight", "coinFlip"].forEach(function (name) {
  var real = window[name];
  window[name] = function () {
    senseDepth++;
    var answer;
    try { answer = real.apply(this, arguments); } finally { senseDepth--; }
    if (senseDepth === 0 && sim) {
      if (pendingSenses.length < 40) { pendingSenses.push({ name: name, answer: answer }); }
      else { pendingExtra++; }
    }
    return answer;
  };
});

// ================================================================
//  Drawing the board + animating the walk.
// ================================================================
var boardEl = null, spriteEl = null, imgEl = null, playTimer = null;

var TILE_CLASS = {
  "#": "water", "~": "water", "o": "water",   // water = impassable
  "R": "rock", "b": "bush",                    // rock / bush obstacles, drawn on grass
  ".": "grass", ",": "sand", "S": "grass", "*": "grass"
};

function buildBoard() {
  var stage = document.querySelector(".stage");
  if (!stage) { return; }
  stage.innerHTML = "";
  boardEl = document.createElement("div");
  boardEl.className = "board";
  boardEl.style.gridTemplateColumns = "repeat(" + COLS + ", 1fr)";
  boardEl.style.gridTemplateRows = "repeat(" + ROWS + ", 1fr)";
  boardEl.style.aspectRatio = COLS + " / " + ROWS;   // keep cells square for any map size

  var x, y;
  for (y = 0; y < ROWS; y++) {
    for (x = 0; x < COLS; x++) {
      var ch = GRID[y].charAt(x);
      var cell = document.createElement("div");
      cell.className = "cell " + (TILE_CLASS[ch] || "grass");
      if (ch === "*") { cell.className += " goal"; }
      boardEl.appendChild(cell);
    }
  }
  stage.appendChild(boardEl);

  // the walking character sits on top of the grid
  spriteEl = document.createElement("div");
  spriteEl.className = "sprite";
  imgEl = document.createElement("img");
  imgEl.alt = "the character";
  spriteEl.appendChild(imgEl);
  stage.appendChild(spriteEl);

  placeSprite(START.x, START.y, DIRS[WORLD.facing] || DIRS.right, false);
}

// put the sprite on a cell (x,y) facing `dir`. `animate` = glide there.
function placeSprite(x, y, dir, animate) {
  if (!spriteEl || !boardEl) { return; }
  var cellW = boardEl.clientWidth / COLS;
  var cellH = boardEl.clientHeight / ROWS;
  // the character art is taller than one cell; stand its feet in the cell.
  var w = cellW * 1.0;
  var h = cellH * 1.55;
  spriteEl.style.width = w + "px";
  spriteEl.style.height = h + "px";
  spriteEl.style.transition = animate ? ("transform " + STEP_MS + "ms linear") : "none";
  var left = x * cellW + (cellW - w) / 2;
  var top = y * cellH + (cellH - h) + cellH * 0.12;   // feet near the bottom of the cell
  spriteEl.style.transform = "translate(" + left + "px," + top + "px)";
  imgEl.src = "assets/player-" + dirName(dir) + ".png";
}

var STUCK_DELAY_MS = 2500;   // how long the robot stands there thinking before the 🤔 box pops up
var stuckTimer = null;
function clearTimers() {
  if (playTimer) { clearTimeout(playTimer); playTimer = null; }
  if (stuckTimer) { clearTimeout(stuckTimer); stuckTimer = null; }
}

// Snap everything back to the start.
function resetWalk() {
  clearTimers();
  clearConfetti();
  clearTrail();
  resetSim();
  if (spriteEl) {
    spriteEl.classList.remove("bump");
    spriteEl.classList.remove("cheer");
    spriteEl.classList.remove("thinking");
    placeSprite(START.x, START.y, DIRS[WORLD.facing] || DIRS.right, false);
  }
  if (boardEl && boardEl.querySelector) {
    var g = boardEl.querySelector(".cell.goal");
    if (g) { g.classList.remove("won"); }
  }
}

// Footprints: darken each square a bit more every time the character stands on it.
function markTrail(x, y) {
  if (!boardEl || !boardEl.children) { return; }
  var cell = boardEl.children[y * COLS + x];
  if (!cell) { return; }
  var n = (+cell.getAttribute("data-trail") || 0) + 1;
  cell.setAttribute("data-trail", n > 4 ? 4 : n);
}
function clearTrail() {
  if (!boardEl || !boardEl.querySelectorAll) { return; }
  var t = boardEl.querySelectorAll("[data-trail]"), k;
  for (k = 0; k < t.length; k++) { t[k].removeAttribute("data-trail"); }
}

// 📝 Print each step to the browser console (⌥⌘J in Chrome) as it plays,
// so you can follow along with what your code told the character to do.
function logSenses(list, extra) {
  var k;
  for (k = 0; k < (list || []).length; k++) {
    var a = list[k].answer;
    console.log("%c   🔍 " + list[k].name + "()  →  " + (typeof a === "string" ? '"' + a + '"' : a),
      "color:#6E61B0");
  }
  if (extra) { console.log("%c   …and " + extra + " more questions", "color:#6E61B0"); }
}
function logStep(n, f) {
  logSenses(f.senses, f.extra);
  var where = "(" + f.x + ", " + f.y + ")";
  var line = "Step " + n + ": " + f.act + "()";
  if (f.act === "forward") {
    line += f.bump ? "  💥 bumped into something! still at " + where : "  → moved to " + where;
  } else if (f.act === "turnLeft" || f.act === "turnRight") {
    line += "  ↻ now facing " + dirName(f.dir);
  } else if (f.act === "wait") {
    line += "  ⏸ paused " + f.wait + "ms";
  } else if (f.act === "celebrate") {
    line += "  🎉 party at " + where;
  } else if (f.act === "imStuck") {
    line += "  🤔 stuck at " + where + (f.stuck.why ? ': "' + f.stuck.why + '"' : "");
  }
  console.log(line);
}

// ---- 🤔 The "I'm stuck" box: every sense, laid out by direction -------
function logSnapshot(s) {
  console.log("%c🤔 Everything I can sense at (" + s.x + ", " + s.y + "), facing " + s.facing + ":", "font-weight:bold");
  if (console.table) {
    console.table({
      "isWall…()":    s.wall,
      "isGoal…()":    s.goal,
      "isVisited…()": s.visited,
      "visits…()":    s.visits
    });
  }
  console.log("isAtGoal() → " + s.isAtGoal + "   distanceToGoal() → " + s.distanceToGoal +
    '   goalDirection() → "' + s.goalDirection + '"   facing() → "' + s.facing + '"');
}
function escHtml(v) {
  return String(v).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
}
function showStuckBox(s) {
  if (typeof document === "undefined" || !document.createElement) { return; }
  var box = document.querySelector("dialog.stuckbox");
  if (!box) {
    box = document.createElement("dialog");
    box.className = "stuckbox";
    document.body.appendChild(box);
  }
  function val(v) {
    var cls = v === true ? "yes" : v === false ? "no" : "num";
    var shown = (typeof v === "string") ? '"' + v + '"' : v;
    return "<b class='" + cls + "'>" + escHtml(shown) + "</b>";
  }
  function row(label, stem, group, extra) {
    var sides = ["Left", "Ahead", "Right"], h = "<tr><th>" + label + "</th>", k;
    for (k = 0; k < 3; k++) {
      var v = group[sides[k].toLowerCase()];
      h += "<td><code>" + stem + sides[k] + "()</code>" + val(v) + "</td>";
    }
    return h + "</tr>";
  }
  // a 5×5 peek at the squares around the robot (the box covers the big map)
  var peek = "<div class='peek' style='grid-template-columns:repeat(5,1fr)'>", px, py;
  for (py = s.y - 2; py <= s.y + 2; py++) {
    for (px = s.x - 2; px <= s.x + 2; px++) {
      var ch = tileAt(px, py);
      var cls = (ch === "#") ? "off" : (TILE_CLASS[ch] || "grass");
      if (ch === "*") { cls += " goal"; }
      peek += "<div class='cell " + cls + "'>" +
        (px === s.x && py === s.y ? "<img src='assets/player-" + s.facing + ".png' alt='the robot'>" : "") + "</div>";
    }
  }
  peek += "</div>";
  box.innerHTML =
    "<div class='head'>" + peek + "<div>" +
    "<h2>🤔 I'm stuck!</h2>" +
    (s.why ? "<p class='why'>“" + escHtml(s.why) + "”</p>" : "") +
    "<p class='where'>Square (" + s.x + ", " + s.y + ") · facing <b>" + s.facing + "</b> · after " + s.steps + " steps</p>" +
    "</div></div>" +
    "<table><tr><th></th><th>⬅️ my left</th><th>⬆️ ahead</th><th>➡️ my right</th></tr>" +
    row("🧱 Wall?", "isWall", s.wall) +
    row("⭐ Goal that way?", "isGoal", s.goal) +
    row("👣 Been there?", "isVisited", s.visited) +
    row("👣 How many times?", "visits", s.visits) +
    "</table>" +
    "<ul class='more'>" +
    "<li><code>isAtGoal()</code>" + val(s.isAtGoal) + "</li>" +
    "<li><code>distanceToGoal()</code>" + val(s.distanceToGoal) + "</li>" +
    "<li><code>goalDirection()</code>" + val(s.goalDirection) + "</li>" +
    "<li><code>facing()</code>" + val(s.facing) + "</li>" +
    "</ul>" +
    "<p class='hint'>Which of these could your code check here? Add an <code>if</code> for this case, save, reload and try again.</p>" +
    "<form method='dialog'><button>OK, back to my code</button></form>";
  if (box.showModal) { if (!box.open) { box.showModal(); } } else { box.setAttribute("open", ""); }
  placeStuckBox(box, s);
}

// Put the 🤔 box where it does NOT hide the robot or the 8 squares around it:
// try below, above, right, then left of that 3×3 patch. If the screen is too
// short, scroll the patch up near the top first. Last resort: least overlap.
function placeStuckBox(box, s) {
  if (!boardEl || !boardEl.getBoundingClientRect || !window.innerWidth) { return; }
  var GAP = 12, EDGE = 16;
  function patch() {
    var b = boardEl.getBoundingClientRect(), cw = b.width / COLS, ch = b.height / ROWS;
    var x0 = Math.max(0, s.x - 1), x1 = Math.min(COLS, s.x + 2);
    var y0 = Math.max(0, s.y - 1), y1 = Math.min(ROWS, s.y + 2);
    // the sprite's head pokes up into the row above its square: include it
    return { left: b.left + x0 * cw, right: b.left + x1 * cw,
             top: b.top + y0 * ch - ch * 0.5, bottom: b.top + y1 * ch };
  }
  box.style.maxHeight = "";                 // (undo any squeeze from last time)
  var r = box.getBoundingClientRect(), w = r.width, h = r.height;
  var vw = window.innerWidth, vh = window.innerHeight;
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(v, hi)); }
  function spots(p) {
    var cx = clamp((p.left + p.right) / 2 - w / 2, EDGE, vw - w - EDGE);
    var cy = clamp((p.top + p.bottom) / 2 - h / 2, EDGE, vh - h - EDGE);
    return [
      { left: cx, top: p.bottom + GAP },          // below
      { left: cx, top: p.top - GAP - h },         // above
      { left: p.right + GAP, top: cy },           // right
      { left: p.left - GAP - w, top: cy }         // left
    ];
  }
  function fits(o) { return o.left >= EDGE && o.top >= EDGE && o.left + w <= vw - EDGE && o.top + h <= vh - EDGE; }
  function overlap(o, p) {
    var ox = Math.max(0, Math.min(o.left + w, p.right) - Math.max(o.left, p.left));
    var oy = Math.max(0, Math.min(o.top + h, p.bottom) - Math.max(o.top, p.top));
    return ox * oy;
  }
  function put(o) { box.style.left = Math.round(o.left) + "px"; box.style.top = Math.round(o.top) + "px"; }

  var p = patch(), list = spots(p), k;
  for (k = 0; k < list.length; k++) { if (fits(list[k])) { put(list[k]); return; } }
  // too tight: scroll the patch to the top of the screen (robot in the top half of
  // the map) or the bottom (bottom half), then fit the box in the space that's left,
  // shrinking it with its own scrollbar if it has to.
  var patchH = p.bottom - p.top, room = vh - patchH - GAP - 2 * EDGE;
  if (room >= 240) {
    var high = s.y < ROWS / 2;
    window.scrollBy(0, p.top - (high ? EDGE : vh - EDGE - patchH));
    p = patch();
    if (h > room) { box.style.maxHeight = Math.floor(room) + "px"; h = room; }
    list = spots(p);
    if (fits(list[high ? 0 : 1])) { put(list[high ? 0 : 1]); return; }
  }
  // last resort: whichever spot (kept on screen) hides the least of the patch
  var best = null, bestO = Infinity;
  for (k = 0; k < list.length; k++) {
    var o = { left: clamp(list[k].left, EDGE, vw - w - EDGE), top: clamp(list[k].top, EDGE, vh - h - EDGE) };
    var ov = overlap(o, p);
    if (ov < bestO) { bestO = ov; best = o; }
  }
  put(best);
}

// Play the recorded frames, one every STEP_MS.
function animateFrames(onDone) {
  var i = 0;
  console.log("▶ Starting at (" + START.x + ", " + START.y + ") facing " + (WORLD.facing || "right") +
    ". The ⭐ is at " + (GOAL ? "(" + GOAL.x + ", " + GOAL.y + ")" : "nowhere") + ".");
  function next() {
    if (i >= frames.length) {
      var end = frames[frames.length - 1];
      logSenses(pendingSenses, pendingExtra);   // the last questions (like isAtGoal() → true)
      console.log(onGoal() ? "⭐ Reached the goal in " + frames.length + " steps!"
        : "⏹ Finished after " + frames.length + " steps at (" + end.x + ", " + end.y + "), not on the ⭐.");
      if (onDone) { onDone(); }
      return;
    }
    var f = frames[i];
    if (f.act) { logStep(i + 1, f); }
    if (f.stuck) {
      // stand still and "think" for a moment, so you can see WHERE it got stuck,
      // then pop up the box. (⏹ Reset cancels it.)
      placeSprite(f.x, f.y, f.dir, false);
      logSnapshot(f.stuck);
      if (spriteEl) { spriteEl.classList.add("thinking"); }
      var snap = f.stuck;
      stuckTimer = setTimeout(function () {
        stuckTimer = null;
        if (spriteEl) { spriteEl.classList.remove("thinking"); }
        showStuckBox(snap);
      }, STUCK_DELAY_MS);
    } else if (f.party) {
      runCelebration(f.x, f.y);
    } else if (f.bump) {
      // shove toward the wall and bounce back
      var cellW = boardEl.clientWidth / COLS;
      var cellH = boardEl.clientHeight / ROWS;
      spriteEl.style.setProperty("--bx", (f.dir.dx * cellW * 0.3) + "px");
      spriteEl.style.setProperty("--by", (f.dir.dy * cellH * 0.3) + "px");
      imgEl.src = "assets/player-" + dirName(f.dir) + ".png";
      spriteEl.classList.remove("bump");
      void imgEl.offsetWidth;           // restart the animation (on the img)
      spriteEl.classList.add("bump");
    } else {
      placeSprite(f.x, f.y, f.dir, true);
      if (window.SPRITE_TRAIL) { markTrail(f.x, f.y); }
    }
    i++;
    playTimer = setTimeout(next, f.wait || STEP_MS);
  }
  next();
}

// ================================================================
//  The ▶ Play / ⏹ Reset / ▶ Finished buttons on each page.
//  Each lesson file defines walk() (the student types it); each
//  -done.js file defines walkDone() (the finished version).
// ================================================================

// Runs a walk-style function, fills `frames`, returns a message or null.
function recordWalk(fn, missingMessage) {
  if (typeof fn !== "function") { return missingMessage; }
  resetWalk();
  try {
    fn();
    return null;
  } catch (err) {
    if (err && err.limit) { return err.message; }   // friendly safety stop
    console.log("Error while walking:", err);
    return err.message;
  }
}

// Pulls the body out of a function so we can show it as the "example".
function bodyOf(fn) {
  var s = fn.toString();
  var open = s.indexOf("{");
  var close = s.lastIndexOf("}");
  if (open < 0 || close < 0) { return s; }
  var lines = s.slice(open + 1, close).replace(/^\n+/, "").replace(/\s+$/, "").split("\n");
  var min = null, i;
  for (i = 0; i < lines.length; i++) {
    if (lines[i].trim().length) {
      var lead = lines[i].match(/^ */)[0].length;
      if (min === null || lead < min) { min = lead; }
    }
  }
  if (min === null) { min = 0; }
  for (i = 0; i < lines.length; i++) { lines[i] = lines[i].slice(min); }
  return lines.join("\n");
}

function showExample() {
  var view = document.querySelector(".code-view");
  if (!view) { return; }
  // Part 3 "challenge" pages hide the answer and show a hint instead.
  if (window.SPRITE_CHALLENGE) { view.textContent = window.SPRITE_CHALLENGE; return; }
  view.textContent = (typeof walkDone === "function") ? bodyOf(walkDone) : "// (example missing)";
}

// 🎉 The actual animation: confetti burst + a happy hop from the character.
// Fired when the student's code calls celebrate() (a queued "party" frame).
function runCelebration(cellX, cellY) {
  var stage = document.querySelector(".stage");
  if (!stage || !boardEl) { return; }
  // respect "reduce motion" — skip the party, the win message still shows.
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { return; }
  if (spriteEl && imgEl) { spriteEl.classList.remove("cheer"); void imgEl.offsetWidth; spriteEl.classList.add("cheer"); }
  var goalCell = boardEl.querySelector ? boardEl.querySelector(".cell.goal") : null;
  if (goalCell) { goalCell.classList.remove("won"); void goalCell.offsetWidth; goalCell.classList.add("won"); }

  var cellW = boardEl.clientWidth / COLS, cellH = boardEl.clientHeight / ROWS;
  var gx = (cellX === undefined) ? (GOAL ? GOAL.x : sim.x) : cellX;
  var gy = (cellY === undefined) ? (GOAL ? GOAL.y : sim.y) : cellY;
  var cx = gx * cellW + cellW / 2 - 5, cy = gy * cellH + cellH / 2 - 7;
  var colors = ["#FF5A8A", "#FFC73D", "#3D5BE8", "#A8E8DC", "#8B7EC8", "#FF8C42"];
  var i;
  for (i = 0; i < 30; i++) {
    var p = document.createElement("div");
    p.className = "confetti";
    var ang = Math.random() * Math.PI * 2;
    var dist = 45 + Math.random() * 95;
    p.style.setProperty("--x", cx + "px");
    p.style.setProperty("--y", cy + "px");
    p.style.setProperty("--dx", (Math.cos(ang) * dist) + "px");
    p.style.setProperty("--dy", (Math.sin(ang) * dist - 35) + "px");   // bias upward, like a pop
    p.style.setProperty("--rot", (Math.random() * 720 - 360) + "deg");
    p.style.setProperty("--dur", (900 + Math.random() * 500) + "ms");
    p.style.background = colors[i % colors.length];
    stage.appendChild(p);
  }
  setTimeout(function () {
    var old = stage.querySelectorAll(".confetti"), k;
    for (k = 0; k < old.length; k++) { if (old[k].parentNode) { old[k].parentNode.removeChild(old[k]); } }
  }, 1700);
}

function clearConfetti() {
  var stage = document.querySelector(".stage");
  if (!stage || !stage.querySelectorAll) { return; }
  var c = stage.querySelectorAll(".confetti"), k;
  for (k = 0; k < c.length; k++) { if (c[k].parentNode) { c[k].parentNode.removeChild(c[k]); } }
}

function finishMessage(msg) {
  if (onGoal()) {
    // (No auto-confetti — the student's own code calls celebrate(). We just say well done.)
    if (msg) { msg.textContent = "⭐ You reached the goal! Nice walking."; msg.className = "msg win"; }
  } else if (msg) {
    msg.className = "msg";
  }
}

function runAndPlay(fn, missingMessage, msg) {
  if (msg) { msg.textContent = ""; msg.className = "msg"; }
  var problem = recordWalk(fn, missingMessage);
  if (problem && frames.length > 0 && typeof fn === "function") {
    // Stopped partway (a safety stop or an error): still play the steps it DID take,
    // so you can watch where it got stuck. Then show what went wrong.
    animateFrames(function () {
      var shown = problem.indexOf("🤔") === 0 ? problem : "⚠️ " + problem;
      console.log(shown);
      if (msg) { msg.textContent = shown; msg.className = "msg"; }
    });
    return;
  }
  if (problem) {
    if (msg) { msg.textContent = "⚠️ " + problem; }
    return;
  }
  if (frames.length === 0) {
    if (msg) { msg.textContent = "Nothing happened yet — type the example into your .js file, save (⌘S), and reload."; }
    return;
  }
  animateFrames(function () { finishMessage(msg); });
}

// ---- Part 2: a page can offer several maps + "Next path" / "Test all". ----
// A page sets window.SPRITE_MAP (one map) or window.SPRITE_MAPS (a list).
var mapList = null, mapIndex = 0;

function loadMapByIndex(i) {
  mapIndex = i;
  WORLD = mapList[i];
  parseWorld();
  resetSim();
  buildBoard();
}

// Run the student's walk() on one map with NO animation; did it reach the goal?
function solvesMap(fn, world) {
  WORLD = world;
  parseWorld();
  resetSim();
  try { fn(); } catch (err) { if (!(err && err.limit)) { throw err; } }
  return onGoal();
}

// ---- Part 3: a random "perfect" maze (no loops, every square reachable),
//      so a wall-hugging rule can always solve it. Odd sizes work best. ----
function makeMaze(cols, rows) {
  var g = [], x, y;
  for (y = 0; y < rows; y++) { g.push([]); for (x = 0; x < cols; x++) { g[y].push("o"); } }
  var cw = (cols - 1) >> 1, ch = (rows - 1) >> 1;
  var seen = {}, stack = [{ x: 0, y: 0 }], dist = { "0,0": 0 }, far = { x: 0, y: 0 }, farD = 0;
  seen["0,0"] = true; g[1][1] = ".";
  while (stack.length) {
    var c = stack[stack.length - 1];
    var opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(function (d) {
      var nx = c.x + d[0], ny = c.y + d[1];
      return nx >= 0 && ny >= 0 && nx < cw && ny < ch && !seen[nx + "," + ny];
    });
    if (!opts.length) { stack.pop(); continue; }
    var d = opts[Math.floor(Math.random() * opts.length)];
    var n = { x: c.x + d[0], y: c.y + d[1] };
    seen[n.x + "," + n.y] = true;
    dist[n.x + "," + n.y] = dist[c.x + "," + c.y] + 1;
    if (dist[n.x + "," + n.y] > farD) { farD = dist[n.x + "," + n.y]; far = n; }
    g[2 * c.y + 1 + d[1]][2 * c.x + 1 + d[0]] = ".";
    g[2 * n.y + 1][2 * n.x + 1] = ".";
    stack.push(n);
  }
  g[1][1] = "S";
  g[2 * far.y + 1][2 * far.x + 1] = "*";
  return { facing: g[1][2] === "." ? "right" : "down", map: g.map(function (r) { return r.join(""); }) };
}

function wireLesson() {
  if (window.SPRITE_MAPS) { mapList = window.SPRITE_MAPS; WORLD = mapList[0]; mapIndex = 0; }
  else if (window.SPRITE_MAP) { WORLD = window.SPRITE_MAP; }
  parseWorld();
  resetSim();
  showExample();
  buildBoard();

  var msg = document.querySelector(".msg");
  var playBtn = document.querySelector(".play");
  var doneBtn = document.querySelector(".finished");
  var stopBtn = document.querySelector(".stop");
  var nextBtn = document.querySelector(".nextmap");
  var testBtn = document.querySelector(".testall");

  if (playBtn) {
    playBtn.addEventListener("click", function () {
      runAndPlay(window.walk, "I can't find your walk() function — check the .js file for a typo, then reload.", msg);
    });
  }
  if (doneBtn) {
    doneBtn.addEventListener("click", function () {
      runAndPlay(window.walkDone, "(the finished version is missing)", msg);
    });
  }
  if (stopBtn) {
    stopBtn.addEventListener("click", function () {
      resetWalk();
      if (msg) { msg.textContent = "⏹ Back to the start."; msg.className = "msg"; }
    });
  }

  // 🔀 Next path — load a different map; the SAME walk() should still solve it.
  if (nextBtn && mapList) {
    nextBtn.addEventListener("click", function () {
      loadMapByIndex((mapIndex + 1) % mapList.length);
      if (msg) { msg.textContent = "🔀 New path! Press ▶ Play mine to solve it."; msg.className = "msg"; }
    });
  }

  // ✅ Test all — run the student's walk() on every map and count the wins.
  if (testBtn && mapList) {
    testBtn.addEventListener("click", function () {
      if (typeof window.walk !== "function") {
        if (msg) { msg.textContent = "⚠️ I can't find your walk() function — check the .js file."; }
        return;
      }
      var solved = 0, i;
      for (i = 0; i < mapList.length; i++) {
        try { if (solvesMap(window.walk, mapList[i])) { solved++; } } catch (e) { /* counts as not solved */ }
      }
      loadMapByIndex(mapIndex);   // restore the map on screen
      if (solved === mapList.length) { runCelebration(); }
      if (msg) {
        if (solved === mapList.length) {
          msg.textContent = "✅ Your code solved ALL " + mapList.length + " paths — that's an algorithm!";
          msg.className = "msg win";
        } else {
          msg.textContent = "Solved " + solved + " / " + mapList.length + " paths. Keep tweaking your rule!";
          msg.className = "msg";
        }
      }
    });
  }

  // 🎲 New maze — a brand-new random maze (wall-hugging always solves it).
  var mazeBtn = document.querySelector(".newmaze");
  if (mazeBtn && mapList) {
    mazeBtn.addEventListener("click", function () {
      var sz = window.SPRITE_MAZE_SIZE || [17, 9];
      mapList.push(makeMaze(sz[0], sz[1]));
      loadMapByIndex(mapList.length - 1);
      if (msg) { msg.textContent = "🎲 A brand-new maze nobody has seen! Press ▶ Play mine."; msg.className = "msg"; }
    });
  }

  // keep the sprite sized right if the window changes
  window.addEventListener("resize", function () {
    placeSprite(sim.x, sim.y, sim.dir, false);
  });
}

document.addEventListener("DOMContentLoaded", wireLesson);

// If a lesson .js file has a typo it won't load at all — show a friendly hint.
window.addEventListener("error", function (e) {
  var msg = document.querySelector(".msg");
  if (msg && e && e.message) {
    msg.textContent = "⚠️ " + e.message + "  (fix your .js file, save, and reload)";
  }
});
