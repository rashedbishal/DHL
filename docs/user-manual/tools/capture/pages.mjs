import { open, sleep } from '../browser.mjs';

const p = await open('pages');
await p.go('/admin/page-content/about_page'); await p.shot('about-1', [['text=About page@@0', 1, { at: 'r', len: 20 }], ['#field-hero_title', 2], ['#field-hero_subtitle', 3], ['#field-hero_image_file', 4]]);
await p.show('#field-years_value'); await p.shot('about-2', [['#field-story_heading', 5], ['#field-story_paragraph_1', 6], ['#field-years_value', 7], ['#field-story_image_file', 8]]);
await p.show('#field-md_name'); await p.pick('#field-md_image_file', 'md-photo.webp'); await p.fill({ '#field-md_name': 'Sample Name' }); await p.show('#field-md_summary'); await p.shot('about-3', [['#field-md_title', 9], ['#field-md_name', 10], ['#field-md_summary', 11], ['#field-md_image_file', 12]]);
await p.fill({ '#field-md_message_heading': 'A word from our Managing Director', '#field-md_message_greeting': 'Dear customers,', '#field-md_message_body': 'Thank you for trusting us with your home.\n\nWe promise honest work and on-time handover.', '#field-md_message_signoff': 'Sample Name\nManaging Director' }); await p.show('#field-md_message_body'); await p.shot('md', [['#field-md_message_heading', 1], ['#field-md_message_greeting', 2], ['#field-md_message_body', 3], ['#field-md_message_signoff', 4]]);
await p.show('#field-values-0-title'); await p.shot('about-values', [['#field-values-0-icon', 13], ['#field-values-0-title', 14], ['#field-values-0-description', 15]]);
await p.save('text=Save changes');
await p.go('/about'); await p.shot('web-about-1', [['h1', 2, { at: 'r', len: 10 }], ['.practice-page-header h1 + p', 3, { at: 'r', len: 10 }]]); await p.js(() => [...document.querySelectorAll('h2')].find((h) => h.textContent.trim() === 'Our story').scrollIntoView({ block: 'center' })); await sleep(300); await p.shot('web-about-2', [['h2', 5, { at: 'tl' }]]);
await p.show('.practice-feature-row'); await sleep(300); await p.shot('web-values', [['.practice-feature-row li span', 13, { at: 'r', len: 10 }], ['.practice-feature-row h3', 14, { at: 'r', len: 10 }], ['.practice-feature-row p', 15, { at: 'b', len: 6 }]], { crop: '.practice-feature-row', pad: 60 });
await p.show('text=Read the message'); await sleep(300); await p.shot('web-about-3', [['text=Read the message', 1, { at: 'r' }]]);
await p.go('/managing-director'); await p.js(() => scrollTo(0, 120)); await sleep(300); await p.shot('web-md', []);

await p.go('/admin/services-page'); await p.show('#field-main_services-0-icon'); await p.shot('services', [['#field-main_services-0-icon', 1], ['#field-main_services-0-title', 2], ['#field-main_services-0-description', 3], ['#field-main_services-0-features', 4], ['[aria-label="Move down"]', 5, { at: 't', len: 8, pad: 1 }], ['[aria-label="Remove"]', 6, { at: 'r', len: 8, pad: 1 }]]);
await p.show('text=Add main service'); await p.click('text=Add main service'); await p.show('#field-main_services-3-title'); await p.fill({ '#field-main_services-3-title': 'Land partnership', '#field-main_services-3-description': 'We work with land owners to build together.', '#field-main_services-3-features': 'Free first meeting\nClear papers' }); await p.show('text=Add main service');
await p.shot('services-add', [['#field-main_services-3-title', 2], ['text=Add main service', 1, { at: 'r' }]], { crop: ['#field-main_services-3-icon', '#field-main_services-3-title', '#field-main_services-3-features', 'text=Add main service'], pad: 60 });
await p.save('text=Save changes'); await p.go('/services'); await p.show('text=Land partnership'); await sleep(300); await p.shot('web-services', [['text=Land partnership', 1, { at: 'l', len: 8 }]]);

await p.go('/admin/directors'); await p.show('text=Directors@@0'); await p.shot('directors', [['text=Directors@@0', 1, { at: 'r', len: 20 }], ['text=New director', 2, { at: 'l' }], ['[aria-label="Edit"]', 3, { at: 'b' }]]);
await p.click('text=New director'); await p.fill({ '#field-name': 'Sample Director', '#field-position': 'Director, Sales', '#field-sort_order': '4', '#field-bio': 'Helps families choose the right home.' }); await p.pick('#field-image', 'director-photo.webp'); await p.top();
await p.shot('director-form', [['#field-name', 1], ['#field-position', 2], ['#field-image', 3], ['#field-sort_order', 4], ['#field-bio', 5]]);
await p.fill({ '#field-full_bio': 'Sample Director has worked with home buyers for many years.', '#field-education': 'BBA, Sample University\nMBA, Sample University', '#field-experience': 'Sales Manager, 5 years', '#field-achievements': 'Best team award' }); await p.show('#field-education');
await p.shot('director-profile', [['#field-full_bio', 6], ['#field-education', 7], ['#field-experience', 8], ['#field-achievements', 9]]);
await p.save('text=Create director'); await p.go('/directors'); await p.show('text=Sample Director'); await sleep(300); await p.shot('web-directors', [['h3@@3', 1, { at: 'l', len: 8 }]]);
await p.click('a[href^="/directors/"]@@3').catch(() => {}); await p.js(() => scrollTo(0, 120)); await sleep(300); await p.shot('web-director', []);
await p.go('/admin/directors-page'); await p.shot('directors-text', [['#field-headline', 1], ['#field-intro', 2]], { crop: ['main h1', '#field-headline', '#field-intro', 'text=Save changes'], pad: 40 });

await p.go('/admin/legal-pages'); await p.shot('legal', [['tbody tr:nth-child(1) [aria-label="Edit"]', 1, { at: 'l' }]], { crop: ['main h1', 'tbody tr:nth-child(3)'], pad: 40 });
await p.click('[aria-label="Edit"]'); await p.shot('editor', [['#field-title', 1], ['main select', 2, { at: 't', len: 8 }], ['[aria-label="Bold"]', 3, { at: 't', len: 8, pad: 1 }], ['[id="field-content"]', 4]]);
await p.go('/privacy-policy'); await p.shot('web-legal', [['h1', 1, { at: 'r', len: 8 }]]);
await p.go('/admin/page-content/seo'); await p.shot('seo', [['#field-home_title', 1], ['#field-home_description', 2], ['text=Save changes', 3, { at: 'b' }]]);
await p.close();
