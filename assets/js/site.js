(function () {
'use strict';
document.documentElement.classList.add('js');
var toggle = document.querySelector('.nav__toggle');
var nav = document.getElementById('site-nav');
if (toggle && nav) {
toggle.addEventListener('click', function () {
var open = nav.getAttribute('data-open') === 'true';
nav.setAttribute('data-open', open ? 'false' : 'true');
toggle.setAttribute('aria-expanded', open ? 'false' : 'true');
});
nav.addEventListener('click', function (e) {
if (e.target.tagName === 'A') {
nav.setAttribute('data-open', 'false');
toggle.setAttribute('aria-expanded', 'false');
}
});
document.addEventListener('keydown', function (e) {
if (e.key === 'Escape' && nav.getAttribute('data-open') === 'true') {
nav.setAttribute('data-open', 'false');
toggle.setAttribute('aria-expanded', 'false');
toggle.focus();
}
});
}
var year = document.querySelector('[data-year]');
if (year) { year.textContent = String(new Date().getFullYear()); }
document.querySelectorAll('[data-print]').forEach(function (btn) {
btn.addEventListener('click', function () { window.print(); });
});
document.querySelectorAll('[data-copy]').forEach(function (btn) {
btn.addEventListener('click', function () {
var target = document.getElementById(btn.getAttribute('data-copy'));
if (!target) { return; }
var text = target.innerText;
var done = function () {
var old = btn.textContent;
btn.textContent = 'Copied';
setTimeout(function () { btn.textContent = old; }, 1600);
};
if (navigator.clipboard && navigator.clipboard.writeText) {
navigator.clipboard.writeText(text).then(done, function () { fallback(text, done); });
} else {
fallback(text, done);
}
});
});
function fallback(text, done) {
var ta = document.createElement('textarea');
ta.value = text;
ta.setAttribute('readonly', '');
ta.style.position = 'absolute';
ta.style.left = '-9999px';
document.body.appendChild(ta);
ta.select();
try { document.execCommand('copy'); done(); } catch (err) {   }
document.body.removeChild(ta);
}
var HIT_ENDPOINT = 'https://go.dapperpack.com/api/v2/site/hit';
var HIT_HOSTS = ['dapperpack.com', 'www.dapperpack.com'];
function postHit(payload) {
if (navigator.sendBeacon) {
if (navigator.sendBeacon(HIT_ENDPOINT, new Blob([payload], { type: 'text/plain' }))) {
return true;
}
}
if (window.fetch) {
fetch(HIT_ENDPOINT, {
method: 'POST', body: payload, keepalive: true, mode: 'cors', credentials: 'omit'
}).catch(function () {   });
return true;
}
return false;
}
function hitPayload(from, ref) {
return JSON.stringify({
p: window.location.pathname,   // 站点侧就已去掉查询串（不把参数送进库里）
r: String(ref || '').slice(0, 200),
f: String(from || '').slice(0, 64),
e: 'pageview'
});
}
function hostnameOf(url) {
try { return new URL(url).hostname.replace(/^www\./, ''); }
catch (err) { return ''; }       // 畸形 URL —— 当作没有来源
}
function sendHit() {
try {
if (HIT_HOSTS.indexOf(window.location.hostname) === -1) { return; }
var from = '';
try {
from = new URLSearchParams(window.location.search).get('from') || '';
} catch (err) {   }
postHit(hitPayload(from, hostnameOf(document.referrer)));
} catch (err) {   }
}
/* T009 STOP-LOSS CANDIDATE A (2026-12-22): automatic pageview dispatch disabled.
   No sendHit() on load. Navigation/print/copy/year behaviour above is unchanged.
   NOT APPROVED FOR RELEASE. */
if (HIT_HOSTS.indexOf(window.location.hostname) === -1) {
window.__dapperpackBeaconTest = function (origin, nonce) {
try {
return postHit(hitPayload(nonce, hostnameOf(origin)));
} catch (err) {
return false;                 // 闸门自测：脚本侧据返回值判红
}
};
}
})();