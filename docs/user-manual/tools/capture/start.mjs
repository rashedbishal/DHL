import { open, sleep } from '../browser.mjs';

let p = await open('start', { login: false });
await p.go('/login');
await p.fill({ '#email': 'admin@example.com', '#password': 'not-the-password' });
await p.shot('login', [['#email', 1, { at: 'l' }], ['#password', 2, { at: 'l' }], ['button[type=submit]', 3, { at: 'l' }], ['text=Forgot your password?', 4, { at: 'r' }]], { crop: ['h1', '#email', '#password', 'button[type=submit]'], pad: 130 });
await p.click('button[type=submit]'); await sleep(300);
await p.shot('login-wrong', [['~do not match', 1, { at: 'r' }]], { crop: ['h1', '#email', 'button[type=submit]'], pad: 130 });
await p.click('text=Forgot your password?');
await p.shot('forgot', [['#email', 1, { at: 'l' }], ['form button', 2, { at: 'l' }]], { crop: ['h1', '#email', 'form button'], pad: 130 });

await p.login();
await p.shot('dashboard', [['[data-sidebar=sidebar]', 1, { at: 'tr', pad: -4 }], ['main h1', 2, { at: 'r' }], [['text=View website'], 3, { at: 'r' }], ['[data-sidebar=footer] [data-sidebar=menu-button][data-size=lg]', 4, { at: 'r' }]]);
await p.click('[data-sidebar=footer] [data-sidebar=menu-button][data-size=lg]'); await sleep(250);
await p.shot('user-menu', [['text=Settings@@1', 1, { at: 'r' }], ['~Log out', 2, { at: 'r' }]], { crop: ['[role=menu]', '[data-sidebar=footer]'], pad: 90 });
await p.close();

p = await open('start', { width: 390, height: 780, mobile: true });
await p.shot('phone-closed', [['[data-sidebar=trigger]', 1, { at: 'b' }]]);
await p.click('[data-sidebar=trigger]'); await sleep(500);
await p.shot('phone-open', [['text=Projects', 2, { at: 'r' }]]);
await p.close();
