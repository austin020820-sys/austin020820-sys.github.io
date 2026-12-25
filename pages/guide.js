'use strict';

const header = document.querySelector('.site-header');
const progress = document.querySelector('.progress');
const contents = document.querySelector('.contents details');
const links = Array.from(document.querySelectorAll('.contents details a'));
const sections = links.map(link => document.getElementById(decodeURIComponent(link.hash.slice(1))));
const wide = window.matchMedia('(min-width: 63.01rem)');

function showPosition() {
  const end = document.documentElement.scrollHeight - window.innerHeight;
  const fraction = end > 0 ? Math.min(1, Math.max(0, window.scrollY / end)) : 1;
  progress.style.transform = 'scaleX(' + fraction + ')';
  if (!contents) return;
  const limit = header.offsetHeight + window.innerHeight * .2;
  let current = 0;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= limit) current = index;
  });
  if (fraction === 1) current = links.length - 1;
  links.forEach((link, index) => {
    if (index !== current) link.removeAttribute('aria-current');
    else if (!link.hasAttribute('aria-current')) link.setAttribute('aria-current', 'location');
  });
}

function fitContents() {
  if (contents) contents.open = wide.matches;
  showPosition();
}

fitContents();
wide.addEventListener('change', fitContents);
document.querySelector('.toc-jump')?.addEventListener('click', () => {
  contents.open = true;
});
contents?.addEventListener('toggle', showPosition);
window.addEventListener('scroll', showPosition, { passive: true });
window.addEventListener('resize', showPosition);
window.addEventListener('pageshow', showPosition);

const notice = document.getElementById('notice');
for (const button of document.querySelectorAll('[data-copy]')) {
  const label = button.textContent;
  const isLink = button.dataset.copy === 'link';
  const code = isLink ? null : document.getElementById(button.dataset.copy);
  let reset;
  button.hidden = false;
  button.addEventListener('click', async () => {
    const text = isLink ? document.querySelector('link[rel="canonical"]').href : code.textContent;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = '已复制';
      notice.textContent = isLink ? '文章链接已复制' : '已复制到剪贴板';
    } catch {
      if (code) {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
      button.textContent = isLink ? '请复制地址栏' : '请手动复制';
      notice.textContent = button.textContent;
    }
    clearTimeout(reset);
    reset = setTimeout(() => {
      button.textContent = label;
      notice.textContent = '';
    }, 2400);
  });
}
