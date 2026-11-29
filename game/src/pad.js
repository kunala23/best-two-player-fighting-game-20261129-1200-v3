// Keyboard input for Cinder Clash. Two players share one keyboard; this
// module turns raw key events into one small input object per player per
// frame, with edge-triggered presses and double-tap dash detection.
//
// Input object shape (fresh every frame):
//   { left, right, up, down, jab, kick, sweep, special, dashLeft, dashRight }
// Held directions are booleans; the rest are true only on the frame pressed.

const PLAYER_KEYS = [
  {
    left: 'KeyA',
    right: 'KeyD',
    up: 'KeyW',
    down: 'KeyS',
    jab: 'KeyF',
    kick: 'KeyG',
    sweep: 'KeyH',
    special: 'KeyT',
  },
  {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    up: 'ArrowUp',
    down: 'ArrowDown',
    jab: 'Comma',
    kick: 'Period',
    sweep: 'Slash',
    special: 'ShiftRight',
  },
];

const DOUBLE_TAP_MS = 260;

export function makePads() {
  const down = new Set();
  const pressed = new Set();
  // Last fresh keydown time per code, for the double-tap dash.
  const lastTap = new Map();
  const tapFlag = [
    { left: false, right: false },
    { left: false, right: false },
  ];

  function onKeyDown(event) {
    if (event.repeat) return;
    down.add(event.code);
    pressed.add(event.code);
    const now = performance.now();
    const prev = lastTap.get(event.code);
    lastTap.set(event.code, now);
    if (prev !== undefined && now - prev < DOUBLE_TAP_MS) {
      PLAYER_KEYS.forEach((keys, index) => {
        if (event.code === keys.left) tapFlag[index].left = true;
        if (event.code === keys.right) tapFlag[index].right = true;
      });
    }
    // Keep the page from scrolling on game keys.
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Slash', 'Comma', 'Period'].includes(event.code)) {
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    down.delete(event.code);
  }

  function readPlayer(index) {
    const keys = PLAYER_KEYS[index];
    return {
      left: down.has(keys.left),
      right: down.has(keys.right),
      up: down.has(keys.up),
      down: down.has(keys.down),
      jab: pressed.has(keys.jab),
      kick: pressed.has(keys.kick),
      sweep: pressed.has(keys.sweep),
      special: pressed.has(keys.special),
      dashLeft: tapFlag[index].left,
      dashRight: tapFlag[index].right,
    };
  }

  return {
    attach() {
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
    },
    detach() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    },
    // Call once per frame, before reading. Consumes the edge presses.
    poll() {
      const first = readPlayer(0);
      const second = readPlayer(1);
      pressed.clear();
      tapFlag[0].left = false;
      tapFlag[0].right = false;
      tapFlag[1].left = false;
      tapFlag[1].right = false;
      return [first, second];
    },
    isDown(code) {
      return down.has(code);
    },
    wasPressed(code) {
      return pressed.has(code);
    },
    consume(code) {
      pressed.delete(code);
    },
  };
}

// A blank input: no keys held, nothing pressed. The CPU and the screenshot
// poses build their inputs from this instead of inventing the shape.
export function blankInput() {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    jab: false,
    kick: false,
    sweep: false,
    special: false,
    dashLeft: false,
    dashRight: false,
  };
}
