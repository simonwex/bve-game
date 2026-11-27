// ✅ FINISHED — 06 · Are we there yet?
// Last time you learned loops. Now the loop gets smart: every time around it
// checks a question — isAtGoal(), "are we there yet?" — and keeps stepping
// until the answer is yes. (That little ! means "not" — more on it next page.)
function walkDone() {
  while (!isAtGoal()) {
    forward();
  }
  celebrate();   // we made it — throw a party!
}
