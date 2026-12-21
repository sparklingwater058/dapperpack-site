(function () {
var form = document.querySelector('form.quote');
if (!form) return;
var state = form.querySelector('.quote__state');
var btn = form.querySelector('button[type="submit"]');
var fallback = document.getElementById('q-fallback');
var fallbackLink = document.getElementById('q-fallback-link');
var ENDPOINT = 'https://go.dapperpack.com/api/v2/site/inquiries';
var MAILTO = 'mailto:scott@dapperpack.com';
var MAIL_SUBJECT = 'Quote request \u2014 packaging';
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var FIELDS = [
{ key: 'name', id: 'q-name', err: 'q-name-error' },
{ key: 'email', id: 'q-email', err: 'q-email-error' },
{ key: 'quantity', id: 'q-quantity', err: 'q-quantity-error' },
{ key: 'details', id: 'q-details', err: 'q-details-error' }
];
var baseDesc = {};
function say(msg, kind) {
if (!state) return;
state.textContent = msg;
if (kind) state.setAttribute('data-state', kind);
else state.removeAttribute('data-state');
}
function inputOf(key) {
for (var i = 0; i < FIELDS.length; i++) {
if (FIELDS[i].key === key) return document.getElementById(FIELDS[i].id);
}
return null;
}
function fieldOf(key) {
for (var i = 0; i < FIELDS.length; i++) {
if (FIELDS[i].key === key) return FIELDS[i];
}
return null;
}
function anyErrors() {
var errs = form.querySelectorAll('.quote__error');
for (var i = 0; i < errs.length; i++) {
if (errs[i].textContent) return true;
}
return false;
}
function setFieldError(field, msg) {
var el = inputOf(field.key);
if (!el) return;
var errEl = document.getElementById(field.err);
if (!errEl) {
errEl = document.createElement('span');
errEl.className = 'quote__error';
errEl.id = field.err;
errEl.setAttribute('role', 'alert');
el.parentNode.appendChild(errEl);
}
errEl.hidden = false;
errEl.textContent = msg;
el.setAttribute('aria-invalid', 'true');
var base = (baseDesc[field.key] || '').split(/\s+/).filter(function (s) { return !!s; });
base.push(field.err);
el.setAttribute('aria-describedby', base.join(' '));
}
function clearFieldError(field) {
var el = inputOf(field.key);
if (!el) return;
var errEl = document.getElementById(field.err);
if (errEl) {
errEl.textContent = '';
errEl.hidden = true;
}
el.removeAttribute('aria-invalid');
if (baseDesc[field.key]) el.setAttribute('aria-describedby', baseDesc[field.key]);
else el.removeAttribute('aria-describedby');
}
function clearErrors() {
FIELDS.forEach(function (f) { clearFieldError(f); });
}
function validate() {
var out = [];
var name = inputOf('name');
var email = inputOf('email');
var qty = inputOf('quantity');
var details = inputOf('details');
if (name && !name.value.trim()) {
out.push({ field: fieldOf('name'), msg: 'Please complete this field.' });
}
if (email) {
var ev = email.value.trim();
if (!ev) out.push({ field: fieldOf('email'), msg: 'Please complete this field.' });
else if (!EMAIL_RE.test(ev)) {
out.push({ field: fieldOf('email'), msg: 'Please enter a valid email address.' });
}
}
if (qty && qty.value.trim() && !/\d/.test(qty.value)) {
out.push({ field: fieldOf('quantity'), msg: 'Please enter a valid quantity.' });
}
if (details && !details.value.trim()) {
out.push({ field: fieldOf('details'), msg: 'Please complete this field.' });
}
return out;
}
function showErrors(errors) {
clearErrors();
errors.forEach(function (e) { setFieldError(e.field, e.msg); });
var first = errors[0] && errors[0].field;
var el = first && inputOf(first.key);
if (el) {
try { el.focus(); } catch (err) {   }
}
}
function mailtoHref() {
var fd = new FormData(form);
var ptype = '';
var sel = document.getElementById('q-product');
if (sel && sel.selectedIndex > 0 && sel.options[sel.selectedIndex]) {
ptype = sel.options[sel.selectedIndex].text;
}
var lines = [
'Name: ' + (fd.get('name') || '').trim(),
'Email: ' + (fd.get('email') || '').trim(),
'Product type: ' + ptype,
'Quantity: ' + (fd.get('quantity') || '').trim(),
'',
'Project details:',
(fd.get('details') || '').trim()
];
return MAILTO + '?subject=' + encodeURIComponent(MAIL_SUBJECT) +
'&body=' + encodeURIComponent(lines.join('\r\n'));
}
function showFallback() {
if (!fallback || !fallbackLink) return;
fallbackLink.setAttribute('href', mailtoHref());
fallback.hidden = false;
}
function hideFallback() {
if (fallback) fallback.hidden = true;
}
function payload() {
var fd = new FormData(form);
return {
name: (fd.get('name') || '').trim(),
company: (fd.get('company') || '').trim(),
email: (fd.get('email') || '').trim(),
country: (fd.get('country') || '').trim(),
product_type: (fd.get('product_type') || '').trim(),
quantity: (fd.get('quantity') || '').trim(),
details: (fd.get('details') || '').trim(),
source_path: location.pathname,
source_tag: new URLSearchParams(location.search).get('from') || '',
hp: (fd.get('hp') || '').trim()
};
}
function onSuccess(j) {
var within = (j && j.reply_within) || 'three working days';
say('Thank you \u2014 we have your enquiry. We reply within ' + within + '.', 'ok');
clearErrors();
hideFallback();
form.reset();
if (btn) btn.disabled = false;
}
function map422(detail) {
var out = [];
var d = String(detail || '');
if (!d) return out;
var m = /missing required fields:\s*([a-z_,\s]+)/i.exec(d);
if (m) {
m[1].split(',').forEach(function (raw) {
var k = raw.trim().toLowerCase();
if (['name', 'email', 'details', 'quantity'].indexOf(k) > -1 && out.indexOf(k) === -1) {
out.push(k);
}
});
}
if (out.length) return out;
if (/invalid payload|empty body/i.test(d)) return out;
var re = /\b(name|email|quantity|details)\b/gi;
var hit;
while ((hit = re.exec(d))) {
var k = hit[1].toLowerCase();
if (out.indexOf(k) === -1) out.push(k);
}
return out;
}
function on422(detail) {
var keys = map422(detail);
if (keys.length) {
var errors = keys.map(function (key) {
var el = inputOf(key);
var empty = !el || !el.value.trim();
return {
field: fieldOf(key),
msg: (key === 'email' && !empty)
? 'Please enter a valid email address.'
: 'Please complete this field.'
};
});
showErrors(errors);
say('Please check your name, email and project details \u2014 the highlighted fields need attention.', 'err');
} else {
say('We could not accept the details provided. Please check your enquiry or email scott@dapperpack.com for help.', 'err');
}
showFallback();
if (btn) btn.disabled = false;
}
FIELDS.forEach(function (f) {
var el = inputOf(f.key);
if (!el) return;
baseDesc[f.key] = el.getAttribute('aria-describedby') || '';
el.addEventListener('input', function () {
clearFieldError(f);
if (state && state.getAttribute('data-state') === 'err' && !anyErrors()) say('');
if (fallback && !fallback.hidden && fallbackLink) {
fallbackLink.setAttribute('href', mailtoHref());
}
});
el.addEventListener('change', function () { clearFieldError(f); });
});
form.addEventListener('submit', function (ev) {
ev.preventDefault();
hideFallback();
var errors = validate();
if (errors.length) {
showErrors(errors);
say('Please check the highlighted fields.', 'err');
if (btn) btn.disabled = false;
return;
}
clearErrors();
if (btn) btn.disabled = true;
say('Sending your enquiry\u2026');
var body = payload();
fetch(ENDPOINT, {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify(body)
}).then(function (r) {
if (r.status === 201) {
return r.json().then(onSuccess, function () { onSuccess({}); });
}
if (r.status === 422) {
return r.json().then(function (j) {
on422(j && typeof j.detail === 'string' ? j.detail : '');
}, function () { on422(''); });
}
if (r.status === 413) throw new Error('too-long');
throw new Error('server');
}).catch(function (e) {
var msg = (e && e.message === 'too-long')
? 'That is too long to send \u2014 please shorten the project details.'
: 'We could not send it just now. Your entries are still here \u2014 try again, or email them to scott@dapperpack.com.';
say(msg, 'err');
showFallback();
if (btn) btn.disabled = false;
});
});
})();