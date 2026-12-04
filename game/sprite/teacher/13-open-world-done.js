// ✅ ONE ANSWER — 13 · Open world
// One answer, not THE answer: "breadcrumbs". Head for the ⭐ along squares you
// haven't walked yet. If there's no fresh square that way, take the way you've
// walked the LEAST. Because it remembers where it's been, it can't loop forever,
// so it escapes the cup, the snail and even mazes.
function walkDone() {
  while (!isAtGoal()) {
    if (isGoalAhead() && !isWallAhead() && !isVisitedAhead()) {
      forward();                       // fresh square toward the ⭐: go!
    } else if (isGoalRight() && !isWallRight() && !isVisitedRight()) {
      turnRight(); forward();
    } else if (isGoalLeft() && !isWallLeft() && !isVisitedLeft()) {
      turnLeft(); forward();
    } else {
      // no fresh square toward the ⭐: take the way you've walked LEAST
      var ahead = isWallAhead() ? 999 : visitsAhead();
      var right = isWallRight() ? 999 : visitsRight();
      var left  = isWallLeft()  ? 999 : visitsLeft();
      if (ahead === 999 && right === 999 && left === 999) {
        turnRight(); turnRight();      // dead end: turn around
      } else if (ahead <= right && ahead <= left) {
        forward();
      } else if (right <= left) {
        turnRight(); forward();
      } else {
        turnLeft(); forward();
      }
    }
  }
  celebrate();
}
