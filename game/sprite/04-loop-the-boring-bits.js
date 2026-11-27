// ✏️  04 · LOOP THE BORING BITS
// Goal: use a loop so you don't have to write forward() thirteen times.
// Type the example into walk(), save (⌘S), reload, ▶ Play mine.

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
