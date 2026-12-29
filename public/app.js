const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const post = (url, data) => fetch(url, { method: "POST", body: JSON.stringify(data || {}) }).then(async r => { if (!r.ok) throw 0; return r.json(); });
const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const visitor = store("v") || crypto.randomUUID(); store("v", visitor);
const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches, calm = reduced && store("anim") !== "on";
if (!calm) document.documentElement.classList.add("motion");
// Courbe à ressort, calculée comme un oscillateur amorti.
const spring = CSS.supports("animation-timing-function", "linear(0,1)") ? `linear(${Array.from({ length: 60 }, (_, i) => { const t = i / 59; return (1 - Math.exp(-7.5 * t) * (Math.cos(9 * t) + .83 * Math.sin(9 * t))).toFixed(4); })},1)` : "cubic-bezier(.3,1.3,.4,1)";
const smooth = "cubic-bezier(.32,.72,0,1)";
function anim(e, frames, duration = 800, easing = spring, delay = 0) { return e.animate(frames, { duration: calm ? 1 : duration, delay: calm ? 0 : delay, easing, fill: "backwards" }); }
const reveal = list => list.forEach((e, i) => anim(e, [{ opacity: 0, transform: "translateY(40px) scale(.86)", filter: "blur(12px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], 900, spring, 120 + Math.min(i, 14) * 70));
let origin;
addEventListener("click", e => { const t = e.target.closest(".doc,.tile"); if (t) origin = t.getBoundingClientRect(); }, true);
const cache = new Map();
async function assemble(url) {
  if (!url.startsWith("/media/")) return url;
  const [path, query] = url.split("?"), q = new URLSearchParams(query), n = Number(q.get("n"));
  const parts = await Promise.all([...Array(n)].map(async (_, i) => { const r = await fetch(`${path}/${i}`); if (!r.ok) throw Error(r.status); return r.blob(); }));
  return URL.createObjectURL(new Blob(parts, { type: q.get("t") }));
}
const src = url => cache.get(url) || cache.set(url, assemble(url)).get(url);
function picture(url, alt) {
  const img = el("img", { alt, className: "wait" });
  img.onload = () => img.classList.remove("wait");
  img.onerror = () => { img.alt = `${alt} : image illisible`; img.classList.remove("wait"); };
  if (!url) img.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 3'%3E%3Crect width='4' height='3' fill='%232a437a'/%3E%3C/svg%3E";
  if (url) src(url).then(u => img.src = u).catch(e => { img.alt = `${alt} : erreur ${e.message}`; });
  return img;
}
const youtube = u => (u || "").match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)?.[1];
function player(url, title) {
  const yt = youtube(url), vm = url.match(/vimeo\.com\/(\d+)/), drive = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  const frame = s => el("iframe", { src: s, title, allow: "autoplay; fullscreen", allowFullscreen: true });
  if (yt) return frame(`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&controls=0&rel=0&iv_load_policy=3&playsinline=1`);
  if (vm) return frame(`https://player.vimeo.com/video/${vm[1]}?autoplay=1&title=0&byline=0&portrait=0`);
  if (drive) return frame(`https://drive.google.com/file/d/${drive[1]}/preview`);
  return el("video", { src: url, autoplay: true, controls: true, playsInline: true });
}
function likeButton(p) {
  const b = el("button", { className: "ghost", textContent: `♥ ${p.likes}`, ariaLabel: "Aimer " + p.title, disabled: !!store("l" + p.id) });
  b.onclick = async () => { b.disabled = true; try { p.likes = (await post("/api/like/" + p.id, { visitor })).likes; b.textContent = `♥ ${p.likes}`; store("l" + p.id, 1); } catch { b.disabled = false; } };
  return b;
}
function modal(content, list, i, open) {
  const d = $("#view"), was = d.open, from = origin;
  const inset = () => from ? `inset(${from.top}px ${innerWidth - from.right}px ${innerHeight - from.bottom}px ${from.left}px round 16px)` : "inset(45% 45% 45% 45% round 40px)";
  const shut = async () => { await anim(d, [{ clipPath: "inset(0px 0px 0px 0px round 0px)", opacity: 1 }, { clipPath: inset(), opacity: 0 }], 550, smooth).finished; d.close(); };
  const go = step => open((i + step + list.length) % list.length, step);
  const bar = el("div", { className: "bar" }, el("button", { className: "ghost", textContent: "Fermer", onclick: shut }));
  if (list.length > 1) bar.append(el("button", { className: "ghost", textContent: "Précédent", onclick: () => go(-1) }), el("button", { className: "ghost", textContent: "Suivant", onclick: () => go(1) }));
  d.replaceChildren(bar, content);
  d.onclose = () => d.replaceChildren();
  d.oncancel = e => { e.preventDefault(); shut(); };
  d.onkeydown = e => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); };
  const main = content.querySelector(".canvas") || content;
  if (!was) {
    d.showModal();
    anim(d, [{ clipPath: inset() }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }], 800, smooth);
    anim(main, [{ transform: "scale(.6)", opacity: 0 }, { transform: "none", opacity: 1 }], 1000, spring, 120);
    reveal([...content.querySelectorAll("aside > *, .tools span")]);
  } else anim(main, [{ transform: "translateX(90px) scale(.96)", opacity: 0 }, { transform: "none", opacity: 1 }], 800);
}
function affiches(list) {
  const open = i => {
    const p = list[i], img = picture(p.image, p.title);
    const zoom = el("input", { type: "range", min: 40, max: 250, value: 100, ariaLabel: "Zoom", oninput: e => img.style.scale = e.target.value / 100 });
    const tools = el("div", { className: "tools", ariaHidden: "true" }, ..."✥⬚✂✎⌫T◯✋".split("").map(t => el("span", { textContent: t })));
    const layers = el("ul", {}, ...list.map((x, j) => el("li", {}, el("button", { className: "layer", textContent: x.title, ariaPressed: String(i === j), onclick: () => open(j) }))));
    const side = el("aside", {}, el("h3", { textContent: "Propriétés" }), el("p", { textContent: p.title }), el("p", { textContent: p.text }), likeButton(p), el("h3", { textContent: "Zoom" }), zoom, el("h3", { textContent: "Calques" }), layers);
    modal(el("div", { className: "editor" }, tools, el("div", { className: "canvas" }, img), side), list, i, open);
  };
  $("#ps").replaceChildren(...list.map((p, i) => el("button", { className: "doc rise", onclick: () => open(i) }, picture(p.image, p.title), el("span", { textContent: p.title }))));
}
async function galerie(projects) {
  const drive = await fetch("/drive").then(r => r.ok ? r.json() : { files: [] }).catch(() => ({ files: [] }));
  const list = [...(drive.files || []).map(f => ({ title: f.name, image: `https://drive.google.com/thumbnail?id=${f.id}&sz=w600`, full: `https://drive.google.com/thumbnail?id=${f.id}&sz=w2400`, video: f.mimeType.startsWith("video/") ? `https://drive.google.com/file/d/${f.id}/preview` : "" })), ...projects];
  const open = i => { const p = list[i]; modal(el("div", { className: "stage" }, p.video ? player(p.video, p.title) : picture(p.full || p.image, p.title)), list, i, open); };
  $("#grid").replaceChildren(...list.map((p, i) => el("button", { className: "tile rise" + (p.video ? " isvideo" : ""), ariaLabel: p.title, onclick: () => open(i) }, picture(p.image, p.title))));
  if (!list.length) $("#grid").textContent = "La galerie se remplit bientôt.";
  $("#size").oninput = e => $("#grid").style.setProperty("--tile", e.target.value + "px");
}
function montages(list) {
  if (!list.length) return $("#tl").textContent = "La timeline est encore vide.";
  const thumb = p => { const yt = youtube(p.video); return picture(p.image || (yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : ""), p.title); };
  const play = (p, clip) => {
    document.querySelectorAll(".clip").forEach(c => c.ariaPressed = String(c === clip));
    $("#monitor").replaceChildren(p.video ? player(p.video, p.title) : picture(p.image, p.title));
    anim($("#monitor").firstChild, [{ opacity: 0, transform: "scale(.85)", filter: "blur(20px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], 900);
    $("#meta").replaceChildren(el("h3", { textContent: p.title }), el("p", { textContent: p.text }), likeButton(p));
  };
  $("#tl").replaceChildren(...list.map((p, i) => { const b = el("button", { className: "clip rise", onclick: () => play(p, b) }, thumb(p), el("span", { textContent: p.title })); b.style.animationDelay = i * 80 + "ms"; return b; }));
}
// Fenêtres : ouverture depuis le dock, déplacement, premier plan.
let z = 10;
const win = id => document.getElementById("w-" + id), dockIcon = id => $(`#dock [data-app="${id}"]`);
function focusWin(w) { w.style.zIndex = ++z; $("#current").textContent = w.dataset.title; }
function fromDock(w, id) {
  const a = dockIcon(id).getBoundingClientRect(), b = w.getBoundingClientRect();
  return { opacity: 0, transform: `translate(${a.x + a.width / 2 - b.x - b.width / 2}px,${a.y - b.y - b.height / 2}px) scale(.08)` };
}
function toDock(w, id) {
  const a = dockIcon(id).getBoundingClientRect(), b = w.getBoundingClientRect();
  const x = (a.x + a.width / 2 - b.x) / b.width * 100, dx = a.x + a.width / 2 - b.x - b.width / 2, dy = a.y - b.bottom;
  const shape = (t, l, r, bl, br) => `polygon(${l}% ${t}%, ${r}% ${t}%, ${br}% 100%, ${bl}% 100%)`;
  return [{ clipPath: shape(0, 0, 100, 0, 100), transform: "none", opacity: 1 }, { clipPath: shape(0, 0, 100, x - 5, x + 5), transform: `translate(0px,${dy * .15}px)`, opacity: 1, offset: .4 }, { clipPath: shape(92, x - 6, x + 6, x - 3, x + 3), transform: `translate(0px,${dy + 50}px)`, opacity: .2 }];
}
const bounce = b => anim(b, [0, -28, 0, -12, 0, -4, 0].map(y => ({ transform: `translateY(${y}px)` })), 900, "ease-out");
function openApp(id) {
  const w = win(id); if (!w) return;
  if (w.hidden) {
    w.hidden = false; bounce(dockIcon(id));
    const a = dockIcon(id).getBoundingClientRect(), b = w.getBoundingClientRect();
    anim(w, [{ opacity: 0, transform: `translate(${a.x + a.width / 2 - b.x - b.width / 2}px,${a.y - b.y - b.height / 2}px) scale(.05)`, filter: "blur(10px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], 1000);
    reveal([...w.querySelectorAll(".hello > *, .menubar, h3, .doc, .tile, .clip, .program, form > *")]);
  }
  dockIcon(id).classList.add("on"); focusWin(w);
}
async function closeApp(id, quit) {
  const w = win(id);
  const out = quit ? [{ opacity: 1, transform: "none", filter: "blur(0)" }, { opacity: 0, transform: "scale(.88)", filter: "blur(12px)" }] : toDock(w, id);
  await anim(w, out, quit ? 380 : 800, quit ? smooth : "cubic-bezier(.55,0,.2,1)").finished;
  w.hidden = true; if (!quit) bounce(dockIcon(id));
  if (quit) { dockIcon(id).classList.remove("on"); if (id === "montages") { $("#monitor").replaceChildren(); $("#meta").replaceChildren(); } }
}
function zoomWin(w) {
  const a = w.getBoundingClientRect(); w.classList.toggle("max"); const b = w.getBoundingClientRect();
  anim(w, [{ transformOrigin: "0 0", transform: `translate(${a.x - b.x}px,${a.y - b.y}px) scale(${a.width / b.width},${a.height / b.height})` }, { transformOrigin: "0 0", transform: "none" }], 900);
}
document.querySelectorAll(".win").forEach(w => {
  const id = w.id.slice(2), bar = w.querySelector(".title");
  const dot = (c, label, fn) => el("button", { className: "dot " + c, ariaLabel: label, onclick: fn });
  bar.prepend(dot("red", "Fermer", () => closeApp(id, true)), dot("amber", "Réduire", () => closeApp(id)), dot("green", "Agrandir", () => zoomWin(w)));
  w.addEventListener("pointerdown", () => focusWin(w));
  bar.onpointerdown = e => {
    if (e.target !== bar || w.classList.contains("max") || innerWidth < 700) return;
    const x = e.clientX - w.offsetLeft, y = e.clientY - w.offsetTop; bar.setPointerCapture(e.pointerId);
    bar.onpointermove = m => { w.style.left = m.clientX - x + "px"; w.style.top = Math.max(30, Math.min(innerHeight - 100, m.clientY - y)) + "px"; };
    bar.onpointerup = () => bar.onpointermove = null;
  };
});
document.querySelectorAll("[data-app]").forEach(b => b.onclick = () => openApp(b.dataset.app));
const icons = [...document.querySelectorAll("#dock button")];
$("#dock").onpointermove = e => icons.forEach(b => { const r = b.getBoundingClientRect(), k = Math.max(0, 1 - Math.abs(e.clientX - r.x - r.width / 2) / 140); b.style.setProperty("--s", 1 + k * .55); });
$("#dock").onpointerleave = () => icons.forEach(b => b.style.setProperty("--s", 1));
const tick = () => $("#clock").textContent = new Date().toLocaleString("fr-FR", { weekday: "short", hour: "2-digit", minute: "2-digit" });
tick(); setInterval(tick, 15000);
// Entrée : on plonge dans le O.
[..."btwoscar"].forEach((c, i) => { const s = el("span", { textContent: c, ariaHidden: "true", id: i === 3 ? "o" : "" }); s.style.setProperty("--i", i); $("h1").append(s); });
let entered = false;
const letters = [...$("h1").children];
letters.forEach((l, i) => { l.style.animation = "none"; anim(l, [{ opacity: 0, transform: "translateY(.7em) rotateX(-90deg) scale(.6)", filter: "blur(24px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], 1500, spring, 300 + i * 130); });
anim($("#o"), [{ textShadow: "0 0 0 transparent", scale: 1 }, { textShadow: "0 0 50px var(--sun)", scale: 1.18, offset: .5 }, { textShadow: "0 0 0 transparent", scale: 1 }], 1400, "ease-in-out", 2500);
async function enter() {
  if (entered) return; entered = true;
  letters.forEach(l => l.getAnimations().forEach(a => a.finish()));
  const o = $("#o").getBoundingClientRect(), x = o.x + o.width / 2, y = o.y + o.height * .58, h = $("h1").getBoundingClientRect();
  $("h1").style.transformOrigin = `${x - h.x}px ${y - h.y}px`;
  // Zoom exponentiel : la vitesse perçue reste régulière, et le bureau apparaît dans le trou du O.
  const far = Math.hypot(innerWidth, innerHeight), r0 = o.width * .3, end = far / r0;
  const steps = Array.from({ length: 41 }, (_, i) => { const t = i / 40, e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; return end ** e; });
  const run = (e, frames) => e.animate(frames, { duration: calm ? 1 : 3400, fill: "forwards" });
  run($("h1"), steps.map(k => ({ transform: `scale(${k})` })));
  run($("#intro button"), [{ opacity: 1 }, { opacity: 0, offset: .15 }, { opacity: 0 }]);
  anim($(".wall"), [{ transform: "scale(2.2) rotate(12deg)", filter: "blur(30px)" }, { transform: "none", filter: "blur(0)" }], 4200, smooth);
  await run($("#desk"), steps.map((k, i) => ({ clipPath: `circle(${i ? Math.min(r0 * k, far) : 0}px at ${x}px ${y}px)` }))).finished;
  $("#desk").getAnimations().forEach(a => a.cancel()); $("#desk").style.clipPath = "none"; $("#intro").remove();
  anim($(".top"), [{ transform: "translateY(-100%)" }, { transform: "none" }], 1000);
  anim($("#dock"), [{ translate: "-50% 140%" }, { translate: "-50% 0" }], 1100);
  icons.forEach((b, i) => anim(b, [{ scale: 0, rotate: "-30deg" }, { scale: 1, rotate: "0deg" }], 900, spring, 250 + i * 90));
  setTimeout(() => openApp(location.hash.slice(1) || "bienvenue"), calm ? 0 : 750);
}
if (reduced) $("#intro").append(el("button", { className: "ghost", textContent: calm ? "Activer les animations" : "Réduire les animations", onclick: e => { e.stopPropagation(); store("anim", calm ? "on" : "off"); location.reload(); } }));
$("#intro").onclick = enter;
setTimeout(enter, calm ? 2500 : 4200);
addEventListener("pointermove", e => { if (!calm) $(".wall").style.translate = `${(e.clientX / innerWidth - .5) * -40}px ${(e.clientY / innerHeight - .5) * -40}px`; });
(async () => {
  try {
    const seen = "seen" + new Date().toDateString();
    if (!store(seen)) { await post("/api/visit"); store(seen, 1); }
    const d = await (await fetch("/api/data")).json(), of = (...k) => d.projects.filter(p => k.includes(p.kind));
    $("#visits").textContent = d.visits;
    $("#book").replaceChildren(...d.book.map(e => el("blockquote", {}, e.text, el("br"), el("strong", { textContent: e.name }))));
    of("Affiche").length ? affiches(of("Affiche")) : $("#ps").textContent = "Les premières affiches arrivent bientôt.";
    montages(of("Montage"));
    await galerie(of("Photo", "Vidéo"));
  } catch { for (const id of ["#ps", "#tl", "#grid"]) $(id).textContent = "Impossible de charger les travaux. Recharge la page."; }
})();
document.querySelectorAll("form[data-to]").forEach(f => f.onsubmit = async e => {
  e.preventDefault(); const out = f.querySelector("output");
  try { await post("/api/" + f.dataset.to, Object.fromEntries(new FormData(f))); f.reset(); out.textContent = f.dataset.to === "book" ? "Merci ! Ton mot apparaîtra après validation." : "Message envoyé."; }
  catch { out.textContent = "L’envoi a échoué. Réessaie dans un instant."; }
});
