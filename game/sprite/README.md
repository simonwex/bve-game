# sprite/ — the Sprite Lab

**Art** and **The Machine** are two of your four stats from Week 1. This lab sits right
between them: you drive a real character around a tiled map by giving it **commands** — the
same *turn, then walk forward* idea as the game's move cards.

Open `index.html` in Chrome (double-click it) and work through the steps.

**Part 1 · Learn the moves** (an open field):
1. `01-one-step.html` — a command is one line of code (`forward()`)
2. `02-turn-and-walk.html` — turning changes your **facing**, not your square
3. `03-walk-the-path.html` — a long, all-typed-out journey (on purpose — it's tedious!)
4. `04-loop-the-boring-bits.html` — a **loop** repeats a line for you
5. `05-follow-a-route.html` — a route is a **list** of moves + a loop

**Part 2 · Teach it to react** (loops that check their senses; winding paths):
6. `06-are-we-there-yet.html` — `while (!isAtGoal()) { forward(); }` — the loop checks the goal (and `!` = "not")
7. `07-find-the-way.html` — an `if/else` **inside** the loop — it solves the path itself
8. `08-another-path.html` — the **same** rule solves paths it's never seen (🔀 Next path · ✅ Test all)

**Part 3 · Invent your own way** (challenge pages: the example box shows a hint, *not* the
answer; 👀 Show one answer plays `teacher/*-done.js`):
9. `09-turn-either-way.html` — paths bend left *and* right: an `if` inside an `if`
10. `10-hug-the-wall.html` — mazes with dead ends → the right-hand rule; 🎲 New maze makes a random one
11. `11-sniff-the-goal.html` — open fields + **goal senses**; field 5 is a bonus trap our answer can't escape
12. `12-boss-levels.html` — corridors + mazes + fields mixed: use an `if` to pick which rule to use

Each Part 3 pack is chosen so the previous page's rule **fails** on it. That's the reason
to invent a new one.

**How a step works.** Each page shows an **example** (the finished code) in a dark box. The
student **types that example into the matching `.js` file** (e.g. `02-turn-and-walk.js`, inside
the `walk()` function), presses **⌘S** to save, reloads (**⌘R**), and presses **▶ Play mine**
to watch their own version walk. Their `.js` file is their saved work.

**Buttons:** ▶ Play mine runs the student's `walk()`. ⏹ Reset puts the character back at the
start. ▶ Finished version runs `teacher/*-done.js` — for a demo, or a stuck kid. (Finished
versions live in `teacher/` so they're not sitting next to the student files.)

**The maps.** Part 1 uses one shared open field — the `WORLD` constant in `sprite.js` (16 wide ×
8 tall): grass is walkable; **water (`o`), rocks (`R`), bushes (`b`) are obstacles**; start is
`S`, goal is `*`. A Part-2 page supplies its own map by setting `window.SPRITE_MAP = { facing,
map:[…] }` (or `window.SPRITE_MAPS = [ … ]` for the "Next path / Test all" page) in an inline
`<script>` before the lesson scripts — the machine uses it instead of the default field.
Part 3 pages also set `window.SPRITE_CHALLENGE` (hint text shown instead of the answer); a page
can raise the move cap with `window.SPRITE_MAX_STEPS`, and a `.newmaze` button adds random
perfect mazes (size `window.SPRITE_MAZE_SIZE`, default 17×9).

**Commands (the "machine" gives you these):**

- `forward()` — one step the way you're facing
- `turnLeft()` / `turnRight()` — turn in place (same 90° math as the real game)
- `go("forward" | "left" | "right")` — handy when your moves are in a list
- `wait(ms)` — pause (no lesson needs it, but it's there for dramatic effect)
- `celebrate()` — throw a party (confetti + a happy hop); call it when you reach the goal

**Senses (yes/no questions) — used in Part 2:** `isAtGoal()`, `isWallAhead()`, `isWallLeft()`,
`isWallRight()`, plus `facing()` and `canGoForward()`. **Part 3 adds goal senses:** `isGoalAhead()`,
`isGoalLeft()`, `isGoalRight()` — is the ⭐ somewhere in front / off to the left / right of the way you face? (The older `atGoal()` / `wallAhead()` names
still work.) They let you write code that *looks* before it moves, e.g.
`while (!isAtGoal()) { if (isWallAhead()) { turnRight(); } else { forward(); } }` — one rule that
finds its own way. Part-2 paths are shaped so that "turn right when blocked" reaches the goal.

**Safety:** a walk can't make more than ~400 moves in one go, so a loop that never stops (or a
giant number) just gets a friendly "that kept going" message instead of freezing the page.
Walking into water/trees bumps you — you stay put, no crash.

**Files:** `sprite.js` is "the machine" (draws the map, walks the character, runs the buttons —
you don't edit it). `sprite.css` is the shared look. `assets/` holds the sliced character frames
(`player-up/down/left/right.png`), the ground tiles (`tile-grass/sand/water.png`), and the
obstacle objects (`obj-rock.png`, `obj-bush.png`), all cut from the art in `../art/sprites/`. `NN-name.js` = the file the student types into. `teacher/NN-name-done.js` =
the finished version. Everything runs straight from the file, no internet needed (except the web
fonts).
