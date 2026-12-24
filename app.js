import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY, VAPID_PUBLIC_KEY } from "./config.js";
import { T, getLang, setLang, applyDir, errText, errCodes, LANGS, setGenders, gtx, READY_NOTES, dayWord } from "./i18n.js";
applyDir();

// 🎨 ألوان التطبيق حسب جنس المستخدم (تُحفظ لتظهر فوراً عند الفتح)
function applyTheme(g) {
  const v = g === "m" || g === "f" ? g : "";
  document.documentElement.dataset.theme = v;
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = v === "m" ? "#060a12" : v === "f" ? "#fff4f8" : "#0e0709";
  try { localStorage.setItem("ht_theme", v); } catch {}
}
try { applyTheme(localStorage.getItem("ht_theme")); } catch {}
const gOf = (u) => (u === state?.me?.username ? state.me.gender : state?.couple?.partner_gender);

const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const app = document.getElementById("app");
const EMAIL_DOMAIN = "users.htapp.example.com"; // بريد داخلي وهمي: المستخدم يرى اسم المستخدم فقط

let state = null;   // my_state()
// 🃏 الرجوع من البلوت: مباشرة إلى «الألعاب» بدون شاشة البداية
const BACK_TAB = (() => { try { const t = sessionStorage.getItem("ht_back"); sessionStorage.removeItem("ht_back"); return t; } catch { return null; } })();
if (BACK_TAB) document.getElementById("splash")?.classList.add("hide", "instant");
let tab = BACK_TAB || "today";

// ---------- أدوات ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = (sel) => app.querySelector(sel);

// أيقونات خطية (بدل الإيموجي في الواجهة)
const P = {
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  check: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  x: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  user: '<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  alarm: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M5 3 2 6M22 6l-3-3M6.38 18.7 4 21M17.64 18.67 20 21"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  game: '<path d="M6 11h4M8 9v4M15 12h.01M18 10h.01"/><path d="M17.32 5H6.68a4 4 0 0 0-3.98 3.59C2.6 9.42 2 14.46 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.41-1.41A2 2 0 0 1 9.83 16h4.34a2 2 0 0 1 1.41.59L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.54-.6-6.58-.69-7.26A4 4 0 0 0 17.32 5z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
};
const icon = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const heartIc = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`;
const brand = `<div class="brand"><img src="icon-192.png" alt=""><span class="logo">H❤️‍🔥T</span></div>`;

function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 3200);
}

function errMsg(e) {
  const m = String(e?.message || e?.error || e || "");
  if (e?.userFacing) return m; // رسالة جاهزة للمستخدم
  if (!navigator.onLine || /Failed to fetch|Load failed|NetworkError|network error|fetch failed|FunctionsFetchError/i.test(m)) return T("offline");
  const key = errCodes().find((k) => m.includes(k));
  if (key) return errText(key);
  if (m.includes("Invalid login")) return T("invalidLogin");
  if (m.includes("Password should") || m.includes("password")) return T("weakPassword");
  if (m.includes("rate limit") || m.includes("Too many")) return T("rateLimit");
  return T("errPrefix") + m;
}
const uerr = (msg) => Object.assign(new Error(msg), { userFacing: true });

// ---------- اختيار اللغة ----------
function langPicker() {
  return `<div class="lang-picker" role="group" aria-label="${T("language")}">
    ${LANGS.map((l) => `<button type="button" class="${l.code === getLang() ? "on" : ""}" data-lang="${l.code}">${l.label}</button>`).join("")}
  </div>`;
}
function bindLangPicker(after) {
  app.querySelectorAll("[data-lang]").forEach((b) => (b.onclick = async () => {
    setLang(b.dataset.lang);
    if (state?.me) { try { await rpc("set_lang", { l: b.dataset.lang }); state.me.lang = b.dataset.lang; } catch {} }
    updateSplashText();
    after();
  }));
}
function updateSplashText() {
  const d = document.querySelector("#splash .dedication");
  if (d) d.textContent = T("dedication");
}

async function rpc(name, args) {
  const { data, error } = await sb.rpc(name, args);
  if (error) throw error;
  return data;
}

function busy(btn, on, label) {
  if (!btn) return;
  if (on) { btn.dataset.l = btn.innerHTML; btn.textContent = label || "..."; btn.disabled = true; }
  else { btn.innerHTML = btn.dataset.l || btn.innerHTML; btn.disabled = false; }
}

// ---------- التوجيه ----------
async function route() {
  if (SUPABASE_URL.includes("YOUR-PROJECT")) {
    app.innerHTML = `<div class="card center" style="margin-top:40px"><p class="big">${T("notConfiguredTitle")}</p><p class="muted">${T("notConfiguredBody")}</p></div>`;
    return;
  }
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return renderAuth();
  try {
    state = await rpc("my_state");
    // لغة الحساب هي المرجع (تتبع المستخدم على كل أجهزته)
    if (state.me?.lang && state.me.lang !== getLang()) { setLang(state.me.lang); updateSplashText(); }
    setGenders(state.me?.gender, state.couple?.partner_gender);
    applyTheme(state.me?.theme || state.me?.gender);
  } catch (e) {
    toast(errMsg(e));
    return renderAuth();
  }
  if (!state.couple) return renderPair();
  syncPush();
  renderMain();
  maybeTour();
}

// ---------- تسجيل الدخول / إنشاء حساب ----------
function renderAuth(mode = "login") {
  app.innerHTML = `
    ${langPicker()}
    <div class="auth-hero fade-in">
      <img src="icon-192.png" alt="">
      <h1>H❤️‍🔥❤️❤️‍🔥T</h1>
      <p>${T("tagline")}</p>
    </div>
    <div class="tabs">
      <button data-m="login" class="${mode === "login" ? "on" : ""}">${T("login")}</button>
      <button data-m="signup" class="${mode === "signup" ? "on" : ""}">${T("signup")}</button>
    </div>
    <form class="card" id="authForm">
      <div class="field">
        <label class="label">${T("username")}</label>
        <input id="u" autocomplete="username" autocapitalize="none" dir="ltr" placeholder="hamoud" required>
        ${mode === "signup" ? `<div class="muted" style="margin-top:4px">${T("usernameHint")}</div>` : ""}
      </div>
      <div class="field">
        <label class="label">${T("password")}</label>
        <input id="p" type="password" autocomplete="${mode === "signup" ? "new-password" : "current-password"}" dir="ltr" required minlength="${mode === "signup" ? 8 : 6}">
        ${mode === "signup" ? `<div class="muted" style="margin-top:4px">${T("passwordHint")}</div>` : ""}
      </div>
      ${mode === "signup" ? `<div class="field"><label class="label">${T("gender")}</label>${genderPicker(null)}</div>` : ""}
      <button id="go">${mode === "signup" ? T("createAccount") : T("enter")}</button>
      ${mode === "login" ? `<button type="button" class="text" id="forgot" style="margin-top:10px">${T("forgot")}</button>` : ""}
    </form>`;

  app.querySelectorAll(".tabs button").forEach((b) => (b.onclick = () => renderAuth(b.dataset.m)));
  bindLangPicker(() => renderAuth(mode));
  if ($("#forgot")) $("#forgot").onclick = renderReset;
  let chosenG = null;
  bindGenderPicker((g) => { chosenG = g; setGenders(g, null); applyTheme(g); });

  $("#authForm").onsubmit = async (ev) => {
    ev.preventDefault();
    const username = $("#u").value.trim().toLowerCase();
    const password = $("#p").value;
    const btn = $("#go");
    if (!/^[a-z0-9_]{3,20}$/.test(username)) return toast(T("badUsername"));
    if (mode === "signup" && !chosenG) return toast(T("genderAsk"));
    busy(btn, true);
    try {
      const email = `${username}@${EMAIL_DOMAIN}`;
      if (mode === "signup") {
        if (!(await rpc("username_available", { u: username }))) throw uerr(T("usernameTaken"));
        const { error } = await sb.auth.signUp({ email, password, options: { data: { username } } });
        if (error) throw error;
        // إذا كان تأكيد البريد مفعّلاً في Supabase فلن تُنشأ جلسة
        const { data: { session } } = await sb.auth.getSession();
        if (!session) {
          const { error: e2 } = await sb.auth.signInWithPassword({ email, password });
          if (e2) throw uerr(T("disableConfirm"));
        }
        try { await rpc("set_lang", { l: getLang() }); } catch {}
        try { await rpc("set_gender", { g: chosenG }); } catch {}
        toast(T("welcome"));
      } else {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      route();
    } catch (e) {
      toast(errMsg(e));
      busy(btn, false);
    }
  };
}

// ---------- 🙂 الصورة الشخصية ----------
const AV_EMOJI = ["😎", "🦁", "🐻", "🐼", "🦊", "🐯", "🌸", "🌙", "⭐", "🔥", "💎", "👑"];
// صورة صغيرة 160×160 (قص مربع من الوسط) لتكون خفيفة
async function smallPhoto(file) {
  const img = await new Promise((res, rej) => {
    const u = URL.createObjectURL(file);
    const i = new Image();
    i.onload = () => { URL.revokeObjectURL(u); res(i); };
    i.onerror = rej;
    i.src = u;
  });
  const S = 160, c = document.createElement("canvas");
  c.width = c.height = S;
  const side = Math.min(img.width, img.height);
  c.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, S, S);
  return c.toDataURL("image/jpeg", 0.8);
}

// ---------- الجنس ----------
function genderPicker(cur) {
  return `<div class="gender-picker" role="group">
    <button type="button" data-g="m" class="${cur === "m" ? "on" : ""}">${T("male")}</button>
    <button type="button" data-g="f" class="${cur === "f" ? "on" : ""}">${T("female")}</button>
  </div>`;
}
function bindGenderPicker(onPick) {
  app.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => {
    app.querySelectorAll("[data-g]").forEach((x) => x.classList.toggle("on", x === b));
    onPick(b.dataset.g);
  }));
}
async function saveGender(g) {
  await rpc("set_gender", { g });
  state.me.gender = g;
  setGenders(g, state.couple?.partner_gender);
  applyTheme(state.me.theme || g);
}

// ---------- 🔑 نسيت كلمة السر ----------
function renderReset() {
  app.innerHTML = `
    ${langPicker()}
    <div class="auth-hero fade-in"><img src="icon-192.png" alt=""><h1>${T("resetTitle")}</h1></div>
    <form class="card fade-in" id="resetForm">
      <p class="muted" style="margin-top:0">${T("resetIntro")}</p>
      <div class="field"><label class="label">${T("yourUsernameLbl")}</label>
        <input id="ru" autocomplete="username" autocapitalize="none" dir="ltr" placeholder="hamoud" required></div>
      <div class="field"><label class="label">${T("partnerPass")}</label>
        <input id="rpp" type="password" autocomplete="off" dir="ltr" required></div>
      <div class="field"><label class="label">${T("newPass")}</label>
        <input id="rnp" type="password" autocomplete="new-password" dir="ltr" required minlength="8">
        <div class="muted" style="margin-top:4px">${T("passwordHint")}</div></div>
      <button id="rgo">${T("resetBtn")}</button>
      <button type="button" class="text" id="rback" style="margin-top:10px">${T("back")}</button>
    </form>`;
  bindLangPicker(renderReset);
  $("#rback").onclick = () => renderAuth("login");
  $("#resetForm").onsubmit = async (ev) => {
    ev.preventDefault();
    const btn = $("#rgo");
    const username = $("#ru").value.trim().toLowerCase().replace(/^@/, "");
    if (!/^[a-z0-9_]{3,20}$/.test(username)) return toast(T("badUsername"));
    busy(btn, true);
    try {
      const { data, error } = await sb.functions.invoke("clever-task", {
        body: { action: "reset", username, partner_password: $("#rpp").value, new_password: $("#rnp").value },
      });
      if (error) {
        let body = {};
        try { body = await error.context.json(); } catch {}
        throw new Error(body.error || error.message);
      }
      if (!data?.ok) throw new Error("SERVER");
      toast(T("resetDone"));
      renderAuth("login");
      $("#u").value = username;
    } catch (e) {
      toast(errMsg(e));
      busy(btn, false);
    }
  };
}

// ---------- الاقتران ----------
function renderPair() {
  const inc = state.incoming || [];
  const out = state.outgoing || [];
  const av = (u) => `<span class="avatar">${esc(u[0] || "?")}</span>`;
  app.innerHTML = `
    <div class="header">${brand}<button class="text small" id="logout">${icon("logout")} ${T("logout")}</button></div>
    <div class="card fade-in">
      <span class="label">${icon("user")} ${T("addLove")}</span>
      <h2>${T("hello")} <span dir="ltr">@${esc(state.me.username)}</span></h2>
      <p class="muted" style="margin-top:0">${T("pairIntro")}</p>
      <form id="reqForm">
        <div class="field"><input id="target" dir="ltr" autocapitalize="none" placeholder="${T("partnerUsernamePh")}" required></div>
        <button id="send">${icon("send")} ${T("sendRequest")}</button>
      </form>
      <p class="muted" style="margin:14px 0 0">${T("yourUsername")} <span class="code" dir="ltr">@${esc(state.me.username)}</span></p>
    </div>

    ${inc.length ? `<div class="card fade-in"><span class="label">${heartIc} ${T("incoming")}</span>
      ${inc.map((r) => `
        <div class="list-item">
          <span class="who-line">${av(r.username)}<span dir="ltr">@${esc(r.username)}</span></span>
          <span class="row" style="flex:0 0 auto">
            <button class="small" data-acc="${r.id}">${T("accept")}</button>
            <button class="small ghost" data-rej="${r.id}">${T("reject")}</button>
          </span>
        </div>`).join("")}
    </div>` : ""}

    ${out.length ? `<div class="card fade-in"><span class="label">${icon("clock")} ${T("outgoing")}</span>
      ${out.map((r) => `
        <div class="list-item">
          <span class="who-line">${av(r.username)}<span><span dir="ltr">@${esc(r.username)}</span><br><span class="badge wait">${T("waiting")}</span></span></span>
          <button class="small ghost" data-can="${r.id}">${T("cancel")}</button>
        </div>`).join("")}
    </div>` : ""}

    <button class="ghost" id="refresh">${icon("refresh")} ${T("refresh")}</button>`;

  $("#logout").onclick = logout;
  $("#refresh").onclick = route;
  $("#reqForm").onsubmit = async (ev) => {
    ev.preventDefault();
    const btn = $("#send");
    busy(btn, true);
    try {
      await rpc("send_pair_request", { target: $("#target").value.replace("@", "") });
      toast(T("requestSent"));
      route();
    } catch (e) { toast(errMsg(e)); busy(btn, false); }
  };
  app.querySelectorAll("[data-acc]").forEach((b) => (b.onclick = () => respond(b, b.dataset.acc, true)));
  app.querySelectorAll("[data-rej]").forEach((b) => (b.onclick = () => respond(b, b.dataset.rej, false)));
  app.querySelectorAll("[data-can]").forEach((b) => (b.onclick = async () => {
    busy(b, true);
    try { await rpc("cancel_pair_request", { rid: Number(b.dataset.can) }); route(); }
    catch (e) { toast(errMsg(e)); busy(b, false); }
  }));
}

async function respond(btn, id, accept) {
  busy(btn, true);
  try {
    await rpc("respond_pair_request", { rid: Number(id), accept });
    toast(accept ? T("paired") : T("rejected"));
    route();
  } catch (e) { toast(errMsg(e)); busy(btn, false); }
}

// ---------- اسم الحبيب في واتساب ----------
function waNameForm(current = "") {
  return `
    <form id="waForm">
      <div class="field">
        <label class="label">${T("waLabel")}</label>
        <input id="wa" value="${esc(current)}" placeholder="${T("waPh")}" required maxlength="60">
        <div class="hint">${icon("info")}<span>${T("waHint")}</span></div>
      </div>
      <button id="saveWa">${T("save")}</button>
    </form>`;
}
function bindWaForm(after) {
  $("#waForm").onsubmit = async (ev) => {
    ev.preventDefault();
    const btn = $("#saveWa");
    busy(btn, true);
    try { await rpc("set_wa_name", { name: $("#wa").value }); toast(T("saved")); after(); }
    catch (e) { toast(errMsg(e)); busy(btn, false); }
  };
}
function renderWaName() {
  app.innerHTML = `
    <div class="header">${brand}</div>
    <div class="card fade-in">
      <span class="label">${heartIc} ${T("lastStep")}</span>
      <h2>${T("nowPairedWith")} <span dir="ltr">@${esc(state.couple.partner_username)}</span> 💞</h2>
      ${waNameForm()}
    </div>`;
  bindWaForm(route);
}

// ---------- الواجهة الرئيسية ----------
// ---------- الواجهة الرئيسية: 4 نوافذ + الإعدادات من أيقونة أعلى الشاشة ----------
let lastT = null;          // آخر حالة لليوم (تُستعمل للنقاط الحمراء ونافذة «نحن»)
let selRound = null;       // الجولة المعروضة في «اليوم»
let selManual = false;     // هل اختارها المستخدم بنفسه؟

function avatarHtml(emoji, img, name, cls = "") {
  if (img && /^data:image\/(jpeg|png|webp);base64,/.test(img)) return `<span class="av ${cls}"><img src="${esc(img)}" alt=""></span>`;
  if (emoji) return `<span class="av ${cls}">${esc(emoji)}</span>`;
  return `<span class="av ${cls} av-letter">${esc((name || "?").slice(0, 1).toUpperCase())}</span>`;
}

function coupleChip() {
  const pa = lastT?.partner_avatar ?? state.couple.partner_avatar;
  const pi = lastT?.partner_avatar_img ?? state.couple.partner_avatar_img;
  return `<span class="couple-chip" dir="ltr">
    ${avatarHtml(state.me.avatar, state.me.avatar_img, state.me.username)}
    <span class="pulse">${heartIc}</span>
    ${avatarHtml(pa, pi, state.couple.partner_username)}
  </span>`;
}

function renderMain() {
  const navBtn = (t, ic, label) =>
    `<button data-t="${t}" class="${tab === t || (t === "chat" && tab === "comfort") ? "on" : ""}">${icon(ic)}${label}<i class="dot" hidden></i></button>`;
  app.innerHTML = `
    <div class="header">
      ${brand}
      <div class="header-end">
        ${coupleChip()}
        <button class="icon-btn ${tab === "settings" ? "on" : ""}" id="gear" aria-label="${T("navSettings")}">${icon("sliders")}</button>
      </div>
    </div>
    <div id="ptr" class="ptr">${icon("refresh")}</div>
    <div id="view"><div class="spinner"></div></div>
    <nav class="bottom">
      ${navBtn("today", "sun", T("navToday"))}
      ${navBtn("us", "trophy", T("navUs"))}
      ${navBtn("games", "game", T("navGames"))}
      ${navBtn("chat", "chat", T("navChat"))}
      ${navBtn("archive", "book", T("navArchive"))}
    </nav>`;
  app.querySelectorAll("nav.bottom button").forEach((b) => (b.onclick = () => { tab = b.dataset.t; comfortPick = null; renderMain(); }));
  $("#gear").onclick = () => { tab = "settings"; renderMain(); };
  updateDots();
  clearInterval(momentTimer);
  clearInterval(chat.timer);
  document.body.classList.toggle("in-chat", tab === "chat");
  ({ today: viewToday, us: viewUs, games: viewGames, chat: viewChat, comfort: viewComfort, archive: viewArchive, settings: viewSettings })[tab]();
}

// تحميل حالة اليوم مرة واحدة لكل عرض
async function loadToday() {
  const t = await rpc("today_state");
  if (!t) return null;
  t._loadedAt = Date.now();
  lastT = t;
  clearBadge();
  // الشريك قد يغيّر جنسه أو صورته في أي وقت
  if (t.partner_gender !== state.couple.partner_gender || t.gender !== state.me.gender) {
    state.couple.partner_gender = t.partner_gender; state.me.gender = t.gender;
    setGenders(t.gender, t.partner_gender); applyTheme(state.me?.theme || t.gender);
  }
  state.couple.partner_avatar = t.partner_avatar; state.couple.partner_avatar_img = t.partner_avatar_img;
  const chip = document.querySelector(".couple-chip");
  if (chip) chip.outerHTML = coupleChip();
  updateDots();
  loadPending();
  return t;
}

// ---------- 🔴 النقاط الحمراء على النوافذ ----------
const seen = {
  get(k) { try { return localStorage.getItem("ht_seen_" + k) || ""; } catch { return ""; } },
  set(k, v) { try { localStorage.setItem("ht_seen_" + k, String(v)); } catch {} },
};
const roundDone = (r) => r.my_answer != null && r.my_sub && ["approved", "partner_approved"].includes(r.my_sub.status);
const stepsLeft = (r) => (r.open ? (r.my_answer == null ? 1 : 0) + (r.my_sub && r.my_sub.status !== "rejected" ? 0 : 1) : 0);
function prizeNeedsMe(t) {
  const p = t.prize;
  if (!p) return false;
  if (t.blocked) return true;
  if (p.i_won && ["awaiting_wish", "claimed"].includes(p.status)) return true;
  if (!p.i_lost && p.p_status === "claimed" && p.loser_username) return true;
  return false;
}
const prizeKey = (t) => (t.prize ? `${t.prize.id}:${t.prize.status}:${t.prize.p_status}` : "");
function updateDots() {
  const t = lastT;
  if (!t || !document.querySelector("nav.bottom")) return;
  const dot = {
    today: t.blocked || prizeNeedsMe(t) || t.rounds.some((r) => stepsLeft(r) > 0),
    us: !!t.prize && prizeKey(t) !== seen.get("prize"),
    chat: (gPending?.chat || 0) > 0 || (t.comfort?.for_me || 0) > Number(seen.get("notes") || 0)
          || (!!t.comfort?.partner_opened_at && t.comfort.partner_opened_at !== seen.get("opened")),
    archive: false,
    games: !!gPending && (gPending.moment_now || gPending.n > 0),
  };
  if (tab === "us" && t.prize) { seen.set("prize", prizeKey(t)); dot.us = false; }
  if (tab === "comfort") {
    seen.set("notes", t.comfort?.for_me || 0);
    if (t.comfort?.partner_opened_at) seen.set("opened", t.comfort.partner_opened_at);
    dot.chat = false;
  }
  document.querySelectorAll("nav.bottom button").forEach((b) => {
    const d = b.querySelector(".dot");
    if (d) d.hidden = !dot[b.dataset.t] || (b.classList.contains("on") && !(b.dataset.t === "chat" && tab === "comfort"));
  });
}

// ---------- 🎉 احتفال بالقلوب ----------
function celebrate(n = 24) {
  const box = document.createElement("div");
  box.className = "hearts";
  const set = document.documentElement.dataset.theme === "m" ? ["💙", "✨", "🔥", "💪"] : ["💖", "💕", "✨", "🌸"];
  for (let i = 0; i < n; i++) {
    const h = document.createElement("span");
    h.textContent = i % 3 === 0 ? "❤️" : set[i % set.length];
    h.style.left = Math.random() * 100 + "%";
    h.style.animationDelay = Math.random() * 0.6 + "s";
    h.style.fontSize = 16 + Math.random() * 22 + "px";
    h.style.setProperty("--dx", (Math.random() * 80 - 40) + "px");
    box.appendChild(h);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 3200);
}
const MILESTONES = [7, 30, 100, 180, 365, 500, 730, 1000];
function checkCelebrations(t) {
  t.rounds.forEach((r) => {
    const both = roundDone(r) && r.partner_sub && ["approved", "partner_approved"].includes(r.partner_sub.status);
    const k = `round_${t.day}_${r.slot}`;
    if (both && !seen.get(k)) { seen.set(k, 1); setTimeout(() => celebrate(40), 300); }
  });
  const ms = MILESTONES.filter((m) => t.days_together >= m).pop();
  if (ms && !seen.get("ms_" + ms)) { seen.set("ms_" + ms, 1); setTimeout(() => { celebrate(60); toast(T("msReached", { n: ms, dw: dayWord(ms) })); }, 600); }
}

// ---------- ⬇️ اسحب للتحديث ----------
(function pullToRefresh() {
  let y0 = null, dy = 0;
  window.addEventListener("touchstart", (e) => { y0 = tab !== "chat" && window.scrollY <= 0 && document.getElementById("view") ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
  window.addEventListener("touchmove", (e) => {
    if (y0 == null) return;
    dy = Math.max(0, e.touches[0].clientY - y0);
    const p = document.getElementById("ptr");
    if (p) { p.style.transform = `translate(-50%, ${Math.min(dy, 110) - 50}px) rotate(${dy * 3}deg)`; p.style.opacity = Math.min(dy / 60, 1); p.classList.toggle("ready", dy > 80); }
  }, { passive: true });
  window.addEventListener("touchend", () => {
    const p = document.getElementById("ptr");
    if (p) { p.style.transform = ""; p.style.opacity = ""; p.classList.remove("ready"); }
    if (y0 != null && dy > 80 && state?.couple) {
      ({ today: viewToday, us: viewUs, games: viewGames, chat: viewChat, comfort: viewComfort, archive: viewArchive, settings: viewSettings })[tab]?.();
    }
    y0 = null; dy = 0;
  });
})();

function subBadge(sub, mine = true) {
  if (!sub) return `<span class="badge wait">${icon("clock")} ${T("notDone")}</span>`;
  if (sub.status === "approved") return `<span class="badge ok">${icon("check")} ${T("approved")}</span>`;
  if (sub.status === "partner_approved") return `<span class="badge ok">${heartIc} ${mine ? T("partnerApproved") : T("youApproved")}</span>`;
  return `<span class="badge bad">${icon("x")} ${T("refused")}</span>`;
}

function genderCard() {
  if (state.me.gender) return "";
  return `<div class="card fade-in gender-ask">
    <span class="label">${icon("user")} ${T("genderTitle")}</span>
    <p class="muted" style="margin-top:0">${T("genderAsk")}</p>
    ${genderPicker(null)}
  </div>`;
}
function bindGenderCard() {
  if (state.me.gender) return;
  bindGenderPicker(async (g) => {
    try { await saveGender(g); toast(T("genderSaved")); renderMain(); } catch (e) { toast(errMsg(e)); }
  });
}

// بطاقة جولة واحدة (سؤال + مهمة). n = 1 أو 2
function roundHtml(r, partner, day) {
  const n = r.slot;
  if (!r.open) {
    return `<div class="card fade-in round-locked">${icon("lock", "lg")}
      <div><b>${T("round2Locked")}</b><p class="muted" style="margin:4px 0 0">${T("round2Hint")}</p></div></div>`;
  }
  const myDone = r.my_sub && r.my_sub.status !== "rejected";
  // جواب الشريك يُكشف بحركة انقلاب أول مرة فقط
  const flipKey = `flip_${day}_${n}`;
  const flip = r.partner_answer != null && !seen.get(flipKey);
  if (flip) seen.set(flipKey, 1);
  return `
    <div class="card fade-in" id="qcard${n}">
      <span class="label">${icon("chat")} ${T("question")}</span>
      <p class="big" style="margin-top:0">${esc(gtx(r.question.text))}</p>
      ${r.my_answer == null ? `
        <textarea id="ans${n}" placeholder="${T("answerPh")}"></textarea>
        <button id="sendAns${n}" style="margin-top:12px">${T("sendAnswer")}</button>
        <p class="muted" style="margin:10px 0 0">${r.partner_answered ? T("partnerAnswered") : T("partnerNotAnswered")}</p>
      ` : `
        <div class="reveal">
          <div class="bubble me"><small>${T("me")}</small>${esc(r.my_answer)}</div>
          ${r.partner_answer != null
            ? `<div class="bubble them ${flip ? "flip-in" : ""}"><small dir="ltr">@${partner}</small>${esc(r.partner_answer)}</div>`
            : `<div class="bubble them"><small dir="ltr">@${partner}</small><span class="locked">${icon("lock")} ${T("partnerLocked")}</span></div>`}
        </div>`}
    </div>

    <div class="card fade-in" id="tcard${n}">
      <span class="label">${icon("check")} ${T("yourTask")}</span>
      <p class="big" style="margin-top:0">${esc(gtx(r.task.text))}</p>
      ${!myDone ? `<div class="hint">${icon("info")}<span>${T("kind_" + r.task.kind)}${r.task.kind === "voice" && r.task.min_seconds > 2 ? T("minDuration", { n: r.task.min_seconds }) : ""}
        ${T("chatOrShot")}</span></div>
        ${r.open ? `<button data-gochat>💬 ${T("doInChat")}</button>` : ""}` : ""}

      <div class="status-line"><span>${T("me")}</span>${subBadge(r.my_sub)}</div>
      ${r.my_sub?.reason ? `<div class="reason">${esc(r.my_sub.reason)}</div>` : ""}



      <hr class="divider">
      <div class="status-line"><span dir="ltr">@${partner}</span>${subBadge(r.partner_sub, false)}</div>
      ${r.partner_task?.text
        ? `<div class="bubble them ${roundDone(r) ? "flip-in" : ""}" style="margin-top:10px"><small>${T("partnerTask")}</small>${esc(gtx(r.partner_task.text, state.couple.partner_gender, state.me.gender))}</div>`
        : `<div class="bubble them" style="margin-top:10px"><small>${T("partnerTask")}</small><span class="locked">${icon("lock")} ${T("partnerTaskLocked")}</span></div>`}
      ${r.partner_sub?.reason ? `<div class="reason">${esc(r.partner_sub.reason)}</div>` : ""}
      ${r.partner_sub?.status === "rejected" ? `
        <p class="muted">${T("aiRejectedPartner")}</p>
        <button id="pApprove${n}">${heartIc} ${T("iAccept")}</button>` : ""}
    </div>`;
}

function bindRound(r) {
  const n = r.slot;
  if (!r.open) return;
  const sendAns = $("#sendAns" + n);
  if (sendAns) sendAns.onclick = async () => {
    busy(sendAns, true);
    try { await rpc("submit_answer", { body: $("#ans" + n).value, slot: n }); viewToday(); }
    catch (e) { toast(errMsg(e)); busy(sendAns, false); }
  };

  const shot = $("#shot" + n);
  let imageB64 = null;
  if (shot) shot.onchange = async () => {
    const f = shot.files[0];
    if (!f) return;
    try {
      imageB64 = await compress(f);
      const prev = $("#prev" + n);
      prev.src = "data:image/jpeg;base64," + imageB64;
      prev.hidden = false;
      $("#verify" + n).hidden = false;
    } catch { toast(T("imgError")); }
  };

  const verify = $("#verify" + n);
  if (verify) verify.onclick = async () => {
    if (!imageB64) return toast(errText("NO_IMAGE"));
    busy(verify, true, T("verifying"));
    try {
      const { data, error } = await sb.functions.invoke("clever-task", { body: { image: imageB64, mime: "image/jpeg", slot: n } });
      if (error) {
        let body = {};
        try { body = await error.context.json(); } catch {}
        throw new Error(body.error || error.message);
      }
      toast(data.approved ? T("taskOk") : T("taskNo") + (data.reason || ""));
      if (data.approved) celebrate(22);
      viewToday();
    } catch (e) { toast(errMsg(e)); busy(verify, false); }
  };

  const pApprove = $("#pApprove" + n);
  if (pApprove) pApprove.onclick = async () => {
    busy(pApprove, true);
    try { await rpc("partner_approve", { sid: r.partner_sub.id }); toast(T("youAccepted")); viewToday(); }
    catch (e) { toast(errMsg(e)); busy(pApprove, false); }
  };
}

// 🔔 دعوة لتفعيل الإشعارات (تظهر فقط إذا لم تُفعَّل بعد)
function notifCard() {
  if (!("Notification" in window) || Notification.permission !== "default") return "";
  return `<div class="card fade-in notice notif-ask">${icon("bell")}
    <div style="flex:1"><b>${T("notifTitle")}</b><p class="muted" style="margin:4px 0 10px">${T("notifBody")}</p>
    <button id="notifBtn" class="small">${T("pushEnable")}</button></div></div>`;
}
function bindNotifCard() {
  const b = $("#notifBtn");
  if (b) b.onclick = async () => {
    busy(b, true);
    try { await enablePush(); toast(T("pushEnabled")); viewToday(); }
    catch (e) { toast(errMsg(e)); busy(b, false); }
  };
}

// يمسح العدد الأحمر على الأيقونة عند فتح التطبيق
function clearBadge() {
  rpc("mark_read").catch(() => {});
  try { navigator.clearAppBadge?.(); } catch {}
}

// 🎯 خطوتك التالية + دائرة التقدّم
function nextStep(t) {
  if (prizeNeedsMe(t)) return { label: T("nextPrize"), go: "#prizeCard" };
  const order = t.rounds[1].open ? [t.rounds[1], t.rounds[0]] : [t.rounds[0]];
  for (const r of order) {
    const rn = T(r.slot === 1 ? "round1l" : "round2l");
    if (r.my_answer == null) return { label: T("nextAnswer", { r: rn }), go: "#ans" + r.slot, round: r.slot };
    if (!(r.my_sub && r.my_sub.status !== "rejected")) return { label: T("nextTask", { r: rn }), go: "#up" + r.slot, round: r.slot };
  }
  return null;
}
function progressHtml(t) {
  const open = t.rounds.filter((r) => r.open);
  const total = open.length * 2;
  const done = total - open.reduce((a, r) => a + stepsLeft(r), 0);
  const pct = total ? done / total : 0;
  const C = 2 * Math.PI * 26;
  const ns = nextStep(t);
  return `<div class="card fade-in next-card">
    <svg class="ring" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="26" class="ring-bg"/>
      <circle cx="32" cy="32" r="26" class="ring-fg" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}"/>
      <text x="32" y="37" text-anchor="middle">${done}/${total}</text>
    </svg>
    <div class="next-body">
      ${ns ? `<small class="muted">${T("nextTitle")}</small>
              <b>${ns.label}</b>
              <button class="small" id="nextBtn" data-go="${ns.go}" data-round="${ns.round || ""}">${T("go")} ${icon("send")}</button>`
           : `<b>${T("allDone")}</b>${!t.rounds[1].open ? `<small class="muted">${T("allDoneWait")}</small>` : ""}`}
    </div>
  </div>`;
}

async function viewToday() {
  const view = document.getElementById("view");
  let t;
  try { t = await loadToday(); } catch (e) { view.innerHTML = `<p class="center">${esc(errMsg(e))}</p>`; return; }
  if (!t) return route();
  const partner = esc(state.couple.partner_username);

  // الخاسر محجوب حتى ينفّذ طلب الفائز
  if (t.blocked) {
    view.innerHTML = genderCard() + progressHtml(t) + prizeCard(t, partner);
    bindPrize(t);
    bindGenderCard();
    bindNext();
    return;
  }

  // الجولة المعروضة: الثانية بعد 22:00، وإلا الأولى (أو ما اختاره المستخدم)
  if (!selManual || !selRound) selRound = t.rounds[1].open ? 2 : 1;
  const seg = t.rounds.map((r) => `
    <button data-round="${r.slot}" class="${selRound === r.slot ? "on" : ""}">
      ${r.slot === 1 ? "☀️" : "🌙"} ${T(r.slot === 1 ? "round1" : "round2")}
      ${!r.open ? icon("lock") : roundDone(r) ? `<span class="seg-ok">✓</span>` : stepsLeft(r) ? `<i class="seg-dot"></i>` : ""}
    </button>`).join("");

  view.innerHTML = genderCard() + notifCard() + progressHtml(t)
    + (prizeNeedsMe(t) ? prizeCard(t, partner) : "")
    + `<div class="seg fade-in" role="tablist">${seg}</div>`
    + roundHtml(t.rounds[selRound - 1], partner, t.day);

  if (prizeNeedsMe(t)) bindPrize(t);
  bindGenderCard();
  bindNotifCard();
  bindRound(t.rounds[selRound - 1]);
  bindNext();
  app.querySelectorAll("[data-gochat]").forEach((b) => (b.onclick = () => { tab = "chat"; renderMain(); }));
  // 🎉 مناسبة اليوم
  rpc("dates_list").then((ds) => {
    lastDates = ds;
    const td = ds.filter((d) => d.days_left === 0);
    if (td.length && tab === "today" && document.getElementById("view")) {
      document.getElementById("view").insertAdjacentHTML("afterbegin", td.map((d) => `<div class="card fade-in date-banner">${esc(d.emoji)} <b>${T("dToday")}:</b> <span dir="auto">${esc(d.title)}</span>${d.years > 0 ? ` · ${yearsText(d.years)}` : ""}</div>`).join(""));
      if (!seen.get("dt_" + td[0].id + "_" + t.day)) { seen.set("dt_" + td[0].id + "_" + t.day, 1); celebrate(40); }
    }
  }).catch(() => {});
  app.querySelectorAll(".seg [data-round]").forEach((b) => (b.onclick = () => { selRound = Number(b.dataset.round); selManual = true; viewToday(); }));
  checkCelebrations(t);
}

// يعيد رسم النافذة الحالية
function refreshTab() {
  ({ today: viewToday, us: viewUs, games: viewGames, chat: viewChat, comfort: viewComfort, archive: viewArchive, settings: viewSettings })[tab]?.();
}

function bindNext() {
  const b = $("#nextBtn");
  if (!b) return;
  b.onclick = () => {
    const go = () => {
      const el = document.querySelector(b.dataset.go);
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("pulse-once");
      setTimeout(() => el.classList.remove("pulse-once"), 1200);
      if (el.tagName === "TEXTAREA") setTimeout(() => el.focus(), 350);
    };
    const r = Number(b.dataset.round);
    if (r && r !== selRound) { selRound = r; selManual = true; viewToday().then(go); } else go();
  };
}

// ---------- 🏆 نافذة «نحن» ----------
function milestonesHtml(days) {
  const next = MILESTONES.find((m) => m > days);
  const prev = [...MILESTONES].reverse().find((m) => m <= days) || 0;
  const pct = next ? Math.round(((days - prev) / (next - prev)) * 100) : 100;
  return `<div class="card fade-in">
    <span class="label">${icon("trophy")} ${T("milestones")}</span>
    <div class="ms-row">${MILESTONES.slice(0, 6).map((m) => `<span class="ms ${days >= m ? "on" : ""}"><b>${m}</b><small>${dayWord(m)}</small></span>`).join("")}</div>
    ${next ? `<div class="bar"><i style="width:${pct}%"></i></div>
      <p class="muted" style="margin:8px 0 0">${T("msNext", { n: next - days, dw: dayWord(next - days), m: next, mw: dayWord(next) })}</p>` : ""}
  </div>`;
}

async function viewUs() {
  const view = document.getElementById("view");
  let t;
  try { t = await loadToday(); } catch (e) { view.innerHTML = `<p class="center">${esc(errMsg(e))}</p>`; return; }
  if (!t) return route();
  const partner = esc(state.couple.partner_username);
  view.innerHTML = `
    <div class="stats fade-in">
      <div class="card stat"><span class="badge-ic amber">${icon("flame", "lg")}</span><div><b>${t.streak}</b><span>${T("streak")}</span></div></div>
      <div class="card stat"><span class="badge-ic">${icon("calendar", "lg")}</span><div><b>${t.days_together}</b><span>${T("daysTogether", { dw: dayWord(t.days_together) })}</span></div></div>
    </div>
    ${prizeCard(t, partner)}
    ${weekCard(t, partner)}
    ${datesCard(lastDates)}
    ${milestonesHtml(t.days_together)}
    <div id="badgesBox"></div>`;
  bindDates(); refreshDates();
  bindPrize(t);
  rpc("game_state").then((g) => { lastG = g; const bx = document.getElementById("badgesBox"); if (bx && tab === "us") bx.innerHTML = badgesHtml(g.badges); }).catch(() => {});
  checkCelebrations(t);
}


function b64uToBytes(s) {
  s = String(s).trim().replace(/=+$/, "");
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
const sameBytes = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

async function enablePush() {
  if (!VAPID_PUBLIC_KEY || VAPID_PUBLIC_KEY.startsWith("YOUR")) throw new Error("NO_VAPID");
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) throw new Error("PUSH_UNSUPPORTED");
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error("PUSH_DENIED");
  const reg = await navigator.serviceWorker.ready;
  const key = b64uToBytes(VAPID_PUBLIC_KEY);
  let sub = await reg.pushManager.getSubscription();
  // اشتراك قديم بمفتاح مختلف (بعد تغيير المفاتيح): نلغيه ونشترك من جديد
  // اشتراك قديم بمفتاح مختلف: Safari لا يُظهر مفتاح الاشتراك، لذلك نحفظ المفتاح الذي اشتركنا به
  const old = sub?.options?.applicationServerKey;
  let savedKey = null;
  try { savedKey = localStorage.getItem("ht_push_key"); } catch {}
  const stale = sub && ((old && !sameBytes(new Uint8Array(old), key)) || savedKey !== VAPID_PUBLIC_KEY);
  if (stale) { await sub.unsubscribe().catch(() => {}); sub = null; }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const j = sub.toJSON();
  await rpc("save_push", { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth });
  try { localStorage.setItem("ht_push_key", VAPID_PUBLIC_KEY); } catch {}
}

// عند كل فتح: إذا كانت الإشعارات مسموحة، نتأكد بهدوء أن الاشتراك صالح ومحفوظ
async function syncPush() {
  try {
    if (!("Notification" in window) || Notification.permission !== "granted" || !("serviceWorker" in navigator)) return;
    await enablePush();
  } catch {}
}

// ملف تقويم بمنبّه يومي 07:00 و07:10 (احتياطي يعمل على كل الهواتف)

// ---------- جائزة الأسبوع 🏆 ----------
function weekCard(t, partner) {
  const w = t.week;
  const max = Math.max(w.me.score, w.partner.score, 1);
  const box = (who, s) => `
    <div class="score">
      <div class="who" dir="auto">${who}</div>
      <div class="pts"><span dir="ltr">${s.score < 0 ? "−" + Math.abs(s.score) : s.score}</span> <small>${T("pts")}</small></div>
      <div class="muted" style="font-size:12.5px">${T("tasksOf", { a: s.tasks, b: w.required })}</div>
      ${s.bonus ? `<div class="bonus-line">🎮 <span dir="ltr">+${s.bonus}</span></div>` : ""}
      <div class="bar"><i style="width:${Math.round((s.score / max) * 100)}%"></i></div>
    </div>`;
  return `
    <div class="card fade-in">
      <span class="label">${icon("trophy")} ${T("weekPoints")}</span>
      <div class="score-grid">${box(T("me"), w.me)}${box("@" + partner, w.partner)}</div>
      <div class="rules">${T("rules")}</div>
    </div>`;
}

function prizeCard(t, partner) {
  const p = t.prize;
  if (!p) return "";
  const bubble = (label, txt) => `<div class="bubble them" style="margin:8px 0"><small>${label}</small>${esc(txt)}</div>`;
  // الطلب/العقاب موجّه لمن سينفّذه، و«له/لها» تعود على الآخر
  const meG = state.me.gender, pG = state.couple.partner_gender;
  const wishTxt = gtx(p.wish || "", p.i_won ? pG : meG, p.i_won ? meG : pG);
  const punTxt = gtx(p.punishment || "", p.i_lost ? meG : pG, p.i_lost ? pG : meG);
  const winner = esc(p.winner_username || "");
  const loser = esc(p.loser_username || "");
  let wishPart = "";
  let punPart = "";

  // ---- 🎁 طلب الفائز ----
  if (p.status === "no_winner") {
    wishPart = `<p class="muted" style="margin:0">${T("noWinner")}</p>`;
  } else if (p.status === "fulfilled") {
    wishPart = `<p class="muted" style="margin:0">${T("wonFulfilled", { w: `<b dir="ltr">@${winner}</b>` }, { p: gOf(p.winner_username) })}</p>`;
  } else if (p.status === "waived") {
    wishPart = `<p class="muted" style="margin:0">${T("wonWaived", { w: `<b dir="ltr">@${winner}</b>` }, { p: gOf(p.winner_username) })}</p>`;
  } else if (p.i_won) {
    if (p.status === "awaiting_wish") wishPart = `
      <p class="big" style="margin-top:0">${T("youWon")}</p>
      <p class="muted">${T("chooseWish", { p: `<b dir="ltr">@${partner}</b>` })}</p>
      <div class="options">
        ${(p.wish_options || []).map((o) => `
          <label class="option"><input type="radio" name="wish" value="${o.id}"><span>${esc(gtx(o.text, state.couple.partner_gender, state.me.gender))}</span></label>`).join("")}
      </div>
      <button id="sendWish" style="margin-top:12px">${icon("gift")} ${T("sendWish")}</button>
      <button class="text" id="waive" style="margin-top:6px">${T("noWish")}</button>`;
    else if (p.status === "pending") wishPart = `
      <p class="big" style="margin-top:0">${T("wishSentTitle")}</p>${bubble(T("yourWish"), wishTxt)}
      <p class="muted" style="margin:0 0 8px">${T("waitingFor", { p: `<b dir="ltr">@${partner}</b>` })}</p>
      <button class="text" id="waive">${T("cancelWish")}</button>`;
    else if (p.status === "claimed") wishPart = `
      <p class="big" style="margin-top:0">${T("didPartnerDo", { p: `<span dir="ltr">@${partner}</span>` })}</p>${bubble(T("yourWish"), wishTxt)}
      <div class="row"><button id="yes">${T("yesDone")}</button><button class="ghost" id="no">${T("notYet")}</button></div>`;
  } else {
    if (p.status === "awaiting_wish") wishPart = `
      <p class="big" style="margin-top:0">${T("partnerWon", { w: `<span dir="ltr">@${winner}</span>` })}</p>
      <p class="muted" style="margin:0">${T("wishComing")}</p>`;
    else if (p.status === "pending") wishPart = `
      <p class="big" style="margin-top:0">${T("partnerWonWish", { w: `<span dir="ltr">@${winner}</span>` })}</p>${bubble(T("theWish"), wishTxt)}
      <div class="hint">${icon("lock")}<span>${T("blockedHint", { w: `<span dir="ltr">@${winner}</span>` })}</span></div>
      <button id="claim">${icon("check")} ${T("iDidIt")}</button>`;
    else if (p.status === "claimed") wishPart = `
      <p class="big" style="margin-top:0">${T("wishOf", { w: `<span dir="ltr">@${winner}</span>` })}</p>${bubble(T("theWish"), wishTxt)}
      <div class="hint">${icon("clock")}<span>${T("waitConfirm", { w: `<span dir="ltr">@${winner}</span>` })}</span></div>`;
  }

  // ---- 😅 عقاب الأقل نقاطاً ----
  if (p.p_status && p.p_status !== "none") {
    if (p.p_status === "done") {
      punPart = `<p class="muted" style="margin:0">${T("punDone", { l: `<b dir="ltr">@${loser}</b>` }, { p: gOf(p.loser_username) })}</p>`;
    } else if (p.i_lost) {
      punPart = p.p_status === "pending" ? `
        <p class="big" style="margin-top:0">${T("punTitle")}</p>
        <p class="muted" style="margin:0">${T("punYou")}</p>
        ${bubble(T("thePun"), punTxt)}
        <div class="hint">${icon("lock")}<span>${T("blockedHint", { w: `<span dir="ltr">@${partner}</span>` })}</span></div>
        <button id="pClaim">${icon("check")} ${T("iDidIt")}</button>` : `
        <p class="big" style="margin-top:0">${T("punTitle")}</p>${bubble(T("thePun"), punTxt)}
        <div class="hint">${icon("clock")}<span>${T("waitConfirm", { w: `<span dir="ltr">@${partner}</span>` })}</span></div>`;
    } else {
      punPart = p.p_status === "pending" ? `
        <p class="big" style="margin-top:0">${T("punOf", { l: `<span dir="ltr">@${loser}</span>` })}</p>
        <p class="muted" style="margin:0">${T("punPartner")}</p>${bubble(T("thePun"), punTxt)}` : `
        <p class="big" style="margin-top:0">${T("didPun", { l: `<span dir="ltr">@${loser}</span>` })}</p>${bubble(T("thePun"), punTxt)}
        <div class="row"><button id="pYes">${T("yesPun")}</button><button class="ghost" id="pNo">${T("noPun")}</button></div>`;
    }
  }

  return `<div class="card accent fade-in" id="prizeCard">
    <span class="label">${icon("trophy")} ${T("weekResult")}</span>
    ${wishPart}${wishPart && punPart ? `<hr class="divider" style="margin:16px 0">` : ""}${punPart}
  </div>`;
}

function bindPrize(t) {
  const p = t.prize;
  if (!p) return;
  const act = (sel, fn, okMsg) => {
    const b = $(sel);
    if (b) b.onclick = async () => {
      busy(b, true);
      try { await fn(); if (okMsg) toast(okMsg); refreshTab(); }
      catch (e) { if (e.message !== "CANCELLED") toast(errMsg(e)); busy(b, false); }
    };
  };
  act("#sendWish", () => {
    const sel = app.querySelector('input[name="wish"]:checked');
    if (!sel) throw uerr(T("pickWishFirst"));
    return rpc("set_wish", { pid: p.id, wish_id: Number(sel.value) });
  }, T("wishSent"));
  act("#waive", async () => { if (!confirm(T("areYouSure"))) throw new Error("CANCELLED"); return rpc("waive_wish", { pid: p.id }); }, T("done"));
  act("#claim", () => rpc("claim_wish_done", { pid: p.id }), T("sentForConfirm"));
  act("#yes", () => rpc("confirm_wish", { pid: p.id, yes: true }), T("wishFulfilled"));
  act("#no", () => rpc("confirm_wish", { pid: p.id, yes: false }), T("wishBack"));
  act("#pClaim", () => rpc("claim_punishment_done", { pid: p.id }), T("sentForConfirm"));
  act("#pYes", () => rpc("confirm_punishment", { pid: p.id, yes: true }), T("punFulfilled"));
  act("#pNo", () => rpc("confirm_punishment", { pid: p.id, yes: false }), T("punBack"));
}

// تصغير الصورة قبل إرسالها (أسرع وأرخص)
async function compress(file) {
  const img = await createImageBitmap(file);
  const max = 1600;
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * s);
  c.height = Math.round(img.height * s);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.85).split(",")[1];
}

// =========================================================
//  🎮 نافذة «الألعاب» — نقاط إضافية فقط، الخطأ لا يُخصم منه شيء
// =========================================================
let lastG = null;          // game_state()
let lastBel = null;        // belote_status()
let lastRace = null;       // race_status()
let gPending = null;       // games_pending()
let quizDraft = {};        // {qid: self_choice}
let momentTimer = null;

async function invokeAI(body) {
  const { data, error } = await sb.functions.invoke("clever-task", { body });
  if (error) {
    let b = {};
    try { b = await error.context.json(); } catch {}
    throw new Error(b.error || error.message);
  }
  return data;
}

// بطاقة رفع صورة مشتركة (اللحظة، الكلمة، التحدي)
function shotBox(id, opts = {}) {
  return `
    <label class="upload" id="up_${id}">
      <input type="file" id="file_${id}" accept="image/*" ${opts.camera ? 'capture="environment"' : ""}>
      <span class="upload-zone">${icon("camera", "lg")} ${opts.label || T("chooseShot")}</span>
    </label>
    <img id="prev_${id}" class="preview" hidden alt="">
    <button id="go_${id}" hidden>${T("verify")}</button>`;
}
function bindShot(id, action) {
  const inp = document.getElementById("file_" + id);
  const go = document.getElementById("go_" + id);
  if (!inp || !go) return;
  let b64 = null;
  inp.onchange = async () => {
    const f = inp.files[0];
    if (!f) return;
    try {
      b64 = await compress(f);
      const pv = document.getElementById("prev_" + id);
      pv.src = "data:image/jpeg;base64," + b64; pv.hidden = false; go.hidden = false;
    } catch { toast(T("imgError")); }
  };
  go.onclick = async () => {
    if (!b64) return toast(errText("NO_IMAGE"));
    busy(go, true, T("verifying"));
    try {
      const r = await invokeAI({ action, image: b64, mime: "image/jpeg" });
      if (r.approved) {
        celebrate(r.points ? 26 : 14);
        toast(r.points ? T("gWon", { n: r.points }) : action === "moment" ? T("gOkWait") : (r.reason || T("gDone")));
      } else toast(T("taskNo") + (r.reason || ""));
      viewGames();
    } catch (e) { toast(errMsg(e)); busy(go, false); }
  };
}

const ptsChip = (n) => `<span class="pts-chip" dir="ltr">+${n}</span>`;
const okLine = (who, st) => `<div class="status-line"><span dir="auto">${who}</span>${
  st == null ? `<span class="badge wait">${T("gNotYet")}</span>`
  : st.ok ? `<span class="badge ok">${icon("check")} ${T("gDone")}</span>`
  : `<span class="badge bad">${T("gTryAgain", { n: Math.max(0, 5 - (st.attempts || 0)) })}</span>`}</div>`;

// 🏅 الشارات (تظهر في «نحن»)
function badgesHtml(list) {
  if (!list?.length) return "";
  return `<div class="card fade-in">
    <span class="label">${icon("trophy")} ${T("badges")}</span>
    <div class="badge-grid">${list.map((b) => {
      const done = b.n >= b.goal;
      const pct = Math.min(100, Math.round((b.n / b.goal) * 100));
      return `<div class="bdg ${done ? "on" : ""}">
        <span class="bdg-ic">${b.icon}</span>
        <b>${T("bdg_" + b.id)}</b>
        <small>${done ? T("bdgEarned") : `${Math.min(b.n, b.goal)}/${b.goal}`}</small>
        <div class="bar thin"><i style="width:${pct}%"></i></div>
      </div>`;
    }).join("")}</div>
  </div>`;
}

// ---- 📸 في اللحظة نفسها
function momentCard(m, partner) {
  if (m.state === "soon") return `
    <div class="card fade-in game moment" id="gMoment">
      <div class="g-head"><span class="g-ic">📸</span><div><b>${T("gMoment")}</b><small>${T("gMomentSub")}</small></div>${ptsChip(10)}</div>
      <p class="muted" style="margin:0">${T("gMomentSoon")}</p>
    </div>`;
  if (m.state === "now") return `
    <div class="card fade-in game moment live" id="gMoment">
      <div class="g-head"><span class="g-ic pulse">📸</span><div><b>${T("gMomentNow")}</b><small>${T("gMomentSub")}</small></div>
        <span class="countdown" id="mCount" data-s="${m.ends_in}">${fmtMMSS(m.ends_in)}</span></div>
      <p class="big" style="margin:6px 0 10px">${esc(gtx(m.subject || ""))}</p>
      ${m.mine?.ok ? `<p class="g-ok">${T("gMomentMine")}</p>` : shotBox("moment", { camera: true, label: T("gTakePhoto") })}
      ${okLine("@" + partner, m.partner_ok ? { ok: true } : null)}
    </div>`;
  const both = m.mine?.ok && m.partner_ok;
  return `
    <div class="card fade-in game moment" id="gMoment">
      <div class="g-head"><span class="g-ic">📸</span><div><b>${T("gMoment")}</b><small>${m.at ? T("gMomentWas", { t: m.at }) : ""}</small></div>${both ? ptsChip(10) : ""}</div>
      <p style="margin:0">${esc(gtx(m.subject || ""))}</p>
      <p class="muted" style="margin:6px 0 0">${both ? T("gMomentBoth") : T("gMomentMissed")}</p>
    </div>`;
}
const fmtMMSS = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
function startMomentTimer() {
  clearInterval(momentTimer);
  const el = document.getElementById("mCount");
  if (!el) return;
  let s = Number(el.dataset.s);
  momentTimer = setInterval(() => {
    const e = document.getElementById("mCount");
    if (!e) return clearInterval(momentTimer);
    s = Math.max(0, s - 1);
    e.textContent = fmtMMSS(s);
    if (s === 0) { clearInterval(momentTimer); setTimeout(viewGames, 1500); }
  }, 1000);
}

// ---- 🧠 كم تعرفني؟
function quizCard(qs, partner) {
  const total = qs.length;
  const doneN = qs.filter((q) => q.mine).length;
  const cur = qs.find((q) => !q.mine);
  const correct = qs.filter((q) => q.mine && q.partner && q.mine.guess === q.partner.self).length;
  let body = "";
  if (cur) {
    const step = quizDraft[cur.id] == null ? 1 : 2;
    body = `
      <div class="q-step"><span>${T("gQ", { i: doneN + 1, n: total })}</span><span class="muted">${step === 1 ? T("gQStepMe") : T("gQStepGuess", { p: partner })}</span></div>
      <p class="big" style="margin:4px 0 12px">${esc(step === 1 ? gtx(cur.text) : gtx(cur.text, state.couple.partner_gender, state.me.gender))}</p>
      ${step === 2 ? `<p class="muted guess-for">${T("gQGuessHint", { p: partner })}</p>` : ""}
      <div class="opts">${cur.opts.map((o, i) => `<button class="opt ${step === 2 && quizDraft[cur.id] === i ? "mine-pick" : ""}" data-qi="${i}">${esc(o)}</button>`).join("")}</div>
      ${step === 2 ? `<button class="text small" id="qBack">${T("back")}</button>` : ""}
      ${cur.partner_done ? `<p class="muted" style="margin:10px 0 0">${T("gQPartnerDone", { p: partner })}</p>` : ""}`;
  }
  const results = qs.filter((q) => q.mine).map((q) => {
    const g = q.partner;
    return `<div class="q-res">
      <p dir="auto">${esc(gtx(q.text))}</p>
      <div class="q-row"><span>${T("gQMe")}</span><b>${esc(q.opts[q.mine.self])}</b></div>
      ${g ? `
        <div class="q-row"><span dir="ltr">@${partner}</span><b>${esc(q.opts[g.self])}</b></div>
        <div class="q-row ${q.mine.guess === g.self ? "good" : "miss"}"><span>${T("gQMyGuess")}</span><b>${esc(q.opts[q.mine.guess])} ${q.mine.guess === g.self ? "✅ +3" : "❌"}</b></div>
        <div class="q-row ${g.guess === q.mine.self ? "good" : "miss"}"><span>${T("gQHisGuess", { p: partner })}</span><b>${esc(q.opts[g.guess])} ${g.guess === q.mine.self ? "✅" : "❌"}</b></div>`
      : `<div class="q-row"><span dir="ltr">@${partner}</span><span class="locked">${icon("lock")} ${T("gQWaiting")}</span></div>`}
    </div>`;
  }).join("");
  return `
    <div class="card fade-in game" id="gQuiz">
      <div class="g-head"><span class="g-ic">🧠</span><div><b>${T("gQuiz")}</b><small>${T("gQuizSub")}</small></div>${ptsChip(3)}</div>
      <div class="dots3">${qs.map((q) => `<i class="${q.mine ? "on" : ""}"></i>`).join("")}</div>
      ${body}
      ${!cur ? `<p class="g-ok">${T("gQAllDone", { c: correct, n: total })}</p>` : ""}
      ${results ? `<details class="q-details" ${!cur ? "open" : ""}><summary>${T("gQResults")}</summary>${results}</details>` : ""}
    </div>`;
}
function bindQuiz(qs) {
  const cur = qs.find((q) => !q.mine);
  if (!cur) return;
  document.querySelectorAll("#gQuiz .opt").forEach((b) => (b.onclick = async () => {
    const i = Number(b.dataset.qi);
    if (quizDraft[cur.id] == null) { quizDraft[cur.id] = i; return viewGames(true); }
    document.querySelectorAll("#gQuiz .opt").forEach((x) => (x.disabled = true));
    try {
      const r = await rpc("quiz_submit", { qid: cur.id, self_choice: quizDraft[cur.id], guess: i });
      delete quizDraft[cur.id];
      if (r?.points) { celebrate(14); toast(T("gWon", { n: r.points })); }
      viewGames();
    } catch (e) { toast(errMsg(e)); viewGames(true); }
  }));
  const back = document.getElementById("qBack");
  if (back) back.onclick = () => { delete quizDraft[cur.id]; viewGames(true); };
}

// ---- 🔑 الكلمة السرية
function wordCard(w) {
  return `
    <div class="card fade-in game" id="gWord">
      <div class="g-head"><span class="g-ic">🔑</span><div><b>${T("gWord")}</b><small>${T("gWordSub")}</small></div>${ptsChip(5)}</div>
      <div class="secret-word" dir="auto">${esc(w.text)}</div>
      ${w.mine?.ok ? `<p class="g-ok">${T("gWordDone")}</p>` : `
        <div class="hint">${icon("info")}<span>${T("gWordHint")}</span></div>
        <button data-gochat>💬 ${T("doInChat")}</button>`}
    </div>`;
}

// ---- 🃏 البلوت (على طريقة Mariass)
function beloteCard(b, partnerName) {
  const partner = `<bdi dir="ltr">@${partnerName}</bdi>`;
  const duo = b?.duo, solo = b?.solo;
  const sc = duo && duo.scores ? `${duo.scores[duo.me]} – ${duo.scores[1 - duo.me]}` : null;
  return `
    <div class="card fade-in game" id="gBelote">
      <div class="g-head"><span class="g-ic">🃏</span><div><b>Belote</b><small>${T("gBelSub")}</small></div>${ptsChip(10)}</div>
      ${sc ? `<p class="big" style="margin:4px 0 10px">${T("gBelScore")} <b dir="ltr">${sc}</b></p>` : ""}
      ${duo?.my_turn ? `<p class="g-ok">🔔 ${T("gBelTurn")}</p>` : ""}
      <button data-bel="duo">🆚 ${duo ? T("gBelContinue", { p: partner }) : T("gBelVs", { p: partner })}</button>
      <button class="ghost" data-bel="solo" style="margin-top:8px">🤖 ${solo ? T("gBelSoloCont") : T("gBelSolo")}</button>
      <p class="muted" style="margin:10px 0 0;font-size:13px">${T("gBelRules", { p: partner })}${b?.today ? ` · ${T("gBelToday", { n: b.today })}` : ""}</p>
    </div>`;
}

// ---- 🐪 سباق الجِمال
function raceCard(r, partnerName) {
  const partner = `<bdi dir="ltr">@${partnerName}</bdi>`;
  const o = r?.open, ft = (ms) => { const x = (ms || 0) / 1000; return `${Math.floor(x / 60)}:${(x % 60).toFixed(2).padStart(5, "0")}`; };
  const full = r && r.today >= (r.limit ?? 5);
  let main = "";
  if (o) {
    if (o.status === "lobby" && !o.host_me) main = `<button data-race="gid=${o.id}">${T("gRaceJoin", { p: partner })}</button>`;
    else if (o.status === "lobby") main = `<p class="muted">${T("gRaceLobby", { p: partner })}</p><button data-race="gid=${o.id}">${T("gRaceResume")}</button>`;
    else if (o.mode === "ghost" && o.my_time == null && o.other_time != null) main = `<button data-race="gid=${o.id}">${T("gRaceBeat", { p: partner, t: `<b dir="ltr">${ft(o.other_time)}</b>` })}</button>`;
    else if (o.mode === "ghost" && o.my_time != null) main = `<p class="muted">${T("gRaceWaitGhost", { p: partner, t: `<b dir="ltr">${ft(o.my_time)}</b>` })}</p>`;
    else main = `<button data-race="gid=${o.id}">${T("gRaceResume")}</button>`;
  } else if (full) main = `<p class="muted">${T("gRaceDone")}</p>`;
  else main = `<button data-race="new=live">${T("gRaceLive", { p: partner })}</button>
      <button class="ghost" data-race="new=ghost" style="margin-top:8px">${T("gRaceGhost", { p: partner })}</button>`;
  return `
    <div class="card fade-in game" id="gRace">
      <div class="g-head"><span class="g-ic">🐪</span><div><b>${T("gRace")}</b><small>${T("gRaceSub")}</small></div>${ptsChip(10)}</div>
      ${main}
      <button class="ghost" data-race="practice=1" style="margin-top:8px">${T("gRacePractice")}</button>
      <p class="muted" style="margin:10px 0 0;font-size:13px">${T("gRaceRules")}${r?.today ? ` · ${r.today}/${r.limit ?? 5}` : ""}${r?.wins && (r.wins[0] || r.wins[1]) ? ` · ${T("gRaceWins", { a: r.wins[0], b: r.wins[1], p: partner })}` : ""}</p>
    </div>`;
}

// ---- 🏆 تحدي الأسبوع
function challengeCard(c, partner) {
  return `
    <div class="card fade-in game" id="gChallenge">
      <div class="g-head"><span class="g-ic">🏆</span><div><b>${T("gChallenge")}</b><small>${T("gChallengeSub")}</small></div>${ptsChip(20)}</div>
      <p class="big" style="margin:4px 0 12px">${esc(gtx(c.text))}</p>
      ${c.mine?.ok ? "" : `
        <div class="hint">${icon("info")}<span>${c.type === "photo" ? T("gChPhoto") : T("gChAny")}</span></div>
        ${c.mine?.reason ? `<div class="reason">${esc(c.mine.reason)}</div>` : ""}
        ${shotBox("challenge")}`}
      ${okLine(T("me"), c.mine)}
      ${okLine("@" + partner, c.partner_ok ? { ok: true } : null)}
    </div>`;
}

// ---- 🧩 خمّن الذكرى
function riddleCard(r, partner) {
  const forMe = r.for_me.map((x) => {
    const waiting = x.guesses.some((g) => g.verdict == null);
    return `<div class="riddle">
      <div class="emojis" dir="ltr">${esc(x.emojis)}</div>
      ${x.guesses.length ? `<div class="guesses">${x.guesses.map((g) => `<span class="gs ${g.verdict === false ? "no" : g.verdict ? "ok" : ""}">${esc(g.guess)} ${g.verdict === false ? "❌" : g.verdict ? "✅" : "⏳"}</span>`).join("")}</div>` : ""}
      ${waiting ? `<p class="muted">${T("gRWaitJudge", { p: partner })}</p>` : x.guesses.length >= 5 ? `<p class="muted">${T("gRNoMore")}</p>` : `
        <div class="row"><input id="rg_${x.id}" maxlength="200" placeholder="${T("gRGuessPh")}" dir="auto"><button class="small" data-rg="${x.id}">${T("gRGuess")}</button></div>`}
    </div>`;
  }).join("");
  const m = r.mine;
  const mine = m ? `<div class="riddle mine">
      <small class="muted">${T("gRMine")}</small>
      <div class="emojis" dir="ltr">${esc(m.emojis)}</div>
      <p class="muted" style="margin:4px 0">${T("gRAnswer")}: <b dir="auto">${esc(m.answer)}</b></p>
      ${m.guesses.map((g) => `${g.verdict == null && g.ai_ok === false ? `<div class="ai-note">🤖 ${T("gRAiUnsure")}${g.ai_reason ? ": " + esc(g.ai_reason) : ""}</div>` : ""}<div class="judge"><span dir="auto">${esc(g.guess)}${g.ai_ok ? " 🤖" : ""}</span>${g.verdict == null
        ? `<span><button class="small" data-j="${g.id}" data-ok="1">✅ ${T("gRRight")}</button><button class="small ghost" data-j="${g.id}" data-ok="0">❌</button></span>`
        : (g.verdict ? "✅" : "❌")}</div>`).join("")}
      ${!m.guesses.length ? `<p class="muted">${T("gRNoGuess", { p: partner })}</p>` : ""}
      <button class="text small" id="rReveal" data-id="${m.id}">${T("gRReveal")}</button>
    </div>` : `
    <div class="new-riddle">
      <input id="rEmo" maxlength="60" placeholder="${T("gREmojiPh")}" dir="ltr" class="emoji-in">
      <input id="rAns" maxlength="200" placeholder="${T("gRAnswerPh")}" dir="auto">
      <button id="rCreate">${T("gRCreate")}</button>
    </div>`;
  const recent = r.recent.length ? `<details class="q-details"><summary>${T("gRRecent")}</summary>${r.recent.map((x) => `
    <div class="past-riddle">
      <div class="pr-top"><span class="emojis small" dir="ltr">${esc(x.emojis)}</span>
        <small class="muted">${x.mine ? T("gRByMe") : T("gRByPartner", { p: partner })} ${x.status === "solved" ? "✅" : "👀"}</small></div>
      <div class="q-row"><span>${T("gRAnswer")}</span><b dir="auto">${esc(x.answer)}</b></div>
      ${(x.guesses || []).length ? `<div class="guesses">${x.guesses.map((g) => `<span class="gs ${g.verdict === false ? "no" : g.verdict ? "ok" : ""}" dir="auto">${esc(g.guess)} ${g.verdict === false ? "❌" : g.verdict ? "✅" : "⏳"}</span>`).join("")}</div>` : `<small class="muted">${T("gRNoGuesses")}</small>`}
    </div>`).join("")}</details>` : "";
  return `
    <div class="card fade-in game" id="gRiddle">
      <div class="g-head"><span class="g-ic">🧩</span><div><b>${T("gRiddle")}</b><small>${T("gRiddleSub")}</small></div>${ptsChip(5)}</div>
      ${forMe}${mine}${recent}
    </div>`;
}
function bindRiddle() {
  const act = (btn, fn) => async () => {
    busy(btn, true);
    try { const r = await fn(); if (r?.points) { celebrate(16); toast(T("gWon", { n: r.points })); } viewGames(); }
    catch (e) { toast(errMsg(e)); busy(btn, false); }
  };
  document.querySelectorAll("[data-rg]").forEach((b) => (b.onclick = async () => {
    busy(b, true, T("gRChecking"));
    try {
      const r = await invokeAI({ action: "riddle_guess", rid: Number(b.dataset.rg), guess: $("#rg_" + b.dataset.rg).value });
      if (r.approved) { celebrate(18); toast(T("gRAiRight", { n: r.points || 5 }) + (r.reason ? " " + r.reason : "")); }
      else toast(T("gRAiWait", { p: state.couple.partner_username }));
      viewGames();
    } catch (e) { toast(errMsg(e)); busy(b, false); }
  }));
  document.querySelectorAll("[data-j]").forEach((b) => (b.onclick = act(b, () => rpc("riddle_judge", { gid: Number(b.dataset.j), ok: b.dataset.ok === "1" }))));
  const c = $("#rCreate");
  if (c) c.onclick = act(c, () => rpc("riddle_create", { emojis: $("#rEmo").value, answer: $("#rAns").value }).then(() => toast(T("gRSent"))));
  const rv = $("#rReveal");
  if (rv) rv.onclick = act(rv, () => rpc("riddle_reveal", { rid: Number(rv.dataset.id) }));
}

// ---- ✍️ أكمل جملتي
function sentenceCard(s, partner) {
  return `
    <div class="card fade-in game" id="gSentence">
      <div class="g-head"><span class="g-ic">✍️</span><div><b>${T("gSentence")}</b><small>${T("gSentenceSub")}</small></div>${ptsChip(2)}</div>
      ${s.to_complete.map((x) => `<div class="sentence">
        <p class="big" dir="auto" style="margin:0 0 8px">${esc(x.start)} …</p>
        <textarea id="sc_${x.id}" maxlength="300" placeholder="${T("gSCompletePh")}" dir="auto"></textarea>
        <button class="small" data-sc="${x.id}" style="margin-top:8px">${T("gSComplete")}</button>
      </div>`).join("")}
      ${s.waiting.map((x) => `<div class="bubble me"><small>${T("gSWaiting", { p: partner })}</small>${esc(x.start)} …</div>`).join("")}
      ${s.waiting.length < 3 ? `<div class="row" style="margin-top:10px"><input id="sStart" maxlength="160" placeholder="${T("gSStartPh")}" dir="auto"><button class="small" id="sSend">${T("send")}</button></div>` : ""}
      ${s.recent.length ? `<details class="q-details"><summary>${T("gSRecent")}</summary>${s.recent.map((x) =>
        `<div class="sent-pair"><span dir="auto">${esc(x.start)}</span> <b dir="auto">${esc(x.completion)}</b></div>`).join("")}</details>` : ""}
    </div>`;
}
function bindSentence() {
  document.querySelectorAll("[data-sc]").forEach((b) => (b.onclick = async () => {
    busy(b, true);
    try {
      const r = await rpc("sentence_complete", { sid: Number(b.dataset.sc), completion: $("#sc_" + b.dataset.sc).value });
      celebrate(12); toast(r?.points ? T("gWon", { n: r.points }) : T("gSDone")); viewGames();
    } catch (e) { toast(errMsg(e)); busy(b, false); }
  }));
  const s = $("#sSend");
  if (s) s.onclick = async () => {
    busy(s, true);
    try { await rpc("sentence_start", { start: $("#sStart").value }); toast(T("gSSent")); viewGames(); }
    catch (e) { toast(errMsg(e)); busy(s, false); }
  };
}

async function viewGames(cached = false) {
  const view = document.getElementById("view");
  let g = lastG;
  if (!cached || !g) {
    const bel = rpc("belote_status").catch(() => null);
    const race = rpc("race_status").catch(() => null);
    try { g = await rpc("game_state"); } catch (e) { view.innerHTML = `<p class="center">${esc(errMsg(e))}</p>`; return; }
    lastG = g;
    lastBel = await bel;
    lastRace = await race;
    loadPending();
  }
  if (tab !== "games") return;
  const partner = esc(state.couple.partner_username);
  const b = g.bonus;
  view.innerHTML = `
    <div class="card fade-in bonus-hero">
      <div class="bonus-num"><b dir="ltr">+${b.week}</b><span>${T("gBonusWeek")}</span></div>
      <div class="bonus-vs"><span dir="ltr">@${partner}</span><b dir="ltr">+${b.partner_week}</b></div>
      <p class="muted" style="margin:10px 0 0">${T("gNoPenalty")}</p>
    </div>
    ${momentCard(g.moment, partner)}
    ${raceCard(lastRace, partner)}
    ${beloteCard(lastBel, partner)}
    ${quizCard(g.quiz, partner)}
    ${riddleCard(g.riddles, partner)}
    ${sentenceCard(g.sentences, partner)}
    ${wordCard(g.word)}
    ${challengeCard(g.challenge, partner)}`;
  bindQuiz(g.quiz);
  bindRiddle();
  bindSentence();
  bindShot("moment", "moment");
  app.querySelectorAll("[data-gochat]").forEach((b) => (b.onclick = () => { tab = "chat"; renderMain(); }));
  app.querySelectorAll("[data-race]").forEach((b) => (b.onclick = () => { try { sessionStorage.setItem("ht_from", "games"); } catch {} location.href = "race.html?" + b.dataset.race; }));
  app.querySelectorAll("[data-bel]").forEach((b) => (b.onclick = () => { try { sessionStorage.setItem("ht_from", "games"); } catch {} location.href = "belote.html?mode=" + b.dataset.bel; }));
  bindShot("challenge", "challenge");
  startMomentTimer();
}

async function loadPending() {
  try { gPending = await rpc("games_pending"); updateDots(); } catch {}
}

// =========================================================
//  💬 المحادثة المؤقتة: الرسائل تختفي بعد 5 دقائق من قراءتها
// =========================================================
const chat = { msgs: new Map(), lastId: 0, live: [], typing: false, offset: 0, reply: null, timer: null, typingSent: 0, loaded: false };
const READ_TTL = 5 * 60 * 1000;

async function chatImage(file) {
  const img = await createImageBitmap(file);
  const max = 1280;
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  let q = 0.78, out = c.toDataURL("image/jpeg", q).split(",")[1];
  while (out.length > 850000 && q > 0.4) { q -= 0.12; out = c.toDataURL("image/jpeg", q).split(",")[1]; }
  return out;
}

const hhmm = (iso) => new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", hour12: false });
const linkify = (s) => esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');

function msgLeft(m) {          // ms المتبقية قبل الاختفاء (بعد القراءة)
  if (!m.read_at) return null;
  return new Date(m.read_at).getTime() + READ_TTL - (Date.now() + chat.offset);
}

function msgHtml(m) {
  const left = msgLeft(m);
  if (left != null && left <= 0) return "";
  const rep = m.reply_to && chat.msgs.get(m.reply_to);
  const ticks = m.mine ? `<span class="ticks ${m.read_at ? "read" : ""}">${m.read_at ? "✓✓" : "✓"}</span>` : "";
  const fire = left != null ? `<span class="burn" data-burn="${m.id}">🔥 ${fmtMMSS(Math.ceil(left / 1000))}</span>` : "";
  return `<div class="msg ${m.mine ? "me" : "them"}" data-mid="${m.id}">
    ${m.reply_to ? `<div class="msg-reply">${rep ? (rep.body ? esc(rep.body).slice(0, 90) : "📷") : T("chatGone")}</div>` : ""}
    ${m.img ? `<img class="msg-img" data-img="${m.id}" src="data:image/jpeg;base64,${m.img}" alt="">` : ""}
    ${m.body ? `<div class="msg-body" dir="auto">${linkify(m.body)}</div>` : ""}
    <div class="msg-meta">${fire}<span dir="ltr">${hhmm(m.created_at)}</span>${ticks}</div>
  </div>`;
}

function renderMsgs(stick) {
  const box = document.getElementById("msgs");
  if (!box) return;
  const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 120;
  const list = [...chat.msgs.values()].sort((a, b) => a.id - b.id);
  box.innerHTML = list.length ? list.map(msgHtml).join("")
    : `<div class="chat-empty">${heartIc}<p>${T("chatEmpty")}</p></div>`;
  const tp = document.getElementById("typing");
  if (tp) tp.hidden = !chat.typing;
  if (stick || nearBottom) box.scrollTop = box.scrollHeight;
}

async function pollChat(stick = false) {
  if (tab !== "chat" || document.hidden) return;
  try {
    const r = await rpc("chat_state", { since: chat.lastId, mark: true });
    chat.offset = new Date(r.now).getTime() - Date.now();
    for (const m of r.msgs) { chat.msgs.set(m.id, m); chat.lastId = Math.max(chat.lastId, m.id); }
    const live = new Map(r.live.map(([id, ra]) => [id, ra]));
    for (const [id, m] of chat.msgs) { if (!live.has(id)) chat.msgs.delete(id); else m.read_at = live.get(id); }
    chat.typing = r.typing;
    chat.loaded = true;
    renderMsgs(stick || r.msgs.length > 0);
    if (gPending) { gPending.chat = 0; updateDots(); }
  } catch (e) {
    if (!chat.loaded) { const box = document.getElementById("msgs"); if (box) box.innerHTML = `<p class="center">${esc(errMsg(e))}</p>`; }
  }
}

function tickBurn() {           // العدّ التنازلي 🔥 وإخفاء الرسالة عند انتهاء الوقت
  let changed = false;
  document.querySelectorAll("[data-burn]").forEach((el) => {
    const m = chat.msgs.get(Number(el.dataset.burn));
    const left = m && msgLeft(m);
    if (!m || left <= 0) { changed = true; return; }
    el.textContent = "🔥 " + fmtMMSS(Math.ceil(left / 1000));
  });
  if (changed) renderMsgs(false);
}

function openViewer(m) {        // عرض الصورة بالحجم الكامل + حفظها في الهاتف
  const ov = document.createElement("div");
  ov.className = "viewer";
  ov.innerHTML = `<img src="data:image/jpeg;base64,${m.img}" alt="">
    <div class="viewer-bar"><button id="vSave">💾 ${T("chatSavePhoto")}</button><button class="ghost" id="vClose">✕</button></div>`;
  document.body.appendChild(ov);
  ov.querySelector("#vClose").onclick = () => ov.remove();
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  ov.querySelector("#vSave").onclick = async () => {
    const bin = Uint8Array.from(atob(m.img), (c) => c.charCodeAt(0));
    const file = new File([bin], `HT-${m.id}.jpg`, { type: "image/jpeg" });
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return; }
    } catch (e) { if (e?.name === "AbortError") return; }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast(T("chatSaved"));
  };
}

function setReply(m) {
  chat.reply = m;
  const bar = document.getElementById("replyBar");
  if (!bar) return;
  bar.hidden = !m;
  if (m) bar.querySelector("span").textContent = m.body ? m.body.slice(0, 80) : "📷";
}

// بعد الإرسال: هل أنجزت هذه الرسالة مهمة أو الكلمة السرية؟ (الذكاء الاصطناعي في الخادم)
async function chatCheck(mid) {
  const pending = (lastT?.rounds || []).some((r) => r.open && !(r.my_sub && ["approved", "partner_approved"].includes(r.my_sub.status)))
    || !(lastG?.word?.mine?.ok);
  if (!pending) return;
  try {
    const r = await invokeAI({ action: "chat_check", mid });
    if (r?.done?.length) {
      celebrate(30);
      const parts = r.done.map((d) => d.type === "task" ? T("chatTaskDone", { r: d.slot === 1 ? T("round1") : T("round2"), n: d.points }) : T("chatWordDone", { n: d.points }));
      toast(parts.join(" · ") + (r.reason ? " — " + r.reason : ""));
      lastT = null; lastG = null;
      loadToday().catch(() => {});
    }
  } catch {}
}

async function viewChat() {
  const view = document.getElementById("view");
  const partner = esc(state.couple.partner_username);
  view.innerHTML = `
    <div class="chat-head fade-in">
      ${avatarHtml(state.couple.partner_avatar, state.couple.partner_avatar_img, state.couple.partner_username)}
      <div class="chat-who"><b dir="ltr">@${partner}</b><small id="typing" hidden>${T("chatTyping")}</small></div>
      <button class="ghost small" id="toComfort">💌 ${T("navComfort")}</button>
    </div>
    ${seen.get("chatTip") ? "" : `<div class="hint chat-tip" id="chatTip">${icon("info")}<span>${T("chatTip")}</span><button class="text small" id="tipOk">✕</button></div>`}
    <div id="msgs" class="msgs"><div class="spinner"></div></div>
    <div class="composer">
      <div class="reply-bar" id="replyBar" hidden>↩️ <span dir="auto"></span><button class="text small" id="replyX">✕</button></div>
      <div class="composer-row">
        <label class="icon-btn" aria-label="${T("chatGallery")}">🖼️<input type="file" id="chatFile" accept="image/*" hidden></label>
        <label class="icon-btn" aria-label="${T("chatCamera")}">${icon("camera")}<input type="file" id="chatCam" accept="image/*" capture="environment" hidden></label>
        <textarea id="chatIn" rows="1" maxlength="2000" placeholder="${T("chatPlaceholder")}" dir="auto"></textarea>
        <button id="chatSend" class="send-btn" aria-label="${T("send")}">➤</button>
      </div>
    </div>`;
  renderMsgs(true);
  $("#toComfort").onclick = () => { tab = "comfort"; renderMain(); };
  if ($("#tipOk")) $("#tipOk").onclick = () => { seen.set("chatTip", 1); $("#chatTip").remove(); };
  $("#replyX").onclick = () => setReply(null);
  const input = $("#chatIn");
  input.oninput = () => {
    input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 120) + "px";
    if (Date.now() - chat.typingSent > 3000) { chat.typingSent = Date.now(); rpc("chat_typing").catch(() => {}); }
  };
  const send = async (body, img) => {
    const btn = $("#chatSend");
    btn.disabled = true;
    try {
      const r = await rpc("chat_send", { body: body || null, img: img || null, reply_to: chat.reply?.id ?? null });
      input.value = ""; input.style.height = "auto"; setReply(null);
      await pollChat(true);
      chatCheck(r.id);
    } catch (e) { toast(errMsg(e)); }
    btn.disabled = false;
  };
  $("#chatSend").onclick = () => { const v = input.value.trim(); if (v) send(v, null); };
  input.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !("ontouchstart" in window)) { e.preventDefault(); $("#chatSend").click(); } };
  $("#chatFile").onchange = $("#chatCam").onchange = async (ev) => {
    const f = ev.target.files[0]; ev.target.value = "";
    if (!f) return;
    try { toast(T("chatSending")); await send(input.value.trim(), await chatImage(f)); } catch { toast(T("imgError")); }
  };
  $("#msgs").onclick = (e) => {
    const im = e.target.closest("[data-img]");
    if (im) return openViewer(chat.msgs.get(Number(im.dataset.img)));
    const el = e.target.closest("[data-mid]");
    if (!el || e.target.closest("a")) return;
    const m = chat.msgs.get(Number(el.dataset.mid));
    if (m) { setReply(m); input.focus(); }
  };
  clearInterval(chat.timer);
  chat.timer = setInterval(() => { if (tab !== "chat") return clearInterval(chat.timer); pollChat(); tickBurn(); }, 2500);
  await pollChat(true);
}

// =========================================================
//  🪟 نوافذ منبثقة (جولة تعريفية، النقاط، الخصوصية)
// =========================================================
function sheet(html, onReady) {
  const ov = document.createElement("div");
  ov.className = "sheet-bg";
  ov.innerHTML = `<div class="sheet fade-in">${html}</div>`;
  document.body.appendChild(ov);
  const close = () => ov.remove();
  ov.onclick = (e) => { if (e.target === ov) close(); };
  ov.querySelectorAll("[data-close]").forEach((b) => (b.onclick = close));
  onReady?.(ov, close);
  return close;
}

const TOUR = ["tour1", "tour2", "tour3", "tour4", "tour5"];
const TOUR_IC = ["💞", "☀️", "💬", "🎮", "🏆"];
function showTour() {
  let i = 0;
  sheet(`<div id="tourBox"></div>`, (ov, close) => {
    const draw = () => {
      ov.querySelector("#tourBox").innerHTML = `
        <div class="tour-ic">${TOUR_IC[i]}</div>
        <h2>${T(TOUR[i] + "t")}</h2>
        <p class="muted">${T(TOUR[i] + "d")}</p>
        <div class="tour-dots">${TOUR.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("")}</div>
        <button id="tNext">${i < TOUR.length - 1 ? T("next") : T("tourGo")}</button>
        ${i < TOUR.length - 1 ? `<button class="text small" id="tSkip">${T("skip")}</button>` : ""}`;
      ov.querySelector("#tNext").onclick = () => { if (i < TOUR.length - 1) { i++; draw(); } else close(); };
      const sk = ov.querySelector("#tSkip"); if (sk) sk.onclick = close;
    };
    draw();
  });
  try { localStorage.setItem("ht_tour_" + state.me.id, "1"); } catch {}
}
function maybeTour() {
  if (navigator.webdriver && !window.__forceTour) return; // الاختبارات الآلية فقط
  try { if (!localStorage.getItem("ht_tour_" + state.me.id)) setTimeout(showTour, 700); } catch {}
}

function showPoints() {
  const rows = [["✅", "ptTask", 10], ["💬", "ptAnswer", 5], ["⏰", "ptEarly", 2], ["🧠", "ptQuiz", 3], ["🧩", "ptRiddle", 5],
                ["✍️", "ptSentence", 2], ["🔑", "ptWord", 5], ["📸", "ptMoment", 10], ["🏆", "ptChallenge", 20]];
  sheet(`<h2>${T("pointsTitle")}</h2>
    <div class="pt-list">${rows.map(([e, k, n]) => `<div class="pt-row"><span>${e}</span><span>${T(k)}</span><b dir="ltr">+${n}</b></div>`).join("")}</div>
    <div class="hint">${icon("info")}<span>${T("pointsWeek")}</span></div>
    <button data-close>${T("ok")}</button>`);
}

function showPrivacy() {
  sheet(`<h2>${T("privacyTitle")}</h2><div class="privacy">${T("privacyBody")}</div><button data-close>${T("ok")}</button>`);
}

// ---------- ⚙️ تفضيلات: الثيم + الإشعارات + ساعات الهدوء ----------
const NOTIF_CATS = ["partner", "chat", "games", "reminders", "dates"];
function prefsCard() {
  const me = state.me, p = me.notif_prefs || {};
  const hours = (sel) => `<option value="">—</option>` + Array.from({ length: 24 }, (_, h) => `<option value="${h}" ${sel === h ? "selected" : ""}>${String(h).padStart(2, "0")}:00</option>`).join("");
  return `
    <div class="card fade-in">
      <span class="label">🎨 ${T("themeLabel")}</span>
      <div class="seg theme-seg">
        <button data-th="" class="${!me.theme ? "on" : ""}">✨ ${T("themeAuto")}</button>
        <button data-th="m" class="${me.theme === "m" ? "on" : ""}">💙 ${T("themeBlue")}</button>
        <button data-th="f" class="${me.theme === "f" ? "on" : ""}">🌸 ${T("themePink")}</button>
      </div>
    </div>
    <div class="card fade-in">
      <span class="label">${icon("bell")} ${T("notifPrefs")}</span>
      ${NOTIF_CATS.map((c) => `<label class="switch-row"><span>${T("nc_" + c)}</span><input type="checkbox" data-nc="${c}" ${p[c] === false ? "" : "checked"}><i></i></label>`).join("")}
      <div class="quiet"><span>🌙 ${T("quietHours")}</span>
        <div class="row"><small>${T("from")}</small><select id="qFrom">${hours(me.quiet_from)}</select>
        <small>${T("to")}</small><select id="qTo">${hours(me.quiet_to)}</select></div></div>
      <p class="muted small">${T("quietHint")}</p>
    </div>`;
}
let prefsQueue = Promise.resolve();
function bindNotifPrefs() {
  const save = (patch = {}) => (prefsQueue = prefsQueue.then(() => doSave(patch)));   // حفظ بالترتيب
  const doSave = async (patch = {}) => {
    const prefs = {};
    document.querySelectorAll("[data-nc]").forEach((x) => (prefs[x.dataset.nc] = x.checked));
    const qf = $("#qFrom").value, qt = $("#qTo").value;
    const theme = patch.theme !== undefined ? patch.theme : (state.me.theme || null);
    try {
      await rpc("set_prefs", { prefs, qfrom: qf === "" ? null : Number(qf), qto: qt === "" ? null : Number(qt), theme });
      Object.assign(state.me, { notif_prefs: prefs, quiet_from: qf === "" ? null : Number(qf), quiet_to: qt === "" ? null : Number(qt), theme });
      applyTheme(state.me.theme || state.me.gender);
      toast(T("saved"));
    } catch (e) { toast(errMsg(e)); }
  };
  document.querySelectorAll("[data-nc]").forEach((x) => (x.onchange = () => save()));
  $("#qFrom").onchange = $("#qTo").onchange = () => save();
  document.querySelectorAll("[data-th]").forEach((b) => (b.onclick = async () => {
    await save({ theme: b.dataset.th || null });
    document.querySelectorAll("[data-th]").forEach((x) => x.classList.toggle("on", x === b));
  }));
}

async function deleteAccount() {
  sheet(`<h2>🗑️ ${T("delTitle")}</h2><p>${T("delWarn")}</p>
    <input id="delIn" placeholder="${T("delType")}" dir="auto">
    <button class="danger" id="delGo">${T("delBtn")}</button><button class="text" data-close>${T("cancel")}</button>`, (ov, close) => {
    ov.querySelector("#delGo").onclick = async () => {
      if (ov.querySelector("#delIn").value.trim() !== T("delWord")) return toast(T("delType"));
      const b = ov.querySelector("#delGo"); busy(b, true);
      try {
        await rpc("delete_account", { confirm: "DELETE" });
        close();
        try { Object.keys(localStorage).filter((k) => k.startsWith("ht_")).forEach((k) => localStorage.removeItem(k)); } catch {}
        await sb.auth.signOut().catch(() => {});
        state = null; tab = "today"; setGenders(null, null); applyTheme("");
        toast(T("delDone"));
        renderAuth();
      } catch (e) { toast(errMsg(e)); busy(b, false); }
    };
  });
}

// =========================================================
//  📅 تواريخنا: عدّ تنازلي وتذكير قبل يوم وفي اليوم نفسه
// =========================================================
let lastDates = null;
const DATE_EMOJI = ["💞", "🎂", "💍", "🌹", "✈️", "🏡", "🎓", "🌙", "⭐", "🎉"];
function yearsText(n) {
  const L = getLang();
  if (L === "ar") return n === 1 ? "سنة واحدة" : n === 2 ? "سنتان" : n <= 10 ? `${n} سنوات` : `${n} سنة`;
  if (L === "fr") return n === 1 ? "1 an" : `${n} ans`;
  return n === 1 ? "1 year" : `${n} years`;
}
function daysLeftText(d) {
  if (d.days_left === 0) return `<b class="today-tag">🎉 ${T("dToday")}</b>`;
  if (d.days_left === 1) return `<b>${T("dTomorrow")}</b>`;
  return T("dIn", { n: d.days_left, dw: dayWord(d.days_left) });
}
function datesCard(list) {
  const items = (list || []).slice(0, 6);
  return `<div class="card fade-in" id="datesCard">
    <div class="row between"><span class="label">📅 ${T("datesTitle")}</span><button class="small" id="dAdd">＋ ${T("dAdd")}</button></div>
    ${items.length ? items.map((d) => `<button class="date-row ${d.days_left === 0 ? "is-today" : ""}" data-did="${d.id}">
        <span class="d-emoji">${esc(d.emoji)}</span>
        <span class="d-main"><b dir="auto">${esc(d.title)}</b><small dir="ltr">${d.next}${d.years > 0 ? ` · ${yearsText(d.years)}` : ""}</small></span>
        <span class="d-left">${daysLeftText(d)}</span></button>`).join("")
      : `<p class="muted">${T("dEmpty")}</p>`}
  </div>`;
}
function dateForm(d) {
  sheet(`<h2>${d ? T("dEdit") : T("dAdd")}</h2>
    <input id="dTitle" maxlength="60" placeholder="${T("dTitlePh")}" value="${esc(d?.title || "")}" dir="auto">
    <input id="dDay" type="date" value="${d?.day || ""}">
    <div class="emoji-grid small">${DATE_EMOJI.map((e) => `<button type="button" data-de="${e}" class="${(d?.emoji || "💞") === e ? "on" : ""}">${e}</button>`).join("")}</div>
    <label class="switch-row"><span>${T("dYearly")}</span><input type="checkbox" id="dYearly" ${d?.yearly === false ? "" : "checked"}><i></i></label>
    <button id="dSave">${T("save")}</button>
    ${d ? `<button class="danger" id="dDel">${T("dDelete")}</button>` : ""}
    <button class="text" data-close>${T("cancel")}</button>`, (ov, close) => {
    let emoji = d?.emoji || "💞";
    ov.querySelectorAll("[data-de]").forEach((b) => (b.onclick = () => { emoji = b.dataset.de; ov.querySelectorAll("[data-de]").forEach((x) => x.classList.toggle("on", x === b)); }));
    ov.querySelector("#dSave").onclick = async () => {
      const b = ov.querySelector("#dSave"); busy(b, true);
      try {
        await rpc("date_save", { id: d?.id ?? null, title: ov.querySelector("#dTitle").value, day: ov.querySelector("#dDay").value || null,
                                 emoji, yearly: ov.querySelector("#dYearly").checked });
        close(); toast(T("saved")); refreshDates();
      } catch (e) { toast(errMsg(e)); busy(b, false); }
    };
    const del = ov.querySelector("#dDel");
    if (del) del.onclick = async () => {
      if (!confirm(T("dDeleteConfirm"))) return;
      try { await rpc("date_delete", { id: d.id }); close(); refreshDates(); } catch (e) { toast(errMsg(e)); }
    };
  });
}
function bindDates() {
  const add = $("#dAdd"); if (add) add.onclick = () => dateForm(null);
  document.querySelectorAll("[data-did]").forEach((b) => (b.onclick = () => dateForm((lastDates || []).find((x) => x.id === Number(b.dataset.did)))));
}
async function refreshDates() {
  try { lastDates = await rpc("dates_list"); } catch { return; }
  const c = document.getElementById("datesCard");
  if (c) { c.outerHTML = datesCard(lastDates); bindDates(); }
}

// ---------- 💌 رسائل وقت الحاجة ----------
const CATS = ["sad", "fight", "miss", "tired"];
const CAT_ICON = { sad: "🌧️", fight: "🤝", miss: "🥺", tired: "🌙" };
let comfortPick = null;   // {cat, list, i}

async function viewComfort() {
  const view = document.getElementById("view");
  let c;
  try { c = await rpc("comfort_state"); } catch (e) { view.innerHTML = `<p class="center">${esc(errMsg(e))}</p>`; return; }
  const partner = esc(state.couple.partner_username);
  const opened = c.partner_opened
    ? `<div class="card fade-in notice">${heartIc}<span>${T("partnerOpened", {
        p: `<b dir="ltr">@${partner}</b>`, cat: T("catn_" + c.partner_opened.cat),
        when: c.partner_opened.at.slice(0, 10) === new Date().toISOString().slice(0, 10) ? T("today") : T("recently") })}</span></div>`
    : "";
  let reader = "";
  if (comfortPick) {
    const n = comfortPick.list[comfortPick.i % comfortPick.list.length];
    reader = `<div class="card fade-in comfort-read">
      <span class="label">${CAT_ICON[comfortPick.cat]} ${T("cat_" + comfortPick.cat)}</span>
      <div class="bubble them comfort-msg"><small>${comfortPick.ready ? T("readyMsg") : T("fromPartner")}</small>${esc(n)}</div>
      <div class="row" style="margin-top:12px">
        ${comfortPick.list.length > 1 ? `<button id="cAnother">${T("anotherMsg")}</button>` : ""}
        <button class="ghost" id="cClose">${T("close")}</button>
      </div>
    </div>`;
  }
  const mine = c.mine || [];
  view.innerHTML = `
    ${opened}
    <div class="card fade-in">
      <span class="label">${icon("mail")} ${T("comfortTitle")}</span>
      <p class="muted" style="margin-top:0">${T("comfortIntro")}</p>
      <div class="cat-grid">
        ${CATS.map((k) => `<button class="cat-btn" data-cat="${k}"><span>${CAT_ICON[k]}</span>${T("cat_" + k)}</button>`).join("")}
      </div>
    </div>
    ${reader}
    <div class="card fade-in">
      <span class="label">${icon("send")} ${T("writeNotes")}</span>
      <p class="muted" style="margin-top:0">${T("writeIntro")}</p>
      <label class="label">${T("whenFor")}</label>
      <select id="nCat">${CATS.map((k) => `<option value="${k}">${CAT_ICON[k]} ${T("catn_" + k)}</option>`).join("")}</select>
      <textarea id="nBody" maxlength="1000" placeholder="${T("notePh")}" style="margin-top:10px"></textarea>
      <button id="nSave" style="margin-top:10px">${T("saveNote")}</button>
    </div>
    <div class="card fade-in">
      <span class="label">${heartIc} ${T("myNotes")}</span>
      ${mine.length ? mine.map((n) => `
        <div class="list-item note-item">
          <span><small class="muted">${CAT_ICON[n.cat]} ${T("catn_" + n.cat)}</small><br>${esc(n.body)}</span>
          <button class="small ghost" data-del="${n.id}">${T("deleteNote")}</button>
        </div>`).join("") : `<p class="muted" style="margin:0">${T("noNotes")}</p>`}
    </div>`;

  app.querySelectorAll("[data-cat]").forEach((b) => (b.onclick = () => {
    const cat = b.dataset.cat;
    const fromP = (c.for_me || []).filter((n) => n.cat === cat).map((n) => n.body);
    const ready = fromP.length === 0;
    const list = ready ? READY_NOTES[getLang()][cat].map((x) => gtx(x)) : fromP;
    comfortPick = { cat, list, ready, i: Math.floor(Math.random() * list.length) };
    rpc("open_note", { cat }).catch(() => {});
    viewComfort();
  }));
  if ($("#cAnother")) $("#cAnother").onclick = () => { comfortPick.i++; viewComfort(); };
  if ($("#cClose")) $("#cClose").onclick = () => { comfortPick = null; viewComfort(); };
  $("#nSave").onclick = async () => {
    const btn = $("#nSave");
    busy(btn, true);
    try {
      await rpc("add_note", { cat: $("#nCat").value, body: $("#nBody").value });
      toast(T("noteSaved")); viewComfort();
    } catch (e) { toast(errMsg(e)); busy(btn, false); }
  };
  app.querySelectorAll("[data-del]").forEach((b) => (b.onclick = async () => {
    if (!confirm(T("areYouSure"))) return;
    try { await rpc("delete_note", { nid: Number(b.dataset.del) }); toast(T("noteDeleted")); viewComfort(); }
    catch (e) { toast(errMsg(e)); }
  }));
}

async function viewArchive() {
  const view = document.getElementById("view");
  let list;
  try { list = await rpc("archive"); } catch (e) { view.innerHTML = `<p class="center">${esc(errMsg(e))}</p>`; return; }
  const partner = esc(state.couple.partner_username);
  view.innerHTML = list.length
    ? list.map((d) => `
      <div class="card fade-in">
        <div class="day-title">${new Date(d.day + "T12:00:00").toLocaleDateString(getLang() === "ar" ? "ar-u-nu-latn" : getLang(), { weekday: "long", day: "numeric", month: "long" })} · ${d.slot === 2 ? "🌙" : "☀️"}</div>
        <p class="big" style="margin-top:0">${esc(gtx(d.question))}</p>
        <div class="reveal">
          <div class="bubble me"><small>${T("me")}</small>${esc(d.mine)}</div>
          <div class="bubble them"><small dir="ltr">@${partner}</small>${esc(d.theirs)}</div>
        </div>
      </div>`).join("")
    : `<div class="card empty fade-in">${icon("book")}<p class="big" style="margin:10px 0 2px">${T("archiveEmptyTitle")}</p><p class="muted" style="margin:0">${T("archiveEmpty")}</p></div>`;
}

function viewSettings() {
  const view = document.getElementById("view");
  view.innerHTML = `
    <div class="card fade-in">
      <span class="label">${icon("globe")} ${T("language")}</span>
      ${langPicker()}
    </div>
    <div class="card fade-in">
      <span class="label">${icon("user")} ${T("gender")}</span>
      ${genderPicker(state.me.gender)}
    </div>
    ${prefsCard()}
    <div class="card fade-in help-card">
      <span class="label">${icon("info")} ${T("help")}</span>
      <button class="ghost" id="hTour">🧭 ${T("tourBtn")}</button>
      <button class="ghost" id="hPoints">🏆 ${T("pointsTitle")}</button>
      <button class="ghost" id="hPrivacy">🔒 ${T("privacyTitle")}</button>
    </div>
    <div class="card fade-in">
      <span class="label">${heartIc} ${T("avatar")}</span>
      <div class="av-current">${avatarHtml(state.me.avatar, state.me.avatar_img, state.me.username, "av-lg")}
        <p class="muted" style="margin:0">${T("pickEmoji")}</p></div>
      <div class="emoji-grid">${AV_EMOJI.map((e) => `<button type="button" data-av="${e}" class="${state.me.avatar === e && !state.me.avatar_img ? "on" : ""}">${e}</button>`).join("")}</div>
      <div class="row" style="margin-top:12px">
        <label class="btn-file">${icon("camera")} ${T("uploadPhoto")}<input type="file" id="avFile" accept="image/*" hidden></label>
        ${state.me.avatar_img ? `<button class="ghost" id="avDel">${T("removePhoto")}</button>` : ""}
      </div>
    </div>

    <div class="card fade-in">
      <span class="label">${icon("bell")} ${T("alarm")}</span>
      <p class="muted" style="margin-top:0">${T("alarmDesc")}</p>
      <button id="pushBtn">${icon("bell")} ${"Notification" in window && Notification.permission === "granted" ? T("pushOn") : T("pushEnable")}</button>
      <div class="hint">${icon("info")}<span>${T("alarmHint")}</span></div>
    </div>
    <div class="card fade-in">
      <span class="label">${icon("user")} ${T("account")}</span>
      <p class="muted" style="margin-top:0">${T("yourUsername")} <span class="code" dir="ltr">@${esc(state.me.username)}</span><br>
      ${T("pairedWith")} <span class="code" dir="ltr">@${esc(state.couple.partner_username)}</span> ${T("since")} ${esc(state.couple.started_at)}</p>
      <button class="ghost" id="logout" style="margin-bottom:10px">${icon("logout")} ${T("logoutLong")}</button>
      <button class="danger" id="unpair" style="margin-bottom:10px">${T("unpair")}</button>
      <button class="text danger-text" id="delAcc">🗑️ ${T("delTitle")}</button>
    </div>
    <div class="card center fade-in">
      <img src="icon-192.png" width="56" height="56" style="border-radius:14px" alt="">
      <p style="margin:8px 0 0;font-weight:700">H❤️‍🔥❤️❤️‍🔥T</p>
      <p class="muted" style="margin:4px 0 0">${T("dedication")}</p>
      <p style="margin:2px 0 0" dir="ltr">Neb9iiiik ye chweyne ❤️‍🔥🥲</p>
    </div>`;
  bindLangPicker(() => { tab = "settings"; route(); });
  bindGenderPicker(async (g) => {
    try { await saveGender(g); toast(T("genderSaved")); viewSettings(); } catch (e) { toast(errMsg(e)); }
  });
  const saveAv = async (emoji, img) => {
    try {
      await rpc("set_avatar", { emoji, img });
      state.me.avatar = emoji; state.me.avatar_img = img;
      toast(T("avatarSaved"));
      renderMain();
    } catch (e) { toast(errMsg(e)); }
  };
  app.querySelectorAll("[data-av]").forEach((b) => (b.onclick = () => saveAv(b.dataset.av, null)));
  $("#avFile").onchange = async (ev) => {
    const f = ev.target.files[0];
    if (!f) return;
    try { await saveAv(state.me.avatar, await smallPhoto(f)); } catch { toast(T("imgError")); }
  };
  if ($("#avDel")) $("#avDel").onclick = () => saveAv(state.me.avatar, null);
  $("#logout").onclick = logout;
  bindNotifPrefs();
  $("#hTour").onclick = showTour;
  $("#hPoints").onclick = showPoints;
  $("#hPrivacy").onclick = showPrivacy;
  $("#delAcc").onclick = deleteAccount;
  const pushBtn = $("#pushBtn");
  pushBtn.onclick = async () => {
    busy(pushBtn, true);
    try { await enablePush(); toast(T("pushEnabled")); viewSettings(); }
    catch (e) { toast(errMsg(e)); busy(pushBtn, false); }
  };
  $("#unpair").onclick = async () => {
    if (!confirm(T("unpairConfirm"))) return;
    try { await rpc("unpair"); tab = "today"; route(); } catch (e) { toast(errMsg(e)); }
  };
}

async function logout() {
  await sb.auth.signOut();
  state = null;
  tab = "today";
  setGenders(null, null);
  renderAuth();
}

// ---------- البداية ----------
updateSplashText();
const splashStart = Date.now();
route().finally(() => {
  const wait = BACK_TAB ? 0 : Math.max(0, 2600 - (Date.now() - splashStart));
  setTimeout(() => document.getElementById("splash").classList.add("hide"), wait);
});

// تحديث عند العودة إلى التطبيق
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && state?.couple) clearBadge();
  if (document.visibilityState === "visible" && state?.couple && tab === "today" && document.getElementById("view")) viewToday();
  if (document.visibilityState === "visible" && tab === "chat") pollChat();
});

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

// 📡 شريط «لا يوجد اتصال»
function netBanner() {
  let b = document.getElementById("netBanner");
  if (navigator.onLine) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement("div"); b.id = "netBanner"; b.className = "net-banner"; document.body.appendChild(b); }
  b.textContent = "📡 " + T("offlineBanner");
}
window.addEventListener("online", () => { netBanner(); if (state?.couple && document.getElementById("view")) refreshTab(); });
window.addEventListener("offline", netBanner);
netBanner();
