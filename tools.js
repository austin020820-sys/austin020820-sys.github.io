// The editor and the timer keep state in memory only. Both can be tested without a browser.
const SIZE = 16;
const COLORS = [
  ['深紫', '#39244f'], ['莓红', '#c63360'], ['珊瑚红', '#ff586c'],
  ['桃粉', '#ffa0a3'], ['橙黄', '#ffb65c'], ['柠檬黄', '#ffe273'],
  ['草绿', '#8ed277'], ['薄荷', '#5fdbc3'], ['晴蓝', '#5aabfa'],
  ['蓝紫', '#8773e5'], ['丁香', '#d7b7ff'], ['白色', '#ffffff'],
];

// One character corresponds to one pixel, with a transparent outer margin.
const HEART = [
  '................',
  '................',
  '...0000..0000...',
  '..033330033330..',
  '.03222233222230.',
  '.03bb2222222230.',
  '.03b22222222220.',
  '.02222222222210.',
  '..022222222210..',
  '...0222222210...',
  '....02222210....',
  '.....022210.....',
  '......0210......',
  '.......00.......',
  '................',
  '................',
].join('').split('').map(c => c === '.' ? null : parseInt(c, 16));

class PixelBoard {
  constructor() {
    this.cells = HEART.slice();
    this.history = [];
  }

  // Interpolate the cells between pointer events so a fast stroke doesn't leave holes.
  line(from, to, color) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(from.x + dx * i / steps);
      const y = Math.round(from.y + dy * i / steps);
      if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) this.cells[y * SIZE + x] = color;
    }
  }

  // A stroke, regardless of length, takes one undo step.
  remember(before) {
    if (this.cells.every((color, i) => color === before[i])) return;
    this.history.push(before);
    if (this.history.length > 60) this.history.shift();
  }

  clear() {
    const before = this.cells.slice();
    this.cells.fill(null);
    this.remember(before);
  }

  undo() {
    if (this.history.length) this.cells = this.history.pop();
  }
}

class Countdown {
  constructor(minutes) {
    this.setDuration(minutes);
  }

  setDuration(minutes) {
    this.minutes = minutes;
    this.reset();
  }

  reset() {
    this.state = 'ready';
    this.left = this.minutes * 60000;
    this.deadline = null;
  }

  start(now) {
    if (this.state === 'running') return;
    if (this.state === 'done') this.reset();
    this.deadline = now + this.left;
    this.state = 'running';
  }

  pause(now) {
    if (this.state !== 'running') return;
    this.update(now);
    if (this.state !== 'done') this.state = 'paused';
  }

  // A background tab can miss ticks. Use an absolute end time instead of counting them.
  update(now) {
    if (this.state !== 'running') return;
    this.left = Math.max(0, this.deadline - now);
    if (this.left === 0) this.state = 'done';
  }

  get display() {
    const seconds = Math.ceil(this.left / 1000);
    return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
  }
}

if (typeof module !== 'undefined') module.exports = { SIZE, COLORS, HEART, PixelBoard, Countdown };
