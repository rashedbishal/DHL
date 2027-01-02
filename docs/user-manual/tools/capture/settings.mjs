import { open, sleep } from '../browser.mjs';

const p = await open('settings');
await p.go('/admin/settings'); await p.fill({ '#enquiry_email': 'sales@example.com', '#office_hours': 'Saturday to Thursday, 10 am to 6 pm' }); await p.top();
await p.shot('contact', [['#header_phone', 1], ['#footer_phone', 2], ['#footer_email', 3], ['#enquiry_email', 4], ['#office_address', 5], ['#office_hours', 6]]);
await p.fill({ '#whatsapp_number': '+8801700000000', '#messenger_link': 'daffodilhomes', '#facebook_url': 'https://facebook.com/sample' }); await p.show('#instagram_url'); await p.shot('social', [['#whatsapp_number', 7], ['#messenger_link', 8], ['#facebook_url', 9]]);
await p.fill({ '#trade_license_number': 'TL-000000' }); await p.pick('#logo_file', 'logo-dark.png'); await p.show('#logo_file'); await p.shot('logo', [['#trade_license_number', 10], ['#copyright_text', 11], ['#footer_about', 12], ['#logo_file', 13], ['text=Save settings', 15, { at: 'r' }]]);
await p.save('text=Save settings');
await p.size(1440, 800); await p.go('/'); await p.shot('web-header', [['header a[href^="tel:"]', 1, { at: 'b' }], ['header img', 13, { at: 'b' }], ['header [aria-label^="Switch"]', 16, { at: 'b' }]]); await p.click('header [aria-label^="Switch"]'); await sleep(700); await p.shot('web-dark', [['header [aria-label^="Switch"]', 16, { at: 'b' }]]); await p.click('header [aria-label^="Switch"]'); await sleep(300); await p.size(1280, 800);
await p.js(() => scrollTo(0, document.body.scrollHeight)); await sleep(500); await p.shot('web-footer', [['footer a[href^="tel:"]', 2, { at: 'l', len: 10 }], ['footer a[href^="mailto:"]', 3, { at: 'l', len: 10 }], ['.practice-closing-legal span', 10, { at: 'r', len: 10 }], ['footer p', 12, { at: 'r', len: 10 }]]);
await p.go('/contact'); await p.shot('web-contact', []);
await p.go('/admin/settings'); await p.show('#current_password'); await p.shot('login', [['#email', 1], ['#current_password', 2], ['#password', 3], ['#password_confirmation', 4], ['text=Update login details', 5, { at: 'r' }]], { crop: ['text=Login email and password', '#email', '#current_password', 'text=Update login details'], pad: 50 });
await p.go('/settings/profile'); await p.shot('profile', [['#name', 1], ['text=Appearance', 2, { at: 'b' }]], { crop: ['#name', '#email', 'main form button', 'text=Appearance'], pad: 50 });
await p.go('/settings/appearance'); await p.shot('appearance', [['text=Dark', 1, { at: 't', len: 10 }]]);
await p.close();
