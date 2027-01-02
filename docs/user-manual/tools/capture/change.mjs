// Changes, then deletes, the project made by projects.mjs.
import { open, sleep } from '../browser.mjs';

const p = await open('change');
const slug = '/lake-view-residence';
await p.go('/admin/projects?search=Lake+View'); const edit = await p.js(() => new URL(window.__find('[aria-label="Edit"]').href).pathname);
await p.go('/admin/projects'); await p.type('input[placeholder^=Search]', 'Lake View'); await p.js(() => window.__find('input[placeholder^=Search]').form.requestSubmit()); await p.idle(400);
await p.shot('find', [['input[placeholder^=Search]', 1, { at: 't', len: 10 }], ['[aria-label="Edit"]', 2, { at: 'b' }]], { crop: ['main h1', 'text=New project', 'tbody tr'] });
await p.click('[aria-label="Edit"]'); await p.pick('#project_images', 'lake-view-gym.webp'); await p.show('#project_images');
await p.shot('add-photo', [['#project_images', 1, { at: 'tl' }], ['li [aria-label="Delete"]@@1', 2, { at: 'r' }]], { crop: ['text=Current thumbnail', '#thumbnail', '#project_images', 'text=Floor plans'], pad: 30 });
await p.save('text=Save changes'); await p.show('li [aria-label="Delete"]@@2'); await p.click('li [aria-label="Delete"]@@2'); await sleep(300); await p.shot('delete-photo', [['text=Delete', 1, { at: 'b' }]], { crop: '[role=dialog]', pad: 80 }); await p.save('text=Delete');
await p.choose('#project_type_id', 'Handover Project'); await p.top(); await p.shot('status', [['#project_type_id', 1, { at: 'b' }], ['text=Save changes', 2, { at: 'b' }]], { crop: ['main h1', '#project_type_id', '#location_id', 'text=Save changes', '#address'], pad: 30 });
await p.save('text=Save changes'); await p.go('/handover'); await p.show('~Lake View Residence'); await p.shot('web-handover', [['li:has(a[href="/lake-view-residence"])', 1, { at: 'r', pad: 2 }]]);
await p.go(edit); await p.show('text=Delete project'); await p.click('text=Delete project'); await sleep(300); await p.shot('delete', [['text=Cancel', 1, { at: 'b' }], ['text=Delete', 2, { at: 'b' }]], { crop: '[role=dialog]', pad: 90 }); await p.save('text=Delete');
await p.close();
