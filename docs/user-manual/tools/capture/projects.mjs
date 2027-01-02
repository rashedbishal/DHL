// A new project from start to finish. plans.mjs and change.mjs carry on with the same project.
import { open, sleep } from '../browser.mjs';

const p = await open('projects');
const slug = '/lake-view-residence';
await p.go('/admin');
await p.shot('menu', [['text=Projects@@0', 1, { at: 'r' }]], { crop: ['[data-sidebar=header]', 'text=Tags'], pad: 90 });
await p.go('/admin/projects');
await p.shot('new-button', [['text=New project', 2, { at: 'l' }]], { crop: ['main h1', 'text=New project', 'tbody tr'] });
await p.click('text=New project');
await p.fill({ '#name': 'Lake View Residence', '#project_id': 'DHL-100' });
await p.choose('#project_type_id', 'Ongoing Project'); await p.choose('#location_id', 'Dhaka'); await p.top();
await p.shot('basic-1', [['#name', 1], ['#project_id', 2], ['#project_type_id', 3], ['#location_id', 4]], { crop: ['text=Basic information', '#name', '#location_id'], pad: 40 });
await p.fill({ '#address': 'Plot 12, Road 5, Sample Housing, Mirpur, Dhaka', '#price': '8500000', '#size': '5 Katha', '#floors': '9', '#construction_start_date': 'Jan 2027', '#handover_date': 'Dec 2029' });
await p.click('#isFeatured'); await p.top();
await p.shot('basic-2', [['#address', 5], ['#price', 6], ['#size', 7], ['#floors', 8], ['#construction_start_date', 9], ['#handover_date', 10], ['#isFeatured', 11, { at: 'tl', pad: 6 }]], { crop: ['#address', '#isFeatured', '#handover_date'], pad: 50 });
await p.fill({ '#description': 'Lake View Residence has two apartments on each floor, with ground-floor parking and a rooftop garden.', '#surroundings': 'School: 5 minutes walk\nMarket: 3 minutes walk\nMetro station: 10 minutes', '#google_map_url': 'https://maps.app.goo.gl/sample' });
await p.show('#surroundings');
await p.shot('description', [['#description', 1], ['#surroundings', 2], ['#google_map_url', 3], ['#youtube_video_id', 4]], { crop: ['text=Description and location', '#youtube_video_id', '#description'], pad: 40 });
await p.fill({ '#apartment_size': '1,250 and 1,180 sft', '#bedroom': '3', '#bathroom': '2', '#balcony': '1', '#kitchen': '1', '#living_dining': '1', '#parking': '10 cars' });
await p.choose('#apartment_direction', 'South'); await p.show('#balcony');
await p.shot('unit', [['#apartment_size', 1], ['#apartment_direction', 2]], { crop: ['text=Unit details', '#apartment_size', '#apartment_direction', '#garage_size'], pad: 40 });
for (const i of [0, 1, 2]) await p.click(`[id^=facility-]@@${i}`);
await p.click('[id^=tag-]@@0'); await p.show('text=Tags@@1').catch(() => {});
await p.shot('facilities', [['[id^=facility-]@@0', 1, { at: 'l', len: 4 }], ['[id^=tag-]@@0', 2, { at: 'l', len: 4 }]], { crop: ['[id^=facility-]@@0', '[id^=tag-]@@0', '[id^=facility-]@@2', '[id^=tag-]@@2'], pad: 70 });
await p.pick('#thumbnail', 'lake-view-card.webp'); await p.pick('#project_images', ['lake-view-front.webp', 'lake-view-living-room.webp']); await p.show('#project_images');
await p.shot('photos', [['#thumbnail', 1], ['#project_images', 2]], { crop: ['text=Photos', '#thumbnail', 'text=Floor plans'], pad: 30 });
await p.top(); await p.shot('create', [['text=Create project', 1, { at: 'b' }]], { crop: ['main h1', 'text=Create project', '#location_id', 'text=Back to projects'] });
await p.save('text=Create project'); await p.top();
await p.shot('created', [['[data-sonner-toast]', 1, { at: 't' }], ['text=View on website', 2, { at: 'b' }]]);

// The website
await p.go(slug); await p.shot('web-top', [['h1', 1, { at: 'r' }], ['~Plot 12, Road 5', 2, { at: 'r' }]]);
await p.show('text=At a glance'); await p.shot('web-details', [['text=At a glance', 1, { at: 'l', len: 6 }], ['text=Unit details', 2, { at: 'l', len: 6 }], ['text=Enquire about this project', 3, { at: 't', len: 14 }]]);
await p.show('text=Surroundings'); await p.shot('web-more', [['text=Facilities', 1, { at: 'r' }], ['text=Surroundings', 2, { at: 'r' }]]);
await p.show('text=Gallery@@1').catch(() => {}); await p.show('section:has(h2) img, h2'); await p.js(() => [...document.querySelectorAll('h2')].find((h) => h.textContent === 'Gallery')?.scrollIntoView({ block: 'start' })); await p.js(() => scrollBy(0, -110)); await sleep(400);
await p.shot('web-gallery', []);
await p.go('/ongoing'); await p.show('~Lake View Residence'); await sleep(300); await p.shot('web-list', [['li:has(a[href="/lake-view-residence"])', 1, { at: 'r', pad: 2 }]]);
await p.go('/'); await p.show('.practice-projects'); await sleep(400); await p.shot('web-home', [['.practice-projects .swiper-slide:has(a[href="/lake-view-residence"])', 1, { at: 'tr', pad: -2 }]]);
await p.close();
