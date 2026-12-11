import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY, VAPID_PUBLIC_KEY } from "./config.js";

const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const app = document.getElementById("app");
const EMAIL_DOMAIN = "users.htapp.example.com"; // بريد داخلي وهمي: المستخدم يرى اسم المستخدم فقط

let state = null;   // my_state()
let tab = "today";

// ---------- أدوات ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = (sel) => app.querySelector(sel);

// أيقونات خطية (بدل الإيموجي في الواجهة)
const P = {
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
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  alarm: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M5 3 2 6M22 6l-3-3M6.38 18.7 4 21M17.64 18.67 20 21"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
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

const ERRORS = {
  AUTH: "يجب تسجيل الدخول",
  USER_NOT_FOUND: "لا يوجد مستخدم بهذا الاسم",
  SELF: "لا يمكنك إرسال طلب لنفسك 😄",
  YOU_PAIRED: "أنت مقترن بالفعل",
  THEY_PAIRED: "هذا الشخص مقترن بشخص آخر",
  ALREADY_SENT: "أرسلت له طلباً من قبل، انتظر رده",
  COOLDOWN: "رفض طلبك مؤخراً، يمكنك المحاولة بعد 3 أيام",
  NOT_FOUND: "لم يعد هذا الطلب موجوداً",
  NOT_PAIRED: "يجب أن تكون مقترناً أولاً",
  BAD_NAME: "اكتب الاسم كما يظهر في واتساب",
  EMPTY: "اكتب جوابك أولاً",
  NO_WA_NAME: "اكتب اسم حبيبك في واتساب من الإعدادات أولاً",
  ALREADY_DONE: "أنجزت مهمة اليوم بالفعل ✅",
  TOO_MANY: "حاولت كثيراً اليوم. اطلب من حبيبك أن يقبلها ❤️",
  TOO_BIG: "الصورة كبيرة جداً",
  NO_IMAGE: "اختر لقطة الشاشة أولاً",
  SERVER: "حدث خطأ، حاول مرة أخرى",
  AI_BUSY: "الذكاء الاصطناعي مشغول الآن عند Google، حاول بعد دقيقة 🙏",
  BLOCKED: "نفّذ طلب الفائز أولاً 🏆",
  BAD_WISH: "اكتب طلبك (300 حرف على الأكثر)",
  TOO_EARLY: "زر الاستيقاظ يفتح الساعة 05:00",
  TOO_LATE: "انتهى وقت الاستيقاظ لهذا اليوم (الظهر)",
  ALREADY_WOKE: "ضغطت زر الاستيقاظ اليوم بالفعل ☀️",
  BAD_SUB: "تعذّر تفعيل الإشعارات",
  PUSH_UNSUPPORTED: "على الآيفون: ثبّت التطبيق على الشاشة الرئيسية أولاً (iOS 16.4 أو أحدث) ثم افتحه من الأيقونة",
  PUSH_DENIED: "الإشعارات مرفوضة. فعّلها من إعدادات الهاتف لهذا التطبيق",
  NO_VAPID: "مفتاح الإشعارات غير موضوع في config.js (راجع الدليل)",
};
function errMsg(e) {
  const m = String(e?.message || e?.error || e || "");
  if (/^[\u0600-\u06FF]/.test(m)) return m; // رسالة عربية جاهزة
  const key = Object.keys(ERRORS).find((k) => m.includes(k));
  if (key) return ERRORS[key];
  if (m.includes("Invalid login")) return "اسم المستخدم أو كلمة المرور غير صحيحة";
  if (m.includes("Password should") || m.includes("password")) return "كلمة المرور ضعيفة أو قصيرة (8 أحرف على الأقل)";
  if (m.includes("rate limit") || m.includes("Too many")) return "محاولات كثيرة، انتظر قليلاً ثم أعد المحاولة";
  return "حدث خطأ: " + m;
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
    app.innerHTML = `<div class="card center" style="margin-top:40px"><p class="big">⚙️ التطبيق غير مربوط بعد</p><p class="muted">ضع رابط مشروع Supabase ومفتاحه في ملف config.js (راجع ملف الشرح README).</p></div>`;
    return;
  }
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return renderAuth();
  try {
    state = await rpc("my_state");
  } catch (e) {
    toast(errMsg(e));
    return renderAuth();
  }
  if (!state.couple) return renderPair();
  if (!state.me.wa_name) return renderWaName();
  return renderMain();
}

// ---------- تسجيل الدخول / إنشاء حساب ----------
function renderAuth(mode = "login") {
  app.innerHTML = `
    <div class="auth-hero fade-in">
      <img src="icon-192.png" alt="">
      <h1>H❤️‍🔥❤️❤️‍🔥T</h1>
      <p>سؤال ومهمة كل يوم، لحبيبين</p>
    </div>
    <div class="tabs">
      <button data-m="login" class="${mode === "login" ? "on" : ""}">تسجيل الدخول</button>
      <button data-m="signup" class="${mode === "signup" ? "on" : ""}">حساب جديد</button>
    </div>
    <form class="card" id="authForm">
      <div class="field">
        <label class="label">اسم المستخدم</label>
        <input id="u" autocomplete="username" autocapitalize="none" dir="ltr" placeholder="hamoud" required>
        ${mode === "signup" ? `<div class="muted" style="margin-top:4px">حروف إنجليزية صغيرة وأرقام و _ فقط (3 إلى 20)</div>` : ""}
      </div>
      <div class="field">
        <label class="label">كلمة المرور</label>
        <input id="p" type="password" autocomplete="${mode === "signup" ? "new-password" : "current-password"}" dir="ltr" required minlength="${mode === "signup" ? 8 : 6}">
        ${mode === "signup" ? `<div class="muted" style="margin-top:4px">8 أحرف على الأقل</div>` : ""}
      </div>
      <button id="go">${mode === "signup" ? "إنشاء الحساب" : "دخول"}</button>
    </form>`;

  app.querySelectorAll(".tabs button").forEach((b) => (b.onclick = () => renderAuth(b.dataset.m)));

  $("#authForm").onsubmit = async (ev) => {
    ev.preventDefault();
    const username = $("#u").value.trim().toLowerCase();
    const password = $("#p").value;
    const btn = $("#go");
    if (!/^[a-z0-9_]{3,20}$/.test(username)) return toast("اسم المستخدم: حروف إنجليزية صغيرة وأرقام و _ فقط");
    busy(btn, true);
    try {
      const email = `${username}@${EMAIL_DOMAIN}`;
      if (mode === "signup") {
        if (!(await rpc("username_available", { u: username }))) throw new Error("اسم المستخدم مأخوذ، اختر غيره");
        const { error } = await sb.auth.signUp({ email, password, options: { data: { username } } });
        if (error) throw error;
        // إذا كان تأكيد البريد مفعّلاً في Supabase فلن تُنشأ جلسة
        const { data: { session } } = await sb.auth.getSession();
        if (!session) {
          const { error: e2 } = await sb.auth.signInWithPassword({ email, password });
          if (e2) throw new Error("عطّل خيار Confirm email في Supabase (راجع ملف الشرح)");
        }
        toast("أهلاً بك 💞");
      } else {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      route();
    } catch (e) {
      toast(e.message?.startsWith("اسم") || e.message?.startsWith("عطّل") ? e.message : errMsg(e));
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
    <div class="header">${brand}<button class="text small" id="logout">${icon("logout")} خروج</button></div>
    <div class="card fade-in">
      <span class="label">${icon("user")} إضافة حبيبك</span>
      <h2>أهلاً <span dir="ltr">@${esc(state.me.username)}</span></h2>
      <p class="muted" style="margin-top:0">اكتب اسم المستخدم الخاص بحبيبك. سيصله طلب، وعندما يقبله تصبحان مقترنين.</p>
      <form id="reqForm">
        <div class="field"><input id="target" dir="ltr" autocapitalize="none" placeholder="اسم مستخدم حبيبك" required></div>
        <button id="send">${icon("send")} إرسال الطلب</button>
      </form>
      <p class="muted" style="margin:14px 0 0">اسم المستخدم الخاص بك: <span class="code" dir="ltr">@${esc(state.me.username)}</span></p>
    </div>

    ${inc.length ? `<div class="card fade-in"><span class="label">${heartIc} طلبات وصلتك</span>
      ${inc.map((r) => `
        <div class="list-item">
          <span class="who-line">${av(r.username)}<span dir="ltr">@${esc(r.username)}</span></span>
          <span class="row" style="flex:0 0 auto">
            <button class="small" data-acc="${r.id}">قبول</button>
            <button class="small ghost" data-rej="${r.id}">رفض</button>
          </span>
        </div>`).join("")}
    </div>` : ""}

    ${out.length ? `<div class="card fade-in"><span class="label">${icon("clock")} طلبات أرسلتها</span>
      ${out.map((r) => `
        <div class="list-item">
          <span class="who-line">${av(r.username)}<span><span dir="ltr">@${esc(r.username)}</span><br><span class="badge wait">في الانتظار</span></span></span>
          <button class="small ghost" data-can="${r.id}">إلغاء</button>
        </div>`).join("")}
    </div>` : ""}

    <button class="ghost" id="refresh">${icon("refresh")} تحديث</button>`;

  $("#logout").onclick = logout;
  $("#refresh").onclick = route;
  $("#reqForm").onsubmit = async (ev) => {
    ev.preventDefault();
    const btn = $("#send");
    busy(btn, true);
    try {
      await rpc("send_pair_request", { target: $("#target").value.replace("@", "") });
      toast("أُرسل الطلب 💌");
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
    toast(accept ? "أصبحتما مقترنين 💞" : "تم الرفض");
    route();
  } catch (e) { toast(errMsg(e)); busy(btn, false); }
}

// ---------- اسم الحبيب في واتساب ----------
function waNameForm(current = "") {
  return `
    <form id="waForm">
      <div class="field">
        <label class="label">اسم حبيبك كما يظهر في أعلى محادثة واتساب</label>
        <input id="wa" value="${esc(current)}" placeholder="مثلاً: حبيبي ❤️" required maxlength="60">
        <div class="hint">${icon("info")}<span>اكتبه تماماً كما هو محفوظ عندك، مع الإيموجي إن وُجد. يستعمله التطبيق ليتأكد أن لقطة الشاشة من محادثتكما.</span></div>
      </div>
      <button id="saveWa">حفظ</button>
    </form>`;
}
function bindWaForm(after) {
  $("#waForm").onsubmit = async (ev) => {
    ev.preventDefault();
    const btn = $("#saveWa");
    busy(btn, true);
    try { await rpc("set_wa_name", { name: $("#wa").value }); toast("تم الحفظ ✅"); after(); }
    catch (e) { toast(errMsg(e)); busy(btn, false); }
  };
}
function renderWaName() {
  app.innerHTML = `
    <div class="header">${brand}</div>
    <div class="card fade-in">
      <span class="label">${heartIc} خطوة أخيرة</span>
      <h2>أصبحت مقترناً بـ <span dir="ltr">@${esc(state.couple.partner_username)}</span> 💞</h2>
      ${waNameForm()}
    </div>`;
  bindWaForm(route);
}

// ---------- الواجهة الرئيسية ----------
function renderMain() {
  app.innerHTML = `
    <div class="header">
      ${brand}
      <span class="couple-chip" dir="ltr">@${esc(state.me.username)} ${heartIc} @${esc(state.couple.partner_username)}</span>
    </div>
    <div id="view"><div class="spinner"></div></div>
    <nav class="bottom">
      <button data-t="today" class="${tab === "today" ? "on" : ""}">${icon("sun")}اليوم</button>
      <button data-t="archive" class="${tab === "archive" ? "on" : ""}">${icon("book")}ذكرياتنا</button>
      <button data-t="settings" class="${tab === "settings" ? "on" : ""}">${icon("sliders")}الإعدادات</button>
    </nav>`;
  app.querySelectorAll("nav.bottom button").forEach((b) => (b.onclick = () => { tab = b.dataset.t; renderMain(); }));
  ({ today: viewToday, archive: viewArchive, settings: viewSettings })[tab]();
}

const KIND_HINT = {
  text: "اكتبها نصاً في واتساب، لا برسالة صوتية.",
  voice: "أرسلها رسالة صوتية في واتساب.",
  photo: "أرسل الصورة في محادثة واتساب.",
  link: "أرسل الرابط في محادثة واتساب.",
  any: "أرسلها في واتساب بأي شكل.",
};

function subBadge(sub) {
  if (!sub) return `<span class="badge wait">${icon("clock")} لم تُنجز بعد</span>`;
  if (sub.status === "approved") return `<span class="badge ok">${icon("check")} مقبولة</span>`;
  if (sub.status === "partner_approved") return `<span class="badge ok">${heartIc} قبلها الحبيب</span>`;
  return `<span class="badge bad">${icon("x")} مرفوضة</span>`;
}

async function viewToday() {
  const view = document.getElementById("view");
  let t;
  try { t = await rpc("today_state"); if (t) t._loadedAt = Date.now(); } catch (e) { view.innerHTML = `<p class="center">${esc(errMsg(e))}</p>`; return; }
  if (!t) return route();
  const partner = esc(state.couple.partner_username);
  const myDone = t.my_sub && t.my_sub.status !== "rejected";
  const prizeHtml = prizeCard(t, partner);

  // الخاسر محجوب حتى ينفّذ طلب الفائز
  if (t.blocked) {
    view.innerHTML = wakeCard(t, partner) + prizeHtml + `<button class="text" id="refresh">${icon("refresh")} تحديث</button>`;
    $("#refresh").onclick = viewToday;
    bindPrize(t);
    bindWake(t);
    return;
  }

  view.innerHTML = wakeCard(t, partner) + prizeHtml + `
    <div class="stats fade-in">
      <div class="card stat"><span class="badge-ic amber">${icon("flame", "lg")}</span><div><b>${t.streak}</b><span>أيام متتالية</span></div></div>
      <div class="card stat"><span class="badge-ic">${icon("calendar", "lg")}</span><div><b>${t.days_together}</b><span>يوماً معاً هنا</span></div></div>
    </div>

    <div class="card fade-in">
      <span class="label">${icon("chat")} سؤال اليوم</span>
      <p class="big" style="margin-top:0">${esc(t.question.text)}</p>
      ${t.my_answer == null ? `
        <textarea id="ans" placeholder="اكتب جوابك... يبقى مخفياً حتى يجيب حبيبك، ولن ترى جوابه حتى تجيب"></textarea>
        <button id="sendAns" style="margin-top:12px">إرسال جوابي</button>
        <p class="muted" style="margin:10px 0 0">${t.partner_answered ? "حبيبك أجاب، وينتظر جوابك ✨" : "حبيبك لم يجب بعد"}</p>
      ` : `
        <div class="reveal">
          <div class="bubble me"><small>أنا</small>${esc(t.my_answer)}</div>
          ${t.partner_answer != null
            ? `<div class="bubble them"><small dir="ltr">@${partner}</small>${esc(t.partner_answer)}</div>`
            : `<div class="bubble them"><small dir="ltr">@${partner}</small><span class="locked">${icon("lock")} لم يجب بعد، سيظهر جوابه هنا</span></div>`}
        </div>`}
    </div>

    <div class="card fade-in">
      <span class="label">${icon("check")} مهمة اليوم</span>
      <p class="big" style="margin-top:0">${esc(t.task.text)}</p>
      <div class="hint">${icon("info")}<span>${KIND_HINT[t.task.kind] || ""}${t.task.kind === "voice" && t.task.min_seconds > 2 ? ` المدة: ${t.task.min_seconds} ثانية على الأقل.` : ""}
        ثم خذ لقطة شاشة <b>كاملة</b> للمحادثة (يظهر فيها الاسم في الأعلى) وارفعها هنا.</span></div>

      <div class="status-line"><span>أنا</span>${subBadge(t.my_sub)}</div>
      ${t.my_sub?.reason ? `<div class="reason">${esc(t.my_sub.reason)}</div>` : ""}

      ${!myDone ? `
        <label class="upload">
          <input type="file" id="shot" accept="image/*">
          <span class="upload-zone">${icon("camera", "lg")} اختر لقطة الشاشة</span>
        </label>
        <img id="prev" class="preview" hidden alt="">
        <button id="verify" hidden>تحقّق من المهمة</button>
      ` : ""}

      <hr class="divider">
      <div class="status-line"><span dir="ltr">@${partner}</span>${subBadge(t.partner_sub)}</div>
      ${t.partner_sub?.reason ? `<div class="reason">${esc(t.partner_sub.reason)}</div>` : ""}
      ${t.partner_sub?.status === "rejected" ? `
        <p class="muted">رفض الذكاء الاصطناعي مهمته. إن كنت ترى أنه أنجزها، اقبلها أنت:</p>
        <button id="pApprove">${heartIc} قبلتُها</button>` : ""}
    </div>

    ${weekCard(t, partner)}

    <button class="text" id="refresh">${icon("refresh")} تحديث</button>`;

  $("#refresh").onclick = viewToday;
  bindPrize(t);
  bindWake(t);

  const sendAns = $("#sendAns");
  if (sendAns) sendAns.onclick = async () => {
    busy(sendAns, true);
    try { await rpc("submit_answer", { body: $("#ans").value }); viewToday(); }
    catch (e) { toast(errMsg(e)); busy(sendAns, false); }
  };

  const shot = $("#shot");
  let imageB64 = null;
  if (shot) shot.onchange = async () => {
    const f = shot.files[0];
    if (!f) return;
    try {
      imageB64 = await compress(f);
      const prev = $("#prev");
      prev.src = "data:image/jpeg;base64," + imageB64;
      prev.hidden = false;
      $("#verify").hidden = false;
    } catch { toast("تعذّر فتح الصورة"); }
  };

  const verify = $("#verify");
  if (verify) verify.onclick = async () => {
    if (!imageB64) return toast(ERRORS.NO_IMAGE);
    busy(verify, true, "جارٍ التحقق...");
    try {
      const { data, error } = await sb.functions.invoke("clever-task", { body: { image: imageB64, mime: "image/jpeg" } });
      if (error) {
        let body = {};
        try { body = await error.context.json(); } catch {}
        throw new Error(body.error || error.message);
      }
      toast(data.approved ? "رائع! المهمة مقبولة ✅🔥" : "لم تُقبل ❌ " + (data.reason || ""));
      viewToday();
    } catch (e) { toast(errMsg(e)); busy(verify, false); }
  };

  const pApprove = $("#pApprove");
  if (pApprove) pApprove.onclick = async () => {
    busy(pApprove, true);
    try { await rpc("partner_approve", { sid: t.partner_sub.id }); toast("قبلتَ مهمته ❤️"); viewToday(); }
    catch (e) { toast(errMsg(e)); busy(pApprove, false); }
  };
}


// ---------- الاستيقاظ ☀️ ----------
const hhmm = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
let wakeTimer = null;

function wakeCard(t, partner) {
  const w = t.wake;
  // الدقيقة الحالية بتوقيت الخادم + الوقت المنقضي منذ التحميل
  const m = w.minute + Math.floor((Date.now() - (t._loadedAt || Date.now())) / 60000);
  const name = state.me.wa_name || "@" + state.couple.partner_username;
  const label = `كل صباح و${/^[؀-ۿ]/.test(name) ? "" : " "}${esc(name)} بخير`;
  let main = "";

  if (w.me) {
    const r = w.me.late === 0
      ? `<span class="badge ok">${icon("check")} في الوقت · +15 دقيقة لرصيدك</span>`
      : w.me.penalty
        ? `<span class="badge bad">${icon("x")} تأخرت ${w.me.late} د · −${w.me.penalty} نقاط</span>`
        : `<span class="badge wait">${icon("clock")} تأخرت ${w.me.late} د · خُصمت من رصيدك</span>`;
    main = `<div class="status-line" style="margin-top:0"><span class="big">استيقظت ${w.me.time} ☀️</span></div><div style="margin-top:8px">${r}</div>`;
  } else if (m >= 720) {
    main = `<p class="big" style="margin:0">فاتك الاستيقاظ اليوم</p><span class="badge bad" style="margin-top:8px">${icon("x")} −10 نقاط</span>`;
  } else {
    let status;
    if (m < 420) status = `موعد الاستيقاظ 07:00 · لديك حتى 07:15`;
    else if (m < 435) status = `<b style="color:var(--amber)">باقي ${435 - m} دقيقة</b> للضغط في الوقت`;
    else {
      const late = m - 435 + 1;
      status = late <= w.bank
        ? `متأخر ${late} د · ستُخصم من رصيدك (${w.bank} د)`
        : `<b style="color:var(--bad)">متأخر ${late} د · رصيدك ${w.bank} د لا يكفي: −10 نقاط</b>`;
    }
    main = `
      <p class="muted" style="margin:0 0 12px" id="wakeStatus">${status}</p>
      <button id="wakeBtn" ${m < 300 ? "disabled" : ""}>${icon("sun")} ${label}</button>`;
  }

  const p = w.partner
    ? `<span class="badge ok">${icon("check")} استيقظ ${w.partner.time}</span>`
    : `<span class="badge wait">${icon("clock")} لم يستيقظ بعد</span>`;

  return `
    <div class="card fade-in" id="wakeCard">
      <div class="status-line" style="margin:0 0 10px">
        <span class="label" style="margin:0">${icon("alarm")} الاستيقاظ</span>
        <span class="badge wait">رصيد التأخير: ${w.bank} د</span>
      </div>
      ${main}
      <hr class="divider">
      <div class="status-line"><span dir="ltr">@${partner}</span>${p}</div>
    </div>`;
}

function bindWake(t) {
  clearInterval(wakeTimer);
  const btn = $("#wakeBtn");
  if (btn) btn.onclick = async () => {
    busy(btn, true);
    try {
      const r = await rpc("wake_checkin");
      toast(r.late === 0 ? "صباح الخير ☀️ +15 دقيقة لرصيدك"
        : r.penalty ? `تأخرت ${r.late} دقيقة · −10 نقاط` : `تأخرت ${r.late} دقيقة · خُصمت من رصيدك`);
      viewToday();
    } catch (e) { toast(errMsg(e)); busy(btn, false); }
  };
  // تحديث العدّاد كل 30 ثانية
  if (!t.wake.me && t.wake.minute < 720) {
    wakeTimer = setInterval(() => {
      const card = document.getElementById("wakeCard");
      if (!card) return clearInterval(wakeTimer);
      if (btn && btn.disabled && btn.textContent === "...") return;
      card.outerHTML = wakeCard(t, esc(state.couple.partner_username));
      bindWake(t);
    }, 30000);
  }
}

// ---------- المنبّه ⏰ ----------
function b64uToBytes(s) {
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function enablePush() {
  if (!VAPID_PUBLIC_KEY || VAPID_PUBLIC_KEY.startsWith("YOUR")) throw new Error("NO_VAPID");
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) throw new Error("PUSH_UNSUPPORTED");
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error("PUSH_DENIED");
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(VAPID_PUBLIC_KEY) });
  const j = sub.toJSON();
  await rpc("save_push", { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth });
}

// ملف تقويم بمنبّه يومي 07:00 و07:10 (احتياطي يعمل على كل الهواتف)
function downloadAlarmIcs() {
  const d = new Date(Date.now() + 86400000);
  const ymd = d.toISOString().slice(0, 10).replace(/-/g, "");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//HT//Wake//AR", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:ht-wake-${crypto.randomUUID()}@ht`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${ymd}T070000Z`, // نواكشوط = UTC
    "DURATION:PT15M",
    "RRULE:FREQ=DAILY",
    "SUMMARY:☀️ H❤️‍🔥T — وقت الاستيقاظ",
    "DESCRIPTION:افتح التطبيق واضغط «كل صباح وحبيبك بخير» قبل 07:15",
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:حان وقت الاستيقاظ ☀️", "TRIGGER:PT0M", "END:VALARM",
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:بقيت 5 دقائق ⏰", "TRIGGER:PT10M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = "HT-wake-alarm.ics";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// ---------- جائزة الأسبوع 🏆 ----------
function weekCard(t, partner) {
  const w = t.week;
  const max = Math.max(w.me.score, w.partner.score, 1);
  const box = (who, s) => `
    <div class="score">
      <div class="who" dir="auto">${who}</div>
      <div class="pts">${s.score} <small>نقطة</small></div>
      <div class="muted" style="font-size:12.5px">${s.tasks}/${w.required} مهام</div>
      <div class="bar"><i style="width:${Math.round((s.score / max) * 100)}%"></i></div>
    </div>`;
  return `
    <div class="card fade-in">
      <span class="label">${icon("trophy")} نقاط هذا الأسبوع</span>
      <div class="score-grid">${box("أنا", w.me)}${box("@" + partner, w.partner)}</div>
      <div class="rules">المهمة 10 نقاط · الجواب 5 · قبل الظهر +2 · الاستيقاظ المتأخر دون رصيد أو الغياب −10<br>
      كل اثنين: صاحب النقاط الأعلى يختار طلباً بسيطاً من شريكه <b>إذا أنجز كل مهام الأسبوع</b>، وصاحب النقاط الأقل ينفّذ عقاباً صغيراً 😅</div>
    </div>`;
}

function prizeCard(t, partner) {
  const p = t.prize;
  if (!p) return "";
  const bubble = (label, txt) => `<div class="bubble them" style="margin:8px 0"><small>${label}</small>${esc(txt)}</div>`;
  const winner = esc(p.winner_username || "");
  const loser = esc(p.loser_username || "");
  let wishPart = "";
  let punPart = "";

  // ---- 🎁 طلب الفائز ----
  if (p.status === "no_winner") {
    wishPart = `<p class="muted" style="margin:0">لا فائز في الأسبوع الماضي: صاحب النقاط الأعلى لم ينجز كل المهام.</p>`;
  } else if (p.status === "fulfilled") {
    wishPart = `<p class="muted" style="margin:0">فاز <b dir="ltr">@${winner}</b> بالأسبوع الماضي، ونُفّذ طلبه ✅</p>`;
  } else if (p.status === "waived") {
    wishPart = `<p class="muted" style="margin:0">فاز <b dir="ltr">@${winner}</b> بالأسبوع الماضي، وتنازل عن طلبه 🤍</p>`;
  } else if (p.i_won) {
    if (p.status === "awaiting_wish") wishPart = `
      <p class="big" style="margin-top:0">مبروك! فزت بالأسبوع 🎉</p>
      <p class="muted">اختر طلباً واحداً لـ <b dir="ltr">@${partner}</b>. لن يستطيع متابعة مهامه حتى ينفّذه وتؤكد أنت ذلك.</p>
      <div class="options">
        ${(p.wish_options || []).map((o) => `
          <label class="option"><input type="radio" name="wish" value="${o.id}"><span>${esc(o.text)}</span></label>`).join("")}
      </div>
      <button id="sendWish" style="margin-top:12px">${icon("gift")} إرسال طلبي</button>
      <button class="text" id="waive" style="margin-top:6px">لا أريد طلباً هذه المرة</button>`;
    else if (p.status === "pending") wishPart = `
      <p class="big" style="margin-top:0">أُرسل طلبك 🎁</p>${bubble("طلبك", p.wish)}
      <p class="muted" style="margin:0 0 8px">ينتظر أن ينفّذه <b dir="ltr">@${partner}</b>.</p>
      <button class="text" id="waive">إلغاء الطلب</button>`;
    else if (p.status === "claimed") wishPart = `
      <p class="big" style="margin-top:0">هل قام <span dir="ltr">@${partner}</span> بتنفيذ طلبك؟</p>${bubble("طلبك", p.wish)}
      <div class="row"><button id="yes">نعم، فعله</button><button class="ghost" id="no">لا، لم يفعله بعد</button></div>`;
  } else {
    if (p.status === "awaiting_wish") wishPart = `
      <p class="big" style="margin-top:0">فاز <span dir="ltr">@${winner}</span> بالأسبوع 🎉</p>
      <p class="muted" style="margin:0">سيصلك طلب بسيط منه قريباً 👀</p>`;
    else if (p.status === "pending") wishPart = `
      <p class="big" style="margin-top:0">فاز <span dir="ltr">@${winner}</span>، وهذا طلبه:</p>${bubble("الطلب", p.wish)}
      <div class="hint">${icon("lock")}<span>لا يمكنك متابعة سؤال ومهمة اليوم حتى تنفّذه ويؤكد <span dir="ltr">@${winner}</span> ذلك.</span></div>
      <button id="claim">${icon("check")} فعلتُه</button>`;
    else if (p.status === "claimed") wishPart = `
      <p class="big" style="margin-top:0">طلب <span dir="ltr">@${winner}</span>:</p>${bubble("الطلب", p.wish)}
      <div class="hint">${icon("clock")}<span>في انتظار أن يؤكد <span dir="ltr">@${winner}</span> أنك نفّذته.</span></div>`;
  }

  // ---- 😅 عقاب الأقل نقاطاً ----
  if (p.p_status && p.p_status !== "none") {
    if (p.p_status === "done") {
      punPart = `<p class="muted" style="margin:0">نفّذ <b dir="ltr">@${loser}</b> عقاب الأسبوع ✅</p>`;
    } else if (p.i_lost) {
      punPart = p.p_status === "pending" ? `
        <p class="big" style="margin-top:0">😅 عقاب الأسبوع</p>
        <p class="muted" style="margin:0">نقاطك كانت الأقل الأسبوع الماضي. نفّذ هذه المهمة في واتساب:</p>
        ${bubble("العقاب", p.punishment)}
        <div class="hint">${icon("lock")}<span>لا يمكنك متابعة سؤال ومهمة اليوم حتى تنفّذه ويؤكد <span dir="ltr">@${partner}</span> ذلك.</span></div>
        <button id="pClaim">${icon("check")} فعلتُه</button>` : `
        <p class="big" style="margin-top:0">😅 عقاب الأسبوع</p>${bubble("العقاب", p.punishment)}
        <div class="hint">${icon("clock")}<span>في انتظار أن يؤكد <span dir="ltr">@${partner}</span> أنك نفّذته.</span></div>`;
    } else {
      punPart = p.p_status === "pending" ? `
        <p class="big" style="margin-top:0">😅 عقاب <span dir="ltr">@${loser}</span></p>
        <p class="muted" style="margin:0">نقاطه كانت الأقل، وعليه أن يرسل لك:</p>${bubble("العقاب", p.punishment)}` : `
        <p class="big" style="margin-top:0">هل نفّذ <span dir="ltr">@${loser}</span> عقابه؟</p>${bubble("العقاب", p.punishment)}
        <div class="row"><button id="pYes">نعم، نفّذه</button><button class="ghost" id="pNo">لا، ليس بعد</button></div>`;
    }
  }

  return `<div class="card accent fade-in">
    <span class="label">${icon("trophy")} نتيجة الأسبوع</span>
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
      try { await fn(); if (okMsg) toast(okMsg); viewToday(); }
      catch (e) { if (e.message !== "إلغاء") toast(errMsg(e)); busy(b, false); }
    };
  };
  act("#sendWish", () => {
    const sel = app.querySelector('input[name="wish"]:checked');
    if (!sel) throw new Error("اختر طلباً أولاً");
    return rpc("set_wish", { pid: p.id, wish_id: Number(sel.value) });
  }, "أُرسل طلبك 🎁");
  act("#waive", async () => { if (!confirm("هل أنت متأكد؟")) throw new Error("إلغاء"); return rpc("waive_wish", { pid: p.id }); }, "تم 🤍");
  act("#claim", () => rpc("claim_wish_done", { pid: p.id }), "أُرسل للتأكيد ⏳");
  act("#yes", () => rpc("confirm_wish", { pid: p.id, yes: true }), "رائع! نُفّذ الطلب ✅");
  act("#no", () => rpc("confirm_wish", { pid: p.id, yes: false }), "عاد الطلب إليه ليُنفّذه");
  act("#pClaim", () => rpc("claim_punishment_done", { pid: p.id }), "أُرسل للتأكيد ⏳");
  act("#pYes", () => rpc("confirm_punishment", { pid: p.id, yes: true }), "تم تنفيذ العقاب ✅");
  act("#pNo", () => rpc("confirm_punishment", { pid: p.id, yes: false }), "عاد العقاب إليه");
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

async function viewArchive() {
  const view = document.getElementById("view");
  let list;
  try { list = await rpc("archive"); } catch (e) { view.innerHTML = `<p class="center">${esc(errMsg(e))}</p>`; return; }
  const partner = esc(state.couple.partner_username);
  view.innerHTML = list.length
    ? list.map((d) => `
      <div class="card fade-in">
        <div class="day-title">${new Date(d.day + "T12:00:00").toLocaleDateString("ar", { weekday: "long", day: "numeric", month: "long" })}</div>
        <p class="big" style="margin-top:0">${esc(d.question)}</p>
        <div class="reveal">
          <div class="bubble me"><small>أنا</small>${esc(d.mine)}</div>
          <div class="bubble them"><small dir="ltr">@${partner}</small>${esc(d.theirs)}</div>
        </div>
      </div>`).join("")
    : `<div class="card empty fade-in">${icon("book")}<p class="big" style="margin:10px 0 2px">دفتر ذكرياتكما</p><p class="muted" style="margin:0">هنا ستُحفظ أجوبتكما كل يوم.</p></div>`;
}

function viewSettings() {
  const view = document.getElementById("view");
  view.innerHTML = `
    <div class="card fade-in">
      <span class="label">${icon("chat")} واتساب</span>
      ${waNameForm(state.me.wa_name)}
    </div>
    <div class="card fade-in">
      <span class="label">${icon("alarm")} منبّه الاستيقاظ</span>
      <p class="muted" style="margin-top:0">كل يوم الساعة 07:00 ثم 07:10 يصلك إشعار إذا لم تضغط زر الاستيقاظ بعد.</p>
      <button id="pushBtn">${icon("bell")} ${"Notification" in window && Notification.permission === "granted" ? "الإشعارات مفعّلة ✓ (إعادة التفعيل)" : "تفعيل إشعار المنبّه"}</button>
      <button class="ghost" id="icsBtn" style="margin-top:10px">${icon("calendar")} إضافة منبّه يومي إلى التقويم</button>
      <div class="hint">${icon("info")}<span>على الآيفون تعمل الإشعارات فقط إذا كان التطبيق مثبّتاً على الشاشة الرئيسية (iOS 16.4 أو أحدث). للأمان، اضبط أيضاً منبّه هاتفك على 07:00.</span></div>
    </div>
    <div class="card fade-in">
      <span class="label">${icon("user")} الحساب</span>
      <p class="muted" style="margin-top:0">اسم المستخدم: <span class="code" dir="ltr">@${esc(state.me.username)}</span><br>
      مقترن بـ <span class="code" dir="ltr">@${esc(state.couple.partner_username)}</span> منذ ${esc(state.couple.started_at)}</p>
      <button class="ghost" id="logout" style="margin-bottom:10px">${icon("logout")} تسجيل الخروج</button>
      <button class="danger" id="unpair">فكّ الاقتران</button>
    </div>
    <div class="card center fade-in">
      <img src="icon-192.png" width="56" height="56" style="border-radius:14px" alt="">
      <p style="margin:8px 0 0;font-weight:700">H❤️‍🔥❤️❤️‍🔥T</p>
      <p class="muted" style="margin:4px 0 0">أُنشئ هذا التطبيق بيد H من أجل T</p>
      <p style="margin:2px 0 0" dir="ltr">Neb9iiiik ye chweyne ❤️‍🔥🥲</p>
    </div>`;
  bindWaForm(async () => { state = await rpc("my_state"); });
  $("#logout").onclick = logout;
  const pushBtn = $("#pushBtn");
  pushBtn.onclick = async () => {
    busy(pushBtn, true);
    try { await enablePush(); toast("تم تفعيل المنبّه ⏰"); viewSettings(); }
    catch (e) { toast(errMsg(e)); busy(pushBtn, false); }
  };
  $("#icsBtn").onclick = downloadAlarmIcs;
  $("#unpair").onclick = async () => {
    if (!confirm("هل أنت متأكد من فكّ الاقتران؟ ستتوقف السلسلة، وتحتاجان إلى اقتران جديد للعودة.")) return;
    try { await rpc("unpair"); tab = "today"; route(); } catch (e) { toast(errMsg(e)); }
  };
}

async function logout() {
  await sb.auth.signOut();
  state = null;
  tab = "today";
  renderAuth();
}

// ---------- البداية ----------
const splashStart = Date.now();
route().finally(() => {
  const wait = Math.max(0, 2600 - (Date.now() - splashStart));
  setTimeout(() => document.getElementById("splash").classList.add("hide"), wait);
});

// تحديث عند العودة إلى التطبيق
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && state?.couple && state.me.wa_name && tab === "today" && document.getElementById("view")) viewToday();
});

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
