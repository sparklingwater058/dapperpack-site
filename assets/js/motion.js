(function () {
"use strict";
var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (reduce) return;                                             // 约束 2
if (typeof window.IntersectionObserver === "undefined") return;  // 老引擎直接不启用
var root = document.documentElement;
root.classList.add("motion-ready");        // 打印兜底与可测性用的状态钩子
root.classList.add("motion-on");           // 约束 1：只有跑到这里，CSS 才会写初始态
["mv-hero", "mv-grid", "mv-list-facts", "mv-head"].forEach(function (c) {
root.classList.add(c);
});
var START = "0px 0px -14% 0px";            // ≈ 元素进入视口下缘 14% 时触发
var groups = [
[".hero .eyebrow, .hero h1, .hero .lede, .hero .muted, .hero .assertion, " +
".hero .btn-row, .hero .hero__figure", 0.09, 0.5, null],
[".grid > *, .three > *, .grid--5 > .card--wide > *", 0.08, 0.4, null],
[".facts > li, .steps > li, ol.steps > li, .checklist > li", 0.07, 0.5, null],
["dl.spec > div",                      0.05, 0.4, null],
[".section__head > *",                 0.08, 0.3, null],
[".hero__figure",                      0.00, 0.0, "wipe"],   // 图纸"被画出来"
[".table-wrap",                        0.00, 0.0, "wipe"],
[".dieline-svg .dl-step",              0.00, 0.0, null],
[".dieline-svg .dl-plain",             0.00, 0.0, null]
];
function applyDelay(el, i, step, cap) {
var d = Math.min(i * step, cap);
if (d > 0) el.style.setProperty("--m-delay", d.toFixed(2) + "s");
}
function watch(selector, step, cap, mode) {
var nodes = Array.prototype.slice.call(document.querySelectorAll(selector));
nodes = nodes.filter(function (el, i) { return nodes.indexOf(el) === i && !el.__mseen; });
if (!nodes.length) return;
var io = new IntersectionObserver(function (entries) {
entries.forEach(function (e) {
if (!e.isIntersecting) return;
var el = e.target;
io.unobserve(el);
el.classList.add("is-in");
var kill = function () {
el.style.removeProperty("--m-delay");
el.removeEventListener("transitionend", kill);
};
el.addEventListener("transitionend", kill);
});
}, { rootMargin: START, threshold: 0 });
nodes.forEach(function (el, i) {
el.__mseen = true;
el.classList.add(mode === "wipe" ? "m-wipe" : "m-fade");
applyDelay(el, i, step, cap);
io.observe(el);
});
}
groups.forEach(function (g) { watch(g[0], g[1], g[2], g[3]); });
var counters = document.querySelectorAll("[data-count-to]");
if (counters.length) {
var activeCounters = [];
var finishCounter = function (el, raw) {
if (el.__mcountDone) return;
el.__mcountDone = true;
el.textContent = raw;                                      // 永远写回原文（含千分位）
el.removeAttribute("aria-hidden");
};
var finishAllCounters = function () {
activeCounters.forEach(function (s) { finishCounter(s.el, s.raw); });
};
window.addEventListener("beforeprint", finishAllCounters);
var printMq = window.matchMedia && window.matchMedia("print");
if (printMq) {
if (printMq.addEventListener) printMq.addEventListener("change", function (e) { if (e.matches) finishAllCounters(); });
else if (printMq.addListener) printMq.addListener(function (e) { if (e.matches) finishAllCounters(); });
}
var cio = new IntersectionObserver(function (entries) {
entries.forEach(function (e) {
if (!e.isIntersecting) return;
var el = e.target;
cio.unobserve(el);
var raw = el.textContent.trim();
var target = parseFloat(el.getAttribute("data-count-to"));
if (!isFinite(target)) return;
var suffix = el.getAttribute("data-count-suffix") || "";
var decimals = (el.getAttribute("data-count-decimals") || "0") | 0;
var t0 = null, DUR = 1500;
el.__mcountDone = false;
activeCounters.push({ el: el, raw: raw });
el.setAttribute("aria-hidden", "true");
var stepFn = function (ts) {
if (el.__mcountDone) return;                           // 已按打印/原文收口
if (window.matchMedia && window.matchMedia("print").matches) {
finishCounter(el, raw); return;                      // 打印态：绝不显示中间数字
}
if (t0 === null) t0 = ts;
var p = Math.min((ts - t0) / DUR, 1);
var eased = 1 - Math.pow(1 - p, 3);                    // power2.out 近似
var v = target * eased;
el.textContent = (decimals ? v.toFixed(decimals)
: Math.round(v).toLocaleString("en-US")) + suffix;
if (p < 1) { requestAnimationFrame(stepFn); }
else { finishCounter(el, raw); }
};
requestAnimationFrame(stepFn);
});
}, { rootMargin: "0px 0px -8% 0px", threshold: 0 });
Array.prototype.forEach.call(counters, function (el) { cio.observe(el); });
}
var fine = window.matchMedia("(pointer: fine)").matches
&& window.matchMedia("(hover: hover)").matches;
if (fine) {
var glow = document.createElement("div");
glow.className = "cursor-glow";
glow.setAttribute("aria-hidden", "true");
document.body.appendChild(glow);
var gx = 0, gy = 0, queued = false;
var paintGlow = function () {
queued = false;
glow.style.transform = "translate3d(" + gx + "px," + gy + "px,0)";
};
window.addEventListener("mousemove", function (e) {
gx = e.clientX; gy = e.clientY;
glow.classList.add("is-active");
if (!queued) { queued = true; requestAnimationFrame(paintGlow); }
}, { passive: true });
document.addEventListener("mouseleave", function () {
glow.classList.remove("is-active");
});
Array.prototype.forEach.call(document.querySelectorAll(".card"), function (card) {
card.addEventListener("mousemove", function (e) {
var r = card.getBoundingClientRect();
card.style.setProperty("--sx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
card.style.setProperty("--sy", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
}, { passive: true });
});
}
})();