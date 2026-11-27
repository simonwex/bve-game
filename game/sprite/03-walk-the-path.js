// ✏️  03 · WALK THE PATH
// Goal: walk all the way across the first hallway and turn the corner.
// Type the example into walk() — yes, it's a LOT of lines. That's the point!
// Save (⌘S), reload, ▶ Play mine.

function walk() {


// Loop hints:
// for (starting condition; do while this is true; update after each loop)
  for (var i = 0; i < 4; i = i + 1) { 
    forward(); 
  }   // up the left side

  turnRight();                                        // face right

  for (var i = 0; i < 8; i = i + 1) {   // across the field
    forward(); 
  }
}
