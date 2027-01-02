// Loads the app's own scripts in Node with a pretend page, so tests use exactly the code learners run.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');

function makeMockEl(id = '') {
  const listeners = {};
  const attrs = {};
  const el = {
    id,
    tagName: 'DIV',
    hidden: false,
    innerHTML: '',
    textContent: '',
    value: '',
    checked: false,
    disabled: false,
    dataset: {},
    style: { setProperty() {}, getPropertyValue() { return ''; } },
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    parentElement: { hidden: false, dataset: {} },
    children: [],
    isConnected: true,
    clientWidth: 400,
    scrollWidth: 400,
    offsetWidth: 100,
    offsetHeight: 40,
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    removeEventListener() {},
    setAttribute(k, v) { attrs[k] = v; },
    getAttribute(k) { return attrs[k] || ''; },
    removeAttribute(k) { delete attrs[k]; },
    querySelector() { return makeMockEl(); },
    querySelectorAll() { return []; },
    closest() { return null; },
    appendChild() {},
    prepend() {},
    insertAdjacentHTML() {},
    after() {},
    remove() {},
    focus() {},
    blur() {},
    scrollIntoView() {},
    getBoundingClientRect() { return { left: 0, right: 100, top: 0, bottom: 40, width: 100, height: 40 }; },
  };
  return el;
}

function loadApp(hostname = 'localhost', search = '') {
  const els = new Map();
  const getEl = id => {
    if (!els.has(id)) els.set(id, makeMockEl(id));
    return els.get(id);
  };
  const storage = new Map();
  const localStorage = {
    getItem: k => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: k => storage.delete(k),
  };
  const doc = {
    documentElement: { dataset: {}, style: { setProperty() {} }, scrollHeight: 800 },
    body: makeMockEl('body'),
    activeElement: null,
    scrollingElement: { scrollTop: 0 },
    getElementById: getEl,
    querySelector: () => makeMockEl(),
    querySelectorAll: () => [],
    createElement: () => makeMockEl(),
    createElementNS: () => makeMockEl(),
    addEventListener() {},
    fonts: null,
  };
  const ctx = {
    console,
    setTimeout: () => 0,
    clearTimeout() {},
    setInterval: () => 0,
    clearInterval() {},
    requestAnimationFrame: () => 0,
    TextEncoder,
    URL,
    Blob,
    ResizeObserver: class { observe() {} disconnect() {} },
    matchMedia: () => ({ matches: false }),
    localStorage,
    navigator: { userAgent: 'node-test' },
    location: { hostname, host: hostname, search, hash: '#practise', href: `https://${hostname}/${search}` },
    document: doc,
    scrollTo() {},
    innerWidth: 900,
    innerHeight: 800,
    addEventListener() {},
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const file of ['config.js', 'data.js', 'curriculum.js', 'chapters.js', 'bank.js', 'lemma_en.js', 'ends/engine.js', 'ends/art.js', 'ends/style.js', 'ends/ch1.js', 'ends/ch2.js', 'app.js']) {
    const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
    vm.runInContext(code, ctx, { filename: file });
  }
  return ctx;
}


module.exports = { ROOT, loadApp, makeMockEl };
