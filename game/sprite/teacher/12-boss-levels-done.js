// ✅ ONE ANSWER — 12 · Boss levels
// One answer, not THE answer: in the open, head for the goal; next to a wall,
// use the right-hand rule. An if picks which rule to use.
function walkDone() {
  while (!isAtGoal()) {
    if (!isWallAhead() && !isWallLeft() && !isWallRight()) {
      // out in the open: head for the ⭐
      if (isGoalAhead()) { forward(); }
      else if (isGoalRight()) { turnRight(); }
      else { turnLeft(); }
    } else {
      // touching a wall: keep your right hand on it
      if (!isWallRight()) { turnRight(); forward(); }
      else if (!isWallAhead()) { forward(); }
      else { turnLeft(); }
    }
  }
  celebrate();
}
