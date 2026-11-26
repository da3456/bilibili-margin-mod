import { every } from '../sched';
import { loadSettings, onSettingsChange, type Settings } from '../../shared/settings';
import { account, dynamicUpdates, resetDynamicBaseline, unreadTotal } from '../api/account';
import { h, icon, ICONS, setMarkup } from './dom';
import { createExpandableTabs, type TabItem, type TabSpec } from './expandable-tabs';
import { createUserMenu } from './user-menu';
import { createSunMoon, type SunMoon } from './sun-moon';
import { attachTooltips } from './tooltip';
import { BILI_TIGHT } from './intro/logo';
import { liveTv } from './tv-eyes';
import { attachHoverList, POPS, type PopHandle } from './dyn-pop';
import { attachSuggest } from './search-suggest';
import type { FilterRuntime } from '../filter-runtime';

/** 顶栏左上角的小电视：开场动画结束时图标就飞落到这里 */
function tv(): HTMLElement { const s = h('span', { class: 'tv', 'aria-hidden': 'true' }); setMarkup(s, BILI_TIGHT); liveTv(s); return s; }

export interface Header {
  el: HTMLElement;
  input: HTMLInputElement;
  /** 写入关键词并同步 x 清空按钮的显隐（搜索页回填用，不触发联想面板） */
  setValue(q: string): void;
  sunMoon: SunMoon;
  /** 液态玻璃块：搜索框、快捷入口胶囊、选中滑块 */
  glass: HTMLElement[];
  thumb: HTMLElement;
  /** 消息提醒开关（v0.47）：关闭时不再轮询 unread，并清掉消息角标 */
  setMsgRemind(on: boolean): void;
}

/** B 站原版顶栏的那组入口：直播、大会员、消息、动态、历史、创作中心（消息和动态带未读角标） */
export const SITE_LINKS: TabSpec[] = [
  { title: '分区', icon: ICONS.zone, href: 'https://www.bilibili.com/anime/' },
  { title: '直播', icon: ICONS.live, href: 'https://live.bilibili.com/' },
  { title: '大会员', icon: ICONS.vip, href: 'https://account.bilibili.com/big' },
  { title: '消息', icon: ICONS.message, href: 'https://message.bilibili.com/', id: 'msg' },
  { title: '动态', icon: ICONS.moments, href: 'https://t.bilibili.com/', id: 'dyn', run: resetDynamicBaseline },
  { title: '历史', icon: ICONS.history, href: 'https://www.bilibili.com/history' },
  { title: '创作中心', icon: ICONS.creator, href: 'https://member.bilibili.com/platform/home' },
];

/** 三页顶栏共用的入口列表：B 站那组 + 分隔线 + 收藏/稍后/足迹/设置/原版。
 * 首页和换皮页都走这里，条目数和顺序一致，胶囊宽度才相同，搜索框和头像的 x 坐标才会对齐。 */
export function headTabs(d: { fav: () => void; later: () => void; foot: () => void; settings: () => void; exit: () => void }): TabItem[] {
  return [
    ...SITE_LINKS,
    'separator',
    { title: '收藏', icon: ICONS.fav, run: d.fav },
    { title: '稍后', icon: ICONS.later, run: d.later },
    { title: '足迹', icon: ICONS.heat, run: d.foot },
    { title: '设置', icon: ICONS.gear, run: d.settings },
    { title: '原版', icon: ICONS.exit, run: d.exit },
  ];
}

/** 首页和播放页共用的顶栏：标志、搜索、Expandable Tabs、日月主题按钮、投稿、头像 */
export function createHeader(o: { tabs: TabItem[]; onTheme: () => void; msgRemind?: () => boolean; filter?: FilterRuntime; navigate?: (url: string) => void }): Header {
  let msgOn = o.msgRemind?.() ?? true;
  const user = h('a', { class: 'user', href: 'https://passport.bilibili.com/login', target: '_blank', rel: 'noopener' }, '登录');
  const userSlot = h('div', { class: 'um-wrap' }, user);
  const upload = h('a', { class: 'upload', href: 'https://member.bilibili.com/platform/upload/video/frame', target: '_blank', rel: 'noopener' }, icon(ICONS.upload), h('span', {}, '投稿'));

  const input = h('input', { type: 'search', placeholder: '搜索视频、UP 主', autocomplete: 'off', 'aria-label': '搜索' }) as HTMLInputElement;
  const clear = h('button', { class: 'hs-clear', type: 'button', title: '清空', 'aria-label': '清空' }, icon(ICONS.close));
  const search = h('form', {
    class: 'search hs-box', role: 'search',
    onsubmit: (e: Event) => {
      e.preventDefault();
      const q = input.value.trim();
      if (q) panel.go(q);
    },
  }, icon(ICONS.search), input, clear, h('button', { class: 'go', type: 'submit' }, '搜索'));
  // 和首页主搜索、B 站搜索结果页同一套联想面板：点一下就在框下方浮出最近搜索 + 热搜，打字出联想
  const panel = attachSuggest({ box: search, input, navigate: o.navigate });
  const syncValue = () => { search.classList.toggle('has-value', !!input.value); };
  const setValue = (q: string) => { input.value = q; syncValue(); };
  input.addEventListener('input', syncValue);
  // 按住 x 不能抢走输入的焦点，清空后要回到框里并重新展开「最近搜索 + 热搜」
  clear.addEventListener('pointerdown', (e) => e.preventDefault());
  clear.addEventListener('click', () => { input.value = ''; syncValue(); panel.render(); input.focus(); });

  const tabsNav = createExpandableTabs(o.tabs);
  // 直播 / 消息 / 动态 / 历史 / 收藏 / 稍后：停留 1.5 秒弹出悬停列表
  let msgPop: PopHandle | null = null;
  const popHandles: PopHandle[] = [];
  for (const b of tabsNav.buttons) {
    const label = b.getAttribute('aria-label') ?? '';
    const mk = POPS[label];
    if (!mk) continue;
    const pop = attachHoverList(b, mk({ onDyn: () => { resetDynamicBaseline(); tabsNav.badge('dyn', 0); }, msgRemind: () => msgOn }), o.filter);
    popHandles.push(pop);
    if (label === '消息') msgPop = pop;
  }
  // 顶栏入口自定义（v0.47.1）：隐藏的入口 hidden；B 站入口按设置里的顺序用 CSS order 排，分隔线和个人入口固定在后面
  const applyPrefs = (st: Settings) => {
    const siteIdx = new Map(SITE_LINKS.map((l, i) => [l.title, i]));
    const order = [...st.headOrder.filter((t) => siteIdx.has(t)), ...SITE_LINKS.map((l) => l.title).filter((t) => !st.headOrder.includes(t))];
    for (const b of tabsNav.buttons) {
      const t = b.querySelector('span')?.textContent ?? '';
      b.hidden = t !== '设置' && st.headHide.includes(t);
      b.style.order = siteIdx.has(t) ? String(order.indexOf(t)) : '30';
    }
    tabsNav.el.querySelectorAll<HTMLElement>('.et-sep').forEach((x) => { x.style.order = '20'; x.hidden = tabsNav.buttons.every((b) => b.hidden || !siteIdx.has(b.querySelector('span')?.textContent ?? '')); });
    tabsNav.el.querySelector<HTMLElement>('.et-thumb')?.style.setProperty('order', '-1');
  };
  loadSettings().then(applyPrefs).catch(() => {});
  onSettingsChange((n, p) => { if (n.headHide.join() !== p.headHide.join() || n.headOrder.join() !== p.headOrder.join()) applyPrefs(n); });
  // 屏蔽词/隐藏广告变化后，悬停列表的 60 秒缓存要失效
  o.filter?.onChange(() => popHandles.forEach((p) => p.invalidate()));
  const sunMoon = createSunMoon(o.onTheme);
  const el = h('header', { class: 'top' },
    h('a', { class: 'brand', href: 'https://www.bilibili.com/', title: '首页', 'aria-label': '首页' }, tv()),
    search,
    h('div', { class: 'acts' }, tabsNav.el, sunMoon.el, upload, userSlot),
  );

  account().then((a) => {
    if (!a) return;
    userSlot.replaceWith(createUserMenu(a));
    // 消息中心里点开消息后（v0.46）重新拉一次未读，顶栏角标立刻跟上；关闭消息提醒时完全忽略
    let unreadT = 0;
    addEventListener('margin:unread', () => {
      if (!msgOn) return;
      clearTimeout(unreadT); unreadT = window.setTimeout(() => unreadTotal().then((n) => tabsNav.badge('msg', n)).catch(() => {}), 600);
    });
    // 未读角标：页面可见时每 2 分钟问一次；切回标签页时立即刷新。
    // 消息和动态分开轮询：关闭消息提醒只停消息，动态角标保持原逻辑。
    let polled = 0;
    const pollMsg = () => {
      if (!msgOn || document.hidden) return;
      polled = Date.now();
      unreadTotal().then((n) => tabsNav.badge('msg', n)).catch(() => {});
    };
    const pollDyn = () => {
      if (document.hidden) return;
      polled = Date.now();
      dynamicUpdates().then((n) => tabsNav.badge('dyn', n)).catch(() => {});
    };
    const poll = () => { pollDyn(); pollMsg(); };
    poll();
    every(120_000, poll);
    // 切回标签页时刷新一次（30 秒内刚问过就不重复问）
    document.addEventListener('visibilitychange', () => { if (Date.now() - polled > 30_000) poll(); });
  }).catch(() => {});

  const setMsgRemind = (on: boolean) => {
    if (msgOn === on) return;
    msgOn = on;
    if (!on) {
      tabsNav.badge('msg', 0);
      msgPop?.close();
    } else if (!document.hidden) {
      unreadTotal().then((n) => tabsNav.badge('msg', n)).catch(() => {});
    }
  };

  if (!user.classList.contains('in')) user.dataset.tip = '登录 B 站';
  // 搜索框不再挂 data-tip：框本身已经写着「搜索」，浮出黑条提示很吵；/ 快捷键照常可用
  attachTooltips(el);

  addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.defaultPrevented || !search.offsetParent || getComputedStyle(search).visibility === 'hidden') return; // 面板已接管，或本搜索框被隐藏（原生搜索页）
    const typing = e.composedPath().some((n) => n instanceof HTMLInputElement || n instanceof HTMLTextAreaElement || (n instanceof HTMLElement && n.isContentEditable));
    if (typing) return;
    e.preventDefault();
    input.focus();
  });
  return { el, input, setValue, sunMoon, glass: [search, tabsNav.el], thumb: tabsNav.thumb, setMsgRemind };
}
