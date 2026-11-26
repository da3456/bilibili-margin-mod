import { forgetSearch, rememberSearch, searchHistory, searchUrl, suggest, type Hot } from '../api/search';
import { h, highlight, icon, ICONS } from './dom';

const strip = (s: string) => s.replace(/<[^>]+>/g, '');
let seq = 0;

export interface SuggestPanel {
  list: HTMLElement;
  render: () => void;
  open: () => void;
  close: () => void;
  isOpen: () => boolean;
  go: (q: string) => void;
}

/**
 * 搜索框下方的联想面板——和 B 站搜索结果页那一套一致：
 * 空着时显示最近搜索（胶囊 + 单条删除 + 清空）和 bilibili 热搜（两列带名次），输入时换成带高亮的联想词。
 * 面板是挂在 .hs-box 表单下面的独立浮层：从框下方落下，框本身不变形，页面也不压暗。
 * 首页主搜索（hero-search）和顶栏搜索（header）共用这一份。
 */
export function attachSuggest(o: {
  /** 带 .hs-box 的搜索表单，面板挂它下面，靠 data-open / has-list 两个状态开合 */
  box: HTMLElement;
  input: HTMLInputElement;
  /** 热搜数据由调用方持有（首页还要拿它做占位轮播），这里只在面板里列出来 */
  hot?: () => Hot[];
  /** 回车且没有选中联想项时的动作；默认按输入框里的词直接搜 */
  submit?: () => void;
  /** 打开结果页的方式；默认新标签页。搜索结果页自己用当前标签页跳，和原生一致 */
  navigate?: (url: string) => void;
  onToggle?: (open: boolean) => void;
}): SuggestPanel {
  const list = h('div', { class: 'hs-list', id: `hs-list${++seq}`, role: 'listbox', 'aria-label': '搜索建议' });
  const oid = (n: number) => `hs-o${seq}-${n}`;
  o.box.append(h('div', { class: 'hs-drop' }, h('div', { class: 'hs-drop-in' }, list)));
  o.input.setAttribute('role', 'combobox');
  o.input.setAttribute('aria-expanded', 'false');
  o.input.setAttribute('aria-autocomplete', 'list');
  o.input.setAttribute('aria-controls', list.id);

  let opts: HTMLElement[] = [];
  let sel = -1;
  let sugg: { term: string; html: string }[] = [];
  let ctrl: AbortController | null = null;
  let timer = 0;

  const isOpen = () => o.box.dataset.open === 'true';
  function go(q: string) {
    q = q.trim();
    if (!q) { o.input.focus(); return; }
    rememberSearch(q);
    const url = searchUrl(q);
    if (o.navigate) o.navigate(url); else window.open(url, '_blank', 'noopener');
    close();
  }
  function setSel(i: number) {
    sel = i;
    opts.forEach((x, j) => x.setAttribute('aria-selected', String(j === i)));
    if (i >= 0) { opts[i].scrollIntoView({ block: 'nearest' }); o.input.setAttribute('aria-activedescendant', oid(i)); }
    else o.input.removeAttribute('aria-activedescendant');
  }
  const opt = (cls: string, run: () => void, ...kids: (Node | string)[]) => {
    const x = h('div', { class: `hs-opt ${cls}`, role: 'option', 'aria-selected': 'false' }, ...kids);
    x.addEventListener('pointerdown', (e) => e.preventDefault()); // 不让输入框失焦
    x.addEventListener('click', () => { run(); close(); });
    x.addEventListener('pointermove', () => setSel(opts.indexOf(x)));
    return x;
  };

  function render() {
    const q = o.input.value.trim();
    list.replaceChildren();
    let n = 0;
    const stag = (x: HTMLElement) => { x.style.setProperty('--i', String(n)); x.id = oid(n); n++; return x; };
    if (!q) {
      const hist = searchHistory();
      if (hist.length) {
        const chips = h('div', { class: 'hs-chips' });
        for (const s of hist) {
          const c = opt('hs-chip', () => go(s), h('span', {}, s));
          const x = h('button', { class: 'hs-chip-x', type: 'button', 'aria-label': `删除 ${s}` }, icon(ICONS.close));
          x.addEventListener('pointerdown', (e) => e.preventDefault());
          x.addEventListener('click', (e) => { e.stopPropagation(); forgetSearch(s); render(); });
          c.append(x);
          chips.append(stag(c));
        }
        const wipe = h('button', { class: 'hs-wipe', type: 'button' }, '清空');
        wipe.addEventListener('pointerdown', (e) => e.preventDefault());
        wipe.addEventListener('click', () => { forgetSearch(); render(); });
        list.append(h('div', { class: 'hs-sec' }, h('div', { class: 'hs-head' }, h('span', {}, '最近搜索'), h('span', { class: 'en' }, 'Recent'), wipe), chips));
      }
      const hot = o.hot?.() ?? [];
      if (hot.length) {
        const grid = h('div', { class: 'hs-hot' });
        hot.forEach((x, i) => grid.append(stag(opt('hs-hot-i', () => go(x.keyword),
          h('span', { class: `hs-no${i < 3 ? ' lead' : ''}` }, String(i + 1).padStart(2, '0')),
          h('span', { class: 'hs-t' }, x.name)))));
        list.append(h('div', { class: 'hs-sec' }, h('div', { class: 'hs-head' }, h('span', {}, 'bilibili 热搜'), h('span', { class: 'en' }, 'Trending')), grid));
      }
    } else {
      const rows = h('div', { class: 'hs-rows' });
      rows.append(stag(opt('hs-row-i hs-go', () => (o.submit ? o.submit() : go(o.input.value)), icon(ICONS.search), h('span', { class: 'hs-t' }, `搜索「${q}」`), h('kbd', {}, '↵'))));
      for (const s of sugg) {
        if (s.term === q) continue;
        const t = h('span', { class: 'hs-t' });
        highlight(t, s.html);
        if (!t.textContent) t.textContent = strip(s.term);
        rows.append(stag(opt('hs-row-i', () => go(s.term), icon(ICONS.search), t, icon(ICONS.arrow))));
      }
      list.append(rows);
    }
    opts = [...list.querySelectorAll<HTMLElement>('.hs-opt')];
    sel = -1;
    if (q) setSel(0);
    o.box.classList.toggle('has-list', opts.length > 0);
  }

  function open() {
    if (isOpen()) return;
    render();
    o.box.dataset.open = 'true';
    o.input.setAttribute('aria-expanded', 'true');
    o.onToggle?.(true);
  }
  function close() {
    if (!isOpen()) return;
    o.box.dataset.open = 'false';
    o.input.setAttribute('aria-expanded', 'false');
    o.onToggle?.(false);
    ctrl?.abort();
  }

  o.input.addEventListener('focus', open);
  o.input.addEventListener('blur', () => setTimeout(() => { if (!o.box.contains(document.activeElement)) close(); }, 0));
  o.input.addEventListener('input', () => {
    if (!isOpen()) open();
    const q = o.input.value.trim();
    clearTimeout(timer);
    ctrl?.abort();
    if (!q) { sugg = []; render(); return; }
    render();
    timer = window.setTimeout(async () => {
      ctrl = new AbortController();
      try { sugg = await suggest(q, ctrl.signal); if (o.input.value.trim() === q) render(); } catch { /* 取消或网络失败都不影响直接搜索 */ }
    }, 120);
  });
  o.input.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!isOpen()) open();
      if (!opts.length) return;
      e.preventDefault();
      const d = e.key === 'ArrowDown' ? 1 : -1;
      setSel(sel < 0 ? (d > 0 ? 0 : opts.length - 1) : (sel + d + opts.length) % opts.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (isOpen() && sel >= 0 && opts[sel]) { opts[sel].click(); return; }
      if (o.submit) o.submit(); else go(o.input.value);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (o.input.value && isOpen()) { o.input.value = ''; o.input.dispatchEvent(new Event('input')); } else { close(); o.input.blur(); }
    }
  });

  return { list, render, open, close, isOpen, go };
}
