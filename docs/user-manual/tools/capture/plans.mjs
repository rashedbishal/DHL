// The floor plans of the project made by projects.mjs.
import { open, sleep } from '../browser.mjs';

const p = await open('plans');
const slug = '/lake-view-residence';
await p.go('/admin/projects?search=Lake+View'); const edit = await p.js(() => new URL(window.__find('[aria-label="Edit"]').href).pathname);
await p.go(edit); await p.show('text=Add floor plan');
await p.shot('add-button', [['text=Add floor plan', 1, { at: 'r' }]], { crop: ['text=Floor plans', 'text=Add floor plan', '#project_images'], pad: 40 });
const board = 'form svg[viewBox^="0 0 2400"]';
const at = async (x, y) => { const r = await p.rect(board); return [r.x + r.w * x, r.y + r.h * y]; };
const box = (flip, [a, b, c, d], ox = 150, w = 2100, oy = 110, h = 1640) => { if (flip) [a, c] = [1 - c, 1 - a]; return [(ox + a * w) / 2400, (oy + b * h) / 1920, (ox + c * w) / 2400, (oy + d * h) / 1920]; };
async function draw([x0, y0, x1, y1], picture) {
  const [ax, ay] = await at(x0, y0), [bx, by] = await at(x1, y1);
  await p.mouse('mousePressed', ax, ay); await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: (ax + bx) / 2, y: (ay + by) / 2, button: 'left', buttons: 1 }); await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: bx, y: by, button: 'left', buttons: 1 }); await sleep(120);
  if (picture) await picture(); await p.mouse('mouseReleased', bx, by); await sleep(120);
}
const rooms = [['Bed 1', "12' x 14'", [0, 0, .36, .4]], ['Bed 2', "14' x 14'", [.54, 0, 1, .4]], ['Living and dining', "20' x 15'", [0, .4, .62, .82]], ['Kitchen', "10' x 8'", [.62, .4, 1, .64]], ['Bed 3', "11' x 12'", [.62, .64, 1, 1]], ['Veranda', "16' x 5'", [0, .82, .62, 1]]];
async function newPlan(values, picture) { await p.go(edit); await p.click('text=Add floor plan'); await p.fill(values); await p.pick('#image', picture); }

await newPlan({ '#title': 'Type A', '#unit_type': 'A', '#floor_range': '1st to 9th floor', '#size': '1,250 sft', '#bedroom': '3', '#bathroom': '2', '#sort_order': '2' }, 'plan-type-a.webp'); await p.top();
await p.shot('details', [['#title', 1], ['#unit_type', 2], ['#floor_range', 3], ['#size', 4], ['#bedroom', 5], ['#bathroom', 6], ['#sort_order', 7]], { crop: ['text=Plan details', '#title', '#sort_order', '#bathroom'], pad: 45 });
await p.show('#pdf'); await p.shot('files', [['#image', 8, { at: 'tl' }], ['#pdf', 9, { at: 'tl' }], ['text=Add floor plan', 10, { at: 'r' }]], { crop: ['text=Files', '#image', '#pdf', 'text=Add floor plan'], pad: 45 });
await p.save('text=Add floor plan'); const planA = await p.js(() => location.pathname);
await p.show(board); await p.shot('ready', [['text=Draw rectangle', 1, { at: 't' }], ['text=Draw shape', 2, { at: 't' }], [board, 3, { at: 'bl', pad: -3 }]], { crop: ['text=Draw rectangle', board, '~None yet'], pad: 30 });
await p.click('text=Draw rectangle');
await draw(box(false, rooms[0][2]), async () => { await p.shot('drag', [], { crop: ['text=Draw rectangle', board], pad: 30 }); });
await p.fill({ '[aria-label="Name of area 1"]': 'Bed 1' }); await p.fill({ '[aria-label="Size of Bed 1"]': "12' x 14'" }); await p.show(board);
await p.shot('name', [['[aria-label="Name of area 1"]', 1, { at: 'b', len: 20 }], ['[aria-label="Size of Bed 1"]', 2, { at: 'b', len: 20 }], ['[aria-label="Remove Bed 1"]', 3, { at: 't', len: 14 }]], { crop: ['text=Draw rectangle', board, '[aria-label="Remove Bed 1"]'], pad: 30 });
async function nameRooms(list, flip, from) { let n = from; for (const [name, size, b] of list) { await p.show(board); await p.click('text=Draw rectangle', false); await draw(box(flip, b)); n++; await p.fill({ [`[aria-label="Name of area ${n}"]`]: name }); await p.fill({ [`[aria-label="Size of ${name}"]`]: size }); } }
await nameRooms(rooms.slice(1, 5), false, 1); await p.show(board);
await p.click('text=Draw shape', false); const v = box(false, rooms[5][2]);
for (const [x, y] of [[v[0], v[1]], [v[2], v[1]], [v[2], v[3]], [v[0], v[3]]]) { const [a, b] = await at(x, y); await p.mouse('mousePressed', a, b); await p.mouse('mouseReleased', a, b); }
await p.shot('shape', [['text=Draw shape', 1, { at: 't' }], ['text=Finish shape', 3, { at: 't' }], [`${board} circle@@1`, 2, { at: 'r', pad: 3 }]], { crop: ['text=Draw rectangle', board, 'text=Finish shape'], pad: 30 });
await p.click('text=Finish shape', false); await p.fill({ '[aria-label="Name of area 6"]': 'Veranda' }); await p.fill({ '[aria-label="Size of Veranda"]': "16' x 5'" }); await p.show(board);
await p.click(`${board} polygon@@0`, false); await p.shot('corner', [[`${board} circle@@2`, 1, { at: 'r', pad: 3 }]], { crop: ['text=Draw rectangle', board], pad: 30 });
await p.show('text=Save changes'); await p.save('text=Save changes');
await p.shot('saved', [['text=Save changes', 1, { at: 't' }], ['text=View on website', 2, { at: 't' }], ['[data-sonner-toast]', 3, { at: 't', len: 14 }]], { crop: ['text=Save changes', 'text=Delete plan', '[data-sonner-toast]'], pad: 60 });

await p.go(slug); const planTop = async () => { await p.js(() => [...document.querySelectorAll('h2')].find((h) => h.textContent === 'Floor plans').scrollIntoView({ block: 'start' })); await p.js(() => scrollBy(0, -100)); await sleep(500); };
await planTop(); await p.hover('[aria-label^="Living and dining"]'); await p.shot('web-room', [['[aria-label^="Living and dining"]', 1, { at: 'tl', pad: 0 }], ['button:has(~x), [aria-label="Zoom in"]', 2, { at: 't' }]].slice(0, 1).concat([['[aria-label="Zoom in"]', 2, { at: 't' }], ['[aria-label="View full screen"]', 3, { at: 't' }]]));

await newPlan({ '#title': 'Type B', '#unit_type': 'B', '#floor_range': '1st to 9th floor', '#size': '1,180 sft', '#bedroom': '3', '#bathroom': '2', '#sort_order': '3' }, 'plan-type-b.webp'); await p.save('text=Add floor plan');
await nameRooms(rooms, true, 0); await p.save('text=Save changes');
await newPlan({ '#title': 'Full floor', '#floor_range': '1st to 9th floor', '#sort_order': '1' }, 'plan-full-floor.webp'); await p.save('text=Add floor plan');
await p.show(board); await p.click('text=Draw rectangle', false); await draw([90 / 2400, 110 / 1920, 1030 / 2400, 1670 / 1920]); await p.fill({ '[aria-label="Name of area 1"]': 'Type A' }); await p.fill({ '[aria-label="Size of Type A"]': '1,250 sft' }); await p.choose('[aria-label="Plan opened by Type A"]', 'Opens Type A');
await p.show(board); await p.shot('link', [[board + ' polygon', 1, { at: 'tl', pad: 0 }], ['[aria-label="Name of area 1"]', 2, { at: 't', len: 14 }], ['[aria-label="Plan opened by Type A"]', 3, { at: 'b', len: 20 }]], { crop: ['text=Draw rectangle', board, '[aria-label="Remove Type A"]'], pad: 30 });
await p.click('text=Draw rectangle', false); await draw([1370 / 2400, 110 / 1920, 2310 / 2400, 1670 / 1920]); await p.fill({ '[aria-label="Name of area 2"]': 'Type B' }); await p.fill({ '[aria-label="Size of Type B"]': '1,180 sft' }); await p.choose('[aria-label="Plan opened by Type B"]', 'Opens Type B');
await p.save('text=Save changes');
await p.go(slug); await planTop(); await p.hover('[aria-label^="Type A"]'); await p.shot('web-floor', [['[aria-label="Choose a floor plan"]', 1, { at: 'r' }], ['[aria-label^="Type A"]', 2, { at: 'tl', pad: 0 }]]);
await p.click('[aria-label^="Type A"]'); await sleep(400); await p.hover('[aria-label^="Bed 1"]'); await p.shot('web-opened', [['text=Type A', 1, { at: 't', len: 14 }], ['[aria-label^="Bed 1"]', 2, { at: 'tl', pad: 0 }]]);
await p.size(390, 800, true); await p.go(slug); await planTop(); await p.shot('web-phone', []); await p.size(1280, 800, false);
await p.go(edit); await p.show('text=Add floor plan'); await p.shot('list', [['a[href*="/plans/"]@@0', 1, { at: 'tl' }], ['a[href*="/plans/"]@@1', 2, { at: 'tl' }], ['a[href*="/plans/"]@@2', 3, { at: 'tl' }]], { crop: ['text=Floor plans', 'text=Add floor plan', 'a[href*="/plans/"]@@1'], pad: 40 });
await p.go(planA); await p.show('text=Delete plan'); await p.click('text=Delete plan'); await sleep(300); await p.shot('delete', [['text=Delete', 1, { at: 'b' }]], { crop: '[role=dialog]', pad: 80 }); await p.click('text=Cancel');
await p.close();
