// ✅ ONE ANSWER — 10 · Hug the wall
// The RIGHT-HAND RULE: keep your right hand on the wall. In a maze with no
// loops it ALWAYS reaches the goal. It won't take the shortest route, but it gets there.
function walkDone() {
  while (!isAtGoal()) {
    if (!isWallRight()) {
      turnRight();       // an opening on the right? take it
      forward();
    } else if (!isWallAhead()) {
      forward();         // otherwise keep going straight
    } else {
      turnLeft();        // boxed in? turn and look again
    }
  }
  celebrate();
}
