/* The notebook: tabs that flip pages, the writings reader, forms, sound and handwriting toggles.
   Every page has its own address, so links can be shared:
     heimiranda.com/            home
     heimiranda.com/#writings   all writings
     heimiranda.com/#solitude   one piece (its slug from posts.js)
     heimiranda.com/#about      about
     heimiranda.com/#contact    contact */

/* Where the two forms send what people type. Leave empty until a form service is set up;
   paste its address between the quotes and the form starts sending for real. */
const FORMS = {
  note: "",     // "pass me a note" form
  mailing: ""   // "get my scribbles by mail" sign-up (or the Substack link, see below)
};
const SUBSTACK_URL = "https://heimarmiranda.substack.com"; // if set, the mailing sign-up opens Substack with the email filled in

const SITE = "heimiranda";
const POSTS = window.POSTS, Sound = window.Sound;
const PAGES = ["home", "writings", "about", "contact"];

function card(p) {
  const a = document.createElement("a");
  a.className = "post"; a.href = "#" + p.slug;
  a.innerHTML = `<div class="meta">${p.meta}${p.wip ? '<span class="stamp">shh, still writing</span>' : ""}</div><h3>${p.title}</h3><div class="ex">${p.ex}</div><div class="more">read more &rarr;</div>`;
  return a;
}
const homePosts = document.getElementById("home-posts"), allPosts = document.getElementById("all-posts");
POSTS.forEach(p => { homePosts.appendChild(card(p)); allPosts.appendChild(card(p)); });

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let current = "home", busy = false, queued = null;

function show(name, after, instant) {
  if (busy) { queued = [name, after]; return; }
  if (name === current) { after && after(); return; }
  const from = document.getElementById("p-" + current), to = document.getElementById("p-" + name);
  document.querySelectorAll(".tab").forEach(t => t.setAttribute("aria-selected", t.dataset.p === name));
  after && after();
  to.hidden = false; to.classList.add("under");
  to.querySelectorAll(".doodle path, .underline-svg path").forEach(el => { el.style.animation = "none"; el.offsetWidth; el.style.animation = ""; });
  const done = () => {
    from.classList.remove("current", "flip-out"); from.hidden = true;
    to.classList.remove("under"); to.classList.add("current");
    current = name; busy = false;
    if (queued) { const q = queued; queued = null; show(q[0], q[1]); }
  };
  if (reduce || instant) { done(); return; }
  busy = true;
  Sound.fx.flip(); setTimeout(() => Sound.fx.scratch(), 450);
  from.classList.add("flip-out");
  from.addEventListener("animationend", function h(e) { if (e.target !== from) return; from.removeEventListener("animationend", h); done(); });
}

const list = document.getElementById("w-list"), reader = document.getElementById("w-reader");
function fillReader(p) {
  document.getElementById("r-title").textContent = p.title;
  document.getElementById("r-meta").textContent = p.meta;
  const body = document.getElementById("r-body"); body.innerHTML = "";
  if (p.sticker) { const st = document.createElement("img"); st.className = "sticker-img"; st.src = p.sticker.src; st.alt = p.sticker.alt; body.appendChild(st); }
  if (p.img) {
    const fig = document.createElement("figure"); fig.className = "meme";
    fig.innerHTML = '<span class="tape" style="background:var(--tape-p)"></span>';
    const im = document.createElement("img"); im.src = p.img.src; im.alt = p.img.alt; fig.appendChild(im); body.appendChild(fig);
  }
  p.body.forEach(t => { const el = document.createElement("p"); el.innerHTML = t; body.appendChild(el); });
  if (p.wip) { const tbc = document.createElement("p"); tbc.className = "tbc"; tbc.textContent = "to be continued..."; body.appendChild(tbc); }
}
function turnWithin() {
  Sound.fx.flip();
  if (!reduce) document.getElementById("p-writings").animate([{ transform: "rotateY(-12deg)", opacity: .6 }, { transform: "rotateY(0)", opacity: 1 }], { duration: 420, easing: "ease-out" });
}
function openPost(p, instant) {
  const swap = () => { fillReader(p); list.hidden = true; reader.hidden = false; };
  if (current === "writings" && !busy) { swap(); if (!instant) turnWithin(); }
  else show("writings", swap, instant);
  document.title = `${p.title} · ${SITE}`;
}
function closePost(animate) {
  const wasOpen = !reader.hidden;
  reader.hidden = true; list.hidden = false;
  if (animate && wasOpen && current === "writings") turnWithin();
}

/* the address bar decides which page is open */
function route(instant) {
  const key = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
  const p = POSTS.find(x => x.slug === key);
  if (p) { openPost(p, instant); window.scrollTo(0, 0); return; }
  const name = PAGES.includes(key) ? key : "home";
  if (name === "writings") { if (current === "writings") closePost(!instant); else show("writings", () => closePost(false), instant); }
  else show(name, null, instant);
  document.title = name === "home" ? `${SITE} · millennial musings` : `${name} · ${SITE}`;
}
document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => {
  const target = "#" + t.dataset.p;
  if (location.hash === target || (!location.hash && target === "#home")) route(); else location.hash = target;
}));
document.getElementById("w-back").addEventListener("click", () => { location.hash = "#writings"; });
window.addEventListener("hashchange", () => route(false));
route(true);

/* forms */
async function send(form, endpoint, okEl, okText, offText) {
  const msg = document.getElementById(okEl);
  if (!endpoint) { msg.textContent = offText; msg.hidden = false; return; }
  try {
    const r = await fetch(endpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
    if (!r.ok) throw new Error(r.status);
    Sound.fx.fold(); form.reset(); msg.textContent = okText;
  } catch (e) {
    msg.textContent = "that didn't go through. check your connection and try again.";
  }
  msg.hidden = false;
}
document.getElementById("note-form").addEventListener("submit", e => {
  e.preventDefault();
  if (!e.target.reportValidity()) return;
  send(e.target, FORMS.note, "sent", "note folded and tucked away! I'll write back soon.",
    "the note box isn't connected yet. come back soon, or find me on social media.");
});
document.getElementById("mail-form").addEventListener("submit", e => {
  e.preventDefault();
  if (!e.target.reportValidity()) return;
  if (SUBSTACK_URL) {
    const email = document.getElementById("m-email").value;
    const url = `${SUBSTACK_URL.replace(/\/$/, "")}/subscribe?email=${encodeURIComponent(email)}`;
    const msg = document.getElementById("mail-sent");
    msg.textContent = "almost there! finish signing up in the Substack tab that just opened.";
    msg.hidden = false; Sound.fx.fold();
    const tab = window.open(url, "_blank");
    if (tab) tab.opener = null; else location.href = url;   // if the browser blocks new tabs, go there directly
    return;
  }
  send(e.target, FORMS.mailing, "mail-sent", "you're on the list! new pages will find you.",
    "almost! the mailing list opens soon.");
});

/* sound */
const soundBtn = document.getElementById("sound-btn"), soundLabel = document.getElementById("sound-label");
soundBtn.addEventListener("click", async () => {
  if (Sound.on) { Sound.disable(); }
  else if (!(await Sound.enable())) { soundLabel.textContent = "no sound here"; return; }
  soundBtn.setAttribute("aria-pressed", Sound.on); soundLabel.textContent = Sound.on ? "sound on" : "sound off";
  soundBtn.title = Sound.on ? "Turn sound off" : "Turn sound on";
});

/* handwriting: tidied or as written */
const tidyBtn = document.getElementById("hw-tidy"), origBtn = document.getElementById("hw-orig");
function setHand(orig) {
  document.documentElement.classList.toggle("as-written", orig);
  tidyBtn.setAttribute("aria-pressed", !orig); origBtn.setAttribute("aria-pressed", orig);
  try { localStorage.setItem("hw", orig ? "orig" : "tidy"); } catch (e) {}
}
tidyBtn.addEventListener("click", () => setHand(false));
origBtn.addEventListener("click", () => setHand(true));
try { if (localStorage.getItem("hw") === "orig") setHand(true); } catch (e) {}

/* the tarot card peeking out from behind the notebook */
const tarot = document.getElementById("tarot");
if (tarot) tarot.addEventListener("click", () => { tarot.classList.toggle("flipped"); Sound.fx.flick(); });
