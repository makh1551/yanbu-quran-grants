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
// تسجيل الدخول برمز واتساب
window.otpLogin = (box, onDone, hint) => {
  box.innerHTML = `
  <div class="card bg-base-100 shadow-xl w-full max-w-sm mx-auto"><div class="card-body gap-3">
    <h2 class="text-xl font-extrabold text-primary text-center">الدخول</h2>
    <p class="text-sm text-center text-base-content/70">${esc(hint || "اكتب رقم جوالك، ويصلك رمز الدخول على الواتساب.")}</p>
    <label class="form-control"><span class="label-text mb-1">رقم الجوال</span>
      <input id="otpP" class="input input-bordered text-center text-lg" dir="ltr" inputmode="tel" autocomplete="tel" placeholder="05xxxxxxxx"></label>
    <button id="otpSend" class="btn btn-primary">إرسال الرمز</button>
    <div id="otpStep2" class="hidden flex-col gap-3">
      <label class="form-control"><span class="label-text mb-1">الرمز المرسل إليك</span>
        <input id="otpC" class="input input-bordered text-center text-2xl tracking-[0.4em]" dir="ltr" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="------"></label>
      <button id="otpOk" class="btn btn-secondary">دخول</button>
    </div>
    <p id="otpMsg" class="text-sm text-center text-error min-h-5" role="alert"></p>
  </div></div>`;
  const msg = (t) => ($("#otpMsg").textContent = t || "");
  $("#otpSend").onclick = (e) => busy(e.currentTarget, async () => { msg(); try { await api("/api/auth/otp", { phone: $("#otpP").value }); $("#otpStep2").classList.remove("hidden"); $("#otpStep2").classList.add("flex"); $("#otpC").focus(); toast("أُرسل الرمز على الواتساب"); } catch (x) { msg(x.message); } });
  $("#otpOk").onclick = (e) => busy(e.currentTarget, async () => { msg(); try { await api("/api/auth/verify", { phone: $("#otpP").value, code: $("#otpC").value }); onDone(); } catch (x) { msg(x.message); } });
  $("#otpC").addEventListener("keydown", (e) => { if (e.key === "Enter") $("#otpOk").click(); });
  $("#otpP").addEventListener("keydown", (e) => { if (e.key === "Enter") $("#otpSend").click(); });
};

// شريط الشعارات الثلاثة
(() => { const b = document.getElementById("brand"); if (!b) return;
  const L = [["moia", "وزارة الشؤون الإسلامية والدعوة والإرشاد"], ["dawa", "جمعية الدعوة والإرشاد بينبع"], ["yq", "جمعية تحفيظ القرآن الكريم بمحافظة ينبع"]];
  b.className = "bg-white border-b border-base-300";
  b.innerHTML = `<div class="max-w-4xl mx-auto px-4 py-3 flex items-center justify-center gap-6 sm:gap-12">${L.map(([k, t]) => `<img src="/a/logo-${k}.png" alt="${t}" title="${t}" class="h-14 sm:h-20 w-auto object-contain">`).join("")}</div>`;
})();
