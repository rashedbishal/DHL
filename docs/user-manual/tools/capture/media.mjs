import { open, sleep } from '../browser.mjs';

const p = await open('media');
await p.go('/admin/media-coverage/create'); await p.fill({ '#field-media_title': 'Daffodil Homes hands over a new building', '#field-media_type': 'Newspaper', '#field-news_hyperlink': 'https://example.com/news' }); await p.click('#field-isFeatured'); await p.pick('#field-image', 'news-picture.webp'); await p.top();
await p.shot('news-form', [['#field-media_title', 1], ['#field-media_type', 2], ['#field-news_hyperlink', 3], ['#field-isFeatured', 4, { at: 'l', len: 4 }], ['#field-image', 5], ['text=Create article', 6, { at: 'b' }]]);
await p.save('text=Create article'); await p.go('/media'); await p.show('~hands over a new building'); await sleep(300); await p.shot('web-news', [['~hands over a new building', 1, { at: 'b' }]]);

await p.go('/admin/gallery/create'); await p.choose('#field-gallery_type', 'Project Handover'); await p.fill({ '#field-title': 'Key handover day', '#field-description': 'Families receive their keys.' }); await p.pick('#field-gallery_content', 'event-photo.webp'); await p.top();
await p.shot('gallery-form', [['#field-gallery_type', 1], ['#field-media_type', 2], ['#field-title', 3], ['#field-gallery_content', 4], ['text=Create gallery item', 5, { at: 'b' }]]);
await p.save('text=Create gallery item'); await p.shot('gallery-list', [['tbody tr [aria-label="Delete"]', 1, { at: 'l' }], ['select', 2, { at: 'b' }]], { crop: ['main h1', 'text=New gallery item', 'tbody tr', 'select'], pad: 40 });
await p.go('/admin/gallery/create'); await p.choose('#field-media_type', 'Video'); await p.shot('gallery-video', [['#field-media_type', 1], ['#field-gallery_content', 2]], { crop: ['text=New item', '#field-media_type', '#field-gallery_content'], pad: 40 });
await p.go('/gallery'); await p.show('text=Project Handover'); await p.js(() => scrollBy(0, 200)); await sleep(400); await p.shot('web-gallery', [['text=Photos', 1, { at: 't', len: 10 }], ['text=Project Handover', 2, { at: 't', len: 10 }]]);

await p.go('/admin/testimonials'); await p.shot('words-list', [['text=New testimonial', 1, { at: 'l' }]], { crop: ['main h1', 'text=New testimonial', 'tbody tr:last-child'], pad: 40 });
await p.click('text=New testimonial'); await p.fill({ '#field-name': 'Sample Customer', '#field-role': 'Flat owner', '#field-company': 'Lake View Residence', '#field-rating': '5', '#field-quote': 'They kept every promise.' }); await p.pick('#field-image', 'customer-photo.webp'); await p.top();
await p.shot('words-form', [['#field-name', 1], ['#field-role', 2], ['#field-company', 3], ['#field-rating', 4], ['#field-quote', 5], ['#field-image', 6]]);
await p.save('text=Create testimonial'); await p.go('/'); await p.show('.practice-testimonials'); await sleep(600);
await p.js(() => { const row = document.querySelector('.practice-testimonials').swiper; row.slideToLoop(+[...row.slides].find((s) => s.querySelector('img')).dataset.swiperSlideIndex); }); await sleep(1100); await p.shot('web-words', [['.practice-testimonials .swiper-slide-active figure', 1, { at: 't', len: 14 }]]);

await p.go('/admin/popup'); if (!(await p.js(() => document.querySelector('#field-isEnabled').getAttribute('aria-checked') === 'true'))) await p.click('#field-isEnabled'); await p.pick('#field-image', 'popup-open-house.webp'); await p.fill({ '#field-link': '/contact' }); await p.top();
await p.shot('popup-form', [['#field-isEnabled', 1, { at: 'l', len: 4 }], ['#field-image', 2], ['#field-link', 3], ['text=Save changes', 4, { at: 'b' }]]); await p.save('text=Save changes');
await p.js(() => sessionStorage.clear()); await p.go('/'); await sleep(600); await p.shot('web-popup', [['aside[aria-label=Announcement]', 1, { at: 'r' }], ['[aria-label="Close announcement"]', 2, { at: 'r', len: 10 }]]);
await p.go('/admin/popup'); await p.click('#field-isEnabled'); await p.save('text=Save changes'); await p.js(() => sessionStorage.clear()); await p.go('/'); await sleep(300);
if (await p.js(() => !!document.querySelector('aside[aria-label=Announcement]'))) throw new Error('The pop-up still shows after it was turned off');
await p.close();
