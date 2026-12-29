const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const post = (url, data) => fetch(url, { method: "POST", body: JSON.stringify(data || {}) }).then(async r => { if (!r.ok) throw 0; return r.json(); });
const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const visitor = store("v") || crypto.randomUUID(); store("v", visitor);
const calm = false;
document.documentElement.classList.add("motion");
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
// Espaces : chaque onglet remplace tout le site (décor, titre, adresse).
const NAMES = { home: "Accueil", affiches: "Affiches", montages: "Montages", galerie: "Galerie", contact: "Contact", livre: "Livre d’or" };
const space = id => document.getElementById("s-" + id);
let current = "home", stack = 1;
function slide() {
  const b = $(`#tabs [data-go="${current}"]`), p = $("#pill");
  p.style.width = b.offsetWidth + "px"; p.style.translate = b.offsetLeft + "px";
  $("#tabs").scrollTo({ left: b.offsetLeft - 60, behavior: "smooth" });
}
function go(id, event) {
  if (!NAMES[id] || id === current) return;
  const old = space(current), next = space(id), x = event?.clientX ?? innerWidth / 2, y = event?.clientY ?? 40;
  current = id;
  if (id !== "montages") { $("#monitor").replaceChildren(); $("#meta").replaceChildren(); }
  next.hidden = false; next.style.zIndex = ++stack; next.scrollTop = 0;
  document.body.dataset.space = id;
  document.title = `${NAMES[id]} · btwoscar`;
  history.replaceState(null, "", id === "home" ? "/" : "#" + id);
  slide();
  anim(old, [{ transform: "none", filter: "blur(0)" }, { transform: "scale(.88)", filter: "blur(18px)" }], 1100, smooth);
  anim(next, [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${Math.hypot(innerWidth, innerHeight)}px at ${x}px ${y}px)` }], 1100, smooth)
    .finished.then(() => { if (current !== old.id.slice(2)) old.hidden = true; });
  reveal([...next.querySelectorAll("h1, .lead, .app, .menubar, h3, .doc, .tile, .clip, .program, form > *, blockquote")]);
}
document.querySelectorAll("[data-go]").forEach(b => b.onclick = e => go(b.dataset.go, e));
addEventListener("resize", slide);
// Reflet du verre qui suit le pointeur.
addEventListener("pointermove", e => { const g = e.target.closest(".glass, button"); if (!g) return; const r = g.getBoundingClientRect(); g.style.setProperty("--mx", e.clientX - r.x + "px"); g.style.setProperty("--my", e.clientY - r.y + "px"); });
const tick = () => $("#clock").textContent = new Date().toLocaleString("fr-FR", { weekday: "short", hour: "2-digit", minute: "2-digit" });
tick(); setInterval(tick, 15000);
// Entrée : on plonge dans le O.
[..."btwoscar"].forEach((c, i) => { const s = el("span", { textContent: c, ariaHidden: "true", id: i === 3 ? "o" : "" }); s.style.setProperty("--i", i); $("#intro h1").append(s); });
let entered = false;
const letters = [...$("#intro h1").children];
letters.forEach((l, i) => { l.style.animation = "none"; anim(l, [{ opacity: 0, transform: "translateY(.7em) rotateX(-90deg) scale(.6)", filter: "blur(24px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], 1500, spring, 300 + i * 130); });
anim($("#o"), [{ scale: 1 }, { scale: 1.12, offset: .5 }, { scale: 1 }], 800, "ease-in-out", 1800);
// Zoom dessiné sur un canvas : texte net, et le trou du O avance exactement avec lui.
async function enter() {
  if (entered) return; entered = true;
  letters.forEach(l => l.getAnimations().forEach(a => a.finish()));
  await document.fonts.ready;
  const W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio, 2);
  const c = el("canvas", { width: W * dpr, height: H * dpr }), g = c.getContext("2d"), css = getComputedStyle($("#intro h1"));
  c.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  g.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
  const glyphs = letters.map(l => { const r = l.getBoundingClientRect(), t = l.textContent, m = g.measureText(t); return { t, m, x: r.left, y: r.top + (r.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent, color: getComputedStyle(l).color }; });
  const o = glyphs[3], x = o.x + (o.m.actualBoundingBoxRight - o.m.actualBoundingBoxLeft) / 2, y = o.y - (o.m.actualBoundingBoxAscent - o.m.actualBoundingBoxDescent) / 2;
  const rx = (o.m.actualBoundingBoxRight + o.m.actualBoundingBoxLeft) * .217, ry = (o.m.actualBoundingBoxAscent + o.m.actualBoundingBoxDescent) * .29;
  const end = Math.hypot(W, H) / Math.min(rx, ry) * 1.05, bg = getComputedStyle(document.body).backgroundColor, DURATION = 1700;
  function draw(t) {
    const k = end ** (t * t * (3 - 2 * t)), open = Math.min(1, t * 4);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = "source-over";
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.translate(x, y); g.scale(k, k); g.translate(-x, -y);
    for (const q of glyphs) { g.fillStyle = q.color; g.fillText(q.t, q.x, q.y); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = "destination-out";
    g.beginPath(); g.ellipse(x, y, rx * k * open, ry * k * open, 0, 0, Math.PI * 2); g.fill();
  }
  draw(0);
  $("#intro").replaceChildren(c); $("#desk").style.clipPath = "none";
  slide();
  anim($("#s-home"), [{ transform: "scale(1.18)" }, { transform: "none" }], DURATION + 300, smooth);
  anim($("#tabs"), [{ translate: "-50% -160%", scale: .6 }, { translate: "-50% 0", scale: 1 }], 900, spring, DURATION * .7);
  await new Promise(done => {
    let start;
    requestAnimationFrame(function frame(now) {
      start ??= now; const t = Math.min(1, (now - start) / DURATION);
      draw(t); t < 1 ? requestAnimationFrame(frame) : done();
    });
  });
  $("#intro").remove();
  go(location.hash.slice(1));
}
$("#intro").onclick = enter;
setTimeout(enter, 2800);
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
