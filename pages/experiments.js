'use strict';

// Each page has just one experiment. The tutorials remain readable without JS.
(() => {
  const lab = document.querySelector('[data-experiment]');
  if (!lab) return;
  const find = selector => lab.querySelector(selector);
  const status = find('[role="status"]');

  function gitWalkthrough() {
    // Example labels only. No credentials, repository or network required.
    const stages = [
      ['原文', 'a71c204', 'a71c204', '保存修改', '本地与 GitHub 一致。先给 README 加一句话。'],
      ['已修改', 'a71c204', 'a71c204', 'Commit to main', '新句子保存在电脑上。两个分支的提交编号都还没变。'],
      ['已提交', 'b82df15', 'a71c204', 'Push origin', '工作区已干净，本地领先 1 个提交。GitHub 上仍是原文。'],
      ['已提交', 'b82df15', 'b82df15', '已同步', '两个 main 指向相同的提交。刷新 GitHub 就能看见新句子。'],
    ];
    const next = find('.advance');
    const reset = find('.reset-example');
    const cells = Array.from(lab.querySelectorAll('dd'));
    let step = 0;

    function render() {
      const stage = stages[step];
      cells.forEach((cell, i) => {
        cell.textContent = stage[i];
        cell.classList.toggle('changed', step > i);
      });
      next.textContent = stage[3];
      next.disabled = step === stages.length - 1;
      reset.disabled = step === 0;
      status.textContent = stage[4];
    }

    next.addEventListener('click', () => { step++; render(); });
    reset.addEventListener('click', () => { step = 0; render(); });
    render();
  }

  function comparePixels() {
    // HEART, SIZE and COLORS come from the same tools.js as the homepage editor.
    const source = document.createElement('canvas');
    source.width = source.height = SIZE;
    const smooth = find('.smooth').getContext('2d');
    const sharp = find('.sharp').getContext('2d');
    const zoom = find('.zoom');
    let closeUp = false;

    function draw(canvas, x0 = 0, y0 = 0, side = SIZE) {
      const ctx = canvas.getContext('2d');
      const k = canvas.width / side;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let y = 0; y < side; y++) {
        for (let x = 0; x < side; x++) {
          const color = HEART[(y0 + y) * SIZE + x0 + x];
          if (color === null) continue;
          ctx.fillStyle = COLORS[color][1];
          ctx.fillRect(x * k, y * k, k, k);
        }
      }
    }

    function render() {
      const [left, top, side] = closeUp ? [1, 2, 4] : [0, 0, SIZE];
      smooth.clearRect(0, 0, smooth.canvas.width, smooth.canvas.height);
      smooth.imageSmoothingEnabled = true;
      smooth.drawImage(source, left, top, side, side, 0, 0, smooth.canvas.width, smooth.canvas.height);
      draw(sharp.canvas, left, top, side);
      zoom.textContent = closeUp ? '查看整颗心' : '放大左上角';
      status.textContent = closeUp
        ? '局部 4 × 4 格。看白色高光旁边的红色边缘。下载时仍会保存完整的心。'
        : '完整 16 × 16 格。棋盘格代表透明区域，不会写进 PNG。';
    }

    draw(source);
    zoom.addEventListener('click', () => { closeUp = !closeUp; render(); });
    render();
  }

  function compareClocks() {
    // Virtual time is advanced only by the reader. Use the site's real Countdown.
    const clock = new Countdown(1);
    const tick = find('.tick');
    const skip = find('.skip-ticks');
    const reset = find('.reset-example');
    let elapsed;
    let counted;

    function advance(seconds) {
      if (seconds === 0) {
        clock.reset();
        clock.start(0);
        elapsed = 0;
        counted = 60;
      } else {
        elapsed += Math.min(seconds, 60 - elapsed);
        if (seconds === 1) counted--;
        clock.update(elapsed * 1000);
      }
      const gap = counted - (60 - elapsed);
      find('.by-tick').textContent = counted === 60 ? '01:00' : '00:' + String(counted).padStart(2, '0');
      find('.by-time').textContent = clock.display;
      const comparison = gap ? '按回调次数计时的钟多显示了 ' + gap + ' 秒。' : '两只钟的读数相同。';
      status.textContent = '已过 ' + elapsed + ' 秒，' + comparison
        + (elapsed === 60 ? ' 已到截止时间。' : '');
      tick.disabled = skip.disabled = elapsed === 60;
      skip.textContent = '跳过 ' + (elapsed === 60 ? 8 : Math.min(8, 60 - elapsed)) + ' 秒回调';
      reset.disabled = elapsed === 0;
    }

    tick.addEventListener('click', () => advance(1));
    skip.addEventListener('click', () => advance(8));
    reset.addEventListener('click', () => advance(0));
    advance(0);
  }

  const setup = { git: gitWalkthrough, pixels: comparePixels, clocks: compareClocks };
  setup[lab.dataset.experiment]();
  lab.hidden = false;
})();
