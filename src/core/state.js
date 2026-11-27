/**
 * 全局状态，分两类：
 *   偏好 PREFS —— 深色、声音、首次提示标记，跨会话保留；
 *   进度 RUN   —— 装到哪一步、哪几颗拧到位。每次打开默认从头开始（不弹开场提问），
 *                 同时静默缓存一份断点，刷新或移动端切后台重载时封面提供「继续上次」入口。
 */

const KEY = 'bike.v1.state';
const RUN_KEY = 'bike.v1.run';

/** 跨会话保留。theme 留空表示还没手动选过 —— 持续跟随系统深浅偏好 */
const PREFS = {
  theme: '',
  sound: true,
  primed: false,          // 是否走过首次引导
};

/** 这一遍的进度 */
const RUN = {
  installed: {},          // { 'front-wheel': true, ... }
  fastened: {},           // { 'pedal-left-spindle': true, ... } 拧到底了
  wrongThread: 0,         // 左脚踏拧反的次数 —— 结尾自检要提
  crossOrderOk: null,     // 面盖是否按对角顺序拧的
  stepId: '',             // 最近停留的步骤 id（供断点续装）
};

/** 取一份全新的进度。嵌套对象要逐层拷：浅拷贝会让模板被就地改脏，「从头再来」清不干净 */
const freshRun = () => Object.fromEntries(
  Object.entries(RUN).map(([k, v]) => [k, v && typeof v === 'object' ? { ...v } : v]),
);

const systemDark = () => typeof matchMedia === 'function'
  && matchMedia('(prefers-color-scheme: dark)').matches;

/** 用户是否手动指定过主题；未指定时切声音/改 primed 绝不能把系统色固化落盘 */
let userTheme = false;

function load() {
  const s = { ...PREFS, ...freshRun() };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      for (const k of Object.keys(PREFS)) {
        if (saved[k] !== undefined) s[k] = saved[k];
      }
    }
  } catch { /* 隐私模式：用默认值 */ }
  if (s.theme === 'dark' || s.theme === 'light') {
    userTheme = true;
  } else {
    userTheme = false;
    s.theme = systemDark() ? 'dark' : 'light';
  }
  return s;
}

const listeners = new Set();
const PREF_KEYS = new Set(Object.keys(PREFS));
const RUN_KEYS = new Set(Object.keys(RUN));

/**
 * 偏好与进度分键落盘，均合并到微任务里 —— 避免高频改动每帧写盘。
 * 未手动选过主题时写盘留空字符串，保证下次打开仍跟随系统偏好。
 */
let prefQueued = false;
let runQueued = false;
let suppressRunSave = false;

const target = load();
export const state = new Proxy(target, {
  set(t, k, v) {
    if (t[k] === v) return true;
    t[k] = v;
    if (k === 'theme') userTheme = true;
    for (const fn of listeners) fn(k, v, t);

    if (PREF_KEYS.has(k) && !prefQueued) {
      prefQueued = true;
      queueMicrotask(() => {
        prefQueued = false;
        const prefs = {};
        for (const key of PREF_KEYS) prefs[key] = key === 'theme' && !userTheme ? '' : t[key];
        try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* 隐私模式下静默 */ }
      });
    } else if (RUN_KEYS.has(k) && !suppressRunSave && !runQueued) {
      runQueued = true;
      queueMicrotask(() => {
        runQueued = false;
        const run = {};
        for (const key of RUN_KEYS) run[key] = t[key];
        const hasProgress = Object.keys(run.installed || {}).length > 0
          || Object.keys(run.fastened || {}).length > 0
          || (run.stepId && run.stepId !== 'A1');
        try {
          if (hasProgress) localStorage.setItem(RUN_KEY, JSON.stringify(run));
          else localStorage.removeItem(RUN_KEY);
        } catch { /* 隐私模式下静默 */ }
      });
    }
    return true;
  },
});

// 没手动选过主题时，实时跟随系统深浅色切换
if (typeof matchMedia === 'function') {
  const mq = matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener?.('change', (e) => {
    if (userTheme) return;
    const next = e.matches ? 'dark' : 'light';
    if (target.theme === next) return;
    target.theme = next;
    for (const fn of listeners) fn('theme', next, target);
  });
}

export function onStateChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** 读取上次静默缓存的断点（若没有实质进度则返回 null） */
export function readSavedRun() {
  try {
    const raw = localStorage.getItem(RUN_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || typeof d !== 'object') return null;
    const installed = d.installed && typeof d.installed === 'object' ? d.installed : {};
    const fastened = d.fastened && typeof d.fastened === 'object' ? d.fastened : {};
    const stepId = typeof d.stepId === 'string' ? d.stepId : '';
    const done = Object.keys(installed).length + Object.keys(fastened).length;
    if (!done && (!stepId || stepId === 'A1')) return null;
    return {
      installed,
      fastened,
      wrongThread: Number(d.wrongThread) || 0,
      crossOrderOk: d.crossOrderOk === true ? true : d.crossOrderOk === false ? false : null,
      stepId,
      done,
    };
  } catch {
    return null;
  }
}

/** 恢复上次缓存的进度；返回恢复后要落到的步骤 id（若无缓存返回 null） */
export function restoreSavedRun() {
  const saved = readSavedRun();
  if (!saved) return null;
  suppressRunSave = true;
  try {
    state.installed = { ...saved.installed };
    state.fastened = { ...saved.fastened };
    state.wrongThread = saved.wrongThread;
    state.crossOrderOk = saved.crossOrderOk;
    state.stepId = saved.stepId;
  } finally {
    suppressRunSave = false;
  }
  return saved.stepId || null;
}

/** 清除本地进度缓存 */
export function clearSavedRun() {
  try { localStorage.removeItem(RUN_KEY); } catch { /* 隐私模式下静默 */ }
}

/** 从头再来：这一遍的进度归零，偏好一概不动 */
export function resetRun() {
  clearSavedRun();
  suppressRunSave = true;
  try {
    for (const [k, v] of Object.entries(freshRun())) state[k] = v;
  } finally {
    suppressRunSave = false;
  }
}
