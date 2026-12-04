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

function resetSim() {
  sim = { x: START.x, y: START.y, dir: DIRS[WORLD.facing] || DIRS.right };
  frames = [];
  stepCount = 0;
  thinkCount = 0;
  visits = {};
  visits[START.x + "," + START.y] = 1;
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

// ---- The commands the student calls ------------------------------
function forward() {
  countStep();
  var nx = sim.x + sim.dir.dx, ny = sim.y + sim.dir.dy;
  if (isWalkable(nx, ny)) {
    sim.x = nx; sim.y = ny;
    visits[nx + "," + ny] = (visits[nx + "," + ny] || 0) + 1;
    frames.push({ x: sim.x, y: sim.y, dir: sim.dir, bump: false });
  } else {
    // walked into a wall/water or off the map: stay put, bump.
    frames.push({ x: sim.x, y: sim.y, dir: sim.dir, bump: true });
  }
}
function turnRight() {
  countStep();
  sim.dir = { dx: -sim.dir.dy, dy: sim.dir.dx };   // same math as the game
  frames.push({ x: sim.x, y: sim.y, dir: sim.dir, bump: false });
}
function turnLeft() {
  countStep();
  sim.dir = { dx: sim.dir.dy, dy: -sim.dir.dx };
  frames.push({ x: sim.x, y: sim.y, dir: sim.dir, bump: false });
}
function go(which) {
  if (which === "left") { turnLeft(); }
  else if (which === "right") { turnRight(); }
  else { forward(); }
}
function wait(ms) {
  countStep();
  var f = { x: sim.x, y: sim.y, dir: sim.dir, bump: false, wait: ms || STEP_MS };
  frames.push(f);
}
// 🎉 Throw a party! Call this yourself when you reach the goal.
function celebrate() {
  countStep();
  frames.push({ x: sim.x, y: sim.y, dir: sim.dir, bump: false, party: true });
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

function clearTimers() {
  if (playTimer) { clearTimeout(playTimer); playTimer = null; }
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

// Play the recorded frames, one every STEP_MS.
function animateFrames(onDone) {
  var i = 0;
  function next() {
    if (i >= frames.length) { if (onDone) { onDone(); } return; }
    var f = frames[i];
    if (f.party) {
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
