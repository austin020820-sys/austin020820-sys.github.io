'use strict';

const byId = id => document.getElementById(id);
const navLinks = Array.from(document.querySelectorAll('nav a'));
const sections = navLinks.map(link => document.querySelector(link.hash));
const header = document.querySelector('.site-header');

function trackSection() {
  const threshold = header.offsetHeight + window.innerHeight * 0.25;
  let current = 0;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= threshold) current = index;
  });
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
    // Tall screens can put several anchors at the same final scroll position.
    const requested = navLinks.findIndex(link => link.hash === location.hash);
    if (requested >= 0 && sections[requested].getBoundingClientRect().top >= header.offsetHeight - 2) {
      current = requested;
    } else if (window.scrollY > 0) {
      current = sections.length - 1;
    }
  }
  navLinks.forEach((link, index) => {
    if (index !== current) link.removeAttribute('aria-current');
    else if (!link.hasAttribute('aria-current')) link.setAttribute('aria-current', 'location');
  });
}
window.addEventListener('scroll', trackSection, { passive: true });
window.addEventListener('resize', trackSection);
window.addEventListener('hashchange', trackSection);
document.querySelectorAll('details').forEach(entry => entry.addEventListener('toggle', trackSection));
trackSection();

const pet = byId('pet');
pet.hidden = false;
let petTimeout;
pet.addEventListener('click', () => {
  pet.classList.add('happy');
  byId('announcement').textContent = '橘猫翻了个身，又睡着了。';
  clearTimeout(petTimeout);
  petTimeout = setTimeout(() => {
    pet.classList.remove('happy');
    byId('announcement').textContent = '';
  }, 1400);
});

// Use native dialogs for focus trapping, Escape and returning to the original button.
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.dismiss').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right ||
        event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
  dialog.addEventListener('close', renderTimer);
}

function renderPixels(canvas, cells) {
  const ctx = canvas.getContext('2d');
  const scale = canvas.width / SIZE;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  cells.forEach((color, i) => {
    if (color === null) return;
    ctx.fillStyle = COLORS[color][1];
    ctx.fillRect((i % SIZE) * scale, Math.floor(i / SIZE) * scale, scale, scale);
  });
}
renderPixels(byId('heart'), HEART);

// Pixel editor
const board = new PixelBoard();
const paintCanvas = byId('pixels');
const palette = byId('palette');
const eraser = byId('erase');
let brush = 2;
let stroke = null;
const cursor = { x: 0, y: 0 };

function chooseBrush(color) {
  brush = color;
  Array.from(palette.children).forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === brush));
  });
  eraser.setAttribute('aria-pressed', String(brush === null));
}

COLORS.forEach(([name, color], i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'swatch';
  button.style.setProperty('--color', color);
  button.setAttribute('aria-label', name);
  button.title = name;
  button.addEventListener('click', () => chooseBrush(i));
  palette.appendChild(button);
});
chooseBrush(brush);
eraser.addEventListener('click', () => chooseBrush(null));

function renderBoard() {
  renderPixels(paintCanvas, board.cells);
  byId('undo').disabled = board.history.length === 0;
  byId('clear').disabled = byId('save').disabled = board.cells.every(c => c === null);
}
renderBoard();

function point(event) {
  const rect = paintCanvas.getBoundingClientRect();
  const x = Math.floor((event.clientX - rect.left) / rect.width * SIZE);
  const y = Math.floor((event.clientY - rect.top) / rect.height * SIZE);
  return x >= 0 && x < SIZE && y >= 0 && y < SIZE ? { x, y } : null;
}

function draw(event) {
  if (!stroke || stroke.pointer !== event.pointerId) return;
  const cell = point(event);
  if (cell) {
    board.line(stroke.previous || cell, cell, stroke.color);
    renderPixels(paintCanvas, board.cells);
  }
  stroke.previous = cell;
}

paintCanvas.addEventListener('pointerdown', event => {
  if (event.button !== 0 || stroke) return;
  event.preventDefault();
  paintCanvas.setPointerCapture(event.pointerId);
  stroke = { pointer: event.pointerId, color: brush, before: board.cells.slice() };
  draw(event);
});
paintCanvas.addEventListener('pointermove', draw);
paintCanvas.addEventListener('pointerup', draw);
paintCanvas.addEventListener('lostpointercapture', event => {
  if (!stroke || stroke.pointer !== event.pointerId) return;
  board.remember(stroke.before);
  stroke = null;
  renderBoard();
});

function announceCell() {
  const marker = document.querySelector('.cell-marker');
  marker.style.transform = 'translate(' + cursor.x * 100 + '%, ' + cursor.y * 100 + '%)';
  const color = board.cells[cursor.y * SIZE + cursor.x];
  byId('cell-info').textContent =
    '第 ' + (cursor.y + 1) + ' 行，第 ' + (cursor.x + 1) + ' 列，' +
    (color === null ? '透明' : COLORS[color][0]);
}

paintCanvas.addEventListener('focus', announceCell);
paintCanvas.addEventListener('keydown', event => {
  if (stroke || event.metaKey || event.altKey || event.ctrlKey) return;
  const directions = { ArrowUp: [0,-1], ArrowDown: [0,1], ArrowLeft: [-1,0], ArrowRight: [1,0] };
  if (Object.hasOwn(directions, event.key)) {
    const [dx, dy] = directions[event.key];
    cursor.x = Math.max(0, Math.min(cursor.x + dx, SIZE - 1));
    cursor.y = Math.max(0, Math.min(cursor.y + dy, SIZE - 1));
  } else if (['Enter', ' ', 'Delete', 'Backspace'].includes(event.key)) {
    const before = board.cells.slice();
    board.line(cursor, cursor, ['Delete','Backspace'].includes(event.key) ? null : brush);
    board.remember(before);
    renderBoard();
  } else return;
  event.preventDefault();
  announceCell();
});

byId('clear').addEventListener('click', () => { board.clear(); renderBoard(); });
byId('undo').addEventListener('click', () => { board.undo(); renderBoard(); });
byId('save').addEventListener('click', () => {
  const output = document.createElement('canvas');
  output.width = output.height = 512;
  renderPixels(output, board.cells);
  const link = document.createElement('a');
  link.download = 'pixel-art.png';
  link.href = output.toDataURL('image/png');
  link.click();
});

// Draw the cover's retro clock at its native pixel resolution.
const clockCover = byId('clock-face').getContext('2d');
const digits = {
  '2': [14,17,1,2,4,8,31],
  '5': [31,16,16,30,1,17,14],
  ':': [0,0,4,0,4,0,0],
  '0': [14,17,17,17,17,17,14],
};
clockCover.fillStyle = '#fff9e4';
Array.from('25:00').forEach((d, i) => {
  digits[d].forEach((row, y) => {
    for (let x = 0; x < 5; x++) {
      if (row & (16 >> x)) clockCover.fillRect(1 + i * 6 + x, y, 1, 1);
    }
  });
});

// Focus timer: closing the dialog keeps it running and exposes a small status button.
const timer = new Countdown(25);
const timerDialog = byId('focus');
const mini = document.querySelector('.mini-clock');
const minutes = document.querySelectorAll('[data-minutes]');
const start = byId('start');
const originalTitle = document.title;
let ticker;

function updateDigits() {
  const display = timer.display;
  byId('remaining').textContent = byId('mini-time').textContent = display;
  document.title = timer.state === 'ready' ? originalTitle :
    display + ' ' + byId('mini-label').textContent + ' · Austin';
}

function renderTimer() {
  const active = timer.state === 'running';
  const done = timer.state === 'done';
  const mode = timer.minutes === 5 ? '休息' : '专注';
  const labels = { ready: '开始', running: '暂停', paused: '继续', done: '再来一次' };
  const status = { ready: '', running: mode + '中', paused: '已暂停', done: mode + '结束' };
  start.textContent = labels[timer.state];
  byId('mini-label').textContent = status[timer.state];
  mini.hidden = timer.state === 'ready' || timerDialog.open;
  byId('timer-hint').textContent = done ? status.done + '，计时已完成。'
    : timer.state === 'paused' ? '计时已暂停。' : '关闭弹窗后，计时会在本页继续。';
  minutes.forEach(button => {
    button.setAttribute('aria-pressed', String(Number(button.dataset.minutes) === timer.minutes));
    button.disabled = active;
  });
  updateDigits();
}

function tick() {
  if (timer.state !== 'running') return;
  const before = timer.display;
  timer.update(Date.now());
  if (timer.state === 'done') {
    clearInterval(ticker);
    byId('announcement').textContent = '倒计时结束。';
    renderTimer();
  } else if (before !== timer.display) {
    // Only the digits change each second. Keep status announcements quiet.
    updateDigits();
  }
}

start.addEventListener('click', () => {
  clearInterval(ticker);
  if (timer.state === 'running') timer.pause(Date.now());
  else {
    byId('announcement').textContent = '';
    timer.start(Date.now());
    ticker = setInterval(tick, 250);
  }
  renderTimer();
});
byId('reset').addEventListener('click', () => {
  clearInterval(ticker);
  timer.reset();
  renderTimer();
});
minutes.forEach(button => {
  button.addEventListener('click', () => {
    if (Number(button.dataset.minutes) === timer.minutes) return;
    timer.setDuration(Number(button.dataset.minutes));
    renderTimer();
  });
});
document.addEventListener('visibilitychange', tick);
window.addEventListener('pageshow', tick);

document.querySelectorAll('[data-dialog]').forEach(button => {
  button.disabled = false;
  button.addEventListener('click', () => {
    byId(button.dataset.dialog).showModal();
    renderTimer();
  });
});
