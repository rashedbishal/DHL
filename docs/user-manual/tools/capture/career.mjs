import { open, sleep } from '../browser.mjs';

const p = await open('career');
await p.go('/admin/career-settings'); await p.fill({ '#field-default_email': 'jobs@example.com' }); await p.pick('#field-hero_image', 'career-banner.webp'); await p.top();
await p.shot('page', [['#field-heading', 1], ['#field-subtitle', 2], ['#field-no_openings_message', 3], ['#field-default_email', 4], ['#field-hero_image', 5]]); await p.save('text=Save changes');
await p.go('/admin/jobs/create'); const day = await p.js(() => new Date(Date.now() + 30 * 864e5).toLocaleDateString('en-CA'));
await p.fill({ '#field-title': 'Site Engineer', '#field-department': 'Construction', '#field-location': 'Mirpur, Dhaka', '#field-vacancies': '2', '#field-experience': '2 years', '#field-salary': 'Negotiable', '#field-notification_email': 'jobs@example.com' }); await p.choose('#field-job_type', await p.js(() => document.querySelector('#field-job_type').options[1].textContent)); await p.choose('#field-deadline', day); await p.top();
await p.shot('job-form', [['#field-title', 1], ['#field-job_type', 2], ['#field-vacancies', 3], ['#field-deadline', 4], ['#field-notification_email', 5], ['#field-is_active', 6, { at: 'l', len: 4 }]]);
await p.show('#field-description'); await p.type('#field-description', 'Look after daily work at our building sites.'); await p.shot('job-text', [['#field-description', 7]]); await p.save('text=Create job post');
await p.go('/admin/jobs'); await p.shot('jobs', [['text=New job post', 1, { at: 'l' }], ['text=Deactivate', 2, { at: 'b' }]]);
await p.go('/career'); await p.show('text=Site Engineer'); await sleep(300); await p.shot('web-job', [['text=Site Engineer', 1, { at: 't', len: 10 }]]);
await p.show('#name'); await p.click('#job_post_id'); await p.click('[role=option]@@1').catch(() => p.click('~Site Engineer@@1')); await p.fill({ '#name': 'Sample Applicant', '#phone': '01700000000', '#email': 'applicant@example.com', '#message': 'I have two years of site experience.' }); await p.pick('#cv', 'sample-document.pdf'); await p.show('#message'); await p.shot('web-apply', [['#job_post_id', 1, { at: 'l' }], ['#cv', 2, { at: 'l' }], ['text=Submit application', 3, { at: 'r' }]]);
await p.click('text=Submit application'); await sleep(900); console.log('  after applying:', (await p.js(() => document.querySelector('main').innerText)).match(/application has been received/i)?.[0] ?? 'NO CONFIRMATION');
await p.go('/admin/applications'); await p.shot('applications', [['tbody [aria-label="Open"]', 1, { at: 'l' }]], { crop: ['main h1', 'tbody tr', '[aria-label^=Search]'], pad: 50 });
await p.click('tbody [aria-label="Open"]'); await p.shot('application', [['text=Download CV', 1, { at: 'b' }]]);
const cv = await p.js(async () => { const r = await fetch([...document.links].find((l) => l.href.endsWith('/cv')).href); return [r.status, r.headers.get('content-disposition')]; }); if (cv[0] !== 200) throw new Error('CV download: ' + cv);
await p.go('/admin/jobs'); await p.save('text=Deactivate'); await p.shot('closed', [['text=Activate', 1, { at: 'b' }]], { crop: ['main h1', 'text=New job post', 'tbody tr'], pad: 50 });
await p.go('/career'); if (await p.js(() => document.body.innerText.includes('Site Engineer'))) throw new Error('A closed job is still on the Career page');
await p.close();
