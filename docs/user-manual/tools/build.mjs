// Builds DHL-User-Manual.html and DHL-User-Manual.pdf from contents.txt and content/*.md.
// Usage: node tools/build.mjs [--html]   (--html skips the PDF). The PDF needs Chrome, pdftotext and Python with Pillow.
// Stops when a link, a chapter or a picture is missing, so a broken manual is never written.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.join(import.meta.dirname, '..');
const NAME = 'DHL-User-Manual';
const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');
const problems = [];

// ---- 1. Read the order and the chapters, and give out the numbers
const parts = [];
for (const line of read('contents.txt').split('\n').map((l) => l.trim())) {
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('=')) parts.push({ title: line.slice(1).trim(), chapters: [] });
    else parts.at(-1).chapters.push({ file: line });
}
const chapters = parts.flatMap((p) => p.chapters);
const inOrder = chapters.map((c) => c.file);
for (const f of fs.readdirSync(path.join(ROOT, 'content')).filter((f) => f.endsWith('.md'))) {
    if (!inOrder.includes(f.slice(0, -3))) problems.push(`content/${f} is not in contents.txt`);
}
const targets = new Map(); // id -> { no, title }
const index = new Map(); // word -> [id]
chapters.forEach((c, i) => {
    c.no = `${i + 1}`;
    c.lines = read(`content/${c.file}.md`).split('\n');
    c.sections = [];
    for (const line of c.lines) {
        const head = line.match(/^(##?) (.+?) \{#([\w-]+)\}$/);
        if (/^##? /.test(line) && !head) problems.push(`${c.file}: heading without an {#id}: ${line}`);
        if (head) {
            const [, level, title, id] = head;
            if (targets.has(id)) problems.push(`${c.file}: the id ${id} is used twice`);
            if (level === '#') Object.assign(c, { title, id });
            else c.sections.push({ title, id, no: `${c.no}.${c.sections.length + 1}` });
            targets.set(id, level === '#' ? { no: c.no, title } : c.sections.at(-1));
        } else if (line.startsWith('@index ')) {
            const id = c.sections.at(-1)?.id ?? c.id;
            for (const word of line.slice(7).split(';').map((w) => w.trim())) index.set(word, [...(index.get(word) ?? []), id]);
        }
    }
});

// ---- 2. Turn the simple text into a page
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// "Number **1**: type" becomes a red circle like the one in the picture, followed by "Type".
const dots = (s) => s.replace(/\*\*(\d+)\*\*/g, '<b class="dot">$1</b>');
const redNumbers = (s) =>
    s
        .replace(/^Numbers? ((?:\*\*\d+\*\*(?:, | and )?)+): (\*{0,2})(\w)/, (_, n, bold, first) => `${dots(n.replace(/, | and /g, ' '))} ${bold}${first.toUpperCase()}`)
        .replace(/\b([Nn]umbers?|Box|Boxes|point) (?=\*\*\d)((?:\*\*\d+\*\*(?:, | and )?)+)/g, (_, word, n) => `${word} ${dots(n)}`)
        .replace(/^\*\*\d+\*\*$/, dots)
        .replace(/\(\*\*\d+\*\*\)/g, dots);
const inline = (text, from) =>
    redNumbers(esc(text))
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/(^|[\s(|])\*(\S[^*]*)\*/g, '$1<em>$2</em>')
        .replace(/\[([^\]]+)\]\(#([\w-]+)\)/g, (_, words, id) => {
            if (!targets.has(id)) problems.push(`${from}: the link #${id} goes nowhere`);
            return `<a href="#${id}">${words}<span class="ref"> (${targets.get(id)?.no})</span></a>`;
        });
const LABEL = { admin: 'ADMIN', web: 'WEBSITE' };
const BOX = { tip: 'Good to know', careful: 'Be careful', check: 'Check' };
const usedPictures = new Set();

const figure = ([, kind, name, caption], from) => {
    usedPictures.add(`${name}.webp`);
    const file = path.join(ROOT, 'images', `${name}.webp`);
    if (!fs.existsSync(file)) { problems.push(`${from}: the picture ${name}.webp is missing`); return ''; }
    const [type, phone] = kind.split('-');
    if (!LABEL[type]) problems.push(`${from}: unknown picture kind ${kind}`);
    const [w, h] = size(file);
    return `<figure class="${type}${phone ? ' phone' : ''}"><figcaption><b>${LABEL[type]}</b> ${inline(caption, from)}</figcaption><img src="images/${name}.webp" width="${w}" height="${h}" loading="lazy" alt="${esc(caption).replace(/"/g, '&quot;')}"></figure>`;
};

// Width and height from the first bytes of a WebP file.
function size(file) {
    const b = fs.readFileSync(file).subarray(0, 32);
    const kind = b.toString('latin1', 12, 16);
    if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
    if (kind === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
    return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

function body(c) {
    const out = [];
    const L = c.lines;
    for (let i = 0; i < L.length; ) {
        const line = L[i].trimEnd();
        const head = line.match(/^(##?) (.+?) \{#([\w-]+)\}$/);
        const pic = line.match(/^!\[([\w-]+)\]\(([\w-]+)\)\s*(.*)$/);
        const box = line.match(/^> (\w+): (.*)$/);
        if (!line || line.startsWith('@index ')) i++;
        else if (head) { if (head[1] === '##') out.push(`<h3 id="${head[3]}"><span>${targets.get(head[3]).no}</span> ${inline(head[2], c.file)}</h3>`); i++; }
        else if (pic) {
            const group = [];
            while ((L[i] ?? '').startsWith('![')) group.push(figure(L[i++].match(/^!\[([\w-]+)\]\(([\w-]+)\)\s*(.*)$/), c.file));
            out.push(group.length > 1 && group.every((g) => g.includes(' phone"')) ? `<div class="pair">${group.join('')}</div>` : group.join(''));
        } else if (box) {
            if (!BOX[box[1]]) problems.push(`${c.file}: unknown box ${box[1]}`);
            out.push(`<aside class="${box[1]}"><b>${BOX[box[1]]}</b><p>${inline(box[2], c.file)}</p></aside>`); i++;
        } else if (line.startsWith('|')) {
            const rows = [];
            while ((L[i] ?? '').startsWith('|')) rows.push(L[i++].trim().slice(1, -1).split('|').map((x) => inline(x.trim(), c.file)));
            const [top, , ...rest] = rows;
            const narrow = /^(Number|Button)$/.test(top[0]) ? ' class="numbers"' : '';
            out.push(`<table${narrow}><thead><tr>${top.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rest.map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
        } else if (/^\d+\. /.test(line)) {
            const start = parseInt(line);
            const items = [];
            while (/^\d+\. /.test(L[i] ?? '')) items.push(`<li>${inline(L[i++].replace(/^\d+\. /, '').trim(), c.file)}</li>`);
            out.push(`<ol start="${start}" style="counter-reset:step ${start - 1}">${items.join('')}</ol>`);
        } else if (line.startsWith('- ')) {
            const items = [];
            while ((L[i] ?? '').startsWith('- ')) items.push(`<li>${inline(L[i++].slice(2), c.file)}</li>`);
            out.push(`<ul>${items.join('')}</ul>`);
        } else { out.push(`<p>${inline(line, c.file)}</p>`); i++; }
    }
    return out.join('\n');
}

const written = chapters.map((c) => `<section class="chapter"><h2 id="${c.id}"><span>${c.no}</span> ${inline(c.title, c.file)}</h2>${body(c)}<p class="back"><a href="#contents">Back to the contents</a></p></section>`);
for (const f of fs.readdirSync(path.join(ROOT, 'images'))) if (!usedPictures.has(f)) problems.push(`images/${f} is not used in any chapter`);
if (problems.length) { console.error(`NOT BUILT. ${problems.length} to fix:\n- ${problems.join('\n- ')}`); process.exit(1); }

// ---- 3. Contents, A to Z index, and the whole page
const updated = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const page = (pages, markers = false) => {
    const at = (id) => (pages ? `<i>${pages.get(id) ?? ''}</i>` : '');
    const row = (x) => `<a href="#${x.id}"><span>${x.no}</span><em>${esc(x.title)}</em>${at(x.id)}</a>`;
    const contents = parts.map((p, n) => `<div class="part"><h3>Part ${n + 1}: ${esc(p.title)}</h3>${p.chapters.map((c) => `<div class="entry"><b>${row(c)}</b>${c.sections.map(row).join('')}</div>`).join('')}</div>`).join('');
    const words = [...index].sort((a, b) => a[0].localeCompare(b[0], 'en', { sensitivity: 'base' }));
    const letters = Map.groupBy(words, ([w]) => w[0].toUpperCase().replace(/\d/, '0–9'));
    const az = [...letters].map(([letter, list]) => `<div class="letter"><h3 id="az-${letter}">${letter}</h3>${list.map(([w, ids]) => `<p>${esc(w)} ${ids.map((id) => `<a href="#${id}">${targets.get(id).no}${pages ? ` <i>p. ${pages.get(id)}</i>` : ''}</a>`).join(', ')}</p>`).join('')}</div>`).join('');
    let main = parts.map((p, n) => p.chapters.map((c, k) => (k ? written[chapters.indexOf(c)] : written[chapters.indexOf(c)].replace('<section class="chapter">', `<section class="chapter"><p class="part-name">Part ${n + 1}: ${esc(p.title)}</p>`))).join('\n')).join('\n');
    if (markers) main = main.replace(/<h([23]) id="([\w-]+)">/g, (m, _, id) => `${m}<small class="marker">@@${id}@@</small>`);
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Daffodil Homes website: user manual</title><style>${read('tools/manual.css')}</style></head><body>
<header class="cover"><p>Daffodil Homes Ltd.</p><h1>How to run your website</h1><p class="lead">A step-by-step guide with pictures. No computer training needed.</p>
<nav><a href="#where">I want to change something</a><a href="#problems">Something is wrong</a><a href="#contents">Show me everything</a></nav><p class="date">Updated ${updated}</p></header>
<nav class="contents"><h2 id="contents">Contents</h2><p>Click a line to go there. Looking for one word? Use the <a href="#az">A to Z index</a> at the end.</p>${contents}<a class="az-link" href="#az"><span></span><em>A to Z index</em>${at('az')}</a></nav>
<main>${main}</main>
<section class="az"><h2 id="az">${markers ? '<small class="marker">@@az@@</small>' : ''}A to Z index</h2><p>Find a word, then click the number beside it.</p><p class="jump">${[...letters.keys()].map((l) => `<a href="#az-${l}">${l}</a>`).join(' ')}</p><div class="letters">${az}</div></section>
<a class="top" href="#contents">Contents</a></body></html>`;
};
fs.writeFileSync(path.join(ROOT, `${NAME}.html`), page());
console.log(`${NAME}.html: ${parts.length} parts, ${chapters.length} chapters, ${targets.size - chapters.length} sections, ${usedPictures.size} pictures, ${index.size} index words`);
if (process.argv.includes('--html')) process.exit(0);

// ---- 4. The PDF. It is printed twice: first to learn the page numbers, then with them in the contents and the index
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'manual-'));
const temp = path.join(ROOT, `.${NAME}.tmp.html`);
const chrome = spawn(process.env.CHROME ?? 'google-chrome', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--allow-file-access-from-files'], { stdio: ['ignore', 'ignore', 'pipe'] });
try {
    const url = await new Promise((done) => { let log = ''; chrome.stderr.on('data', (d) => { const m = (log += d).match(/ws:\/\/\S+/); if (m) done(m[0]); }); });
    const ws = new WebSocket(url);
    await new Promise((done) => (ws.onopen = done));
    let id = 0;
    const waiting = new Map();
    const loaded = [];
    ws.onmessage = ({ data }) => {
        const m = JSON.parse(data);
        if (m.id) { const { ok, no } = waiting.get(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); }
        else if (m.method === 'Page.loadEventFired') loaded.shift()?.();
    };
    ws.onclose = () => { for (const { no } of waiting.values()) no(new Error('Chrome closed the connection')); };
    const send = (method, params = {}, sessionId) => new Promise((ok, no) => { waiting.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params, sessionId })); });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    await send('Page.enable', {}, sessionId);
    const print = async (html, file) => {
        fs.writeFileSync(temp, html.replaceAll(' loading="lazy"', ''));
        const ready = new Promise((done) => loaded.push(done));
        await send('Page.navigate', { url: `file://${temp}` }, sessionId);
        await ready;
        const { stream } = await send('Page.printToPDF', {
            transferMode: 'ReturnAsStream',
            preferCSSPageSize: true, printBackground: true, generateDocumentOutline: true, generateTaggedPDF: true, displayHeaderFooter: true, headerTemplate: '<span></span>',
            footerTemplate: '<div style="width:100%;font:8pt Lato,Arial,sans-serif;color:#666;padding:0 16mm;display:flex;justify-content:space-between"><span>Daffodil Homes website: user manual</span><span class="pageNumber"></span></div>',
        }, sessionId);
        fs.writeFileSync(file, '');
        for (let end = false; !end; ) {
            const piece = await send('IO.read', { handle: stream, size: 1 << 20 }, sessionId);
            fs.appendFileSync(file, Buffer.from(piece.data, 'base64'));
            end = piece.eof;
        }
    };
    const draft = path.join(profile, 'draft.pdf');
    const blank = new Map([...targets.keys(), 'az'].map((k) => [k, '000']));
    // The pictures keep their size but not their content, which makes this first print quick.
    await print(page(blank, true).replace(/src="images[^"]+" width="(\d+)" height="(\d+)"/g, `src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='$1' height='$2'/%3E" width="$1" height="$2"`), draft);
    const pages = new Map();
    execFileSync('pdftotext', ['-raw', draft, '-'], { maxBuffer: 1e8 }).toString().split('\f').forEach((text, n) => { for (const [, key] of text.replace(/\s/g, '').matchAll(/@@([\w-]+?)@@/g)) pages.set(key, n + 1); });
    const lost = [...blank.keys()].filter((k) => !pages.has(k));
    if (lost.length) throw new Error(`No page number found for: ${lost.join(', ')}`);
    // Chrome stores WebP pictures very heavily in a PDF, so the PDF uses lighter JPEG copies.
    execFileSync('python3', ['-c', `
import sys, pathlib
from PIL import Image
for f in pathlib.Path(sys.argv[1]).glob('*.webp'):
    im = Image.open(f).convert('RGB')
    im.thumbnail((1500, 4000), Image.LANCZOS)
    im.save(pathlib.Path(sys.argv[2], f.stem + '.jpg'), quality=80, optimize=True)
`, path.join(ROOT, 'images'), profile]);
    await print(page(pages).replace(/src="images\/([^"]+)\.webp"/g, `src="file://${profile}/$1.jpg"`), path.join(ROOT, `${NAME}.pdf`));
    console.log(`${NAME}.pdf: ${(fs.statSync(path.join(ROOT, `${NAME}.pdf`)).size / 1e6).toFixed(1)} MB`);
} finally {
    await new Promise((done) => { chrome.once('exit', done); chrome.kill(); });
    fs.rmSync(temp, { force: true });
    // Chrome's helpers may still be writing for a moment; a leftover temp folder is harmless.
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }); } catch { /* the system clears it */ }
}
