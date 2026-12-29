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
const reveal = list => list.forEach((e, i) => anim(e, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], 420, smooth, Math.min(i, 12) * 35));
let origin;
addEventListener("click", e => { const t = e.target.closest(".doc,.tile"); if (t) origin = t.getBoundingClientRect(); }, true);
const cache = new Map();
const PATHS = { close: "M7 7l10 10M17 7L7 17", prev: "M14.500 6l-6 6 6 6", next: "M9.500 6l6 6-6 6", play: "M8 5.500v13l11-6.500z", pause: "M9 6v12M15 6v12", reset: "M5 12a7 7 0 1 0 2.200-5.100M7 3v4h4", cut: "M6 9a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM6 20a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM8 8.500L20 17M8 15.500L20 7" };
const ico = name => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;
function iconButton(name, label, onclick) { const b = el("button", { className: "round", title: label, ariaLabel: label, onclick }); b.innerHTML = ico(name); return b; }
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
  img.onerror = () => { img.onerror = null; img.classList.remove("wait"); img.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 3' width='400' height='300'%3E%3Crect width='4' height='3' fill='%232a437a'/%3E%3C/svg%3E"; };
  if (!url) img.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 3'%3E%3Crect width='4' height='3' fill='%232a437a'/%3E%3C/svg%3E";
  if (url) src(url).then(u => img.src = u).catch(e => { img.alt = `${alt} : erreur ${e.message}`; });
  return img;
}
const youtube = u => (u || "").match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)?.[1];
function player(url, title) {
  const yt = youtube(url), vm = url.match(/vimeo\.com\/(\d+)/), drive = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  const frame = s => el("iframe", { src: s, title, allow: "autoplay; fullscreen", allowFullscreen: true });
  if (yt) return frame(`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&enablejsapi=1&controls=0&rel=0&iv_load_policy=3&playsinline=1`);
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
  const bar = el("div", { className: "bar" }, iconButton("close", "Fermer", shut));
  if (list.length > 1) bar.append(el("div", { className: "pager" }, iconButton("prev", "Précédent", () => go(-1)), el("span", { textContent: `${i + 1} / ${list.length}` }), iconButton("next", "Suivant", () => go(1))));
  d.replaceChildren(bar, content);
  d.onclose = () => d.replaceChildren();
  d.oncancel = e => { e.preventDefault(); shut(); };
  d.onkeydown = e => { if (e.target.matches("input")) return; if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); };
  const main = content.querySelector(".canvas") || content;
  if (!was) {
    d.showModal();
    anim(d, [{ clipPath: inset() }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }], 800, smooth);
    anim(main, [{ transform: "scale(.6)", opacity: 0 }, { transform: "none", opacity: 1 }], 1000, spring, 120);
    reveal([...content.querySelectorAll("aside > *, .tools span")]);
  } else anim(main, [{ transform: "translateX(90px) scale(.96)", opacity: 0 }, { transform: "none", opacity: 1 }], 800);
}
// Outils de retouche « pour le fun » : tout reste dans le navigateur du visiteur.
function studio(art, img) {
  const c = el("canvas"), g = c.getContext("2d"), history = [];
  let tool = "brush", last;
  art.append(c);
  img.addEventListener("load", () => { const k = Math.min(1, 1600 / img.naturalWidth); c.width = img.naturalWidth * k; c.height = img.naturalHeight * k; });
  const color = el("input", { type: "color", value: "#f0cf72", ariaLabel: "Couleur" });
  const size = el("input", { type: "range", min: 2, max: 60, value: 12, ariaLabel: "Taille" });
  const text = el("input", { value: "btwoscar", ariaLabel: "Texte à poser", maxLength: 40 });
  const at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
  const stroke = (a, b) => { g.globalCompositeOperation = tool === "erase" ? "destination-out" : "source-over"; g.strokeStyle = color.value; g.lineWidth = size.value * c.width / 500; g.lineCap = "round"; g.beginPath(); g.moveTo(...a); g.lineTo(a === b ? b[0] + .1 : b[0], b[1]); g.stroke(); };
  c.onpointerdown = e => {
    history.push(g.getImageData(0, 0, c.width, c.height)); if (history.length > 15) history.shift();
    const p = at(e), u = size.value * c.width / 500;
    g.globalCompositeOperation = "source-over"; g.fillStyle = g.strokeStyle = color.value; g.textAlign = "center"; g.textBaseline = "middle";
    if (tool === "text") { g.font = `800 ${u * 4}px "Bricolage Grotesque", sans-serif`; g.fillText(text.value, ...p); }
    else if (tool === "star") { g.font = `${u * 5}px sans-serif`; g.fillText("★", ...p); }
    else if (tool === "circle") { g.lineWidth = u / 2; g.beginPath(); g.arc(...p, u * 3, 0, 7); g.stroke(); }
    else { last = p; c.setPointerCapture(e.pointerId); stroke(p, p); }
  };
  c.onpointermove = e => { if (!last) return; const p = at(e); stroke(last, p); last = p; };
  c.onpointerup = c.onpointercancel = () => last = null;
  const buttons = [["brush", "✎", "Pinceau"], ["erase", "⌫", "Gomme"], ["text", "T", "Texte"], ["circle", "◯", "Cercle"], ["star", "★", "Tampon étoile"]].map(([id, icon, label]) => {
    const b = el("button", { textContent: icon, title: label, ariaLabel: label, ariaPressed: String(id === tool) });
    b.onclick = () => { tool = id; buttons.forEach(x => x.ariaPressed = String(x === b)); };
    return b;
  });
  const undo = el("button", { textContent: "↶", title: "Annuler", ariaLabel: "Annuler", onclick: () => history.length && g.putImageData(history.pop(), 0, 0) });
  const wipe = el("button", { textContent: "✕", title: "Tout effacer", ariaLabel: "Tout effacer", onclick: () => { g.clearRect(0, 0, c.width, c.height); history.length = 0; img.style.filter = ""; } });
  const filters = el("div", { className: "chips" }, ...[["Original", ""], ["Noir et blanc", "grayscale(1)"], ["Sépia", "sepia(1)"], ["Négatif", "invert(1)"], ["Pop", "saturate(2.4) contrast(1.2)"], ["Flou", "blur(6px)"]].map(([n, f]) => el("button", { textContent: n, onclick: () => img.style.filter = f })));
  return { tools: el("div", { className: "tools" }, ...buttons, undo, wipe), options: el("div", {}, el("h3", { textContent: "Couleur et taille" }), color, size, el("h3", { textContent: "Texte" }), text, el("h3", { textContent: "Filtres" }), filters) };
}
// Banc de montage : lecture, vitesse, effets, titre, cutter et réorganisation des clips.
function editingDesk(list) {
  const monitor = $("#monitor"), timeline = $("#tl");
  let razor = false, dragged, muted = false;
  const send = (func, ...args) => {
    const v = monitor.querySelector("video"), f = monitor.querySelector("iframe");
    if (v) { if (func === "playVideo") v.play(); if (func === "pauseVideo") v.pause(); if (func === "setPlaybackRate") v.playbackRate = args[0]; if (func === "mute") v.muted = true; if (func === "unMute") v.muted = false; }
    else f?.contentWindow.postMessage(JSON.stringify({ event: "command", func, args }), "*");
  };
  const chip = (label, fn) => { const b = el("button", { onclick: e => fn(e.currentTarget) }); b.innerHTML = label; return b; };
  const title = el("input", { placeholder: "Ajouter un titre", ariaLabel: "Titre sur la vidéo", maxLength: 40, oninput: e => $("#overlay").textContent = e.target.value });
  const effects = [["Normal", ""], ["N&B", "grayscale(1)"], ["Cinéma", "contrast(1.25) saturate(.75)"], ["VHS", "sepia(.4) saturate(2) hue-rotate(-12deg) blur(.6px)"], ["Négatif", "invert(1)"]];
  const cut = chip(ico("cut") + "Cutter", b => { razor = !razor; b.ariaPressed = String(razor); });
  $("#toolbar")?.remove();
  $(".program").after(el("div", { id: "toolbar", className: "chips" },
    chip(ico("play") + "Lecture", () => send("playVideo")), chip(ico("pause") + "Pause", () => send("pauseVideo")),
    ...[.5, 1, 2].map(n => chip(`${n}×`, () => send("setPlaybackRate", n))),
    chip("Son", () => send((muted = !muted) ? "mute" : "unMute")),
    ...effects.map(([n, f]) => chip(n, () => monitor.style.filter = f)),
    title, cut, chip(ico("prev") + "Déplacer", () => move(-1)), chip("Déplacer" + ico("next"), () => move(1)), chip(ico("reset") + "Réinitialiser", () => { monitor.style.filter = ""; title.value = ""; $("#overlay").textContent = ""; montages(list); })));
  function move(step) {
    const clip = timeline.querySelector('.clip[aria-pressed="true"]');
    const other = step < 0 ? clip?.previousElementSibling : clip?.nextElementSibling;
    if (other) step < 0 ? other.before(clip) : other.after(clip);
  }
  const wire = clip => {
    const play = clip.onclick; clip.draggable = true;
    clip.onclick = e => {
      if (!razor) return play(e);
      const r = clip.getBoundingClientRect(), part = Math.min(.8, Math.max(.2, (e.clientX - r.left) / r.width)), g = Number(clip.style.getPropertyValue("--g") || 1);
      const twin = clip.cloneNode(true); twin.onclick = play; wire(twin);
      clip.style.setProperty("--g", g * part); twin.style.setProperty("--g", g * (1 - part)); clip.after(twin);
      anim(twin, [{ transform: "translateX(24px)" }, { transform: "none" }], 700);
    };
    clip.ondragstart = e => { dragged = clip; e.dataTransfer.setData("text", ""); };
    clip.ondragover = e => e.preventDefault();
    clip.ondrop = e => { e.preventDefault(); if (!dragged || dragged === clip) return; const r = clip.getBoundingClientRect(); e.clientX > r.x + r.width / 2 ? clip.after(dragged) : clip.before(dragged); anim(dragged, [{ transform: "scale(.7)" }, { transform: "none" }], 700); };
  };
  timeline.querySelectorAll(".clip").forEach(wire);
}
function affiches(list) {
  const open = i => {
    const p = list[i], img = picture(p.image, p.title);
    const zoom = el("input", { type: "range", min: 40, max: 250, value: 100, ariaLabel: "Zoom", oninput: e => art.style.scale = e.target.value / 100 });
    const art = el("div", { className: "art" }, img), { tools, options } = studio(art, img);
    const layers = el("ul", {}, ...list.map((x, j) => el("li", {}, el("button", { className: "layer", textContent: x.title, ariaPressed: String(i === j), onclick: () => open(j) }))));
    const side = el("aside", {}, el("h3", { textContent: "Propriétés" }), el("p", { textContent: p.title }), el("p", { textContent: p.text }), likeButton(p), options, el("h3", { textContent: "Zoom" }), zoom, el("h3", { textContent: "Calques" }), layers);
    modal(el("div", { className: "editor" }, tools, el("div", { className: "canvas" }, art), side), list, i, open);
  };
  $("#ps").replaceChildren(...list.map((p, i) => el("button", { className: "doc rise", onclick: () => open(i) }, picture(p.image, p.title), el("span", { textContent: p.title }))));
}
async function galerie(projects) {
  const drive = await fetch("/drive").then(r => r.ok ? r.json() : { files: [] }).catch(() => ({ files: [] }));
  const list = [...(drive.files || []).map(f => ({ title: f.name, image: `https://drive.google.com/thumbnail?id=${f.id}&sz=w600`, full: `https://drive.google.com/thumbnail?id=${f.id}&sz=w2400`, kind: f.mimeType.startsWith("video/") ? "Vidéo" : "Photo", date: Date.parse(f.createdTime), video: f.mimeType.startsWith("video/") ? `https://drive.google.com/file/d/${f.id}/preview` : "" })), ...projects];
  const open = i => { const p = list[i]; modal(el("div", { className: "stage" }, p.video ? player(p.video, p.title) : picture(p.full || p.image, p.title)), list, i, open); };
  $("#grid").replaceChildren(...list.map((p, i) => el("button", { className: "tile rise" + (p.video ? " isvideo" : ""), ariaLabel: p.title, onclick: () => open(i) }, picture(p.image, p.title))));
  if (!list.length) $("#grid").textContent = "La galerie se remplit bientôt.";
  $("#size").oninput = e => $("#grid").style.setProperty("--tile", e.target.value + "px");
  return list.filter(p => !p.id);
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
  editingDesk(list);
}
// Bureau : fenêtres, icônes et dock.
const NAMES = { notes: "Bloc-notes", affiches: "Graphic Design", montages: "Montages", galerie: "Galerie", finder: "Finder", contact: "Mail", livre: "Livre d’or" };
const win = id => document.getElementById("w-" + id), icon = id => $(`#icons [data-app="${id}"]`);
const phone = () => innerWidth < 700;
let top_ = 10;
function focusWin(w) { w.style.zIndex = ++top_; $("#current").textContent = w.dataset.title; }
function towards(w, id) {
  const a = (dockOf(id) || icon(id) || $("#dock")).getBoundingClientRect(), b = w.getBoundingClientRect();
  return { opacity: 0, transform: `translate(${a.x + a.width / 2 - b.x - b.width / 2}px,${a.y + a.height / 2 - b.y - b.height / 2}px) scale(.1)` };
}
const dockOf = id => id === "contact" ? $(".d-mail") : $(`#open [data-app="${id}"]`);
function addDock(id) {
  if (id === "contact") return $(".d-mail").classList.add("on");
  if (dockOf(id)) return;
  const b = el("button", { className: "running on", title: NAMES[id], ariaLabel: NAMES[id], onclick: () => openApp(id) }, el("img", { src: id.startsWith("dossier") ? "/icons/app-folder.svg" : `/icons/app-${id}.svg`, alt: "" }));
  b.dataset.app = id; $("#open").append(b);
  anim(b, [{ transform: "scale(0)" }, { transform: "scale(1.2)", offset: .7 }, { transform: "none" }], 450, "ease-out");
}
function openApp(id) {
  const w = win(id); if (!w) return;
  if (w.hidden) {
    w.hidden = false;
    anim(w, [towards(w, id), { opacity: 1, transform: "none" }], 420, smooth);
    addDock(id);
  }
  focusWin(w);
}
async function closeApp(id, quit) {
  const w = win(id);
  await anim(w, [{ opacity: 1, transform: "none" }, quit ? { opacity: 0, transform: "scale(.96)" } : towards(w, id)], quit ? 160 : 380, smooth).finished;
  w.hidden = true; $("#current").textContent = "Bureau";
  if (quit) { $(`#open [data-app="${id}"]`)?.remove(); if (id === "contact") $(".d-mail").classList.remove("on"); }
  if (id === "montages") { $("#monitor").replaceChildren(el("p", { textContent: "Choisis un clip dans la timeline." })); $("#meta").replaceChildren(); }
}
function setupWin(w, n) {
  const id = w.id.slice(2), bar = w.querySelector(".title");
  w.style.left = `max(12px, ${5 + n * 3}vw)`; w.style.top = 44 + n * 12 + "px";
  const dot = (c, label, fn) => el("button", { className: "dot " + c, ariaLabel: label, title: label, onclick: fn });
  bar.prepend(el("div", { className: "lights" }, dot("red", "Fermer", () => closeApp(id, true)), dot("amber", "Réduire", () => closeApp(id)), dot("green", "Agrandir", () => w.classList.toggle("max"))));
  w.addEventListener("pointerdown", () => focusWin(w));
  bar.onpointerdown = e => {
    if (e.target.closest("button") || w.classList.contains("max") || phone()) return;
    const x = e.clientX - w.offsetLeft, y = e.clientY - w.offsetTop; bar.setPointerCapture(e.pointerId);
    bar.onpointermove = m => { w.style.left = Math.max(80 - w.offsetWidth, Math.min(innerWidth - 80, m.clientX - x)) + "px"; w.style.top = Math.max(30, Math.min(innerHeight - 120, m.clientY - y)) + "px"; };
    bar.onpointerup = bar.onpointercancel = () => bar.onpointermove = null;
  };
}
document.querySelectorAll(".win").forEach(setupWin);
document.querySelectorAll(".menus [data-app], #dock [data-app]").forEach(b => b.onclick = () => openApp(b.dataset.app));
function toast(message) { const t = $("#toast"); t.textContent = message; t.hidden = false; clearTimeout(t.timer); t.timer = setTimeout(() => t.hidden = true, 5000); anim(t, [{ transform: "translateX(120%)" }, { transform: "none" }], 450, smooth); }
$("#discord").onclick = async () => { try { await navigator.clipboard.writeText("16bp"); toast("Pseudo « 16bp » copié. Ajoute-moi sur Discord !"); } catch { toast("Ajoute-moi sur Discord : 16bp"); } };
const tick = () => { const d = new Date(); $("#clock").textContent = `${d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })}  ${d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`; };
tick(); setInterval(tick, 5000);
// Finder : tout ce qui a été publié, rangé par mois.
const monthOf = p => p.when || new Date(p.date).toISOString().slice(0, 7);
let all = [], filter = "", newest = true;
function finder() {
  const list = all.filter(p => !filter || p.kind === filter).sort((a, b) => (monthOf(a).localeCompare(monthOf(b)) || a.date - b.date) * (newest ? -1 : 1));
  const open = i => { const p = list[i]; modal(el("div", { className: "stage" }, p.video ? player(p.video, p.title) : picture(p.full || p.image, p.title), el("h3", { textContent: p.title }), el("p", { textContent: p.text || "" })), list, i, open); };
  const out = []; let month;
  list.forEach((p, i) => {
    if (monthOf(p) !== month) { month = monthOf(p); out.push(el("h3", { textContent: new Date(month + "-15").toLocaleDateString("fr-FR", { month: "long", year: "numeric" }) }), el("div", { className: "files" })); }
    const yt = youtube(p.video);
    out.at(-1).append(el("button", { className: "file tile", onclick: () => open(i) }, picture(p.image || (yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : ""), p.title), el("span", { textContent: p.title }), el("small", { textContent: p.kind === "Affiche" ? "Graphic Design" : p.kind })));
  });
  $("#files").replaceChildren(...out);
  if (!list.length) $("#files").textContent = "Ce dossier est encore vide.";
}
document.querySelectorAll("[data-filter]").forEach(b => b.onclick = () => { filter = b.dataset.filter; document.querySelectorAll("[data-filter]").forEach(x => x.ariaPressed = String(x === b)); finder(); });
$("#order").onclick = e => { newest = !newest; e.target.textContent = newest ? "Du plus récent au plus ancien" : "Du plus ancien au plus récent"; finder(); };
// Entrée par le « o ».
[..."btwoscar"].forEach((c, i) => $("#intro h1").append(el("span", { textContent: c, ariaHidden: "true", id: i === 3 ? "o" : "" })));
const letters = [...$("#intro h1").children];
letters.forEach((l, i) => anim(l, [{ opacity: 0, transform: "translateY(.3em)" }, { opacity: 1, transform: "none" }], 700, smooth, 150 + i * 70));
let entered = false;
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
  anim($("#desk"), [{ transform: "scale(1.08)" }, { transform: "none" }], DURATION, smooth);
  await new Promise(done => { let start; requestAnimationFrame(function frame(now) { start ??= now; const t = Math.min(1, (now - start) / DURATION); draw(t); t < 1 ? requestAnimationFrame(frame) : done(); }); });
  $("#intro").remove();
  openApp(location.hash.slice(1));
}
$("#intro").onclick = enter;
setTimeout(enter, 2200);
(async () => {
  try {
    const seen = "seen" + new Date().toDateString();
    if (!store(seen)) { await post("/api/visit"); store(seen, 1); }
    const res = await fetch("/api/data"); if (!res.ok) throw Error(res.status);
    const d = await res.json(), of = (...k) => d.projects.filter(p => k.includes(p.kind));
    $("#visits").textContent = d.visits;
    $("#book").replaceChildren(...d.book.map(e => el("blockquote", {}, e.text, el("br"), el("strong", { textContent: e.name }))));
    of("Affiche").length ? affiches(of("Affiche")) : $("#ps").textContent = "Les premiers visuels arrivent bientôt.";
    montages(of("Montage"));
    all = d.projects; finder();
    const extra = await galerie(of("Photo", "Vidéo"));
    all = [...d.projects, ...extra]; finder();
  } catch { for (const id of ["#ps", "#tl", "#grid", "#files"]) $(id).textContent = "Impossible de charger les travaux. Recharge la page."; }
})();
document.querySelectorAll("form[data-to]").forEach(f => f.onsubmit = async e => {
  e.preventDefault(); const out = f.querySelector("output");
  try { await post("/api/" + f.dataset.to, Object.fromEntries(new FormData(f))); f.reset(); out.textContent = f.dataset.to === "book" ? "Merci ! Ton mot apparaîtra après validation." : "Message envoyé."; }
  catch { out.textContent = "L’envoi a échoué. Réessaie dans un instant."; }
});

$("#mail").onsubmit = e => {
  e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f));
  const subject = `Message de ${d.name} depuis btwoscar`, body = `${d.text}\n\n${d.name}\n${d.email}`;
  if (matchMedia("(pointer:coarse)").matches) location.href = `mailto:btwoscar444@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  else window.open("https://mail.google.com/mail/?" + new URLSearchParams({ view: "cm", fs: 1, to: "btwoscar444@gmail.com", su: subject, body }), "_blank", "noopener");
  post("/api/message", d).catch(() => {});
  f.querySelector("output").textContent = "Ton message est prêt dans ta messagerie : clique sur Envoyer.";
};

// Bureau libre : icônes déplaçables, dossiers, fonds d’écran. Rien n’est enregistré.
const desktop = $("#icons"), folders = new Map();
let folderCount = 0, wallpaper = 0;
function free() {
  if (desktop.classList.contains("free")) return;
  const items = [...desktop.children], spots = items.map(b => b.getBoundingClientRect());
  desktop.classList.add("free");
  const base = desktop.getBoundingClientRect();
  items.forEach((b, i) => { b.style.left = spots[i].x - base.x + "px"; b.style.top = spots[i].y - base.y + "px"; });
}
function tidy() { desktop.classList.remove("free"); [...desktop.children].forEach(b => b.style.left = b.style.top = ""); }
function place(b, x = 16, y = 16) {
  desktop.append(b);
  if (!desktop.classList.contains("free")) return;
  b.style.left = Math.max(0, Math.min(desktop.clientWidth - 100, x)) + "px"; b.style.top = Math.max(0, Math.min(desktop.clientHeight - 100, y)) + "px";
}
function movable(b) {
  let moved = false;
  b.onpointerdown = e => {
    if (e.button) return;
    const sx = e.clientX, sy = e.clientY; let dx, dy; moved = false;
    b.setPointerCapture(e.pointerId);
    b.onpointermove = m => {
      if (!moved) {
        if (Math.hypot(m.clientX - sx, m.clientY - sy) < 8) return;
        free(); moved = true; dx = sx - b.offsetLeft; dy = sy - b.offsetTop;
      }
      b.style.left = Math.max(0, Math.min(desktop.clientWidth - b.offsetWidth, m.clientX - dx)) + "px"; b.style.top = Math.max(0, Math.min(desktop.clientHeight - b.offsetHeight, m.clientY - dy)) + "px";
    };
    b.onpointerup = b.onpointercancel = () => {
      b.onpointermove = null;
      if (!moved || folders.has(b.dataset.app)) return;
      const a = b.getBoundingClientRect(), cx = a.x + a.width / 2, cy = a.y + a.height / 2;
      const target = [...desktop.children].find(f => { if (!folders.has(f.dataset.app)) return false; const r = f.getBoundingClientRect(); return cx > r.left && cx < r.right && cy > r.top && cy < r.bottom; });
      if (target) { const id = target.dataset.app; b.remove(); folders.get(id).push(b); renderFolder(id); toast(`Rangé dans « ${NAMES[id]} »`); }
    };
  };
  b.onclick = () => { if (moved) { moved = false; return; } openApp(b.dataset.app); };
}
[...desktop.children].forEach(movable);
function renderFolder(id) {
  const items = folders.get(id), list = win(id).querySelector(".files");
  list.replaceChildren(...items.map(b => el("div", { className: "file" },
    el("button", { className: "open", onclick: () => openApp(b.dataset.app) }, el("img", { src: b.querySelector("img").src, alt: "" }), el("span", { textContent: NAMES[b.dataset.app] || b.textContent })),
    el("button", { textContent: "Sortir", onclick: () => { items.splice(items.indexOf(b), 1); place(b); renderFolder(id); } }))));
  if (!items.length) list.textContent = "Glisse une icône du bureau sur ce dossier.";
}
function newFolder() {
  const id = `dossier${++folderCount}`; NAMES[id] = `Dossier ${folderCount}`; folders.set(id, []);
  const label = el("span", { textContent: NAMES[id] });
  const b = el("button", {}, el("img", { className: "ic", src: "/icons/app-folder.svg", alt: "", draggable: false }), label); b.dataset.app = id;
  const title = el("b", { textContent: NAMES[id] });
  const name = el("input", { value: NAMES[id], maxLength: 24, ariaLabel: "Nom du dossier", oninput: () => { NAMES[id] = name.value.trim() || "Dossier"; label.textContent = title.textContent = w.dataset.title = NAMES[id]; const d = dockOf(id); if (d) d.title = d.ariaLabel = NAMES[id]; } });
  const remove = el("button", { textContent: "Supprimer le dossier", onclick: async () => { await closeApp(id, true); folders.get(id).forEach(x => place(x)); folders.delete(id); b.remove(); w.remove(); } });
  const w = el("div", { className: "win small", id: "w-" + id, hidden: true }, el("div", { className: "title" }, title), el("div", { className: "body" }, name, el("div", { className: "files" }), remove));
  w.dataset.title = NAMES[id];
  $("#desk").insertBefore(w, $("#dock")); setupWin(w, folderCount);
  movable(b); place(b, 24, 24 + (folderCount - 1) % 4 * 100); renderFolder(id);
}
const menu = $("#ctx");
function showMenu(x, y) { menu.hidden = false; menu.style.left = Math.min(x, innerWidth - menu.offsetWidth - 8) + "px"; menu.style.top = Math.min(y, innerHeight - menu.offsetHeight - 8) + "px"; }
$("#desk").oncontextmenu = e => { if (e.target.closest(".win, #dock, .top")) return; e.preventDefault(); showMenu(e.clientX, e.clientY); };
$("#more").onclick = e => { e.stopPropagation(); menu.hidden ? showMenu(innerWidth, 32) : menu.hidden = true; };
addEventListener("pointerdown", e => { if (!e.target.closest("#ctx, #more")) menu.hidden = true; });
menu.onclick = e => {
  const action = e.target.dataset.action; if (!action) return; menu.hidden = true;
  if (action === "folder") newFolder();
  if (action === "note") openApp("notes");
  if (action === "tidy") tidy();
  if (action === "wall") $(".wallpaper").dataset.theme = wallpaper = (wallpaper + 1) % 3;
};
let width = innerWidth;
addEventListener("resize", () => { if (innerWidth !== width) { width = innerWidth; tidy(); } });
