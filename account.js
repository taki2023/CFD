"use strict";

const API_BASE = (window.TORVEX_API_BASE !== undefined) ? window.TORVEX_API_BASE : "";
const INVOICES_URL = "https://www.paddle.com";
const PRICE_ID = "pri_01m93pf9w4v67bc4xwqdm3tm1r";

const $ = (id) => document.getElementById(id);

function getToken() { try { return localStorage.getItem("tvx_token") || ""; } catch (e) { return ""; } }
function setToken(t) { try { t ? localStorage.setItem("tvx_token", t) : localStorage.removeItem("tvx_token"); } catch (e) {} }

async function api(path, opts = {}) {
  const headers = opts.body ? { "Content-Type": "application/json" } : {};
  if (getToken()) headers.Authorization = "Bearer " + getToken();
  const res = await fetch(API_BASE + path, {
    method: opts.method || "GET",
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    credentials: "include",
  });
  let data = {};
  try { data = await res.json(); } catch (e) {}
  if (data && data.token) setToken(data.token);
  if (!res.ok) throw Object.assign(new Error(data.message || "Something went wrong."), { code: data.error, status: res.status });
  return data;
}

function show(view) {
  for (const v of ["view-loading", "view-login", "view-signup", "view-verify", "view-setpw", "view-dash"]) $(v).hidden = (v !== view);
  const inside = (view === "view-dash" || view === "view-setpw");
  $("menu").hidden = !inside; $("bar-signin").hidden = inside || view === "view-loading";
  if (!inside) $("menu-pop").hidden = true;
}
function msg(el, text, kind) { el.textContent = text || ""; el.className = "msg" + (kind ? " " + kind : ""); }
function fmtDate(ts) {
  if (!ts) return "—";
  return new Date(ts * 1000).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}
const PLAN_NAME = { demo: "Demo", trial: "Trial", pro: "Full version", academic: "Academic" };

function renderDash(me) {
  const first = me.first_name || (me.name || "").split(" ")[0] || "";
  $("whoami").textContent = me.email;
  $("hello").textContent = first ? ("Hi, " + first) : "Your account";
  $("avatar").textContent = (first || me.email || "?").charAt(0).toUpperCase();
  $("menu-first").textContent = first || "Profile";
  try { localStorage.setItem("tvx_user", JSON.stringify({ first, name: me.name, email: me.email,
        pro: !!(me.license && me.license.has_license) })); } catch (e) {}
  $("menu-name").textContent = me.name || first || "Your account";
  $("menu-email").textContent = me.email;
  $("invoices-link").href = INVOICES_URL;

  const L0 = me.license || {};
  const buy = $("buy-btn");
  buy.onclick = (e) => { e.preventDefault(); openCheckout(); };
  CURRENT_EMAIL = me.email || "";

  const L = me.license || {};
  buy.hidden = !!L.has_license;
  if (!L.has_license) {
    $("k-plan").innerHTML = '<span class="pill demo">Demo</span>';
    $("k-status").textContent = "No paid subscription";
    $("k-days").textContent = "—"; $("k-next").textContent = "—";
    $("k-note").textContent = "You have the free demo. Get Torvex Lab Pro for the full version: it attaches to this account automatically.";
    $("machines").innerHTML = '<li class="empty">No activated computers.</li>';
    $("seat-count").textContent = "";
    return;
  }
  const cancelled = L.cancelled;
  $("k-plan").textContent = PLAN_NAME[L.plan] || L.plan;
  $("k-status").innerHTML = cancelled
    ? '<span class="pill warn">Cancelled · ends soon</span>'
    : '<span class="pill ok">Active</span>';
  const days = L.days_left;
  $("k-days").textContent = (days === null || days === undefined) ? "Unlimited" : (days + " day" + (days === 1 ? "" : "s"));
  $("k-next-label").textContent = cancelled ? "Access until" : "Next billing";
  $("k-next").textContent = fmtDate(L.expires_at);

  const frac = (days === null) ? 1 : Math.max(0, Math.min(1, days / 365));
  const bar = $("k-bar"); bar.style.width = Math.round(frac * 100) + "%";
  bar.classList.toggle("low", days !== null && days <= 21);
  $("k-note").textContent = cancelled
    ? "Your subscription is cancelled but stays active until the date above."
    : (days !== null && days <= 21 ? "Your subscription renews soon." : "");

  const ul = $("machines"); ul.innerHTML = "";
  $("seat-count").textContent = `(${L.seats_used} / ${L.seats} used)`;
  if (!L.machines.length) ul.innerHTML = '<li class="empty">No activated computers yet.</li>';
  for (const m of L.machines) {
    const li = document.createElement("li");
    const last = m.last_seen_at ? ("last seen " + fmtDate(m.last_seen_at)) : "never used";
    li.innerHTML = `<div><div class="m-name">${escapeHtml(m.name || "Computer")}</div>
      <div class="m-meta">activated ${fmtDate(m.activated_at)} · ${last}</div></div>`;
    const btn = document.createElement("button"); btn.className = "remove"; btn.textContent = "Remove";
    btn.onclick = () => removeMachine(m.id, btn);
    li.appendChild(btn); ul.appendChild(li);
  }
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

const APP_LABEL = { pro: "Torvex Lab Pro", demo: "Torvex Lab Demo" };
const SYSTEMS = {
  windows: { name: "Windows", detail: "Windows 10 and 11 · 64-bit installer",
             icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>' },
  macos:   { name: "macOS", detail: "Apple silicon and Intel",
             icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4" y="4" width="16" height="11" rx="1.5"/><path d="M2 19h20l-2-4H4z"/></svg>' },
  linux:   { name: "Linux", detail: "64-bit AppImage · Ubuntu 22.04+, Mint 21+, Debian 12+, Fedora 36+",
             icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M12 15h5"/></svg>' },
};
let CURRENT_EMAIL = "";

function openCheckout() {
  if (window.Paddle) Paddle.Checkout.open({ items: [{ priceId: PRICE_ID, quantity: 1 }], customer: CURRENT_EMAIL ? { email: CURRENT_EMAIL } : undefined });
}

async function startDownload(app, version, system, btn, out) {
  if (btn.dataset.busy) return;
  btn.dataset.busy = "1";
  const label = btn.innerHTML;
  btn.textContent = "Preparing…";
  msg(out, "Preparing your download…");
  try {
    const q = "?platform=" + encodeURIComponent(system) + (version ? "&version=" + encodeURIComponent(version) : "");
    const d = await api("/portal/download-link/" + app + q);
    const frame = document.createElement("iframe");
    frame.style.display = "none";
    frame.src = d.url;
    document.body.appendChild(frame);
    setTimeout(() => frame.remove(), 120000);
    const size = d.size ? ` (${Math.round(d.size / 1048576)} MB)` : "";
    msg(out, `Your download of ${APP_LABEL[app]} ${version} for ${SYSTEMS[system].name} has started${size}. Check your browser's downloads.`, "ok");
  } catch (e) {
    msg(out, e.message || "The download could not start. Please try again.", "err");
  } finally {
    btn.innerHTML = label;
    delete btn.dataset.busy;
  }
}

async function loadDownloads() {
  let data;
  try { data = await api("/portal/releases"); } catch (e) { return; }
  const rels = data.releases || [];
  const card = $("downloads-card");
  card.hidden = !rels.length;
  if (!rels.length) return;
  const sel = $("dl-version");
  sel.innerHTML = rels.map((r, i) => `<option value="${escapeHtml(r.version)}">${escapeHtml(r.version)}${i === 0 ? " (latest)" : ""}${r.date ? " · " + escapeHtml(r.date) : ""}</option>`).join("");
  const draw = () => {
    const r = rels.find(x => x.version === sel.value) || rels[0];
    msg($("dl-msg"), "");
    $("dl-systems").innerHTML = (data.platforms || Object.keys(SYSTEMS)).map(sys => {
      const S = SYSTEMS[sys]; if (!S) return "";
      const apps = ["pro", "demo"].filter(a => (r.files[a] || []).includes(sys));
      const acts = apps.length
        ? apps.map(a => {
            const locked = a === "pro" && !data.licensed;
            return `<button type="button" class="primary${a === "demo" ? " alt" : ""}" data-app="${a}" data-sys="${sys}"${locked ? ' data-locked="1" title="Needs a licence"' : ""}>Download ${APP_LABEL[a]}${locked ? '<span class="lock">· licence</span>' : ""}</button>`;
          }).join("")
        : '<span class="soon-tag">Coming soon</span>';
      return `<div class="dl-sys${apps.length ? "" : " soon"}"><div class="os">${S.icon}<div><b>${S.name}</b><small>${S.detail}</small></div></div><div class="acts">${acts}</div></div>`;
    }).join("");
    $("dl-systems").querySelectorAll("button[data-app]").forEach(b => b.onclick = () => {
      if (b.dataset.locked) {
        msg($("dl-msg"), "Torvex Lab Pro needs a licence. Complete the purchase and the download unlocks on this page.", "");
        openCheckout();
        return;
      }
      startDownload(b.dataset.app, r.version, b.dataset.sys, b, $("dl-msg"));
    });
    $("dl-notes").textContent = r.notes ? "What's new in " + r.version + ":\n" + r.notes : "";
  };
  sel.onchange = draw;
  draw();
}

async function refresh() {
  const slow = setTimeout(() => { const v = $("view-loading"); if (v && !v.hidden) v.lastChild.textContent = "Waking up the server, this can take up to a minute…"; }, 4000);
  let me;
  try { me = await api("/portal/me"); } finally { clearTimeout(slow); }
  renderDash(me);
  loadDownloads();
  if (!me.has_password) show("view-setpw"); else show("view-dash");
  return me;
}

async function removeMachine(id, btn) {
  btn.disabled = true;
  try { await api("/portal/machines/" + id, { method: "DELETE" }); await refresh(); }
  catch (e) { btn.disabled = false; alert(e.message); }
}

$("login-btn").onclick = async () => {
  msg($("login-msg"), "Signing in…");
  const slow = setTimeout(() => msg($("login-msg"), "Signing in… the server is starting up, this takes a few more seconds."), 4000);
  try {
    await api("/portal/login", { method: "POST", body: { email: $("login-email").value.trim(), password: $("login-pw").value } });
    await refresh();
  } catch (e) {
    if (e.code === "not_verified") return goVerify($("login-email").value.trim(), e.message);
    msg($("login-msg"), e.message, "err");
  } finally { clearTimeout(slow); }
};
$("login-pw").addEventListener("keydown", e => { if (e.key === "Enter") $("login-btn").click(); });

$("magic-btn").onclick = async () => {
  const email = $("login-email").value.trim();
  if (!email) return msg($("login-msg"), "Enter your email first.", "err");
  try { await api("/portal/request-magic", { method: "POST", body: { email } });
    msg($("login-msg"), "If that email has an account, a sign-in link is on its way.", "ok"); }
  catch (e) { msg($("login-msg"), e.message, "err"); }
};

let verifyEmail = "";
function goVerify(email, note) {
  verifyEmail = email;
  $("verify-email").textContent = email;
  $("verify-code").value = "";
  msg($("verify-msg"), note || "", note ? "ok" : "");
  show("view-verify");
  $("verify-code").focus();
}
$("verify-btn").onclick = async () => {
  const code = $("verify-code").value.replace(/\D/g, "");
  if (code.length !== 6) return msg($("verify-msg"), "Enter the 6-digit code from the email.", "err");
  msg($("verify-msg"), "Checking…");
  try {
    await api("/portal/verify", { method: "POST", body: { email: verifyEmail, code } });
    await refresh();
  } catch (e) { msg($("verify-msg"), e.message, "err"); }
};
$("verify-code").addEventListener("keydown", e => { if (e.key === "Enter") $("verify-btn").click(); });
$("verify-resend").onclick = async () => {
  try { await api("/portal/resend-code", { method: "POST", body: { email: verifyEmail } });
    msg($("verify-msg"), "A new code is on its way. Check your spam folder too.", "ok"); }
  catch (e) { msg($("verify-msg"), e.message, "err"); }
};
$("verify-back").onclick = () => { msg($("login-msg"), ""); show("view-login"); };

const goSignup = () => { msg($("signup-msg"), ""); show("view-signup"); };
const goLogin = () => { msg($("login-msg"), ""); show("view-login"); };
$("tab-signup-a").onclick = goSignup;
$("tab-signup-b").onclick = goSignup;
$("tab-login-a").onclick = goLogin;
$("tab-login-b").onclick = goLogin;
$("signup-btn").onclick = async () => {
  const first_name = $("signup-first").value.trim(), last_name = $("signup-last").value.trim();
  const email = $("signup-email").value.trim();
  const prof = document.querySelector('#signup-profile input:checked');
  const field = $("signup-field").value;
  const pw = $("signup-pw").value;
  const m = $("signup-msg");
  if (!first_name || !last_name) return msg(m, "Enter your first and last name.", "err");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return msg(m, "Enter a valid email.", "err");
  if (!prof) return msg(m, "Choose what describes you best.", "err");
  if (!field) return msg(m, "Choose your field.", "err");
  if (pw.length < 8) return msg(m, "Password must be at least 8 characters.", "err");
  try {
    const d = await api("/portal/signup", { method: "POST", body: { email, password: pw, first_name, last_name, profile: prof.value, field } });
    if (d.verify) return goVerify(d.email || email);
    await refresh();
  } catch (e) { msg($("signup-msg"), e.message, "err"); }
};
$("signup-pw").addEventListener("keydown", e => { if (e.key === "Enter") $("signup-btn").click(); });

$("setpw-btn").onclick = async () => {
  try { await api("/portal/set-password", { method: "POST", body: { password: $("setpw").value } });
    await refresh(); }
  catch (e) { msg($("setpw-msg"), e.message, "err"); }
};
$("setpw-skip").onclick = () => show("view-dash");

$("chpw-btn").onclick = async () => {
  try { await api("/portal/set-password", { method: "POST", body: { password: $("chpw").value } });
    msg($("chpw-msg"), "Password updated.", "ok"); $("chpw").value = ""; }
  catch (e) { msg($("chpw-msg"), e.message, "err"); }
};

$("offline-btn").onclick = async () => {
  const code = $("offline-code").value.trim();
  if (!code) return msg($("offline-msg"), "Enter the computer code from the app.", "err");
  try {
    const d = await api("/portal/offline", { method: "POST", body: { machine_code: code, name: $("offline-name").value.trim() } });
    const blob = new Blob([d.license_file], { type: "application/octet-stream" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "torvexlab.lic"; a.click();
    msg($("offline-msg"), "Licence file downloaded. Load it in the app.", "ok");
    refresh();
  } catch (e) { msg($("offline-msg"), e.message, "err"); }
};

$("signout").onclick = async () => {
  try { await api("/portal/logout", { method: "POST" }); } catch (e) {}
  setToken("");
  try { localStorage.removeItem("tvx_user"); } catch (e) {}
  show("view-login");
};
$("avatar-btn").onclick = (e) => {
  e.stopPropagation();
  const p = $("menu-pop"); p.hidden = !p.hidden; $("avatar-btn").setAttribute("aria-expanded", String(!p.hidden));
};
document.addEventListener("click", (e) => { if (!$("menu").contains(e.target)) $("menu-pop").hidden = true; });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") $("menu-pop").hidden = true; });

(async function boot() {
  const params = new URLSearchParams(location.search);
  const magic = params.get("magic");
  if (magic) {
    try {
      await api("/portal/magic", { method: "POST", body: { token: magic } });
      history.replaceState({}, "", location.pathname);
      await refresh();
      return;
    } catch (e) {  }
  }
  let known = false;
  try { known = !!(getToken() || localStorage.getItem("tvx_user")); } catch (x) {}
  if (!known) {
    show(location.hash === "#signup" ? "view-signup" : "view-login");
    api("/portal/me").then((me) => {
      if (!$("view-login").hidden || !$("view-signup").hidden) { renderDash(me); loadDownloads(); show(me.has_password ? "view-dash" : "view-setpw"); }
    }).catch(() => {});
    return;
  }
  try { await refresh(); }
  catch (e) {
    try { localStorage.removeItem("tvx_user"); } catch (x) {}
    show(location.hash === "#signup" ? "view-signup" : "view-login");
  }
})();
