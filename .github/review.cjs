'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = file => fs.readFileSync(file, 'utf8');
const destination = require('../redirect.js');
const data = JSON.parse(read('routes.json'));
const support = 'https://simplymichigan.co/support';
assert.equal(read('CNAME').trim(), 'support.simplymichigan.co');
assert.ok(fs.existsSync('.nojekyll'));

function checkPage(file, url) {
  const page = read(file);
  assert.match(page, /<script src="(?:\.\.\/|\/)*redirect\.js"><\/script>/);
  assert.ok(page.includes('rel="canonical" href="' + url + '"'), file);
  assert.ok(page.includes('content="0;url=' + url + '"'), file);
  assert.ok(page.includes('id="continue" href="' + url + '"'), file);
}
checkPage('404.html', support);
assert.equal(data.routes['/'], support);
for (const [path, url] of Object.entries(data.routes)) {
  assert.match(path, /^\/[a-zA-Z0-9._/-]*$/);
  assert.ok(!path.split('/').includes('..'));
  if (path === '/cyanlabs.net') assert.equal(url, 'https://cyanlabs.net');
  else assert.equal(new URL(url).origin, 'https://simplymichigan.co');
  assert.equal(destination(path), url, path);
  assert.equal(destination('/smi-support-redirects' + path + '/'), url, path);
  checkPage('.' + path.replace(/\/$/, '') + '/index.html', url);
}
for (const group of ['articles', 'categories']) {
  for (const [id, url] of Object.entries(data[group])) {
    const path = '/' + group + '/' + id;
    assert.equal(destination(path), url);
    if (/^\d+$/.test(id)) assert.equal(destination(path + '-old-title'), url);
  }
}
const pages = fs.readdirSync('.', { recursive: true }).filter(f => !f.startsWith('.') && /(^|\/)index\.html$/.test(f));
assert.equal(pages.length, Object.keys(data.routes).length, 'Check for unlisted redirect pages');
const q = encodeURIComponent('audio + maps & USB');
assert.equal(destination('/?q=' + q), support + '#q=' + q);
assert.equal(destination('/search?query=' + q), support + '#q=' + q);
assert.equal(destination('/unknown'), support);
console.log('Verified', Object.keys(data.routes).length, 'routes, aliases, search and fallback');
