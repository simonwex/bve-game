// ✅ ONE ANSWER — 09 · Turn either way
// Look before you turn: if the right side is blocked as well, turn left.
// An if INSIDE an if, and it handles bends both ways.
function walkDone() {
  while (!isAtGoal()) {
    if (isWallAhead()) {
      if (isWallRight()) {
        turnLeft();      // right is blocked too, so the way on must be left
      } else {
        turnRight();
      }
    } else {
      forward();
    }
  }
  celebrate();
}
