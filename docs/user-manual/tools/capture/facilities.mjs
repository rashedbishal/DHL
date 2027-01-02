import { open, sleep } from '../browser.mjs';

const p = await open('facilities');
await p.go('/admin/facilities'); await p.shot('list', [['text=Facilities@@0', 1, { at: 'r' }], ['text=New facility', 2, { at: 'l' }]]);
await p.click('text=New facility'); await p.type('#field-name', 'Prayer Room');
await p.shot('form', [['#field-name', 3], ['text=Create facility', 4, { at: 'b' }]], { crop: ['main h1', '#field-name', 'text=Create facility'], pad: 50 }); await p.save('text=Create facility');
await p.go('/admin/projects/28/edit'); await p.show('~Prayer Room'); await p.shot('in-project', [['~Prayer Room', 1, { at: 'l', len: 4, pad: 8 }]], { crop: ['[id^=facility-]@@0', '~Prayer Room', '[id^=facility-]@@2'], pad: 110 });
await p.go('/admin/tags'); await p.shot('tags', [['text=New tag', 1, { at: 'l' }]], { crop: ['main h1', 'text=New tag', 'tbody tr:nth-child(3)'] });
await p.click('text=New tag'); await p.fill({ '#field-name': 'Lake Side', '#field-description': 'Homes close to a lake' }); await p.save('text=Create tag');
await p.close();
