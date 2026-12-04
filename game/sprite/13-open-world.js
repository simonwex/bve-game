// ✏️  13 · OPEN WORLD
// 🌍 Free play! Invent ANY rule you like. Write it inside walk(), save (⌘S),
// reload, ▶ Play mine. 🏆 Scoreboard tests it on every level and counts steps.
// 📝 Open the console (⌥⌘J) to see every step and every question, as it walks.
//
// ================================================================
//  🚶 MOVES: these DO something (each one counts as a step)
// ================================================================
//   forward()        step one square the way you're facing.
//                    Blocked? You bump and stay put (still costs a step).
//   turnLeft()       turn on the spot. You don't move.
//   turnRight()
//   celebrate()      🎉 throw a party. Call it once you're on the ⭐.
//
// ================================================================
//  🔍 SENSES: these ASK a question. They never move you.
//  "left" and "right" mean YOUR left and right, from the way you face.
// ================================================================
//
//  🧱 WALLS: answers true or false
//   isWallAhead()    is the square in front blocked? (water, rock, bush
//                    or the edge of the map)
//   isWallLeft()     is the square to my left blocked?
//   isWallRight()    is the square to my right blocked?
//
//  ⭐ THE GOAL: answers true or false
//   isAtGoal()       am I standing on the ⭐?
//   isGoalAhead()    is the ⭐ somewhere IN FRONT of me? Not just straight
//                    ahead: anywhere on the side I'm facing.
//   isGoalLeft()     is the ⭐ somewhere off to my left?
//   isGoalRight()    is the ⭐ somewhere off to my right?
//     ⚠️ Two can be true at once (ahead AND right).
//     ⚠️ If the ⭐ is straight BEHIND you, all three are false.
//     ⚠️ These "smell" the ⭐ straight through walls. They don't know
//        whether there's a way through!
//
//  📏 DISTANCE + COMPASS
//   distanceToGoal() how many squares away is the ⭐? A number, like 12.
//                    Counts across + up/down, ignoring walls.
//                    Hotter or colder? Remember it, step, and compare:
//                      var before = distanceToGoal();
//                      forward();
//                      if (distanceToGoal() < before) { ...warmer! }
//   goalDirection()  which way is the ⭐ mostly? "up", "down", "left" or
//                    "right" (map directions, not your left/right).
//   facing()         which way am I facing? "up", "down", "left" or "right".
//                      if (goalDirection() === facing()) { ...facing it! }
//
//  👣 FOOTPRINTS: the robot remembers where it's been
//   isVisitedAhead() have I already stood on the square in front? true/false
//   isVisitedLeft()  ...the square to my left?
//   isVisitedRight() ...the square to my right?
//   visitsAhead()    HOW MANY times have I stood there? 0 = never.
//   visitsLeft()     (a wall square is always 0, so check for walls too)
//   visitsRight()
//                    Going round in circles? Prefer squares you haven't
//                    visited:  if (!isWallAhead() && !isVisitedAhead()) ...
//
//  🎲 LUCK
//   coinFlip()       true or false, at random. A new answer every time!
//                      if (coinFlip()) { turnLeft(); } else { turnRight(); }
//
// ================================================================
//  🧩 PUTTING QUESTIONS TOGETHER
//   !a        NOT     !isWallAhead()                    "no wall ahead"
//   a && b    AND     isGoalAhead() && !isWallAhead()   both must be true
//   a || b    OR      isWallAhead() || isVisitedAhead() either one is enough
//   a < b     smaller visitsLeft() < visitsRight()     (also >, <=, ===)
//
//  ⚠️ Golden rule: EVERY trip round your loop must move or turn.
//     End your if / else if chain with a plain else { ... } so the robot
//     never gets stuck just asking questions.
//
// ================================================================
//  🤔 HELP! I DON'T KNOW WHAT TO DO HERE
//   imStuck("why")   stops the robot right there and pops up a box with
//                    the answer to EVERY sense on that square. The "why"
//                    is your own note, so you remember which case it was.
//                    Use it for the cases you haven't figured out yet:
//                      else {
//                        imStuck("goal is ahead but there's a wall");
//                      }
//                    Then read the box: which senses could tell this case
//                    apart? Write an if for it, and move on to the next one.
// ================================================================

function walk() {
  // 🚀 A STARTING RULE: head for the ⭐ whenever the way is clear.
  // It solves level 1, then gets stuck on the others. When it does,
  // imStuck() pops up everything the robot can sense on that square.
  // Your job: read the box, add an "else if" for that case, try again!
  while (!isAtGoal()) {
    if (isGoalAhead() && !isWallAhead()) {
      forward();                       // the way to the ⭐ is clear: go!
    }
    else if (isGoalRight() && !isWallRight()) {
      turnRight();
      forward();
    }
    else if (isGoalLeft() && !isWallLeft()) {
      turnLeft();
      forward();
    }
    else {
      imStuck("blocked on the way to the goal");
    }
  }
  celebrate();
}
