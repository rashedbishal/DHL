import { open, sleep } from '../browser.mjs';

const p = await open('pictures', { login: false });
await p.go('https://squoosh.app'); await sleep(1200);
await p.shot('open', [['~Drop OR', 1, { at: 'r', len: 90, pad: 40 }]], { crop: ['img', '~Drop OR'], pad: 170 });
await p.pick('input[type=file]', 'big-photo.jpg'); await sleep(3500);
await p.choose('select@@1', 'WebP'); await sleep(2500);
await p.shot('webp', [['select@@1', 1, { at: 'l' }]], { crop: ['text=Edit@@0', 'select@@1', '~Quality'], pad: 110 });
await p.js(() => document.querySelector('input[name="resize.enable"]').click()); await sleep(1500);
await p.js(() => { const keep = document.querySelector('input[name="maintainAspect"]'); if (keep.checked) keep.click(); });
await p.js(() => { for (const [n, v] of [['width', '1920'], ['height', '1080']]) { const e = document.querySelector(`input[name="${n}"]`); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } }); await sleep(3500);
await p.choose('select[name="fitMethod"]', 'Contain'); await sleep(2500);
await p.shot('resize', [['input[name="resize.enable"]', 1, { at: 'l', pad: 9 }], ['input[name="maintainAspect"]', 2, { at: 'l', pad: 9 }], ['input[name="width"]', 3, { at: 'r' }], ['input[name="height"]', 4, { at: 'r' }], ['select[name="fitMethod"]', 5, { at: 'r' }]], { crop: ['text=Edit@@0', 'input[name="height"]', 'text=Compress@@1'], pad: 120 });
await p.shot('save', [['~kB@@1', 1, { at: 't' }], ['a[title=Download]@@1', 2, { at: 't', pad: -10 }]], { crop: ['select@@1', '~kB@@1', 'a[title=Download]@@1'], pad: 190 });
await p.close();
