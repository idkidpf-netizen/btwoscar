const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const post = (url, data) => fetch(url, { method: "POST", body: JSON.stringify(data || {}) }).then(async r => { if (!r.ok) throw 0; return r.json(); });
const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const visitor = store("v") || crypto.randomUUID(); store("v", visitor);
[..."btwoscar"].forEach((c, i) => { const s = el("span", { textContent: c, ariaHidden: "true" }); s.style.setProperty("--i", i); $("h1").append(s); });
addEventListener("scroll", () => $("#head").style.transform = `scaleX(${scrollY / (document.body.scrollHeight - innerHeight || 1)})`, { passive: true });

// Les images sont stockées en morceaux : on les réassemble ici, quel que soit leur poids.
async function assemble(url) {
  const [path, query] = url.split("?"), q = new URLSearchParams(query), parts = [];
  for (let i = 0; i < Number(q.get("n")); i++) {
    const r = await fetch(`${path}/${i}`); if (!r.ok) throw 0; parts.push(await r.blob());
  }
  return URL.createObjectURL(new Blob(parts, { type: q.get("t") }));
}
const cache = new Map();
const src = url => cache.get(url) || cache.set(url, assemble(url)).get(url);
const lazy = new IntersectionObserver(list => list.forEach(async ({ isIntersecting, target }) => {
  if (!isIntersecting) return; lazy.unobserve(target);
  try { target.src = await src(target.dataset.url); } catch { target.alt = "Image indisponible"; }
}), { rootMargin: "300px" });

function card(p) {
  const info = el("div", {}, el("h3", { textContent: p.title }), el("p", { textContent: p.text }));
  if (p.video) info.append(el("p", {}, el("a", { href: p.video, target: "_blank", rel: "noopener", textContent: "Regarder la vidéo" })));
  const like = el("button", { className: "ghost", textContent: `♥ ${p.likes}`, ariaLabel: "Aimer " + p.title, disabled: !!store("l" + p.id) });
  like.onclick = async () => { like.disabled = true; try { const r = await post("/api/like/" + p.id, { visitor }); like.textContent = `♥ ${r.likes}`; store("l" + p.id, 1); } catch { like.disabled = false; } };
  info.append(like);
  const c = el("article", { className: "card in" });
  if (p.image) {
    const img = el("img", { alt: p.title, onclick: () => { if (img.src) { $("#zoom img").src = img.src; $("#zoom").showModal(); } } });
    img.style.minHeight = "120px"; img.onload = () => img.style.minHeight = ""; img.dataset.url = p.image; lazy.observe(img); c.append(img);
  }
  c.append(info);
  c.onpointermove = e => { if (matchMedia("(prefers-reduced-motion:reduce)").matches) return; const r = c.getBoundingClientRect(); c.style.transform = `perspective(700px) rotateY(${(e.clientX - r.left) / r.width * 6 - 3}deg) rotateX(${3 - (e.clientY - r.top) / r.height * 6}deg)`; };
  c.onpointerleave = () => c.style.transform = "";
  return c;
}
(async () => {
  try {
    if (!store("seen" + new Date().toDateString())) { await post("/api/visit"); store("seen" + new Date().toDateString(), 1); }
    const d = await (await fetch("/api/data")).json();
    const show = kind => { const list = d.projects.filter(p => !kind || p.kind === kind); $("#grid").replaceChildren(...list.map(card)); if (!list.length) $("#grid").textContent = "Les premiers travaux arrivent bientôt."; };
    ["", "Affiche", "Montage", "Photo", "Vidéo"].forEach(k => { const b = el("button", { className: "ghost", textContent: k || "Tout", ariaPressed: String(!k) }); b.onclick = () => { document.querySelectorAll("#filters button").forEach(x => x.ariaPressed = String(x === b)); show(k); }; $("#filters").append(b); });
    show("");
    $("#visits").textContent = d.visits;
    $("#book").replaceChildren(...d.book.map(e => el("blockquote", {}, e.text, el("br"), el("strong", { textContent: e.name }))));
  } catch { $("#grid").textContent = "Impossible de charger les travaux. Recharge la page."; }
})();
document.querySelectorAll("form[data-to]").forEach(f => f.onsubmit = async e => {
  e.preventDefault(); const out = f.querySelector("output");
  try { await post("/api/" + f.dataset.to, Object.fromEntries(new FormData(f))); f.reset(); out.textContent = f.dataset.to === "book" ? "Merci ! Ton mot apparaîtra après validation." : "Message envoyé."; }
  catch { out.textContent = "L’envoi a échoué. Réessaie dans un instant."; }
});
