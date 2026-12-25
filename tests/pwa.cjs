// PWA 结构与离线缓存静态回归，无需浏览器依赖。
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const manifest=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));
const sw=fs.readFileSync('sw.js','utf8');
assert.match(html,/rel=["']manifest["']/,'index must link the web app manifest');
assert.match(html,/serviceWorker\.register\(['"]\.\/sw\.js/,'index must register the service worker');
assert.equal(manifest.display,'standalone');
assert.equal(manifest.orientation,'portrait');
assert.ok(manifest.icons.some(icon=>icon.src==='./icon.svg'));
assert.match(sw,/addAll\(APP_SHELL\)/,'service worker must precache the app shell');
assert.match(sw,/caches\.match\('\.\/index\.html'\)/,'offline navigation must fall back to cached index');
assert.match(sw,/url\.origin!==self\.location\.origin/,'service worker must not cache external requests');
console.log('PASS PWA manifest, install shell, offline navigation and same-origin cache policy');
