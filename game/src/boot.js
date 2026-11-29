// Boot: wires the bout to the browser. Owns the canvas, the frame loop,
// the menus, the mouse, and the global keys (P pause, R restart, M mute).
// The fight itself lives in bout.js / fighter.js and never sees the DOM.

import { TUNE } from './tune.js';
import { makeBout, resetMatch, stepBout, startRound } from './bout.js';
import { makeCpu } from './cpu.js';
import { makePads, blankInput } from './pad.js';
import { SoundBank } from './sfx.js';
import {
  drawFight,
  drawTitle,
  drawHowTo,
  drawPaused,
  menuButtons,
  howToBackButton,
  snapHud,
} from './paint.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = TUNE.viewWidth;
canvas.height = TUNE.viewHeight;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const SHOT_MODE = shotName !== null;

const sfx = new SoundBank();
const pads = makePads();
pads.attach();

const bout = makeBout(SHOT_MODE ? 7 : (Date.now() % 2147483647));
const cpu = makeCpu(bout.rng);

let mode = 'title'; // title | howto | fight | paused
let versus = 'cpu'; // cpu | versus
let hoverId = null;
let muted = false;
let time = 0;
let lastStamp = 0;
let accumulator = 0;

if (SHOT_MODE) {
  // Frozen pose: rendered, never stepped. The key-hint line below the
  // canvas is hidden so the game fills the 1280x720 frame exactly.
  const keys = document.getElementById('keys');
  if (keys) keys.style.display = 'none';
  mode = setupShot(bout, shotName);
  snapHud(bout);
  render();
}

function toViewCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * TUNE.viewWidth,
    y: ((event.clientY - rect.top) / rect.height) * TUNE.viewHeight,
  };
}

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

function startMatch(kind) {
  versus = kind;
  resetMatch(bout);
  mode = 'fight';
  sfx.ensure();
  sfx.startMusic();
  sfx.click();
}

function playFx(fx) {
  for (const item of fx) {
    if (typeof sfx[item.sound] === 'function') sfx[item.sound]();
  }
}

function render() {
  ctx.clearRect(0, 0, TUNE.viewWidth, TUNE.viewHeight);
  if (mode === 'title') {
    drawTitle(ctx, bout, time, hoverId);
  } else if (mode === 'howto') {
    drawHowTo(ctx, time);
  } else if (mode === 'paused') {
    drawFight(ctx, bout, time);
    drawPaused(ctx);
  } else {
    drawFight(ctx, bout, time);
  }
  if (muted) {
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('MUTED', TUNE.viewWidth - 12, 16);
  }
}

function frame(stamp) {
  if (SHOT_MODE) {
    time = stamp / 1000;
    render();
    requestAnimationFrame(frame);
    return;
  }
  if (!lastStamp) lastStamp = stamp;
  const elapsed = Math.min(100, stamp - lastStamp);
  lastStamp = stamp;
  time += elapsed / 1000;
  accumulator += elapsed;

  if (mode === 'fight') {
    const [inputA, inputB] = pads.poll();
    let steps = 0;
    while (accumulator >= 1000 / 60 && steps < 5) {
      accumulator -= 1000 / 60;
      steps += 1;
      const foeInput = versus === 'cpu'
        ? cpu.think(bout.fighters[1], bout.fighters[0], bout.bolts)
        : inputB;
      const fx = stepBout(bout, inputA, foeInput);
      playFx(fx);
    }
    if (steps === 5) accumulator = 0;
  } else {
    pads.poll();
  }

  render();
  requestAnimationFrame(frame);
}

// Global keys: pause, restart, mute, confirm. Handled on the event so
// they fire once per press, independent of the per-frame pad poll.
window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  sfx.ensure();
  if (event.code === 'KeyM') {
    muted = !muted;
    sfx.setMuted(muted);
    return;
  }
  if (SHOT_MODE) return;
  if (event.code === 'KeyP' && (mode === 'fight' || mode === 'paused')) {
    mode = mode === 'fight' ? 'paused' : 'fight';
    sfx.click();
    return;
  }
  if (event.code === 'KeyR' && (mode === 'fight' || mode === 'paused' || bout.phase === 'matchEnd')) {
    resetMatch(bout);
    mode = 'fight';
    sfx.click();
    return;
  }
  if (event.code === 'Enter') {
    if (mode === 'title') startMatch('cpu');
    else if (bout.phase === 'matchEnd') {
      resetMatch(bout);
      mode = 'fight';
    }
    return;
  }
  if (event.code === 'Escape' && mode === 'howto') {
    mode = 'title';
    return;
  }
  if (mode === 'title' && event.code === 'Digit1') startMatch('cpu');
  if (mode === 'title' && event.code === 'Digit2') startMatch('versus');
});

// First gesture anywhere starts the music.
window.addEventListener('pointerdown', () => {
  sfx.ensure();
  sfx.startMusic();
}, { once: true });
window.addEventListener('keydown', () => {
  sfx.ensure();
  sfx.startMusic();
}, { once: true });

canvas.addEventListener('mousemove', (event) => {
  if (mode !== 'title') {
    hoverId = null;
    return;
  }
  const point = toViewCoords(event);
  const hit = menuButtons().find((btn) => inside(point, btn));
  hoverId = hit ? hit.id : null;
  canvas.style.cursor = hit ? 'pointer' : 'default';
});

canvas.addEventListener('click', (event) => {
  sfx.ensure();
  const point = toViewCoords(event);
  if (mode === 'title') {
    const hit = menuButtons().find((btn) => inside(point, btn));
    if (!hit) return;
    if (hit.id === 'cpu') startMatch('cpu');
    else if (hit.id === 'versus') startMatch('versus');
    else if (hit.id === 'howto') {
      mode = 'howto';
      sfx.click();
    }
    return;
  }
  if (mode === 'howto') {
    if (inside(point, howToBackButton())) mode = 'title';
    else mode = 'title';
    sfx.click();
    return;
  }
  if (mode === 'fight' && bout.phase === 'matchEnd') {
    resetMatch(bout);
    mode = 'fight';
    sfx.click();
  }
});

// Title screen shows a fresh bout behind the logo. In shot mode the
// pose is already arranged — never reset it here.
if (!SHOT_MODE) {
  startRound(bout);
  requestAnimationFrame(frame);
} else {
  requestAnimationFrame(frame);
}
