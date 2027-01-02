import { open, sleep } from '../browser.mjs';

const p = await open('confirm');
await p.go('/admin/data-gaps');
await p.shot('list', [['tbody tr', 1, { at: 'b', len: 16 }], ['select', 2, { at: 'b', len: 14 }], ['text=New item', 3, { at: 'l' }]]);
await p.type('input[placeholder^=Search]', 'Dilara'); await p.js(() => window.__find('input[placeholder^=Search]').form.requestSubmit()); await p.idle(400);
await p.click('[aria-label="Edit"]'); await p.type('#field-answer', 'House 12, Road 4, Section 11, Mirpur, Dhaka (sample answer)'); await p.click('#field-confirmed');
await p.show('#field-confirmed'); await p.shot('answer', [['#field-answer', 1, { at: 't', len: 14 }], ['#field-confirmed', 2, { at: 'l', len: 4 }], ['text=Save changes', 3, { at: 'b' }]], { crop: ['#field-answer', '#field-confirmed', 'text=Save changes', '#field-needed'], pad: 40 });
await p.save('text=Save changes');
await p.go('/admin/projects/28/edit'); await p.show('~To confirm ('); await p.shot('project', [['~To confirm (', 1, { at: 'l' }]], { crop: ['~To confirm (', 'text=Save changes', 'text=Delete project'], pad: 120 });
await p.close();
