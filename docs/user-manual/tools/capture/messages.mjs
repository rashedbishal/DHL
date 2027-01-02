import { open, sleep } from '../browser.mjs';

const p = await open('messages');
await p.go('/contact'); await p.click('text=Send enquiry'); await sleep(400); const errors = await p.js(() => [...document.querySelectorAll('[id$=-error]')].length); if (errors < 4) throw new Error(`The empty enquiry form showed ${errors} errors`); await p.go('/contact');
await p.fill({ 'label=Full name': 'Sample Visitor', 'label=Email': 'visitor@example.com', 'label=Phone': '01700000000', 'label=How can we help?': 'I want to visit Rose Garden this Friday. Please call me.' }); await p.show('label=Phone');
await p.shot('web-form', [['text=Send enquiry', 1, { at: 'l' }]]); await p.click('text=Send enquiry'); await sleep(600); await p.shot('web-sent', []);
await p.go('/admin/enquiries'); await p.shot('list', [['text=Enquiries@@0', 1, { at: 'r' }], ['tbody tr', 2, { at: 'b' }], ['tbody [aria-label="Open"]', 3, { at: 't', len: 8 }]]);
await p.click('tbody [aria-label="Open"]'); await p.shot('one', [['~Message', 1, { at: 'l', len: 8 }]].slice(0, 0));
await p.go('/admin/enquiries'); const day = await p.js(() => new Date().toLocaleDateString('en-CA')); await p.choose('input[type=date]@@0', day); await p.choose('input[type=date]@@1', day);
await p.shot('excel', [['input[type=date]@@0', 1, { at: 'b' }], ['input[type=date]@@1', 2, { at: 'b' }], ['text=Download Excel', 3, { at: 'r' }]], { crop: ['main h1', 'text=Download Excel', 'input[type=date]@@0'], pad: 60 });
const got = await p.js(async () => { const r = await fetch([...document.links].find((l) => l.href.includes('export')).href); return [r.status, (await r.arrayBuffer()).byteLength]; }); if (got[0] !== 200 || got[1] < 3000) throw new Error('Excel download: ' + got);
await p.close();
