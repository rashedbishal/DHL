// Drives a headless Chrome and draws the numbered boxes and arrows on the manual's pictures.
// Settings come from the environment: DEMO_URL, DEMO_EMAIL, DEMO_PASSWORD, DEMO_FILES.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const URL_BASE = process.env.DEMO_URL ?? 'http://127.0.0.1:8123';
const IMAGES = path.join(import.meta.dirname, '../images');
export const FILES = process.env.DEMO_FILES ?? '';
export const file = (name) => path.join(FILES, name);
export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// Finds an element: a CSS selector, "text=Exact words", "~part of the words" or "label=Field label". "@@1" picks the second match.
const HELPERS = `(() => {
  const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const clickable = 'button,a,summary,[role=option],[role=menuitem],[role=tab]';
  window.__find = (query) => {
    const nth = query.match(/^(.*)@@(\\d+)$/); const index = nth ? +nth[2] : 0; const q = nth ? nth[1] : query;
    let list;
    if (q.startsWith('text=')) {
      const t = q.slice(5); const all = [...document.querySelectorAll('body *')].filter((e) => e.textContent.trim() === t);
      const first = all.filter((e) => e.matches(clickable));
      list = first.length ? first : all.filter((e) => ![...e.children].some((c) => c.textContent.trim() === t));
    } else if (q.startsWith('~')) {
      const t = q.slice(1);
      list = [...document.querySelectorAll('body *')].filter((e) => !['SCRIPT', 'STYLE'].includes(e.tagName) && e.textContent.includes(t) && ![...e.children].some((c) => c.textContent.includes(t)));
    } else if (q.startsWith('label=')) {
      const t = q.slice(6);
      list = [...document.querySelectorAll('label')].filter((e) => e.textContent.replace('*', '').trim() === t).map((e) => e.control).filter(Boolean);
    } else if (q.startsWith('section=')) {
      const t = q.slice(8);
      list = [...document.querySelectorAll('h2,h3,legend')].filter((e) => e.textContent.trim() === t).map((e) => e.closest('section,fieldset') ?? e.parentElement.parentElement);
    } else list = [...document.querySelectorAll(q)];
    return list.filter(shown)[index] ?? null;
  };
  window.__rect = (q) => { const e = window.__find(q); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
  window.__annotate = (marks) => {
    document.getElementById('__marks')?.remove();
    const NS = 'http://www.w3.org/2000/svg'; const svg = document.createElementNS(NS, 'svg'); svg.id = '__marks';
    svg.setAttribute('style', 'position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483647;pointer-events:none;overflow:visible');
    const add = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text) e.textContent = text; svg.append(e); return e; };
    const badges = [];
    for (const m of marks) {
      const pad = m.pad ?? 5; const x = m.r.x - pad, y = m.r.y - pad, w = m.r.w + pad * 2, h = m.r.h + pad * 2;
      add('rect', { x, y, width: w, height: h, rx: 8, fill: 'none', stroke: 'white', 'stroke-width': 7, opacity: .9 });
      add('rect', { x, y, width: w, height: h, rx: 8, fill: 'none', stroke: '#e11d2e', 'stroke-width': 3.5 });
      const at = m.at ?? 'tl'; let bx, by;
      const L = m.len ?? 46;
      if ('lrtb'.includes(at) && at.length === 1) {
        const cx = x + w / 2, cy = y + h / 2;
        const tip = { l: [x - 4, cy], r: [x + w + 4, cy], t: [cx, y - 4], b: [cx, y + h + 4] }[at]; const dir = { l: [-1, 0], r: [1, 0], t: [0, -1], b: [0, 1] }[at];
        bx = tip[0] + dir[0] * (L + 14); by = tip[1] + dir[1] * (L + 14);
        const ex = tip[0] + dir[0] * 12, ey = tip[1] + dir[1] * 12;
        for (const [c, s] of [['white', 9], ['#e11d2e', 4.5]]) add('line', { x1: bx, y1: by, x2: ex, y2: ey, stroke: c, 'stroke-width': s });
        const px = dir[1], py = dir[0];
        add('polygon', { points: [[tip[0], tip[1]], [ex + px * 10 + dir[0] * 4, ey + py * 10 + dir[1] * 4], [ex - px * 10 + dir[0] * 4, ey - py * 10 + dir[1] * 4]].map((p) => p.join()).join(' '), fill: '#e11d2e', stroke: 'white', 'stroke-width': 1.5 });
      } else if (at === 'tl' && h > 34) { bx = x - 2; by = y + Math.min(h / 2, 26); }
      else { bx = at.includes('r') ? x + w : x; by = at.includes('b') ? y + h : y; }
      if (m.n) {
        bx = Math.max(17, Math.min(innerWidth - 17, bx)); by = Math.max(17, Math.min(innerHeight - 17, by));
        badges.push([bx, by]);
        add('circle', { cx: bx, cy: by, r: 15, fill: '#e11d2e', stroke: 'white', 'stroke-width': 2.5 });
        add('text', { x: bx, y: by + 5.5, 'text-anchor': 'middle', fill: 'white', style: 'font:700 16px system-ui,sans-serif;letter-spacing:0' }, String(m.n));
      }
    }
    document.documentElement.append(svg);
    return badges;
  };
})()`;

export async function open(chapter, { width = 1280, height = 800, mobile = false, login = true } = {}) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'manual-chrome-'));
  const chrome = spawn(process.env.CHROME ?? '/usr/bin/google-chrome', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--lang=en-GB', 'about:blank'], { stdio: 'ignore' });
  let port, page;
  for (let i = 0; i < 80 && !page; i++) {
    await sleep(120);
    try { port ??= fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch { /* still starting */ }
  }
  const socket = new WebSocket(page.webSocketDebuggerUrl); await new Promise((done) => (socket.onopen = done));
  const waiting = new Map(); let id = 0, busy = 0, last = Date.now();
  const send = (method, params = {}) => new Promise((ok, no) => { waiting.set(++id, [ok, no]); socket.send(JSON.stringify({ id, method, params })); });
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { const [ok, no] = waiting.get(m.id); waiting.delete(m.id); return m.error ? no(new Error(m.error.message)) : ok(m.result); }
    if (m.method === 'Network.requestWillBeSent') { busy++; last = Date.now(); }
    if (m.method === 'Network.loadingFinished' || m.method === 'Network.loadingFailed') { busy--; last = Date.now(); }
    if (m.method === 'Network.responseReceived' && m.params.response.status >= 500) console.log('  SERVER ERROR', m.params.response.url);
    if (m.method === 'Runtime.exceptionThrown') console.log('  PAGE ERROR', m.params.exceptionDetails.exception?.description?.slice(0, 200));
  };
  for (const domain of ['Page', 'Runtime', 'Network', 'DOM']) await send(`${domain}.enable`);
  const p = {
    send, width, height,
    size: (w, h, phone = mobile) => { p.width = w; p.height = h; return send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1.5, mobile: phone }); },
    async js(fn, ...args) {
      const r = await send('Runtime.evaluate', { expression: `${HELPERS};(${fn})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    },
    async idle(quiet = 300, max = 10000) { const start = Date.now(); await sleep(120); while (Date.now() - start < max && Date.now() - last < quiet) await sleep(40); },
    async go(url) {
      await send('Page.navigate', { url: /^(http|file)/.test(url) ? url : URL_BASE + url });
      for (let i = 0; i < 120; i++) { await sleep(50); if (await p.js(() => document.readyState === 'complete').catch(() => false)) break; }
      await p.idle();
    },
    async rect(q) { const r = await p.js((s) => window.__rect(s), q); if (!r) throw new Error(`Not found: ${q} on ${await p.js(() => location.pathname)}`); return r; },
    async show(q, block = 'center') { await p.rect(q); await p.js((s, b) => window.__find(s).scrollIntoView({ block: b, behavior: 'instant' }), q, block); await sleep(180); },
    async top() { await p.js(() => scrollTo(0, 0)); await sleep(120); },
    async mouse(type, x, y) { await send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 }); await sleep(40); },
    async hover(q) { const r = await p.rect(q); await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x + r.w / 2, y: r.y + r.h / 2 }); await sleep(250); },
    async click(q, wait = true) {
      let r = await p.rect(q);
      if (r.y < 70 || r.y + r.h > p.height - 10) { await p.show(q); r = await p.rect(q); }
      const x = r.x + r.w / 2, y = r.y + r.h / 2;
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await p.mouse('mousePressed', x, y); await p.mouse('mouseReleased', x, y);
      if (wait) await p.idle(250); else await sleep(60);
    },
    async type(q, text) { await p.show(q); await p.js((s) => { const e = window.__find(s); e.focus(); e.select?.(); }, q); await send('Input.insertText', { text }); await sleep(50); },
    async fill(values) { for (const [q, v] of Object.entries(values)) await p.type(q, v); },
    // Selects and date fields: sets the value the way a person's choice would.
    async choose(q, value) {
      await p.js((s, v) => {
        const e = window.__find(s); const option = e.options && [...e.options].find((o) => o.textContent.trim() === v || o.value === v);
        if (e.options && !option) throw new Error('No option ' + v);
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value').set.call(e, option ? option.value : v);
        e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true }));
      }, q, value); await sleep(120);
    },
    async pick(q, names) {
      const { result } = await send('Runtime.evaluate', { expression: `${HELPERS};window.__find(${JSON.stringify(q)}) ?? document.querySelector(${JSON.stringify(q)})` });
      await send('DOM.setFileInputFiles', { objectId: result.objectId, files: [].concat(names).map(file) }); await p.idle(300);
    },
    toast: () => p.js(() => [...document.querySelectorAll('[data-sonner-toast]')].map((t) => t.innerText.trim()).join(' | ')),
    /** Clicks a save button and stops if the green message does not come. */
    async save(button) {
      await p.js(() => document.querySelectorAll('[data-sonner-toast]').forEach((t) => (t.dataset.old = '1')));
      await p.click(button, false); let toast = null;
      for (let i = 0; i < 120 && !toast; i++) { await sleep(80); toast = await p.js(() => { const t = document.querySelector('[data-sonner-toast]:not([data-old])'); return t && [t.dataset.type, t.innerText.trim()]; }); }
      if (toast?.[0] !== 'success') throw new Error(`${button} on ${await p.js(() => location.pathname)}: ${toast ?? 'no message'}; ${await p.js(() => [...document.querySelectorAll('[role=alert],p.text-red-600')].map((e) => e.innerText).join(' / '))}`);
      await p.idle(250); await sleep(250);
    },
    /** marks: [query, number, options]; crop: a query, or a list whose elements must all be in the picture. */
    async shot(name, marks = [], options = {}) {
      try { await p.draw(name, marks, options); } catch (e) { p.failed++; console.log(`  ${chapter}-${name}: ${e.message}`); }
    },
    async draw(name, marks, { crop, pad = 26, quality = 74 }) {
      const boxes = [];
      for (const [q, n, o = {}] of marks) { const all = []; for (const one of [].concat(q)) all.push(await p.rect(one)); const x = Math.min(...all.map((r) => r.x)), y = Math.min(...all.map((r) => r.y)); boxes.push({ n, ...o, r: { x, y, w: Math.max(...all.map((r) => r.x + r.w)) - x, h: Math.max(...all.map((r) => r.y + r.h)) - y } }); }
      const badges = await p.js((m) => window.__annotate(m), boxes);
      let clip;
      if (crop) {
        const all = badges.map(([x, y]) => ({ x: x - 4, y: y - 4, w: 8, h: 8 })); for (const q of [].concat(crop)) all.push(await p.rect(q));
        const x = Math.max(0, Math.min(...all.map((r) => r.x)) - pad), y = Math.max(0, Math.min(...all.map((r) => r.y)) - pad);
        clip = { x, y, width: Math.min(p.width, Math.max(...all.map((r) => r.x + r.w)) + pad) - x, height: Math.min(p.height, Math.max(...all.map((r) => r.y + r.h)) + pad) - y };
      }
      for (const b of boxes) if (b.r.y + b.r.h < 0 || b.r.y > p.height) console.log(`  ${name}: mark ${b.n} is outside the picture`);
      const offset = await p.js(() => [scrollX, scrollY]);
      const r = await send('Page.captureScreenshot', { format: 'webp', quality, ...(clip ? { clip: { ...clip, x: clip.x + offset[0], y: clip.y + offset[1], scale: 1 } } : {}) });
      await p.js(() => document.getElementById('__marks')?.remove());
      fs.writeFileSync(path.join(IMAGES, `${chapter}-${name}.webp`), Buffer.from(r.data, 'base64')); p.count++;
    },
    count: 0, failed: 0,
    async login() {
      await p.go('/login'); await p.fill({ '#email': process.env.DEMO_EMAIL, '#password': process.env.DEMO_PASSWORD }); await p.click('button[type=submit]'); await p.idle(500);
      if (!(await p.js(() => location.pathname)).startsWith('/admin')) throw new Error('Could not sign in to the demo copy');
    },
    async close() { console.log(`${chapter}: ${p.count} pictures${p.failed ? `, ${p.failed} FAILED` : ''}`); socket.close(); chrome.kill(); await sleep(300); fs.rmSync(profile, { recursive: true, force: true }); },
  };
  await p.size(width, height);
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  if (login) await p.login();
  return p;
}
