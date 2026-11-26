import { every } from '../sched';
import { hotSearch, type Hot } from '../api/search';
import { h, icon, ICONS } from './dom';
import { onMotionChange, reducedMotion } from '../motion';
import { attachSuggest } from './search-suggest';

/**
 * 首页主搜索 v0.23.0
 * 参考：21st「Placeholders And Vanish Input」（Aceternity，热搜词轮播占位 + 回车后文字化成粒子散去）。
 * 联想面板和顶栏搜索共用 search-suggest 那一套（B 站搜索结果页的样式逻辑）：面板从框下方独立浮出，框不变形、页面不压暗。
 */
export interface HeroSearch { el: HTMLElement; focus: () => void }

export function createHeroSearch(app: () => HTMLElement): HeroSearch {
  const input = h('input', {
    class: 'hs-input', type: 'search', autocomplete: 'off', spellcheck: 'false', 'aria-label': '搜索视频、UP 主',
  }) as HTMLInputElement;
  const ph = h('div', { class: 'hs-ph', 'aria-hidden': 'true' });
  const canvas = h('canvas', { class: 'hs-vanish', 'aria-hidden': 'true' }) as HTMLCanvasElement;
  const clear = h('button', { class: 'hs-clear', type: 'button', title: '清空', 'aria-label': '清空' }, icon(ICONS.close));
  const box = h('form', { class: 'hero-search hs-box', role: 'search', 'data-open': 'false' },
    h('div', { class: 'hs-row' },
      icon(ICONS.search),
      h('div', { class: 'hs-field' }, input, ph, canvas),
      clear,
      h('button', { class: 'hs-btn', type: 'submit' }, '搜索')),
  );
  const el = h('div', { class: 'hs-slot' }, box);

  // ── 热搜词轮播占位 ──
  let hot: Hot[] = [];
  let hi = 0;
  let rot: (() => void) | null = null;
  const phWord = (text: string, cls = '') => h('span', { class: `hs-ph-w ${cls}` }, text);
  const phWords = h('span', { class: 'hs-ph-ws' });
  ph.append(h('span', { class: 'hs-ph-pre' }, '搜索视频、UP 主'), phWords);
  const current = () => hot[hi]?.keyword ?? '';
  function showHot(first = false) {
    const k = hot[hi]?.name || current();
    if (!k) return;
    const prev = phWords.querySelector('.hs-ph-w:not(.out)');
    const next = phWord(k, first || reducedMotion() ? '' : 'in');
    phWords.append(next);
    if (prev) { prev.classList.add('out'); if (reducedMotion()) prev.remove(); else setTimeout(() => prev.remove(), 420); }
  }
  const stopRot = () => { rot?.(); rot = null; };
  const startRot = () => {
    stopRot();
    if (reducedMotion() || !hot.length) return;
    rot = every(3200, () => {
      if (input.value) return;
      hi = (hi + 1) % hot.length;
      showHot();
    });
  };
  onMotionChange(() => {
    if (reducedMotion()) stopRot();
    else if (!rot) startRot();
  });

  const sync = () => { box.classList.toggle('has-value', !!input.value); };

  function submit() {
    const typed = input.value.trim();
    const q = typed || current();
    if (!q) { input.focus(); return; }
    panel.go(q);
    if (typed) vanish();
  }

  const panel = attachSuggest({
    box, input,
    hot: () => hot,
    submit,
    onToggle: (open) => app().classList.toggle('hs-open', open),
  });

  hotSearch().then((x) => {
    hot = x.slice(0, 10);
    if (!hot.length) return;
    ph.firstElementChild!.textContent = '大家都在搜';
    ph.classList.add('has-hot');
    showHot(true);
    startRot();
    if (panel.isOpen()) panel.render();
  }).catch(() => {});

  input.addEventListener('input', sync);
  clear.addEventListener('pointerdown', (e) => e.preventDefault());
  clear.addEventListener('click', () => { input.value = ''; sync(); panel.render(); input.focus(); });
  box.addEventListener('submit', (e) => { e.preventDefault(); submit(); });

  // ── 回车后文字化成粒子散去（21st Placeholders And Vanish Input 的原生 canvas 版） ──
  function vanish() {
    const text = input.value;
    if (reducedMotion() || !text) { input.value = ''; sync(); panel.close(); return; }
    const field = canvas.parentElement!;
    const W = field.clientWidth, H = field.clientHeight, dpr = 2;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) { input.value = ''; sync(); panel.close(); return; }
    const cs = getComputedStyle(input);
    ctx.scale(dpr, dpr);
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    ctx.fillStyle = cs.color;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, H / 2);
    const img = ctx.getImageData(0, 0, W * dpr, H * dpr).data;
    const pts: { x: number; y: number; r: number; c: string; vx: number; vy: number }[] = [];
    for (let y = 0; y < H * dpr; y += 2) for (let x = 0; x < W * dpr; x += 2) {
      const k = (y * W * dpr + x) * 4;
      if (img[k + 3] > 90) pts.push({ x: x / dpr, y: y / dpr, r: 1, c: `rgba(${img[k]},${img[k + 1]},${img[k + 2]},`, vx: 0, vy: 0 });
    }
    const maxX = pts.reduce((m, p) => Math.max(m, p.x), 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    box.classList.add('vanishing');
    input.value = '';
    sync();
    const t0 = performance.now();
    const D = 700;
    const step = (now: number) => {
      const t = (now - t0) / D;
      ctx.clearRect(0, 0, W, H);
      for (const p of pts) {
        // 从右往左逐个吹散：右边的字先走
        const start = (1 - p.x / (maxX || 1)) * 0.45;
        const lt = Math.max(0, (t - start) / (1 - start));
        if (lt <= 0) { ctx.fillStyle = `${p.c}1)`; ctx.fillRect(p.x, p.y, 1, 1); continue; }
        if (!p.vx) { p.vx = 0.6 + Math.random() * 1.6; p.vy = (Math.random() - 0.5) * 1.4; }
        const a = 1 - lt;
        if (a <= 0) continue;
        ctx.fillStyle = `${p.c}${a.toFixed(2)})`;
        const s = p.r * (1 - lt * 0.6);
        ctx.fillRect(p.x + p.vx * lt * 28, p.y + p.vy * lt * 18, s, s);
      }
      if (t < 1.02) requestAnimationFrame(step);
      else { ctx.clearRect(0, 0, W, H); box.classList.remove('vanishing'); }
    };
    requestAnimationFrame(step);
    panel.close();
  }

  return { el, focus: () => input.focus() };
}
