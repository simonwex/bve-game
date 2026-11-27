// ✅ ONE ANSWER — 11 · Sniff out the goal
// Head for the goal when you can; when something's in the way, keep moving to get
// around it. It solves fields 1–4, but NOT the trap on field 5. That one's still open!
function walkDone() {
  while (!isAtGoal()) {
    if (isGoalAhead() && !isWallAhead()) {
      forward();          // the goal is in front and the way is clear: go!
    } else if (isGoalRight() && !isWallRight()) {
      turnRight();        // face the goal if you can
    } else if (isGoalLeft() && !isWallLeft()) {
      turnLeft();
    } else if (!isWallAhead()) {
      forward();          // can't face the goal? keep moving to get around
    } else {
      turnRight();        // totally blocked: turn and try again
    }
  }
  celebrate();
}
