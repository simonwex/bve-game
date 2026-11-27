// ✅ FINISHED — 08 · Any path
// The EXACT same rule as step 07. Press 🔀 Next path or ✅ Test all —
// it solves paths it has never seen. That's what makes it an ALGORITHM,
// not a memorized set of moves.
function walkDone() {
  while (!isAtGoal()) {
    if (isWallAhead()) {
      turnRight();
    } else {
      forward();
    }
  }
  celebrate();   // the same rule wins on every path — party time!
}
