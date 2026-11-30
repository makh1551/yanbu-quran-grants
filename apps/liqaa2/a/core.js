// أدوات مشتركة — اللقاء الأسبوعي المتجدد (الإصدار الثاني)
window.$ = (s, r) => (r || document).querySelector(s);
window.$$ = (s, r) => [...(r || document).querySelectorAll(s)];
window.esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
window.api = async (path, body) => {
  const r = await fetch(path, body === undefined ? {} : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || "تعذّر الاتصال، حاولي مرة أخرى"); e.status = r.status; throw e; }
  return j;
};
window.toast = (t, bad) => {
  let box = $("#toasts");
  if (!box) { box = document.createElement("div"); box.id = "toasts"; box.className = "toast toast-top toast-center z-[60]"; document.body.appendChild(box); }
  const d = document.createElement("div");
  d.className = "alert " + (bad ? "alert-error" : "alert-success") + " shadow-lg text-sm";
  d.setAttribute("role", "status"); d.textContent = t; box.appendChild(d);
  setTimeout(() => d.remove(), 3800);
};
window.waLink = (p, text) => { p = String(p || "").replace(/\D/g, ""); if (p.startsWith("05")) p = "966" + p.slice(1); return "https://wa.me/" + p + (text ? "?text=" + encodeURIComponent(text) : ""); };
window.busy = async (btn, fn) => { const t = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="loading loading-spinner loading-sm"></span>'; try { return await fn(); } finally { btn.disabled = false; btn.innerHTML = t; } };
// تسجيل الدخول: عبر الواتساب، أو البصمة، أو رمز، أو رقم سري، أو موافقة المشرف
window.ub = (s) => { s = String(s || "").replace(/-/g, "+").replace(/_/g, "/"); return Uint8Array.from(atob(s + "=".repeat((4 - (s.length % 4)) % 4)), (c) => c.charCodeAt(0)); };
window.bu = (a) => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
window.pkOK = () => !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create);
window.pkRegister = async () => {
  const o = await api("/api/auth/pk-reg-start", {}), pk = o.publicKey;
  pk.challenge = ub(pk.challenge); pk.user.id = ub(pk.user.id); pk.excludeCredentials = (pk.excludeCredentials || []).map((x) => ({ type: x.type, id: ub(x.id) }));
  let c; try { c = await navigator.credentials.create({ publicKey: pk }); } catch (e) { if (e && e.name === "InvalidStateError") { try { localStorage.setItem("l2pk", "1"); } catch (_) {} throw new Error("البصمة مفعّلة على هذا الجهاز مسبقاً"); } throw new Error("أُلغيت العملية أو لم يكتمل التفعيل"); }
  const r = c.response, spki = r.getPublicKey ? r.getPublicKey() : null;
  await api("/api/auth/pk-reg-finish", { nonce: o.nonce, id: c.id, clientDataJSON: bu(r.clientDataJSON), spki: spki ? bu(spki) : "", alg: r.getPublicKeyAlgorithm ? r.getPublicKeyAlgorithm() : 0, label: (navigator.userAgent.match(/iPhone|iPad|Android|Mac|Windows/) || [""])[0] });
  try { localStorage.setItem("l2pk", "1"); } catch (_) {}
};
window.otpLogin = (box, onDone, hint) => {
  box.innerHTML = `
  <div class="card bg-base-100 shadow-xl w-full max-w-md mx-auto"><div class="card-body gap-4 p-5 sm:p-7">
    <div class="text-center">
      <span class="inline-grid place-items-center w-14 h-14 rounded-2xl bg-primary/10 text-primary mb-2"><i class="ti ti-login text-3xl"></i></span>
      <p class="font-extrabold text-lg">${esc(hint || "اختر طريقة الدخول")}</p>
      <p class="text-sm text-base-content/60">يبقى دخولك محفوظاً على هذا الجهاز ثلاثة أشهر</p>
    </div>
    <button id="lgWa" class="btn btn-secondary w-full h-auto py-3 flex-col gap-0.5"><span class="flex items-center gap-2 text-lg"><i class="ti ti-brand-whatsapp text-2xl"></i> ادخل عبر الواتساب</span><span class="text-xs font-normal opacity-90">الأسرع: رسالة جاهزة إلى رقم الجمعية، بلا رمز</span></button>
    <div id="lgWaBox" class="hidden flex-col gap-3 rounded-2xl border border-secondary/30 bg-secondary/5 p-4 text-center">
      <ol class="text-sm text-start space-y-1 list-decimal ps-5"><li>اضغط «فتح الواتساب».</li><li>أرسل الرسالة الجاهزة كما هي.</li><li>ارجع إلى هذه الصفحة، وتدخل تلقائياً.</li></ol>
      <div class="rounded-xl bg-base-100 py-2 text-2xl font-extrabold tracking-wide" id="lgWaCode"></div>
      <a id="lgWaLink" class="btn btn-secondary" target="_blank" rel="noopener"><i class="ti ti-brand-whatsapp"></i> فتح الواتساب</a>
      <div class="text-sm text-base-content/70"><span class="loading loading-dots loading-sm align-middle"></span> بانتظار رسالتك…</div>
    </div>
    <button id="lgPk" class="btn btn-outline w-full h-auto py-3 hidden"><i class="ti ti-fingerprint text-2xl"></i> الدخول بالبصمة</button>
    <details id="lgMore" class="rounded-2xl border border-base-300 group">
      <summary class="flex items-center justify-between gap-2 p-3 cursor-pointer list-none font-bold text-base-content/80"><span><i class="ti ti-device-mobile"></i> طرق أخرى برقم الجوال</span><i class="ti ti-chevron-down transition group-open:rotate-180"></i></summary>
      <div class="flex flex-col gap-3 p-3 pt-0">
        <input id="otpP" class="input input-bordered text-center text-lg w-full" dir="ltr" inputmode="tel" autocomplete="tel" placeholder="05xxxxxxxx" aria-label="رقم الجوال">
        <div class="grid grid-cols-2 gap-2"><button id="otpSend" class="btn btn-primary"><i class="ti ti-message-2"></i> إرسال رمز</button><button id="lgPinBtn" class="btn btn-outline"><i class="ti ti-lock"></i> رقم سري</button></div>
        <div id="otpStep2" class="hidden flex-col gap-2">
          <label class="form-control"><span class="label-text mb-1">الرمز المرسل إليك</span>
            <input id="otpC" class="input input-bordered text-center text-2xl tracking-[0.4em]" dir="ltr" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="------"></label>
          <button id="otpOk" class="btn btn-secondary">دخول</button>
        </div>
        <div id="lgPinStep" class="hidden flex-col gap-2">
          <label class="form-control"><span class="label-text mb-1">رقمك السري (6 أرقام)</span>
            <input id="lgPin" type="password" class="input input-bordered text-center text-2xl tracking-[0.4em]" dir="ltr" inputmode="numeric" autocomplete="current-password" maxlength="6"></label>
          <button id="lgPinOk" class="btn btn-secondary">دخول</button>
        </div>
        <div id="lgApBox" class="hidden text-center text-sm bg-base-200 rounded-xl p-3"><span class="loading loading-dots loading-sm align-middle"></span> أُرسل طلبك للمشرف. ابقَ في هذه الصفحة، وتدخل تلقائياً عند موافقته.</div>
        <button id="lgAp" class="btn btn-ghost btn-sm text-base-content/70"><i class="ti ti-user-check"></i> طلب موافقة المشرف</button>
      </div>
    </details>
    <p id="otpMsg" class="text-sm text-center text-error min-h-5 -mt-2" role="alert"></p>
  </div></div>`;
  const msg = (t) => ($("#otpMsg").textContent = t || "");
  const show = (id) => { ["otpStep2", "lgPinStep"].forEach((x) => { $("#" + x).classList.add("hidden"); $("#" + x).classList.remove("flex"); }); if (id) { $("#" + id).classList.remove("hidden"); $("#" + id).classList.add("flex"); } };
  let timer = null;
  const poll = (path, nonce, key) => {
    clearInterval(timer); const t0 = Date.now();
    const tick = async () => { if (Date.now() - t0 > 15 * 60e3) { clearInterval(timer); msg("انتهت المهلة، ابدأ من جديد"); return; } try { const r = await api(path, { nonce }); if (r.ok) { clearInterval(timer); try { sessionStorage.removeItem(key); } catch (_) {} onDone(); } } catch (x) { clearInterval(timer); try { sessionStorage.removeItem(key); } catch (_) {} msg(x.message); } };
    timer = setInterval(tick, 2500); document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
  };
  const waShow = (o) => { $("#lgWaCode").textContent = "دخول " + o.code; $("#lgWaLink").href = o.link; $("#lgWaBox").classList.remove("hidden"); $("#lgWaBox").classList.add("flex"); $("#lgWa").classList.add("hidden"); poll("/api/auth/wa-check", o.nonce, "l2wa"); };
  try { const s = JSON.parse(sessionStorage.getItem("l2wa") || "null"); if (s && Date.now() - s.t < 14 * 60e3) waShow(s); } catch (_) {}
  try { const s = JSON.parse(sessionStorage.getItem("l2ap") || "null"); if (s && Date.now() - s.t < 14 * 60e3) { $("#lgMore").open = true; $("#lgApBox").classList.remove("hidden"); $("#lgAp").classList.add("hidden"); poll("/api/auth/ap-check", s.nonce, "l2ap"); } } catch (_) {}
  $("#lgWa").onclick = (e) => busy(e.currentTarget, async () => { msg(); try { const o = await api("/api/auth/wa-start", {}); o.t = Date.now(); try { sessionStorage.setItem("l2wa", JSON.stringify(o)); } catch (_) {} waShow(o); } catch (x) { msg(x.message); } });
  if (pkOK()) { $("#lgPk").classList.remove("hidden"); $("#lgPk").onclick = (e) => busy(e.currentTarget, async () => { msg(); try { const o = await api("/api/auth/pk-start", {}), pk = o.publicKey; pk.challenge = ub(pk.challenge); let c; try { c = await navigator.credentials.get({ publicKey: pk }); } catch (_) { throw new Error("لم تكتمل البصمة. إن لم تفعّلها من قبل فادخل بطريقة أخرى ثم فعّلها"); } await api("/api/auth/pk-finish", { nonce: o.nonce, id: c.id, clientDataJSON: bu(c.response.clientDataJSON), authenticatorData: bu(c.response.authenticatorData), signature: bu(c.response.signature) }); try { localStorage.setItem("l2pk", "1"); } catch (_) {} onDone(); } catch (x) { msg(x.message); } }); }
  $("#otpSend").onclick = (e) => busy(e.currentTarget, async () => { msg(); try { await api("/api/auth/otp", { phone: $("#otpP").value }); show("otpStep2"); $("#otpC").focus(); toast("أُرسل الرمز على الواتساب"); } catch (x) { msg(x.message); } });
  $("#otpOk").onclick = (e) => busy(e.currentTarget, async () => { msg(); try { await api("/api/auth/verify", { phone: $("#otpP").value, code: $("#otpC").value }); onDone(); } catch (x) { msg(x.message); } });
  $("#lgPinBtn").onclick = () => { msg(); if (!/^05\d{8}$/.test($("#otpP").value.trim())) { msg("اكتب رقم جوالك أولاً"); $("#otpP").focus(); return; } show("lgPinStep"); $("#lgPin").focus(); };
  $("#lgPinOk").onclick = (e) => busy(e.currentTarget, async () => { msg(); try { await api("/api/auth/pin", { phone: $("#otpP").value, pin: $("#lgPin").value }); onDone(); } catch (x) { msg(x.message); } });
  $("#lgAp").onclick = (e) => { msg(); if (!/^05\d{8}$/.test($("#otpP").value.trim())) { msg("اكتب رقم جوالك أولاً، ثم اطلب موافقة المشرف"); $("#otpP").focus(); return; } busy(e.currentTarget, async () => { try { const o = await api("/api/auth/ap-start", { phone: $("#otpP").value }); try { sessionStorage.setItem("l2ap", JSON.stringify({ nonce: o.nonce, t: Date.now() })); } catch (_) {} $("#lgApBox").classList.remove("hidden"); $("#lgAp").classList.add("hidden"); poll("/api/auth/ap-check", o.nonce, "l2ap"); } catch (x) { msg(x.message); } }); };
  $("#otpC").addEventListener("keydown", (e) => { if (e.key === "Enter") $("#otpOk").click(); });
  $("#lgPin").addEventListener("keydown", (e) => { if (e.key === "Enter") $("#lgPinOk").click(); });
  $("#otpP").addEventListener("keydown", (e) => { if (e.key === "Enter") $("#otpSend").click(); });
};
// شريط الشعارات الثلاثة
(() => { const b = document.getElementById("brand"); if (!b) return;
  const L = [["moia", "وزارة الشؤون الإسلامية والدعوة والإرشاد"], ["dawa", "جمعية الدعوة والإرشاد بينبع"], ["yq", "جمعية تحفيظ القرآن الكريم بمحافظة ينبع"]];
  b.className = "bg-white border-b border-base-300";
  b.innerHTML = `<div class="max-w-4xl mx-auto px-4 py-3 flex items-center justify-center gap-6 sm:gap-12">${L.map(([k, t]) => `<img src="/a/logo-${k}.png" alt="${t}" title="${t}" class="h-14 sm:h-20 w-auto object-contain">`).join("")}</div>`;
})();
