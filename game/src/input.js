// AETHER SURVEY — input.
// Keyboard flies the ship; the mouse aims a scan. One object, read by the
// loop, so the rules in world.js never touch the DOM.

export function makeInput() {
  return {
    up: false,
    left: false,
    right: false,
    down: false,
    brake: false,
    scan: false,
    // Mouse position in canvas pixels, and a click target in world space.
    mouseX: 0,
    mouseY: 0,
    clicked: null,
  };
}

export function bindInput(input, canvas, onRestart) {
  const keys = {};
  const KEYMAP = {
    ArrowUp: "up", KeyW: "up",
    ArrowLeft: "left", KeyA: "left",
    ArrowRight: "right", KeyD: "right",
    ArrowDown: "down", KeyS: "down",
    Space: "brake",
    KeyE: "scan",
  };
  window.addEventListener("keydown", (e) => {
    if (e.code === "KeyR") { onRestart(); return; }
    if (e.code in KEYMAP) {
      keys[KEYMAP[e.code]] = true;
      e.preventDefault();
    }
    sync();
  });
  window.addEventListener("keyup", (e) => {
    if (e.code in KEYMAP) {
      keys[KEYMAP[e.code]] = false;
      e.preventDefault();
    }
    sync();
  });
  function sync() {
    input.up = !!keys.up;
    input.left = !!keys.left;
    input.right = !!keys.right;
    input.down = !!keys.down;
    input.brake = !!keys.brake;
    input.scan = !!keys.scan;
  }
  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - rect.left;
    input.mouseY = e.clientY - rect.top;
  });
  // Clicking a planet starts a scan of it; clicking empty space sets a
  // waypoint the ship's nose turns toward (handled in main.js).
  canvas.addEventListener("mousedown", (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - rect.left;
    input.mouseY = e.clientY - rect.top;
    input.clicked = { x: input.mouseX, y: input.mouseY };
  });
}
