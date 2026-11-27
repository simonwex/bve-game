// ✅ FINISHED — 07 · Find the way
// Now put an `if` INSIDE the loop. Every step the robot asks one question —
// "wall ahead?" — and reacts: if yes, turn; if no, step forward. It walks the
// whole winding path by itself, and you never told it the route.
function walkDone() {
  while (!isAtGoal()) {
    if (isWallAhead()) {
      turnRight();
    } else {
      forward();
    }
  }
  celebrate();   // found the way — party time!
}
