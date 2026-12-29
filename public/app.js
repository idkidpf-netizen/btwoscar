const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const post = (url, data) => fetch(url, { method: "POST", body: JSON.stringify(data || {}) }).then(async r => { if (!r.ok) throw 0; return r.json(); });
const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const visitor = store("v") || crypto.randomUUID(); store("v", visitor);
const page = document.body.dataset.page;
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
  const d = $("#view"), close = el("button", { className: "ghost", textContent: "Fermer", onclick: () => d.close() });
  const bar = el("div", { className: "bar" }, close);
  if (list.length > 1) bar.append(el("button", { className: "ghost", textContent: "Précédent", onclick: () => open((i - 1 + list.length) % list.length) }), el("button", { className: "ghost", textContent: "Suivant", onclick: () => open((i + 1) % list.length) }));
  d.replaceChildren(bar, content);
  d.onclose = () => d.replaceChildren();
  d.onkeydown = e => { if (e.key === "ArrowLeft") open((i - 1 + list.length) % list.length); if (e.key === "ArrowRight") open((i + 1) % list.length); };
  if (!d.open) d.showModal();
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
  $("#grid").replaceChildren(...list.map((p, i) => el("button", { className: "doc rise", onclick: () => open(i) }, picture(p.image, p.title), el("span", { textContent: p.title }))));
}
function montages(list) {
  const open = i => { const p = list[i]; modal(el("div", { className: "stage" }, p.video ? player(p.video, p.title) : picture(p.image, p.title), el("h3", { textContent: p.title }), el("p", { textContent: p.text }), likeButton(p)), list, i, open); };
  const tracks = [];
  list.forEach((p, i) => {
    if (i % 5 === 0) tracks.push(el("div", { className: "track" }));
    const yt = youtube(p.video), thumb = picture(p.image || (yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : ""), p.title);
    tracks.at(-1).append(el("button", { className: "clip rise", onclick: () => open(i) }, thumb, el("span", { textContent: p.title })));
  });
  $("#grid").replaceChildren(...tracks);
}
async function galerie(projects) {
  const drive = await fetch("/drive").then(r => r.ok ? r.json() : { files: [] }).catch(() => ({ files: [] }));
  const list = [...(drive.files || []).map(f => ({ title: f.name, image: `https://drive.google.com/thumbnail?id=${f.id}&sz=w600`, full: `https://drive.google.com/thumbnail?id=${f.id}&sz=w2400`, video: f.mimeType.startsWith("video/") ? `https://drive.google.com/file/d/${f.id}/preview` : "" })), ...projects];
  const open = i => { const p = list[i]; modal(el("div", { className: "stage" }, p.video ? player(p.video, p.title) : picture(p.full || p.image, p.title)), list, i, open); };
  $("#grid").replaceChildren(...list.map((p, i) => el("button", { className: "tile rise" + (p.video ? " isvideo" : ""), ariaLabel: p.title, onclick: () => open(i) }, picture(p.image, p.title))));
  if (!list.length) $("#grid").textContent = "La galerie se remplit bientôt.";
  $("#size").oninput = e => $("#grid").style.setProperty("--tile", e.target.value + "px");
}
if (page === "home") [..."btwoscar"].forEach((c, i) => { const s = el("span", { textContent: c, ariaHidden: "true" }); s.style.setProperty("--i", i); $("h1").append(s); });
addEventListener("pointermove", e => { document.body.style.setProperty("--x", e.clientX + "px"); document.body.style.setProperty("--y", e.clientY + "px"); });
(async () => {
  try {
    const seen = "seen" + new Date().toDateString();
    if (!store(seen)) { await post("/api/visit"); store(seen, 1); }
    const d = await (await fetch("/api/data")).json(), of = (...k) => d.projects.filter(p => k.includes(p.kind));
    if (page === "home") {
      $("#visits").textContent = d.visits;
      $("#book").replaceChildren(...d.book.map(e => el("blockquote", {}, e.text, el("br"), el("strong", { textContent: e.name }))));
    }
    if (page === "affiches") of("Affiche").length ? affiches(of("Affiche")) : $("#grid").textContent = "Les premières affiches arrivent bientôt.";
    if (page === "montages") of("Montage").length ? montages(of("Montage")) : $("#grid").textContent = "La timeline est encore vide.";
    if (page === "galerie") await galerie(of("Photo", "Vidéo"));
  } catch { if ($("#grid")) $("#grid").textContent = "Impossible de charger les travaux. Recharge la page."; }
})();
document.querySelectorAll("form[data-to]").forEach(f => f.onsubmit = async e => {
  e.preventDefault(); const out = f.querySelector("output");
  try { await post("/api/" + f.dataset.to, Object.fromEntries(new FormData(f))); f.reset(); out.textContent = f.dataset.to === "book" ? "Merci ! Ton mot apparaîtra après validation." : "Message envoyé."; }
  catch { out.textContent = "L’envoi a échoué. Réessaie dans un instant."; }
});
