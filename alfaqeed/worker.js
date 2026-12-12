// عامل مبادرة «صدقة لعزيز عليك» (حملة الفقيد سابقًا) — sadaqa.yanbuquran.app
// الصفحات من مستودع الجمعية، والحملات في مخزن KV (الربط: CAMPAIGNS)، ورمز الإدارة في ADMIN_CODE.
// تنبيه تيليجرام لكل طلب جديد عبر مخزن واتسابي (الربط: WA، المفتاح tg_out).
const BASE = 'https://raw.githubusercontent.com/makh1551/yanbu-quran-grants/main/alfaqeed';
const FILES = { '/ok.html': 'ok.html', '/athar': 'athar.html', '/admin/report': 'report.html', '/': 'index.html', '/majlis': 'majlis.html', '/admin': 'admin.html', '/talab': 'talab.html', '/style.css': 'style.css', '/app.js': 'app.js', '/logo.png': 'logo.png', '/waqf.jpg': 'waqf.jpg', '/talab.jpg': 'talab.jpg', '/share.jpg': 'share.jpg', '/ahl-photo.jpg': 'ahl-photo.jpg', '/ahl-logo.png': 'ahl-logo.png' };
const STORE_RE = /^https:\/\/store\.yq\.org\.sa\/p\/\d{3,9}/;
const ROLES = { admin: 'المشرف العام', committee: 'لجنة التنمية', store: 'روابط المتجر' };
const logIt = (c, by, a) => { c.log = [...(c.log || []), { t: new Date().toISOString(), by: by || 'النظام', a }].slice(-40); };
const norm = (s) => String(s || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\u0621-\u064a\s]/g, ' ').replace(/\s+/g, ' ').trim();
const SKIPW = ['الاستاذ', 'الاستاذه', 'رحمه', 'رحمها', 'الله', 'تعالي', 'متوفي', 'وقف', 'مصاحف', 'مصاحفا', 'عن', 'بن', 'بنت', 'ابو'];
const nameKey = (s) => norm(s).split(' ').filter((w) => w.length > 1 && !SKIPW.includes(w)).slice(0, 2).join(' ');
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', png: 'image/png', jpg: 'image/jpeg' };
const PROJECTS = ['halaqa', 'mushaf', 'student', 'waqf'];
const PROJECT_NAMES = { halaqa: 'كفالة حلقة قرآنية', mushaf: 'ورِّث مصحفًا', student: 'كفالة طالب', waqf: 'أسهم في وقف الأم' };
// باقات الطلب (مطابقة لنموذج «صدقة جارية لعزيز عليك»): [الكمية، المبلغ]
const PACKAGES = { halaqa: [[1, 7000], [2, 14000]], mushaf: [[50, 1500], [100, 3000], [150, 4500], [200, 6000]], waqf: [[30, 3000], [50, 5000], [100, 10000]] };
const UNITS = { halaqa: 'حلقة', mushaf: 'مصحف', waqf: 'سهم' };
const STATUSES = ['pending', 'active', 'closed', 'rejected'];
const SUFFIXES = ['رحمه الله', 'رحمها الله', 'شفاه الله', 'شفاها الله', 'حفظه الله', 'حفظها الله', 'بارك الله فيه', 'بارك الله فيها'];
const KIND_OF = (sfx) => /رحم/.test(sfx || '') ? 'dead' : /شفا/.test(sfx || '') ? 'sick' : /بارك/.test(sfx || '') ? 'newborn' : 'alive';
const KIND_AR = { dead: 'متوفى', sick: 'مريض (بنيّة الشفاء)', alive: 'حي (برّ وإهداء)', newborn: 'مولود' };
const NOINDEX = { 'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff' };

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...NOINDEX } });
const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const digits = (v) => String(v ?? '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d]/g, '');
const newId = () => { const a = 'abcdefghjkmnpqrstuvwxyz23456789'; return [...crypto.getRandomValues(new Uint8Array(6))].map((x) => a[x % a.length]).join(''); };
const validId = (id) => /^[a-z0-9]{6}$/.test(id || '');
const newKey = () => { const a = 'abcdefghjkmnpqrstuvwxyz23456789'; return [...crypto.getRandomValues(new Uint8Array(10))].map((x) => a[x % a.length]).join(''); };
const validKey = (k) => /^[a-z0-9]{10}$/.test(k || '');
const DAYS = (project) => (project === 'halaqa' ? 45 : 30);
const addDays = (iso, d) => new Date(new Date(iso).getTime() + d * 864e5).toISOString();

// مسار الطلب: سبع محطات، ومهلة كل محطة بالساعات (تنبيه عند تجاوزها، وتنبيه ثانٍ عند ضعفها)
const FLOW = [['rcv', 'استلام'], ['ok', 'اعتماد'], ['link', 'الرابط'], ['go', 'إطلاق'], ['p80', '٨٠٪'], ['full', 'اكتمال'], ['close', 'إغلاق']];
const SLA = { ok: 6, link: 6, go: 3, nodon: 72, close: 12 };
const STUCK_AR = { ok: 'لم يُعتمد', link: 'بلا رابط متجر', go: 'لم يُطلق بعد وضع الرابط', nodon: 'بلا تبرعات', close: 'اكتمل ولم يُغلق' };
const ms = (t) => (t ? new Date(t).getTime() : 0);
function flowOf(c, live, now = Date.now()) {
  const sum = Math.max(c.total || 0, live || 0), on = c.status === 'active' || c.status === 'closed';
  const at = {
    rcv: c.created || '',
    ok: c.verifiedAt || (on ? c.started || c.created : ''),
    link: c.link ? c.linkAt || c.started || c.verifiedAt || '' : '',
    go: on ? c.started || '' : '',
    p80: c.officialAt || (c.officialNotified && c.officialNotified !== 'skip' ? c.officialNotified : '') || (on && c.goal && sum >= c.goal * 0.8 ? c.fullAt || 'x' : ''),
    full: c.fullAt || (on && c.goal && sum >= c.goal ? 'x' : ''),
    close: c.status === 'closed' ? c.closedAt || 'x' : '',
  };
  const done = (k) => !!at[k] && (k !== 'link' || !!c.link);
  let cur = c.status === 'closed' ? FLOW.length : FLOW.findIndex(([k]) => !done(k));
  if (cur < 0) cur = FLOW.length;
  const st = FLOW.map(([k, l], i) => ({ k, l, done: done(k), skip: c.status === 'closed' && !done(k), at: at[k] && at[k] !== 'x' ? at[k] : '' }));
  // ما ينتظره الطلب الآن ومنذ متى
  let wait = null;
  const W = (k, since) => { wait = { k, since, h: since ? (now - ms(since)) / 36e5 : 0 }; };
  if (c.status === 'pending' && !c.verifiedAt) W('ok', c.created);
  else if ((c.status === 'pending' || c.status === 'active') && !c.link) W('link', c.verifiedAt || c.started || c.created);
  else if (c.status === 'pending' && c.link) W('go', c.linkAt || c.verifiedAt || c.created);
  else if (c.status === 'active' && c.fullAt) W('close', c.fullAt);
  else if (c.status === 'active' && c.started && sum === 0 && live !== null && live !== undefined) W('nodon', c.started);
  const stuck = wait && wait.h > SLA[wait.k] ? { k: wait.k, l: STUCK_AR[wait.k], h: Math.round(wait.h) } : null;
  return { st, cur, wait, stuck, rej: c.status === 'rejected' };
}
const hTxt = (h) => { h = Math.max(1, Math.round(h)); if (h >= 48) { const d = Math.round(h / 24); return d === 2 ? 'يومين' : d <= 10 ? d + ' أيام' : d + ' يومًا'; } return h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : h <= 10 ? h + ' ساعات' : h + ' ساعة'; };

// الحصيلة الحيّة من صفحة المشروع في المتجر (المبلغ المجموع والمستهدف والنسبة)، مع ذاكرة مؤقتة دقيقة واحدة
async function storeLive(link, ctx) {
  const m = String(link || '').match(/^https:\/\/store\.yq\.org\.sa\/p\/(\d{3,9})/);
  if (!m) return null;
  const key = new Request('https://cache.alfaqeed/store/' + m[1]);
  const hit = await caches.default.match(key);
  if (hit) return hit.json();
  let st = { ok: false, collected: 0, target: 0, pct: 0 };
  try {
    const r = await fetch('https://store.yq.org.sa/p/' + m[1], { headers: { 'user-agent': 'Mozilla/5.0 (alfaqeed status)', 'accept-language': 'ar' }, cf: { cacheTtl: 0 } });
    const h = await r.text();
    const x = h.match(/<div class="col-4">\s*([\d,.]+)\s*<i class='iconf-sar'><\/i>\s*<\/div>\s*<div class="col-4 text-center">\s*%\s*(\d+)\s*<\/div>\s*<div class="col-4 text-end">\s*([\d,.]+)/);
    const n = (v) => Number(String(v).replace(/,/g, '')) || 0;
    if (r.ok && x) st = { ok: true, collected: n(x[1]), pct: Number(x[2]), target: n(x[3]) };
  } catch (e) {}
  const res = new Response(JSON.stringify(st), { headers: { 'content-type': 'application/json', 'cache-control': 'max-age=60' } });
  if (ctx) ctx.waitUntil(caches.default.put(key, res.clone())); else await caches.default.put(key, res.clone());
  return st;
}
const liveTotal = (c, st) => Math.max(c.total || 0, st && st.ok ? Math.round(st.collected) : 0);

// الصفحات تُحفظ في KV (pg:<ملف>) وتُقدَّم منه؛ وتُحدَّث من المستودع في الخلفية كل دقيقتين، فلا يتوقف الموقع إن تعطل GitHub
async function pullFile(env, file) {
  const ext = file.split('.').pop(), bin = ext === 'png' || ext === 'jpg';
  // معامل الدقيقة يتجاوز ذاكرة GitHub المؤقتة (حتى ٥ دقائق)، فيظهر التعديل خلال دقيقتين
  const r = await fetch(BASE + '/' + file + '?v=' + Math.floor(Date.now() / 6e4), { cf: { cacheTtl: 0 } });
  if (!r.ok) return null;
  const body = bin ? await r.arrayBuffer() : await r.text();
  const buf = bin ? body : new TextEncoder().encode(body);
  const h = [...new Uint8Array(await crypto.subtle.digest('SHA-1', buf))].slice(0, 8).map((x) => x.toString(16).padStart(2, '0')).join('');
  const old = await env.CAMPAIGNS.getWithMetadata('pg:' + file, 'stream');
  if (!old.metadata || old.metadata.h !== h) await env.CAMPAIGNS.put('pg:' + file, body, { metadata: { h, at: Date.now() } });
  return body;
}
async function serveFile(file, env, ctx) {
  const ext = file.split('.').pop(), bin = ext === 'png' || ext === 'jpg';
  let body = env ? await env.CAMPAIGNS.get('pg:' + file, bin ? 'arrayBuffer' : 'text') : null;
  if (body) {
    const chk = new Request('https://cache.alfaqeed/chk/' + file);
    if (!(await caches.default.match(chk))) {
      await caches.default.put(chk, new Response('1', { headers: { 'cache-control': 'max-age=120' } }));
      ctx.waitUntil(pullFile(env, file).catch(() => {}));
    }
  } else body = env ? await pullFile(env, file).catch(() => null) : null;
  if (!body) return new Response('غير متاح', { status: 502, headers: NOINDEX });
  return new Response(body, { headers: { 'content-type': TYPES[ext], 'cache-control': ext === 'html' || ext === 'js' || ext === 'css' ? 'public, max-age=60' : 'public, max-age=300', ...(file === 'index.html' || file === 'athar.html' ? { 'x-content-type-options': 'nosniff' } : NOINDEX) } });
}

// حد للمحاولات لكل عنوان: n محاولة في الساعة
async function limited(env, key, max) {
  const k = 'rl:' + key, n = parseInt((await env.CAMPAIGNS.get(k)) || '0', 10);
  if (n >= max) return true;
  await env.CAMPAIGNS.put(k, String(n + 1), { expirationTtl: 3600 });
  return false;
}

async function readBody(req) {
  const t = await req.text();
  if (t.length > 4000) return null;
  try { const o = JSON.parse(t); return o && typeof o === 'object' ? o : null; } catch (e) { return null; }
}

// يُضاف التنبيه إلى صندوق تيليجرام في واتسابي، ويرسله عامل واتسابي خلال دقيقة
async function notify(env, c) {
  if (!env.WA || c.test) return;
  const msg = [
    'طلب جديد — مبادرة «صدقة لعزيز عليك»',
    'العزيز: ' + c.name + ' ' + c.suffix,
    'المشروع: ' + (PROJECT_NAMES[c.project] || c.project),
    c.qty ? 'الكمية: ' + c.qty + ' ' + (UNITS[c.project] || '') + ' — ' + c.goal + ' ريال' : '',
    'مقدّم الطلب: ' + c.requester + (c.relation ? ' (' + c.relation + ')' : ''),
    'الجوال: ' + c.phone,
    'التذكير السنوي: ' + (c.remind ? 'نعم' : 'لا'),
    '',
    'اعتماد الطلب (من القروب أو هنا):',
    'https://sadaqa.yanbuquran.app/ok/' + c.id + '/' + c.okKey,
    '',
    'تصميم صور المتجر من بطاقة الطلب في اللوحة:',
    'https://sadaqa.yanbuquran.app/admin#c-' + c.id,
  ].filter((x, i) => x !== '' || i > 6).join('\n');
  const prev = await env.WA.get('tg_out');
  await env.WA.put('tg_out', prev ? prev + '\n\n— — —\n\n' + msg : msg);
  // أُوقفت رسائل «واتسابي» للأرقام الثلاثة (29 نوفمبر): القروب وتيليجرام يكفيان
}

// إرسال «طلب يحتاج اعتماد» إلى قروب لجنة التنمية عبر خادم الواتساب (evo.wasl.uk) — السر WA_API_KEY
const WA_API = 'https://evo.wasl.uk/v1';
const WA_GROUP = 'لجنة التنمية';
// إشعار مقدّم الطلب من رقم الجمعية الرسمي (واتساب ميتا، قالب yq_campaign_update)، وعند تعذّره رسالة نصية OurSMS
const OFFICIAL_SITE = 'https://sadaqa.yanbuquran.app';
function ksaPhone(p) { let to = String(p || '').replace(/\D/g, ''); if (/^05\d{8}$/.test(to)) to = '966' + to.slice(1); else if (/^5\d{8}$/.test(to)) to = '966' + to; return /^9665\d{8}$/.test(to) ? to : null; }
// قوالب واتساب الجمعية المستقلة لكل نوع رسالة (تُنشأ آليًا وتُستعمل بعد اعتماد Meta؛ وقبله القالب العام yq_campaign_update)
const WABA = '2639819053121598';
const FOOT = '\nجمعية تحفيظ القرآن الكريم بينبع';
const TPLS = {
  sq_received: { body: 'السلام عليكم، استلمت الجمعية طلب الصدقة الجارية عن {{1}}، وسيُراجع ويُعتمد قريبًا بإذن الله.' + FOOT, ex: ['محمد بن أحمد رحمه الله'] },
  sq_launched: { body: 'أُطلق مشروع الصدقة الجارية عن {{1}}. صفحتكم الخاصة فيها رابط التبرع ونصوص وصور جاهزة للنشر عبر قنواتكم:\n{{2}}' + FOOT, ex: ['محمد بن أحمد رحمه الله', 'https://sadaqa.yanbuquran.app/ahl/abc123/abcdefghjk'] },
  sq_reminder: { body: 'تذكير بمشروع الصدقة الجارية عن {{1}}: {{2}}\nرابط التبرع:\n{{3}}' + FOOT, ex: ['محمد بن أحمد رحمه الله', 'مضى نصف مدة المشروع وبلغ المجموع 40٪.', 'https://store.yq.org.sa/p/180000'] },
  sq_closed: { body: 'اكتمل مشروع الصدقة الجارية عن {{1}} بحمد الله، وبلغت الحصيلة {{2}} ريال. البيان والشهادة في صفحتكم:\n{{3}}\nجزاكم الله خيرًا.' + FOOT, ex: ['محمد بن أحمد رحمه الله', '7000', 'https://sadaqa.yanbuquran.app/ahl/abc123/abcdefghjk'] },
  sq_team: { body: 'تنبيه لوحة «صدقة لعزيز عليك» — {{1}}: {{2}}\nاللوحة:\n{{3}}' + FOOT, ex: ['روابط المتجر', 'طلبان بانتظار رابط المتجر.', 'https://sadaqa.yanbuquran.app/admin'] },
  sq_track: { body: 'السلام عليكم، استلمت الجمعية طلب الصدقة الجارية عن {{1}}. تابعوا مراحل طلبكم خطوة بخطوة من هنا:\n{{2}}' + FOOT, ex: ['محمد بن أحمد رحمه الله', 'https://sadaqa.yanbuquran.app/t/abc123/abcdefghjk'] },
  sq_login: { auth: true },
  // رسالة الخميس للأسرة (تحديث حين يزيد المجموع، وزاوية نشر جديدة حين يركد)، بزرّين: انشر الآن، وأوقف التحديثات
  sq_weekly: { body: 'السلام عليكم ورحمة الله وبركاته\n\nتحديث صدقة {{1}}:\nجُمع {{2}} ريال من {{3}} ({{4}}٪)، وزاد هذا الأسبوع {{5}} ريال.\n\nباقي {{6}} ريال ويبلغ المشروع ٨٠٪، وعندها تنشره الجمعية في قنواتها الرسمية.\n\nجزاكم الله خيرًا على نشركم، فكل مشاركة باب أجر جديد.' + FOOT, ex: ['محمد بن أحمد رحمه الله', '1547', '7000', '22', '350', '4053'], btns: [['انشر الآن', 'ahl/'], ['أوقف التحديثات', 'stop/']], bex: 'abc123/abcdefghjk' },
  sq_still: { body: 'السلام عليكم ورحمة الله وبركاته\n\nتحديث صدقة {{1}}:\nجُمع {{2}} ريال من {{3}} ({{4}}٪).\n\n{{5}}\n\nجزاكم الله خيرًا على نشركم، فكل مشاركة باب أجر جديد.' + FOOT, ex: ['محمد بن أحمد رحمه الله', '1547', '7000', '22', 'جهّزنا لكم نصًّا جديدًا بصيغة دعاء، تنشرونه اليوم في مجموعات العائلة.'], btns: [['انشر الآن', 'ahl/'], ['أوقف التحديثات', 'stop/']], bex: 'abc123/abcdefghjk' },
};
async function ensureTemplates(env) {
  if (!env.WA_TOKEN) return null;
  const H = { 'content-type': 'application/json', authorization: 'Bearer ' + env.WA_TOKEN };
  const r = await fetch('https://graph.facebook.com/v23.0/' + WABA + '/message_templates?fields=name,status,rejected_reason&limit=250', { headers: H });
  const d = await r.json().catch(() => ({}));
  const have = {}; for (const t of d.data || []) if (TPLS[t.name]) have[t.name] = t.status + (t.rejected_reason && t.rejected_reason !== 'NONE' ? ' — ' + t.rejected_reason : '');
  for (const [name, t] of Object.entries(TPLS)) {
    if (have[name]) continue;
    const components = t.auth
      ? [{ type: 'BODY', add_security_recommendation: true }, { type: 'FOOTER', code_expiration_minutes: 5 }, { type: 'BUTTONS', buttons: [{ type: 'OTP', otp_type: 'COPY_CODE', text: 'نسخ الرمز' }] }]
      : [{ type: 'BODY', text: t.body, example: { body_text: [t.ex] } }, ...(t.btns ? [{ type: 'BUTTONS', buttons: t.btns.map(([text, pre]) => ({ type: 'URL', text, url: OFFICIAL_SITE + '/' + pre + '{{1}}', example: [OFFICIAL_SITE + '/' + pre + t.bex] })) }] : [])];
    const c = await fetch('https://graph.facebook.com/v23.0/' + WABA + '/message_templates', { method: 'POST', headers: H, body: JSON.stringify({ name, language: 'ar', category: t.auth ? 'AUTHENTICATION' : 'UTILITY', components }) });
    const cj = await c.json().catch(() => ({}));
    have[name] = c.ok ? (cj.status || 'PENDING') : 'ERROR — ' + ((cj.error && (cj.error.error_user_msg || cj.error.message)) || c.status);
  }
  await env.CAMPAIGNS.put('tpls', JSON.stringify({ at: new Date().toISOString(), have }));
  return have;
}
async function sendTpl(env, to, name, params) {
  const st = (await env.CAMPAIGNS.get('tpls', 'json')) || {};
  if (!st.have || !/^APPROVED/.test(st.have[name] || '')) return false;
  const clean1 = (x) => String(x).replace(/\s+/g, ' ').trim().slice(0, 900);
  const components = TPLS[name].auth
    ? [{ type: 'body', parameters: [{ type: 'text', text: String(params[0]) }] }, { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: String(params[0]) }] }]
    : [{ type: 'body', parameters: params.map((x) => ({ type: 'text', text: clean1(x) })) }, ...(TPLS[name].btns && params.btn ? TPLS[name].btns.map((b, i) => ({ type: 'button', sub_type: 'url', index: String(i), parameters: [{ type: 'text', text: params.btn }] })) : [])];
  const r = await fetch('https://graph.facebook.com/v23.0/' + env.WA_PHONE_ID + '/messages', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.WA_TOKEN }, body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'template', template: { name, language: { code: 'ar' }, components } }) });
  const d = await r.json().catch(() => ({}));
  if (r.ok && d.messages && d.messages[0] && env.RDB) await env.RDB.prepare("INSERT OR IGNORE INTO rasmi_msgs(wamid,dir,phone,name,type,text,template,status,ts,read) VALUES(?,?,?,?,?,?,?,?,?,1)").bind(d.messages[0].id, 'out', to, 'صدقة لعزيز عليك', 'template', TPLS[name].auth ? '(رمز دخول)' : params.join(' | '), name, 'sent', Date.now()).run().catch(() => {});
  return r.ok && !!(d.messages && d.messages[0]);
}
// هل يرفض Meta رسائل الرقم الرسمي الآن (مثل مستحقات غير مسددة)؟ يُحكم من آخر رسالة قالب انتهت حالتها خلال ٦ ساعات
async function waBlocked(env) {
  if (!env.RDB) return false;
  const r = await env.RDB.prepare("SELECT status, err FROM rasmi_msgs WHERE dir='out' AND type='template' AND status IN ('failed','delivered','read') AND ts > ? ORDER BY ts DESC LIMIT 1").bind(Date.now() - 6 * 36e5).first().catch(() => null);
  return !!(r && r.status === 'failed' && /unsettled payments|payment|billing/i.test(r.err || ''));
}
async function waOfficial(env, to, p1, p2, p3, alt) {
  if (!env.WA_TOKEN || !env.WA_PHONE_ID) return false;
  if (alt && await sendTpl(env, to, alt[0], alt.slice(1)).catch(() => false)) return true;
  const r = await fetch('https://graph.facebook.com/v23.0/' + env.WA_PHONE_ID + '/messages', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.WA_TOKEN }, body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'template', template: { name: 'yq_campaign_update', language: { code: 'ar' }, components: [{ type: 'body', parameters: [p1, p2, p3].map((x) => ({ type: 'text', text: String(x).replace(/\s+/g, ' ').trim().slice(0, 900) })) }] } }) });
  const d = await r.json().catch(() => ({}));
  if (r.ok && d.messages && d.messages[0] && env.RDB) await env.RDB.prepare("INSERT OR IGNORE INTO rasmi_msgs(wamid,dir,phone,name,type,text,template,status,ts,read) VALUES(?,?,?,?,?,?,?,?,?,1)").bind(d.messages[0].id, 'out', to, 'صدقة لعزيز عليك', 'template', [p1, p2, p3].join(' | '), 'yq_campaign_update', 'sent', Date.now()).run().catch(() => {});
  return r.ok && !!(d.messages && d.messages[0]);
}
// سجل الأعطال (KV errs، آخر ٦٠): كل إرسال فشل يُحفظ مع ما يلزم لإعادته من اللوحة
async function logErr(env, e) {
  try { const l = (await env.CAMPAIGNS.get('errs', 'json')) || []; l.unshift({ id: newId(), t: new Date().toISOString(), ...e }); await env.CAMPAIGNS.put('errs', JSON.stringify(l.slice(0, 60))); } catch (x) {}
}
async function smsTo(env, to, body, quiet) {
  let ok = false, code = 'بلا رمز';
  if (env.OURSMS_TOKEN) { try { const r = await fetch('https://api.oursms.com/msgs/sms', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.OURSMS_TOKEN }, body: JSON.stringify({ src: 'YQorgsa', dests: [to], body }) }); ok = r.ok; code = r.status; } catch (e) { code = 'شبكة'; } }
  if (!ok && !quiet) await logErr(env, { kind: 'sms', to, body, label: 'رسالة نصية إلى ' + to + ' (واتساب الجمعية تعذّر أيضًا) — ' + code });
  return ok;
}
const reqTitle = (c) => 'صدقة جارية عن ' + c.name + (c.suffix ? ' ' + c.suffix : '');
async function smsRequester(env, c) {
  const to = ksaPhone(c.phone); if (!to) return;
  const tr = OFFICIAL_SITE + '/t/' + c.id + '/' + c.key;
  if (await waOfficial(env, to, reqTitle(c), 'تم استلام طلبكم، وتابعوا مراحله خطوة بخطوة من الرابط.', tr, ['sq_track', c.name + (c.suffix ? ' ' + c.suffix : ''), tr]).catch(() => false)) return;
  await smsTo(env, to, 'جمعية تحفيظ ينبع: استلمنا طلبكم، تابعوا مراحله: ' + tr);
}
// رسالة عامة لمقدّم الطلب من رقم الجمعية الرسمي، وعند تعذّره رسالة نصية
async function requesterMsg(env, c, text, link, alt) {
  const to = ksaPhone(c.phone); if (!to) return false;
  if (await waOfficial(env, to, reqTitle(c), text, link || OFFICIAL_SITE, alt || ['sq_reminder', c.name + (c.suffix ? ' ' + c.suffix : ''), text, link || OFFICIAL_SITE]).catch(() => false)) return true;
  return smsTo(env, to, 'جمعية تحفيظ ينبع: ' + text.slice(0, 120) + ' ' + (link || OFFICIAL_SITE));
}
async function approvedRequester(env, c) {
  const to = ksaPhone(c.phone); if (!to) return;
  // صفحة الأسرة فيها رابط التبرع والنصوص والصور الجاهزة، فتُرسل هي عند الإطلاق (لا حاجة لزر «أرسل للأسرة»)
  const link = c.key ? OFFICIAL_SITE + '/ahl/' + c.id + '/' + c.key : (c.link || OFFICIAL_SITE);
  if (await waOfficial(env, to, reqTitle(c), 'تم اعتماد طلبكم وإطلاق المشروع. صفحتكم الخاصة فيها رابط التبرع ونصوص وصور جاهزة، فانشروه عبر قنواتكم الخاصة.', link, ['sq_launched', c.name + (c.suffix ? ' ' + c.suffix : ''), link]).catch(() => false)) return true;
  return smsTo(env, to, 'جمعية تحفيظ ينبع: أُطلق مشروعكم، صفحتكم ورابط التبرع: ' + link);
}
async function groupNotify(env, c) {
  if (!env.WA_API_KEY || c.test) return;
  const h = { 'content-type': 'application/json', 'x-api-key': env.WA_API_KEY };
  let gid = (await env.CAMPAIGNS.get('wa_group_id')) || '120363403219823007@g.us';
  if (!gid) {
    const r = await fetch(WA_API + '/groups', { headers: h });
    const d = await r.json().catch(() => ({}));
    const n = (s) => String(s || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
    const toks = n(WA_GROUP).split(' ').filter(Boolean).map((t) => t.replace(/^ال/, ''));
    const g = (d.groups || []).find((x) => toks.every((t) => n(x.name).includes(t)));
    if (!g) { const prev = await env.WA.get('tg_out'); await env.WA.put('tg_out', (prev ? prev + '\n\n— — —\n\n' : '') + 'تنبيه: لم أجد قروب «' + WA_GROUP + '» في رقم خادم الواتساب، فلم يُرسل طلب ' + c.name + ' للقروب.'); return; }
    gid = g.id;
    await env.CAMPAIGNS.put('wa_group_id', gid, { expirationTtl: 7 * 86400 });
  }
  const text = [
    '📌 *طلب يحتاج اعتماد*',
    '━━━━━━━━━━',
    '*المبادرة:* صدقة لعزيز عليك',
    '*المشروع:* ' + (PROJECT_NAMES[c.project] || c.project),
    '*الصدقة عن:* ' + (KIND_AR[KIND_OF(c.suffix)] || ''),
    '*العزيز:* ' + c.name + (c.suffix ? ' ' + c.suffix : ''),
    c.qty ? '*الكمية:* ' + c.qty + ' ' + (UNITS[c.project] || '') + ' — ' + c.goal + ' ريال' : '',
    '*مقدّم الطلب:* ' + c.requester + (c.relation ? ' (' + c.relation + ')' : ''),
    '*الجوال:* ' + c.phone + (c.phoneVerified ? ' ✔ مؤكد برمز' : ''),
    '*التذكير السنوي:* ' + (c.remind ? 'نعم' : 'لا'),
    '━━━━━━━━━━',
    '✅ لاعتماد الطلب ونقله لخطوة رابط المتجر:',
    'https://sadaqa.yanbuquran.app/ok/' + c.id + '/' + c.okKey,
  ].filter(Boolean).join('\n');
  const r = await fetch(WA_API + '/send', { method: 'POST', headers: h, body: JSON.stringify({ to: gid, from: 'ja430', text, sms: false, queue: true, min_delay: 1, max_delay: 3, name_campaign: 'طلب يحتاج اعتماد — ' + c.name }) });
  if (!r.ok) { const prev = await env.WA.get('tg_out'); await env.WA.put('tg_out', (prev ? prev + '\n\n— — —\n\n' : '') + 'تنبيه: تعذّر إرسال طلب ' + c.name + ' لقروب لجنة التنمية (رمز ' + r.status + ').'); await logErr(env, { kind: 'group', text, label: 'القروب: طلب يحتاج اعتماد — ' + c.name + ' — ' + r.status }); }
}

// رسالة عامة إلى قروب لجنة التنمية عبر طابور خادم الواتساب
const BOT_HEAD = '🤖 *نظام صدقة لعزيز عليك*', BOT_FOOT = '_رسالة آلية_';
async function groupSend(env, text, label) {
  if (!env.WA_API_KEY) return false;
  const gid = (await env.CAMPAIGNS.get('wa_group_id')) || '120363403219823007@g.us';
  let r = { ok: false, status: 'شبكة' };
  // ترويسة ثابتة تميّز رسائل النظام عن رسائل عبدالمجيد (تُرسل من رقمه نفسه عبر خادم الواتساب)
  const body = String(text).startsWith(BOT_HEAD) ? text : BOT_HEAD + '\n━━━━━━━━━━\n' + String(text).trim() + '\n━━━━━━━━━━\n' + BOT_FOOT;
  try { r = await fetch(WA_API + '/send', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': env.WA_API_KEY }, body: JSON.stringify({ to: gid, from: 'ja430', text: body, sms: false, queue: true, min_delay: 1, max_delay: 3, name_campaign: label }) }); } catch (e) {}
  if (!r.ok) {
    const prev = await env.WA.get('tg_out'); await env.WA.put('tg_out', (prev ? prev + '\n\n— — —\n\n' : '') + 'تنبيه: تعذّر إرسال «' + label + '» لقروب لجنة التنمية (رمز ' + r.status + '). أعد الإرسال من قسم الأعطال في اللوحة.');
    await logErr(env, { kind: 'group', text, label: 'القروب: ' + label + ' — ' + r.status });
  }
  return r.ok;
}

// فريق روابط المتجر: مستخدمو اللوحة بدور store (واتسابي)
// Meta تحجب الرسائل المتكررة لمستلم لا يتفاعل (healthy ecosystem / 131049) بعد قبولها، فلا يصل شيء ولا يعمل البديل.
// إن حُجبت رسالة لهذا الرقم خلال ٧٢ ساعة نرسل له نصيًا مباشرة حتى يزول الحجب.
async function metaThrottled(env, to) {
  try { if (!env.RDB) return false; const r = await env.RDB.prepare("SELECT COUNT(*) n FROM rasmi_msgs WHERE phone=? AND status='failed' AND err LIKE '%ecosystem%' AND ts > ?").bind(String(to).replace(/^\+/, ''), Date.now() - 72 * 36e5).first(); return !!(r && r.n); } catch (e) { return false; }
}
// إرسال فردي لعضو في الفريق من خادم الواتساب (رقم وصل) بترويسة النظام؛ بديل الرقم الرسمي عند حجب Meta أو تعذّره
async function evoTo(env, to, text) {
  if (!env.WA_API_KEY) return false;
  const body = BOT_HEAD + '\n━━━━━━━━━━\n' + String(text).trim() + '\n━━━━━━━━━━\n' + BOT_FOOT;
  try { const r = await fetch(WA_API + '/send', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': env.WA_API_KEY }, body: JSON.stringify({ to: String(to).replace(/^\+/, ''), from: 'ja430', text: body, sms: false, queue: true, min_delay: 1, max_delay: 3, name_campaign: 'صدقة — تنبيه الفريق' }) }); return r.ok; } catch (e) { return false; }
}
async function usersOf(env, role) { return ((await env.CAMPAIGNS.get('admin_users', 'json')) || []).filter((u) => u.role === role && u.phone); }
async function toStore(env, c, msg, tag) {
  if (!env.WA) return;
  const us = await usersOf(env, 'store');
  // من رقم الجمعية الرسمي (قالب yq_campaign_update)، وعند تعذّره رسالة نصية
  const lines = msg.split('\n').filter((l) => l && !/^https?:/.test(l) && !/:$/.test(l));
  const link = 'https://sadaqa.yanbuquran.app/admin#c-' + c.id;
  await Promise.all(us.slice(0, 5).map(async (u) => {
    const to = ksaPhone(u.phone); if (!to) return;
    if (!(await metaThrottled(env, to)) && await waOfficial(env, to, lines[0], lines.slice(1).join(' — '), link, ['sq_team', lines[0], lines.slice(1).join(' — '), link]).catch(() => false)) return;
    if (await evoTo(env, to, lines.join('\n') + '\n\n' + link)) return;
    await smsTo(env, to, 'جمعية تحفيظ ينبع: ' + lines[0] + ' — ' + c.name + ' ' + link).catch(() => {});
  }));
  const prev = await env.WA.get('tg_out');
  await env.WA.put('tg_out', prev ? prev + '\n\n— — —\n\n' + msg : msg);
}
async function afterVerify(env, c) {
  if (c.test) return;
  const who = c.name + (c.suffix ? ' ' + c.suffix : '');
  const gen = 'https://sadaqa.yanbuquran.app/admin#c-' + c.id;
  await groupSend(env, ['✅ *اعتُمد الطلب*', '━━━━━━━━━━', '*العزيز:* ' + who, '*المشروع:* ' + (PROJECT_NAMES[c.project] || c.project), '*اعتمده:* ' + (c.verifiedBy || ''), '━━━━━━━━━━', 'الخطوة التالية: فتح المشروع في المتجر ووضع رابطه (فريق روابط المتجر).'].join('\n'), 'اعتُمد — ' + c.name).catch(() => {});
  await toStore(env, c, ['طلب معتمد بانتظار رابط المتجر — صدقة لعزيز عليك', 'العزيز: ' + who, 'المشروع: ' + (PROJECT_NAMES[c.project] || c.project) + (c.qty ? ' — ' + c.qty + ' ' + (UNITS[c.project] || '') + ' — ' + c.goal + ' ريال' : ''), '', 'صمّم الصور، وضع رابط المتجر وأطلقه من بطاقة الطلب:', gen].join('\n'), 'store-' + c.id);
}

// توحيد الاسم: يُنقل «رحمه/رحمها الله (تعالى)» و«(متوفي/متوفاة)» من الاسم إلى خانة الدعاء
function normName(name, suffix) {
  let n = String(name || ''), s = suffix || '';
  if (/رحمها\s*الله/.test(n) || /متوفا[ةه]/.test(n)) s = 'رحمها الله';
  else if (/رحمه\s*الله/.test(n) || /متوف[يى]/.test(n)) s = s || 'رحمه الله';
  n = n.replace(/[(\[]?\s*(متوف[يى]|متوفا[ةه])\s*[)\]]?/g, ' ').replace(/رحمه?ا?\s*الله(\s*تعال[ىي])?/g, ' ').replace(/(شفاه?ا?|حفظه?ا?)\s*الله/g, ' ').replace(/بارك\s*الله\s*في(ه|ها)/g, ' ').replace(/^\s*(الأستاذة?|الاستاذة?)\s*[:：]?\s*/, '').replace(/\s+/g, ' ').trim();
  return { name: n, suffix: s };
}

// تأكيد جوال مقدّم الطلب برمز من واتساب الجمعية (وعند تعذّره رسالة نصية)، والتحقق الخفي هنا لأن الرمز يكلّف إرسالًا
// تنبيه عبدالمجيد مرة كل ٦ ساعات إن أوقف Meta رسائل الرقم الرسمي
async function ctx_alert(env) {
  if (await env.CAMPAIGNS.get('wa_blocked_alert')) return;
  await env.CAMPAIGNS.put('wa_blocked_alert', '1', { expirationTtl: 6 * 3600 });
  await sendAlert(env, 'تنبيه: Meta أوقف رسائل واتساب الجمعية الرسمي بسبب مستحقات غير مسددة. رموز التأكيد والدخول تُرسل الآن برسائل نصية. سدّد من مركز الفوترة:\nhttps://business.facebook.com/billing_hub/', 'wa-billing').catch(() => {});
}
// أرقام التجارب (قرار عبدالمجيد ١ ديسمبر): طلباتها تجريبية تلقائيًا بلا تنبيهات، وحد الرموز لها أوسع
const TEST_PHONES = ['0503344830'];
async function requestOtp(req, env, ip) {
  const b = await readBody(req);
  if (!b) return json({ error: 'بيانات غير صالحة.' }, 400);
  const phone = digits(b.phone);
  if (!/^05\d{8}$/.test(phone)) return json({ error: 'اكتب رقم الجوال بصيغة 05xxxxxxxx.' }, 400);
  if (env.TS_SECRET) {
    if (b.ts) {
      try {
        const v = await (await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret: env.TS_SECRET, response: String(b.ts), remoteip: ip }) })).json();
        if (v && v.success === false) return json({ error: 'تعذّر التحقق، حدّث الصفحة وأعد المحاولة.' }, 400);
      } catch (e) {}
    } else if (await limited(env, 'nots:' + ip, 3)) return json({ error: 'تجاوزت عدد المحاولات المسموح به مؤقتًا.' }, 429);
  }
  const tp = TEST_PHONES.includes(phone);
  if (await limited(env, 'rotpi:' + ip, tp ? 40 : 8) || await limited(env, 'rotpp:' + phone, tp ? 30 : 5)) return json({ error: 'محاولات كثيرة، حاول بعد ساعة أو تواصل مع الجمعية.' }, 429);
  const prev = await env.CAMPAIGNS.get('rotp:' + phone, 'json');
  if (prev && Date.now() - prev.at < 55e3) return json({ error: 'انتظر دقيقة قبل طلب رمز جديد.' }, 429);
  const otp = String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000));
  await env.CAMPAIGNS.put('rotp:' + phone, JSON.stringify({ otp, tries: 0, at: Date.now() }), { expirationTtl: 600 });
  const to = ksaPhone(phone);
  let via = 'whatsapp', ok = false;
  const blocked = await waBlocked(env);
  if (blocked) ctx_alert(env);
  if (!b.sms && !blocked) ok = await waOfficial(env, to, 'رمز تأكيد طلب «صدقة لعزيز عليك»', 'رمزك: ' + otp + ' — صالح ١٠ دقائق، لا تشاركه مع أحد.', OFFICIAL_SITE + '/talab', ['sq_login', otp]).catch(() => false);
  if (!ok) { via = 'sms'; ok = await smsTo(env, to, 'رمز تأكيد طلب صدقة لعزيز عليك: ' + otp + ' (صالح 10 دقائق)').catch(() => false); }
  if (!ok) return json({ error: 'تعذّر إرسال الرمز الآن. حاول بعد قليل أو تواصل مع الجمعية.' }, 502);
  return json({ ok: true, via });
}
async function checkOtp(env, phone, code) {
  const rec = await env.CAMPAIGNS.get('rotp:' + phone, 'json');
  if (!rec) return 'انتهت صلاحية الرمز، اطلب رمزًا جديدًا.';
  if (String(code || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indecodeOf(d)).replace(/\D/g, '') !== rec.otp) {
    rec.tries++;
    if (rec.tries >= 5) { await env.CAMPAIGNS.delete('rotp:' + phone); return 'الرمز غير صحيح، واستُنفدت المحاولات. اطلب رمزًا جديدًا.'; }
    await env.CAMPAIGNS.put('rotp:' + phone, JSON.stringify(rec), { expirationTtl: 600 });
    return 'الرمز غير صحيح.';
  }
  await env.CAMPAIGNS.delete('rotp:' + phone);
  return '';
}

async function createRequest(req, env, ip, ctx) {
  const b = await readBody(req);
  if (!b) return json({ error: 'بيانات الطلب غير صالحة.' }, 400);
  if (b.website) return json({ id: newId() });
  const c = {
    ...normName(clean(b.name, 60), SUFFIXES.includes(b.suffix) || b.suffix === '' ? b.suffix : SUFFIXES[0]), project: b.project,
    requester: clean(b.requester, 60), relation: clean(b.relation, 30), phone: digits(b.phone), remind: b.remind === true, commit: b.commit === true,
  };
  c.kind = KIND_OF(c.suffix);
  c.src = clean(b.src, 30).replace(/[^\w\u0600-\u06FF-]/g, '') || 'مباشر';
  if (c.name.split(' ').length < 2) return json({ error: 'اكتب الاسم ثلاثيًا.' }, 400);
  if (!PROJECTS.includes(c.project)) return json({ error: 'اختر المشروع.' }, 400);
  if (PACKAGES[c.project]) {
    const pk = PACKAGES[c.project].find(([q, a]) => q === Number(b.qty) && a === Number(b.goal));
    if (!pk) return json({ error: 'اختر الصدقة الجارية المناسبة لكم.' }, 400);
    c.qty = pk[0]; c.goal = pk[1];
  }
  if (c.requester.length < 3) return json({ error: 'اكتب اسمك.' }, 400);
  if (!/^05\d{8}$/.test(c.phone)) return json({ error: 'اكتب رقم الجوال بصيغة 05xxxxxxxx.' }, 400);
  if (!c.commit) return json({ error: 'الموافقة على مدة المشروع وآلية التخصيص ونشره عبر قنواتكم شرط لتقديم الطلب.' }, 400);
  if (await limited(env, 'req:' + ip, TEST_PHONES.includes(c.phone) ? 40 : 5)) return json({ error: 'تجاوزت عدد الطلبات المسموح به مؤقتًا.' }, 429);
  if (b.otp === undefined) return json({ error: 'حُدّثت صفحة الطلب: أعد تحميل الصفحة ثم أرسل الطلب مرة أخرى، وسيصلك رمز تأكيد على جوالك.' }, 400);
  const oe = await checkOtp(env, c.phone, b.otp);
  if (oe) return json({ error: oe, otp: true }, 400);
  c.phoneVerified = new Date().toISOString();
  let id = newId();
  while (await env.CAMPAIGNS.get('c:' + id)) id = newId();
  const now = new Date().toISOString();
  Object.assign(c, { id, key: newKey(), okKey: newKey(), test: TEST_PHONES.includes(c.phone) || /تجربة|تجربه|تحربة|^\s*test/i.test(c.name + ' | ' + c.requester), status: 'pending', link: '', total: 0, donors: 0, year: 1, reminded: '', created: now, updated: now });
  logIt(c, c.requester, 'قُدّم الطلب من الموقع (الجوال مؤكد برمز)');
  await env.CAMPAIGNS.put('c:' + id, JSON.stringify(c));
  ctx.waitUntil(notify(env, c).catch(() => {}));
  ctx.waitUntil(groupNotify(env, c).catch(() => {}));
  if (!c.test) ctx.waitUntil(smsRequester(env, c).catch(() => {}));
  return json({ id, track: '/t/' + id + '/' + c.key });
}

async function publicCampaign(env, id, ctx) {
  if (!validId(id)) return json({ error: 'غير موجودة' }, 404);
  const c = await env.CAMPAIGNS.get('c:' + id, 'json');
  if (!c || !['active', 'closed'].includes(c.status)) return json({ error: 'غير موجودة' }, 404);
  const { name, suffix, project, status, link, donors } = c;
  const total = liveTotal(c, await storeLive(link, ctx));
  return json({ id, name, suffix, project, status, link, total, donors, goal: c.goal || 0, qty: c.qty || 0, year: c.year || 1 });
}

// صفحة الأسرة: رابط خاص /ahl/<id>/<key>
async function family(req, env, id, key, action, ctx) {
  if (!validId(id) || !validKey(key)) return json({ error: 'الرابط غير صحيح.' }, 404);
  const c = await env.CAMPAIGNS.get('c:' + id, 'json');
  if (!c || c.key !== key || c.status === 'rejected') return json({ error: 'الرابط غير صحيح.' }, 404);
  if (action === 'remind') {
    if (req.method !== 'POST') return json({ error: 'غير مسموح' }, 405);
    const b = await readBody(req);
    c.remind = !!(b && b.remind === true); c.updated = new Date().toISOString();
    await env.CAMPAIGNS.put('c:' + id, JSON.stringify(c));
    return json({ ok: true, remind: c.remind });
  }
  if (action) return json({ error: 'غير موجود' }, 404);
  const st = await storeLive(c.link, ctx);
  const days = DAYS(c.project), ends = c.started ? addDays(c.started, days) : '';
  return json({
    id, name: c.name, suffix: c.suffix || '', project: c.project, qty: c.qty || 0, goal: c.goal || 0, requester: c.requester,
    status: c.status, link: c.link || '', total: liveTotal(c, st), donors: c.donors || 0, live: !!(st && st.ok),
    today: c.dayD === new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10) ? Math.max(0, liveTotal(c, st) - (c.dayT || 0)) : null, lastIncAt: c.lastIncAt || '',
    created: c.created, started: c.started || '', days, ends, remind: !!c.remind, photo: c.photo || '', result: c.result || '', officialAt: c.officialAt || '', closedAt: c.closedAt || '', year: c.year || 1,
  });
}

// صفحة تتبّع الطلب لمقدّمه: /t/<id>/<key> (المحطات ووقت كل منها، بلا بيانات شخصية)
async function track(env, id, key, ctx) {
  if (!validId(id) || !validKey(key)) return json({ error: 'الرابط غير صحيح.' }, 404);
  const c = await env.CAMPAIGNS.get('c:' + id, 'json');
  if (!c || c.key !== key) return json({ error: 'الرابط غير صحيح.' }, 404);
  let live = 0; if (c.link && (c.status === 'active' || c.status === 'closed')) { const st = await storeLive(c.link, ctx); live = st && st.ok ? Math.round(st.collected) : null; }
  const f = flowOf(c, live), sum = liveTotal(c, live ? { ok: true, collected: live } : null);
  return json({ verified: !!c.phoneVerified, name: c.name, suffix: c.suffix || '', project: PROJECT_NAMES[c.project] || c.project, status: c.status, st: f.st, cur: f.cur, goal: c.goal || 0, sum: c.status === 'pending' ? 0 : sum, link: c.status === 'active' ? c.link || '' : '', ahl: c.status === 'active' || c.status === 'closed' ? '/ahl/' + c.id + '/' + c.key : '', ends: c.started ? addDays(c.started, DAYS(c.project)) : '', result: c.status === 'closed' ? c.result || '' : '' });
}

// تأكيد الجوال للطلبات القديمة: يصل رابط التتبّع إلى جوال صاحب الطلب، فضغطه «أؤكد» يثبت أن الجوال بيده
async function confirmPhone(env, id, key) {
  if (!validId(id) || !validKey(key)) return json({ error: 'الرابط غير صحيح.' }, 404);
  const c = await env.CAMPAIGNS.get('c:' + id, 'json');
  if (!c || c.key !== key) return json({ error: 'الرابط غير صحيح.' }, 404);
  if (!c.phoneVerified) { c.phoneVerified = new Date().toISOString(); logIt(c, c.requester, 'أكّد الجوال من رابط التتبّع'); await env.CAMPAIGNS.put('c:' + id, JSON.stringify(c)); }
  return json({ ok: true });
}

// اعتماد الطلب من رابط القروب: /ok/<id>/<okKey>
async function okRequest(req, env, id, k, ctx) {
  if (!validId(id) || !validKey(k)) return json({ error: 'الرابط غير صحيح.' }, 404);
  const c = await env.CAMPAIGNS.get('c:' + id, 'json');
  if (!c || !c.okKey || c.okKey !== k) return json({ error: 'الرابط غير صحيح.' }, 404);
  const view = () => json({ id, name: c.name, suffix: c.suffix || '', project: PROJECT_NAMES[c.project] || c.project, qty: c.qty || 0, goal: c.goal || 0, requester: c.requester, phone: c.phone, created: c.created, status: c.status, verifiedAt: c.verifiedAt || '', verifiedBy: c.verifiedBy || '', link: c.link || '' });
  if (req.method === 'GET') return view();
  if (req.method !== 'POST') return json({ error: 'غير مسموح' }, 405);
  const b = await readBody(req);
  const by = clean(b && b.by, 40);
  if (by.length < 2) return json({ error: 'اكتب اسمك.' }, 400);
  if (b.reject === true) {
    if (c.status !== 'pending') return json({ error: 'لا يمكن رفض طلب بعد إطلاقه.' }, 400);
    c.status = 'rejected'; logIt(c, by, 'رُفض الطلب من القروب'); c.updated = new Date().toISOString();
    await env.CAMPAIGNS.put('c:' + id, JSON.stringify(c)); return view();
  }
  if (c.verifiedAt) return view();
  c.verifiedAt = new Date().toISOString(); c.verifiedBy = by; c.updated = c.verifiedAt;
  logIt(c, by, 'اعتُمد الطلب (لجنة التنمية)');
  await env.CAMPAIGNS.put('c:' + id, JSON.stringify(c));
  ctx.waitUntil(afterVerify(env, c).catch(() => {}));
  return view();
}

// المستخدمون: الرمز العام ADMIN_CODE للمشرف، ورموز فردية في admin_users
async function whoIs(req, env) {
  const code = req.headers.get('x-admin-code') || '';
  if (!code) return null;
  if (env.ADMIN_CODE && code === env.ADMIN_CODE) return { id: 'root', name: 'المشرف العام', role: 'admin' };
  const us = (await env.CAMPAIGNS.get('admin_users', 'json')) || [];
  let u = null;
  if (/^[a-z0-9]{32}$/.test(code)) { const s = await env.CAMPAIGNS.get('sess:' + code, 'json'); if (s && s.uid === 'root') return { id: 'root', name: 'المشرف العام', role: 'admin' }; if (s) u = us.find((x) => x.id === s.uid); }
  else u = us.find((x) => x.code && x.code === code);
  return u ? { id: u.id, name: u.name, role: u.role } : null;
}

// الدخول بالجوال: رمز من ٤ أرقام عبر واتساب الجمعية الرسمي (أو رسالة نصية)، وجلسة ٣٠ يومًا
async function login(req, env, step, ip) {
  if (req.method !== 'POST') return json({ error: 'غير مسموح' }, 405);
  const b = await readBody(req) || {};
  const phone = digits(b.phone);
  if (!/^05\d{8}$/.test(phone)) return json({ error: 'اكتب الجوال بصيغة 05xxxxxxxx.' }, 400);
  const us = (await env.CAMPAIGNS.get('admin_users', 'json')) || [];
  const u = us.find((x) => x.phone === phone);
  if (step === 'start') {
    if (await limited(env, 'otp:' + ip, 8) || await limited(env, 'otpp:' + phone, 8)) return json({ error: 'محاولات كثيرة، حاول بعد ساعة.' }, 429);
    if (!u) return json({ error: 'هذا الجوال غير مسجّل في اللوحة. اطلب من المشرف إضافتك.' }, 404);
    const otp = String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000));
    await env.CAMPAIGNS.put('otp:' + phone, JSON.stringify({ otp, tries: 0 }), { expirationTtl: 300 });
    const to = ksaPhone(phone);
    let via = 'whatsapp';
    const ok = !(await waBlocked(env)) && await waOfficial(env, to, 'رمز الدخول إلى لوحة «صدقة لعزيز عليك»', 'رمزك: ' + otp + ' — صالح ٥ دقائق، لا تشاركه مع أحد.', OFFICIAL_SITE + '/admin', ['sq_login', otp]).catch(() => false);
    if (!ok) { via = 'sms'; await smsTo(env, to, 'رمز دخول لوحة صدقة لعزيز عليك: ' + otp + ' (صالح 5 دقائق)').catch(() => {}); }
    return json({ ok: true, via, name: u.name });
  }
  if (step === 'verify') {
    const rec = await env.CAMPAIGNS.get('otp:' + phone, 'json');
    if (!rec || !u) return json({ error: 'انتهت صلاحية الرمز، اطلب رمزًا جديدًا.' }, 400);
    if (String(b.code || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)) !== rec.otp) {
      rec.tries++; if (rec.tries >= 5) await env.CAMPAIGNS.delete('otp:' + phone); else await env.CAMPAIGNS.put('otp:' + phone, JSON.stringify(rec), { expirationTtl: 300 });
      return json({ error: 'الرمز غير صحيح.' }, 400);
    }
    await env.CAMPAIGNS.delete('otp:' + phone);
    const a = 'abcdefghijklmnopqrstuvwxyz0123456789', tok = [...crypto.getRandomValues(new Uint8Array(32))].map((x) => a[x % 36]).join('');
    await env.CAMPAIGNS.put('sess:' + tok, JSON.stringify({ uid: u.id, at: new Date().toISOString() }), { expirationTtl: 60 * 86400 });
    return json({ ok: true, token: tok, name: u.name });
  }
  return json({ error: 'غير موجود' }, 404);
}
const CAN = { admin: ['*'], committee: ['edit', 'verify', 'status', 'result', 'official', 'family', 'remind', 'renew', 'test', 'public', 'total', 'photo', 'link'], store: ['link', 'launch', 'family'] };
const can = (u, a) => true; // قرار عبدالمجيد 29 نوفمبر: الصلاحيات واحدة للجميع (إدارة المستخدمين للمشرف وحده)

async function admin(req, env, action, ip, ctx) {
  const me = await whoIs(req, env);
  if (!me) {
    if (await limited(env, 'adm:' + ip, 10)) return json({ error: 'محاولات كثيرة، حاول لاحقًا.' }, 429);
    return json({ error: 'رمز الدخول غير صحيح.' }, 401);
  }
  // الاستقرار: الصحة والأعطال للجميع، والنسخ الاحتياطية للمشرف
  if (action === 'ops' && req.method === 'GET') return json({ health: await env.CAMPAIGNS.get('health', 'json'), errs: (await env.CAMPAIGNS.get('errs', 'json')) || [], early: await env.CAMPAIGNS.get('early', 'json') });
  if (action === 'early_now' && req.method === 'POST') return json(await early(env));
  if (action === 'early_log' && req.method === 'GET') return json({ log: (await env.CAMPAIGNS.get('early:log', 'json')) || [] });
  // جلسة ٦٠ يومًا لمن دخل برمز المشرف، حتى لا يُطلب الرمز كل مرة
  if (action === 'mksess') { const a = 'abcdefghijklmnopqrstuvwxyz0123456789', tok = [...crypto.getRandomValues(new Uint8Array(32))].map((x) => a[x % 36]).join(''); await env.CAMPAIGNS.put('sess:' + tok, JSON.stringify({ uid: me.id, at: new Date().toISOString() }), { expirationTtl: 60 * 86400 }); return json({ token: tok }); }
  if (action === 'invite') { const b = await readBody(req) || {}; await env.CAMPAIGNS.put('invite_q', JSON.stringify([String(b.id || '')])); await sendInvites(env); return json({ ok: true }); }
  if (action === 'tpls') return json(req.method === 'POST' ? { have: await ensureTemplates(env) } : ((await env.CAMPAIGNS.get('tpls', 'json')) || {}));
  if (action === 'tasmim_ticket') { const t = newKey() + newKey(); await env.CAMPAIGNS.put('tkt:' + t, JSON.stringify({ by: me.name }), { expirationTtl: 120 }); return json({ t }); }
  if (action === 'health_now') return json({ health: await health(env, false) });
  if (action === 'retry' || action === 'err_del') {
    const b = await readBody(req) || {}; let l = (await env.CAMPAIGNS.get('errs', 'json')) || [];
    const e = l.find((x) => x.id === b.id); if (!e) return json({ error: 'غير موجود' }, 404);
    if (action === 'retry') {
      const ok = e.kind === 'group' ? await groupSend(env, e.text, (e.label || '').replace(/^القروب: /, '').replace(/ — [^—]*$/, '') + ' (إعادة)') : e.kind === 'sms' ? await smsTo(env, e.to, e.body, true) : false;
      l = (await env.CAMPAIGNS.get('errs', 'json')) || [];
      if (!ok) return json({ error: 'تعذّر الإرسال مرة أخرى.' }, 502);
    }
    await env.CAMPAIGNS.put('errs', JSON.stringify(l.filter((x) => x.id !== b.id)));
    return json({ ok: true });
  }
  if (['backups', 'backup_now', 'backup_get', 'restore'].includes(action)) {
    if (me.role !== 'admin') return json({ error: 'للمشرف العام فقط.' }, 403);
    if (action === 'backup_now') return json(await backup(env));
    if (action === 'backups') { const l = await env.CAMPAIGNS.list({ prefix: 'bak:' }); return json({ list: l.keys.map((k) => ({ d: k.name.slice(4), n: k.metadata && k.metadata.n })).sort((a, b) => (a.d < b.d ? 1 : -1)) }); }
    const b = await readBody(req) || {}; const bk = await env.CAMPAIGNS.get('bak:' + String(b.d || ''), 'json');
    if (!bk) return json({ error: 'النسخة غير موجودة.' }, 404);
    if (action === 'backup_get') return json(bk);
    await backup(env); // نسخة من الوضع الحالي قبل الاستعادة
    for (const c of bk.items || []) if (c && validId(c.id)) await env.CAMPAIGNS.put('c:' + c.id, JSON.stringify(c));
    if (Array.isArray(bk.users) && bk.users.length) await env.CAMPAIGNS.put('admin_users', JSON.stringify(bk.users));
    return json({ ok: true, n: (bk.items || []).length });
  }
  if (action === 'users' || action === 'user_save' || action === 'user_del') {
    if (me.role !== 'admin') return json({ error: 'للمشرف العام فقط.' }, 403);
    let us = (await env.CAMPAIGNS.get('admin_users', 'json')) || [];
    if (action !== 'users') {
      const b = await readBody(req) || {};
      if (action === 'user_del') us = us.filter((u) => u.id !== b.id);
      else {
        const name = clean(b.name, 40), role = ROLES[b.role] ? b.role : '', phone = digits(b.phone);
        if (name.length < 2 || !role) return json({ error: 'اكتب الاسم واختر الدور.' }, 400);
        if (phone && !/^05\d{8}$/.test(phone)) return json({ error: 'الجوال بصيغة 05xxxxxxxx.' }, 400);
        const ex = us.find((u) => u.id === b.id);
        if (ex) Object.assign(ex, { name, role, phone });
        else { let cd; do { cd = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000)); } while (us.some((u) => u.code === cd) || cd === env.ADMIN_CODE); us.push({ id: newId(), name, role, phone, code: cd, created: new Date().toISOString() }); }
      }
      await env.CAMPAIGNS.put('admin_users', JSON.stringify(us));
    }
    return json({ users: us, roles: ROLES });
  }
  if (action === 'list' && req.method === 'GET') {
    const items = [];
    let cursor;
    do {
      const l = await env.CAMPAIGNS.list({ prefix: 'c:', cursor });
      const vals = await Promise.all(l.keys.map((k) => env.CAMPAIGNS.get(k.name, 'json')));
      for (const v of vals) { if (v && (!v.key || !v.okKey)) { v.key = v.key || newKey(); v.okKey = v.okKey || newKey(); await env.CAMPAIGNS.put('c:' + v.id, JSON.stringify(v)); } }
      await Promise.all(vals.map(async (v) => { if (v && v.link && (v.status === 'active' || v.status === 'closed')) { const st = await storeLive(v.link); if (st && st.ok) v.live = Math.round(st.collected); } }));
      items.push(...vals.filter(Boolean));
      cursor = l.list_complete ? null : l.cursor;
    } while (cursor);
    items.sort((a, b) => (a.created < b.created ? 1 : -1));
    for (const c of items) c.flow = flowOf(c, c.live !== undefined ? c.live : (c.status === 'active' && c.link ? null : 0));
    // اقتراح ربط بمشاريع المتجر التي رصدها نظام الحلقات (KV yq-halaqat → list)
    let hq = [];
    if (env.HQ) { try { hq = (await env.HQ.get('list', 'json')) || []; } catch (e) {} }
    const used = new Set(items.map((c) => (String(c.link || '').match(/\/p\/(\d+)/) || [])[1]).filter(Boolean));
    for (const c of items) {
      if (c.link || c.status === 'rejected' || c.status === 'closed') continue;
      const k = nameKey(c.name); if (!k) continue;
      const s = hq.filter((h) => !used.has(String(h.id)) && nameKey(h.name).startsWith(k)).slice(0, 3).map((h) => ({ id: String(h.id), name: h.name }));
      if (s.length) c.suggest = s;
    }
    return json({ items, me, roles: ROLES });
  }
  if (req.method !== 'POST') return json({ error: 'غير مسموح' }, 405);
  const b = await readBody(req);
  if (!b || !validId(b.id)) return json({ error: 'بيانات غير صالحة.' }, 400);
  const key = 'c:' + b.id, c = await env.CAMPAIGNS.get(key, 'json');
  if (!c) return json({ error: 'الطلب غير موجود.' }, 404);
  if (action === 'delete') { if (me.role !== 'admin') return json({ error: 'حذف الطلب للمشرف العام فقط، ويمكنك رفضه بدلًا من حذفه.' }, 403); logIt(c, me.name, 'حُذف الطلب'); await env.CAMPAIGNS.put('del:' + c.id, JSON.stringify(c), { expirationTtl: 90 * 86400 }); await env.CAMPAIGNS.delete(key); return json({ ok: true }); }
  if (action === 'verify') {
    if (!can(me, 'verify')) return json({ error: 'ليست من صلاحياتك.' }, 403);
    if (!c.verifiedAt) { c.verifiedAt = new Date().toISOString(); c.verifiedBy = me.name; logIt(c, me.name, 'اعتُمد الطلب من اللوحة'); c.updated = c.verifiedAt; await env.CAMPAIGNS.put(key, JSON.stringify(c)); ctx.waitUntil(afterVerify(env, c).catch(() => {})); }
    return json({ ok: true });
  }
  if (action === 'note') {
    const a = clean(b.a, 120); if (!a) return json({ error: 'فارغ' }, 400);
    if (b.family) c.familySentAt = new Date().toISOString();
    logIt(c, me.name, a); c.updated = new Date().toISOString(); await env.CAMPAIGNS.put(key, JSON.stringify(c)); return json({ ok: true });
  }
  if (action === 'update') {
    const deny = (a) => json({ error: 'ليست من صلاحياتك: ' + a }, 403);
    if (b.link !== undefined && clean(b.link, 300) !== (c.link || '') && !can(me, 'link')) return deny('رابط المتجر');
    if (b.status !== undefined && b.status !== c.status) {
      const launch = b.status === 'active' && c.status === 'pending';
      if (!(can(me, 'status') || (launch && can(me, 'launch')))) return deny('تغيير الحالة');
    }
    for (const [f, a] of [['result', 'result'], ['official', 'official'], ['total', 'total'], ['photo', 'photo'], ['test', 'test'], ['showPublic', 'public'], ['donors', 'total'], ['remind', 'remind'], ['started', 'status']]) {
      if (b[f] !== undefined && String(b[f]) !== String(c[f] ?? (f === 'official' ? !!c.officialAt : '')) && !can(me, a)) delete b[f];
    }
    const before = { status: c.status, link: c.link || '', result: c.result || '', officialAt: c.officialAt || '' };
    if (b.status !== undefined) {
      if (!STATUSES.includes(b.status)) return json({ error: 'حالة غير صالحة.' }, 400);
      if (b.status === 'active' && c.status !== 'active') {
        const lk = b.link !== undefined ? clean(b.link, 300) : (c.link || '');
        if (!STORE_RE.test(lk)) return json({ error: 'لا يُطلق المشروع قبل وضع رابطه في المتجر (store.yq.org.sa/p/…).' }, 400);
      }
      if (b.status === 'closed' && c.status !== 'closed' && !clean(b.result !== undefined ? b.result : (c.result || ''), 300)) return json({ error: 'اكتب «ماذا نُفّذ بالمبلغ؟» أولًا، ثم أغلق المشروع.' }, 400);
      if (b.status === 'active' && c.status !== 'active' && !c.approvedNotified) { c.approvedNotified = new Date().toISOString(); c._notifyApproved = true; }
      c.status = b.status;
      if (b.status === 'active' && !c.started) c.started = new Date().toISOString();
      if (b.status === 'closed' && !c.closedAt) c.closedAt = new Date().toISOString();
      // حفظ الحصيلة لحظة الإغلاق حتى لا تعتمد الشهادة والتقرير على بقاء صفحة المتجر
      if (b.status === 'closed' && c.link) { try { const st = await storeLive(c.link); if (st && st.ok) { c.total = Math.max(c.total || 0, Math.round(st.collected)); c.totalSavedAt = new Date().toISOString(); if (st.donors) c.donors = Math.max(c.donors || 0, st.donors); } } catch (e) {} }
    }
    if (b.started !== undefined) { const d = new Date(String(b.started)); c.started = isNaN(d) ? '' : d.toISOString(); }
    if (b.photo !== undefined) { let ok = ''; try { const u = new URL(clean(b.photo, 400)); if (u.protocol === 'https:') ok = u.href; } catch (e) {} c.photo = ok; }
    if (b.result !== undefined) c.result = clean(b.result, 300);
    if (b.official !== undefined) c.officialAt = b.official ? (c.officialAt || new Date().toISOString()) : '';
    if (b.link !== undefined) {
      const link = clean(b.link, 300);
      if (link) {
        let h = ''; try { const u = new URL(link); if (u.protocol === 'https:') h = u.hostname; } catch (e) {}
        if (!(h === 'yq.org.sa' || h.endsWith('.yq.org.sa'))) return json({ error: 'رابط التبرع يجب أن يكون على نطاق الجمعية yq.org.sa.' }, 400);
      }
      c.link = link;
    }
    // تعديل بيانات الطلب (لجنة التنمية والمشرف)
    if (b.edit && typeof b.edit === 'object') {
      if (!can(me, 'edit')) return deny('تعديل بيانات الطلب');
      const e = b.edit, ch = [];
      const set = (k, v, label) => { if (v !== undefined && v !== c[k]) { c[k] = v; ch.push(label); } };
      if (e.name !== undefined) { const v = clean(e.name, 60); if (v.split(' ').length < 2) return json({ error: 'اكتب اسم العزيز ثلاثيًا.' }, 400); set('name', v, 'اسم العزيز'); }
      if (e.suffix !== undefined) { set('suffix', SUFFIXES.includes(e.suffix) ? e.suffix : '', 'نوع الصدقة والدعاء'); c.kind = KIND_OF(c.suffix); }
      if (e.requester !== undefined) { const v = clean(e.requester, 60); if (v.length < 3) return json({ error: 'اكتب اسم مقدّم الطلب.' }, 400); set('requester', v, 'مقدّم الطلب'); }
      if (e.phone !== undefined) { const v = digits(e.phone); if (!/^05\d{8}$/.test(v)) return json({ error: 'الجوال بصيغة 05xxxxxxxx.' }, 400); set('phone', v, 'الجوال'); }
      if (e.project !== undefined || e.qty !== undefined) {
        const pj = e.project !== undefined ? e.project : c.project;
        if (!PROJECTS.includes(pj)) return json({ error: 'مشروع غير صالح.' }, 400);
        if (PACKAGES[pj]) { const pk = PACKAGES[pj].find(([q]) => q === Number(e.qty)); if (!pk) return json({ error: 'اختر الكمية.' }, 400); set('qty', pk[0], 'الكمية'); set('goal', pk[1], 'المستهدف'); }
        set('project', pj, 'المشروع');
      }
      if (e.started !== undefined && e.started) { const d = new Date(String(e.started)); if (isNaN(d)) return json({ error: 'تاريخ البداية غير صالح.' }, 400); set('started', d.toISOString(), 'بداية المدة'); c.endNotified = ''; }
      if (ch.length) logIt(c, me.name, 'عُدّل: ' + ch.join('، '));
    }
    if (b.total !== undefined) c.total = Math.max(0, Math.min(1e9, parseInt(b.total, 10) || 0));
    if (b.donors !== undefined) c.donors = Math.max(0, Math.min(1e7, parseInt(b.donors, 10) || 0));
    if (b.remind !== undefined) c.remind = b.remind === true;
    if (b.test !== undefined) c.test = b.test === true;
    if (b.showPublic !== undefined) c.showPublic = b.showPublic === true;
    const ST_AR = { pending: 'بانتظار الاعتماد', active: 'أُطلق المشروع', closed: 'أُغلق المشروع', rejected: 'رُفض الطلب' };
    if (c.status !== before.status) logIt(c, me.name, ST_AR[c.status] || c.status);
    if ((c.link || '') !== before.link) { logIt(c, me.name, c.link ? 'وُضع رابط المتجر' : 'حُذف رابط المتجر'); if (c.link && !before.link) c.linkAt = new Date().toISOString(); }
    // مشروع أُطلق بلا رابط: تبدأ مدته من وضع الرابط
    if (c.status === 'active' && before.status === 'active' && !before.link && c.link && !b.edit?.started) { c.started = new Date().toISOString(); c.endNotified = ''; logIt(c, me.name, 'بدأت المدة من يوم وضع الرابط'); }
    if ((c.result || '') !== before.result && c.result) logIt(c, me.name, 'وُثّق ما نُفّذ بالمبلغ');
    if ((c.officialAt || '') !== before.officialAt) logIt(c, me.name, c.officialAt ? 'نُشر رسميًا في قنوات الجمعية' : 'أُلغي تسجيل النشر الرسمي');
    c.updated = new Date().toISOString();
    const notifyApproved = c._notifyApproved; delete c._notifyApproved;
    // رابط الأسرة يُرسل تلقائيًا متى صار المشروع جاريًا برابط ولم يُرسل بعد (عند الإطلاق أو عند وضع الرابط لاحقًا)
    const famNow = c.status === 'active' && !!c.link && !c.familySentAt && !c.test && (before.status !== 'active' || !before.link);
    // شكر آلي عند الإغلاق: الحصيلة والنتيجة ورابط صفحة الأسرة (فيها البيان والشهادة)
    let thank = false;
    if (c.status === 'closed' && before.status !== 'closed' && !c.thankedAt && !c.test && c.phone) { c.thankedAt = new Date().toISOString(); thank = true; logIt(c, 'النظام', 'أُرسل شكر الإغلاق لمقدّم الطلب'); }
    await env.CAMPAIGNS.put(key, JSON.stringify(c));
    if (thank) { const tot = liveTotal(c, await storeLive(c.link)); ctx.waitUntil(requesterMsg(env, c, 'اكتمل المشروع بحمد الله، وبلغت الحصيلة ' + tot + ' ريال' + (c.result ? '، والنتيجة: ' + c.result : '') + '. جزاكم الله خيرًا، وتجدون البيان والشهادة في صفحتكم.', OFFICIAL_SITE + '/ahl/' + c.id + '/' + c.key, ['sq_closed', c.name + (c.suffix ? ' ' + c.suffix : ''), String(tot), OFFICIAL_SITE + '/ahl/' + c.id + '/' + c.key]).catch(() => {})); }
    if ((notifyApproved || famNow) && !c.familySentAt && !c.test) {
      if (await approvedRequester(env, c).catch(() => false)) { c.familySentAt = new Date().toISOString(); logIt(c, 'النظام', 'أُرسلت صفحة الأسرة ورابط التبرع لمقدّم الطلب تلقائيًا (رقم الجمعية)'); await env.CAMPAIGNS.put(key, JSON.stringify(c)); }
    }
    if (notifyApproved) {
      if (!c.test) ctx.waitUntil(groupSend(env, ['🚀 *أُطلق المشروع*', '━━━━━━━━━━', '*العزيز:* ' + c.name + (c.suffix ? ' ' + c.suffix : ''), '*المشروع:* ' + (PROJECT_NAMES[c.project] || c.project) + (c.goal ? ' — ' + c.goal + ' ريال' : ''), '*أطلقه:* ' + me.name, '━━━━━━━━━━', 'رابط التبرع (ينشره مقدّم الطلب، والنشر الرسمي عند ٨٠٪):', c.link].join('\n'), 'أُطلق — ' + c.name).catch(() => {}));
    }
    return json({ ok: true });
  }
  // رسائل مقدّم الطلب من اللوحة: من رقم الجمعية الرسمي فقط (وعند تعذّره رسالة نصية)
  if (action === 'send_req') {
    if (c.test) return json({ error: 'طلب تجربة: لا يُرسل له.' }, 400);
    const who = c.name + (c.suffix ? ' ' + c.suffix : ''), ahl = OFFICIAL_SITE + '/ahl/' + c.id + '/' + c.key;
    const sum = liveTotal(c, await storeLive(c.link)), goal = c.goal || 0, pct = goal ? Math.round(sum / goal * 100) : 0;
    const left = c.started ? Math.max(0, Math.ceil((new Date(c.started).getTime() + DAYS(c.project) * 864e5 - Date.now()) / 864e5)) : 0;
    let ok = false, note = '';
    if (b.k === 'fam') { if (!c.link) return json({ error: 'لا رابط متجر بعد.' }, 400); ok = await approvedRequester(env, c).catch(() => false); note = 'أُرسلت صفحة الأسرة ورابط التبرع لمقدّم الطلب (رقم الجمعية)'; if (ok) c.familySentAt = new Date().toISOString(); }
    else if (b.k === 'mid') { ok = await requesterMsg(env, c, 'مضى نصف مدة المشروع، وبلغ المجموع ' + sum + ' ريال من ' + goal + ' (' + pct + '٪). نشر الرابط عبر قنواتكم يقرّبه من هدفه، وعند ٨٠٪ تنشره الجمعية رسميًا.', c.link); note = 'أُرسل تذكير منتصف المدة (رقم الجمعية)'; }
    else if (b.k === 'near') { ok = await requesterMsg(env, c, 'بقيت ' + left + ' أيام على ختام المشروع، وبلغ المجموع ' + sum + ' ريال' + (goal ? ' من ' + goal : '') + '. شاركوا الرابط مرة أخيرة مع الأهل والمحبين.', c.link); note = 'أُرسل تذكير الأيام الأخيرة (رقم الجمعية)'; }
    else if (b.k === 'verify') { ok = await requesterMsg(env, c, 'لتأكيد طلب الصدقة الجارية عن ' + who + ' وأن هذا الجوال جوالكم، افتحوا الرابط واضغطوا «أؤكد أن هذا طلبي».', OFFICIAL_SITE + '/t/' + c.id + '/' + c.key); note = 'أُرسل رابط تأكيد الجوال (رقم الجمعية)'; }
    else if (b.k === 'anniv') { ok = await requesterMsg(env, c, 'يقترب مرور عام على الصدقة الجارية عن ' + who + '، وبلغت حصيلتها ' + sum + ' ريال، تقبّل الله منكم. إن رغبتم في تجديدها لعام جديد فتواصلوا معنا.', ahl); note = 'أُرسل تذكير الذكرى السنوية (رقم الجمعية)'; if (ok) c.reminded = new Date().toISOString(); }
    else return json({ error: 'نوع غير معروف.' }, 400);
    if (!ok) return json({ error: 'تعذّر الإرسال من رقم الجمعية والرسائل النصية؛ راجع قسم الأعطال.' }, 502);
    logIt(c, me.name, note); c.updated = new Date().toISOString();
    await env.CAMPAIGNS.put(key, JSON.stringify(c));
    return json({ ok: true });
  }
  // الذكرى السنوية: تسجيل التذكير، أو تجديد الحملة لعام جديد
  if (action === 'reminded' || action === 'renew') {
    if (!can(me, 'renew')) return json({ error: 'ليست من صلاحياتك.' }, 403);
    c.reminded = new Date().toISOString();
    logIt(c, me.name, action === 'renew' ? 'جُدّد المشروع لعام جديد' : 'أُرسل تذكير الذكرى السنوية');
    if (action === 'renew') { c.year = (c.year || 1) + 1; c.status = 'active'; c.started = new Date().toISOString(); c.closedAt = ''; c.result = ''; c.endNotified = ''; c.officialNotified = ''; c.officialAt = ''; c.midNotified = ''; c.nearNotified = ''; c.thankedAt = ''; }
    c.updated = c.reminded;
    await env.CAMPAIGNS.put(key, JSON.stringify(c));
    return json({ ok: true });
  }
  return json({ error: 'غير موجود' }, 404);
}

const MODEL_LINE = { halaqa: 'حلقةٌ قرآنية باسمه في جمعية تحفيظ القرآن بينبع، يُتلى فيها كتاب الله ويُحفظ، ويبقى أجرها له بإذن الله.', mushaf: 'مصاحف تُوقف باسمه في جمعية تحفيظ القرآن بينبع، يُتلى فيها كتاب الله، ويبقى أجرها له بإذن الله.', waqf: 'أسهمٌ باسمه في «وقف الأم» بجمعية تحفيظ القرآن بينبع، يُنفق ريعها على حلقات القرآن، ويبقى أجرها له بإذن الله.' };
const MODEL_DUA = { dead: 'بالرحمة', sick: 'بالشفاء والعافية', alive: 'بالحفظ والبركة', newborn: 'بالبركة والصلاح' };
function modelMessage(c) {
  const k = KIND_OF(c.suffix), f = /ها الله|فيها$/.test(c.suffix || ''), g = (t) => f ? t.replace(/باسمه/g, 'باسمها').replace(/ له /g, ' لها ') : t;
  return ['صدقةٌ جارية عن ' + c.name + (c.suffix ? ' ' + c.suffix : ''), g(MODEL_LINE[c.project] || MODEL_LINE.halaqa),
    k === 'dead' ? 'قال ﷺ: «إذا مات الإنسان انقطع عمله إلا من ثلاث: صدقةٍ جارية، أو علمٍ يُنتفع به، أو ولدٍ صالحٍ يدعو له» رواه مسلم.' : 'قال ﷺ: «خيركم من تعلّم القرآن وعلّمه» رواه البخاري.',
    g('شارك ولو بالقليل، وادعُ له ' + MODEL_DUA[k] + '.'), 'رابط المساهمة:', c.link || OFFICIAL_SITE, '', 'ولمن أراد صدقةً جارية باسم عزيزٍ عليه، يقدّم طلبه من هنا:', 'https://sadaqa.yanbuquran.app/talab?src=model'].join('\n');
}
async function sendAlert(env, msg, tag) {
  if (!env.WA) return;
  const prev = await env.WA.get('tg_out');
  await env.WA.put('tg_out', prev ? prev + '\n\n— — —\n\n' + msg : msg);
  // أُوقفت رسائل «واتسابي» للأرقام الثلاثة (29 نوفمبر): القروب وتيليجرام يكفيان
}

// كل ساعة: تنبيه مرة واحدة لكل حملة انتهت مدتها ولم تُغلق
async function endSweep(env) {
  const now = Date.now();
  let cursor;
  do {
    const l = await env.CAMPAIGNS.list({ prefix: 'c:', cursor });
    for (const k of l.keys) {
      const c = await env.CAMPAIGNS.get(k.name, 'json');
      if (!c || c.test) continue;
      if (c.status === 'pending') continue; // تعثّر الاعتماد والرابط والإطلاق في flowSweep
      if (c.status !== 'active' || !c.started) continue;
      const endsAt = new Date(c.started).getTime() + DAYS(c.project) * 864e5;
      const who = c.name + (c.suffix ? ' ' + c.suffix : '');
      // بلوغ ٨٠٪ من المستهدف: المشروع جاهز للنشر في قنوات الجمعية الرسمية (مرة واحدة)
      if (now < endsAt) {
        // تذكيرا مقدّم الطلب الآليّان من رقم الجمعية الرسمي: منتصف المدة (إن كان المجموع دون ٥٠٪)، وقبل النهاية بثلاثة أيام
        if (c.link && c.phone && c.goal && (!c.midNotified || !c.nearNotified)) {
          const sNow = liveTotal(c, await storeLive(c.link)), pNow = Math.round(sNow / c.goal * 100), daysLeft = Math.ceil((endsAt - now) / 864e5);
          const half = now > new Date(c.started).getTime() + (endsAt - new Date(c.started).getTime()) / 2;
          let note = '';
          if (!c.nearNotified && daysLeft <= 3 && pNow < 100) { note = 'بقيت ' + daysLeft + ' أيام على ختام المشروع، وبلغ المجموع ' + sNow + ' ريال من ' + c.goal + ' (' + pNow + '٪). شاركوا الرابط مرة أخيرة مع الأهل والمحبين.'; c.nearNotified = new Date().toISOString(); c.midNotified = c.midNotified || c.nearNotified; }
          else if (!c.midNotified && half && pNow < 50) { note = 'مضى نصف مدة المشروع، وبلغ المجموع ' + sNow + ' ريال من ' + c.goal + ' (' + pNow + '٪). نشر الرابط عبر قنواتكم يقرّبه من هدفه، وعند ٨٠٪ تنشره الجمعية رسميًا.'; c.midNotified = new Date().toISOString(); }
          else if (!c.midNotified && half) c.midNotified = 'skip';
          if (note && !c.test) { await requesterMsg(env, c, note, c.link); logIt(c, 'النظام', c.nearNotified && note.startsWith('بقيت') ? 'أُرسل تذكير الأيام الأخيرة لمقدّم الطلب' : 'أُرسل تذكير منتصف المدة لمقدّم الطلب'); }
          if (note || c.midNotified === 'skip') await env.CAMPAIGNS.put(k.name, JSON.stringify(c));
        }
        if (c.officialNotified || c.officialAt || !c.goal) continue;
        const s80 = liveTotal(c, await storeLive(c.link));
        if (s80 < c.goal * 0.8) continue;
        const pct = Math.round(s80 / c.goal * 100), left = Math.ceil((endsAt - now) / 864e5);
        const lines = [
          'المشروع: ' + (PROJECT_NAMES[c.project] || c.project),
          'العزيز: ' + who,
          'المجموع: ' + s80 + ' من ' + c.goal + ' ريال (' + pct + '٪)',
          'الأيام المتبقية: ' + left,
        ];
        const full = s80 >= c.goal;
        if (full) { await sendAlert(env, ['اكتمل مستهدف مشروع — صدقة لعزيز عليك', ...lines, '', 'وثّق التنفيذ وأغلق المشروع:', 'https://sadaqa.yanbuquran.app/admin#c-' + c.id].join('\n'), 'full-' + c.id); await groupSend(env, ['✅ *اكتمل مستهدف المشروع*', '━━━━━━━━━━', '*المبادرة:* صدقة لعزيز عليك', ...lines.map((x) => '*' + x.replace(': ', ':* ')), '━━━━━━━━━━', 'لا حاجة للنشر الرسمي. وثّق التنفيذ وأغلق المشروع:', 'https://sadaqa.yanbuquran.app/admin#c-' + c.id].join('\n'), 'اكتمل — ' + c.name); }
        else await sendAlert(env, ['مشروع جاهز للنشر الرسمي — صدقة لعزيز عليك', ...lines, '', 'رابط التبرع للنشر:', c.link, '', 'بعد النشر سجّله في اللوحة:', 'https://sadaqa.yanbuquran.app/admin#c-' + c.id].join('\n'), 'off-' + c.id);
        if (!full) await groupSend(env, ['🟢 *مشروع جاهز للنشر الرسمي*', '━━━━━━━━━━', '*المبادرة:* صدقة لعزيز عليك', ...lines.map((x) => '*' + x.replace(': ', ':* ')), '━━━━━━━━━━', 'بعد النشر سجّله في اللوحة:', 'https://sadaqa.yanbuquran.app/admin#c-' + c.id].join('\n'), 'جاهز للنشر الرسمي — ' + c.name); if (!full) await groupSend(env, modelMessage(c), 'نص النشر الرسمي — ' + c.name);
        c.officialNotified = new Date().toISOString();
        if (full && !c.fullAt) { c.fullAt = c.officialNotified; logIt(c, 'النظام', 'اكتمل المستهدف'); }
        await env.CAMPAIGNS.put(k.name, JSON.stringify(c));
        continue;
      }
      if (c.endNotified) continue;
      const sum = liveTotal(c, await storeLive(c.link));
      const msg = [
        'انتهت مدة مشروع — صدقة لعزيز عليك',
        'العزيز: ' + who,
        'المشروع: ' + (PROJECT_NAMES[c.project] || c.project) + (c.qty ? ' — ' + c.qty + ' ' + (UNITS[c.project] || '') : ''),
        'المبلغ المجموع: ' + sum + ' ريال' + (c.goal ? ' من ' + c.goal : ''),
        'مقدّم الطلب: ' + c.requester + ' — ' + c.phone,
        '',
        'لتخصيص المبلغ وإغلاق المشروع:',
        'https://sadaqa.yanbuquran.app/admin#c-' + c.id,
      ].join('\n');
      await sendAlert(env, msg, 'end-' + c.id);
      await groupSend(env, ['⏳ *انتهت مدة مشروع*', '━━━━━━━━━━', ...msg.split('\n').slice(1, 5).map((x) => '*' + x.replace(': ', ':* ')), '━━━━━━━━━━', 'لتخصيص المبلغ وإغلاق المشروع:', 'https://sadaqa.yanbuquran.app/admin#c-' + c.id].join('\n'), 'انتهت المدة — ' + c.name);
      c.endNotified = new Date().toISOString();
      await env.CAMPAIGNS.put(k.name, JSON.stringify(c));
    }
    cursor = l.list_complete ? null : l.cursor;
  } while (cursor);
}

// متابعة حركة الطلب كل ساعة: تنبيه عند تجاوز مهلة المحطة، وتنبيه ثانٍ عند ضعفها، ثم يكفي. لا تنبيهات بين ١١ م و٧ ص.
async function flowSweep(env) {
  const now = Date.now(), kh = (new Date(now).getUTCHours() + 3) % 24, quiet = kh >= 23 || kh < 7;
  let cursor;
  do {
    const l = await env.CAMPAIGNS.list({ prefix: 'c:', cursor });
    for (const k of l.keys) {
      const c = await env.CAMPAIGNS.get(k.name, 'json');
      if (!c || c.test || c.status === 'rejected') continue;
      // المغلق قديمًا: تُحفظ حصيلته من المتجر مرة واحدة
      if (c.status === 'closed') { if (c.link && !c.totalSavedAt) { const st = await storeLive(c.link); if (st && st.ok) { c.total = Math.max(c.total || 0, Math.round(st.collected)); c.totalSavedAt = new Date(now).toISOString(); await env.CAMPAIGNS.put(k.name, JSON.stringify(c)); } } continue; }
      let dirty = false, live = 0;
      // جارٍ برابط ولم يصل الأسرة رابطها: محاولة تلقائية كل ٦ ساعات خارج أوقات الهدوء
      if (c.status === 'active' && c.link && !c.familySentAt && !quiet && (!c.famTryAt || now - new Date(c.famTryAt).getTime() > 6 * 36e5)) {
        c.famTryAt = new Date(now).toISOString(); dirty = true;
        if (await approvedRequester(env, c).catch(() => false)) { c.familySentAt = new Date(now).toISOString(); logIt(c, 'النظام', 'أُرسلت صفحة الأسرة ورابط التبرع تلقائيًا (رقم الجمعية)'); }
      }
      if (c.status === 'active' && c.link) { const st = await storeLive(c.link); live = st && st.ok ? Math.round(st.collected) : null; }
      const who = c.name + (c.suffix ? ' ' + c.suffix : ''), adm = OFFICIAL_SITE + '/admin#c-' + c.id;
      // بلوغ المستهدف: يُسجَّل وقته، وإن كان تنبيه ٨٠٪ قد سبق يُرسل تنبيه الاكتمال للقروب
      if (c.status === 'active' && c.goal && !c.fullAt && liveTotal(c, live === null ? null : { ok: true, collected: live }) >= c.goal) {
        c.fullAt = new Date().toISOString(); logIt(c, 'النظام', 'اكتمل المستهدف'); dirty = true;
        await groupSend(env, ['✅ *اكتمل مستهدف المشروع*', '━━━━━━━━━━', '*العزيز:* ' + who, '*المشروع:* ' + (PROJECT_NAMES[c.project] || c.project), '*المجموع:* ' + liveTotal(c, { ok: true, collected: live || 0 }) + ' من ' + c.goal + ' ريال', '━━━━━━━━━━', 'وثّق التنفيذ وأغلق المشروع:', adm].join('\n'), 'اكتمل — ' + c.name).catch(() => {});
      }
      // لقطة أول اليوم (لحساب «زاد اليوم» في صفحة الأسرة) وآخر زيادة
      if (c.status === 'active' && live !== null) {
        const tot = liveTotal(c, { ok: true, collected: live }), day = new Date(now + 3 * 36e5).toISOString().slice(0, 10);
        if (c.dayD !== day) { c.dayD = day; c.dayT = tot; dirty = true; }
        if (tot > (c.lastT || 0)) { c.lastT = tot; c.lastIncAt = new Date(now).toISOString(); dirty = true; }
      }
      const f = flowOf(c, live, now), w = f.wait;
      if (!quiet && w && w.since) {
        const T = SLA[w.k], fl = c.fl || {}, sent = fl[w.k] || [];
        const first = !sent.length && w.h > T, second = sent.length === 1 && w.h > 2 * T && now - ms(sent[0]) >= T * 36e5;
        if (first || second) {
          const ag = hTxt(w.h), again = second ? ' (تذكير ثانٍ)' : '';
          if (w.k === 'ok') await groupSend(env, ['⏰ *طلب ينتظر الاعتماد منذ ' + ag + '*' + again, '━━━━━━━━━━', '*العزيز:* ' + who, '*المشروع:* ' + (PROJECT_NAMES[c.project] || c.project), '*مقدّم الطلب:* ' + c.requester + ' — ' + c.phone, '━━━━━━━━━━', '✅ للاعتماد:', OFFICIAL_SITE + '/ok/' + c.id + '/' + c.okKey].join('\n'), 'تعثّر اعتماد — ' + c.name);
          else if (w.k === 'link') await toStore(env, c, ['طلب معتمد ينتظر رابط المتجر منذ ' + ag + again, 'العزيز: ' + who, 'المشروع: ' + (PROJECT_NAMES[c.project] || c.project), '', 'ضع الرابط وأطلقه من اللوحة:', adm].join('\n'), 'stuck-link-' + c.id);
          else if (w.k === 'go') await groupSend(env, ['🚀 *وُضع رابط المتجر ولم يُطلق المشروع منذ ' + ag + '*' + again, '━━━━━━━━━━', '*العزيز:* ' + who, '*المشروع:* ' + (PROJECT_NAMES[c.project] || c.project), '━━━━━━━━━━', 'أطلقه من اللوحة:', adm].join('\n'), 'تعثّر إطلاق — ' + c.name);
          else if (w.k === 'nodon') await requesterMsg(env, c, 'مضت ' + hTxt(w.h) + ' على إطلاق المشروع ولم يصله تبرع بعد. البداية من قنواتكم: شاركوا رابط التبرع مع الأهل والمحبين، وعند بلوغه ٨٠٪ تنشره الجمعية رسميًا.', c.link);
          else if (w.k === 'close') await sendAlert(env, ['اكتمل مستهدف مشروع منذ ' + ag + ' ولم يُغلق' + again + ' — صدقة لعزيز عليك', 'العزيز: ' + who, 'المشروع: ' + (PROJECT_NAMES[c.project] || c.project), '', 'وثّق التنفيذ وأغلق المشروع:', adm].join('\n'), 'stuck-close-' + c.id);
          fl[w.k] = [...sent, new Date().toISOString()]; c.fl = fl; dirty = true;
          logIt(c, 'النظام', 'تنبيه تعثّر' + (second ? ' ثانٍ' : '') + ': ' + STUCK_AR[w.k] + ' منذ ' + ag);
        }
      }
      if (dirty) await env.CAMPAIGNS.put(k.name, JSON.stringify(c));
    }
    cursor = l.list_complete ? null : l.cursor;
  } while (cursor);
}

// نسخة احتياطية يومية (bak:YYYY-MM-DD، ٣١ يومًا)
async function backup(env) {
  const items = []; let cursor;
  do { const l = await env.CAMPAIGNS.list({ prefix: 'c:', cursor }); items.push(...(await Promise.all(l.keys.map((k) => env.CAMPAIGNS.get(k.name, 'json')))).filter(Boolean)); cursor = l.list_complete ? null : l.cursor; } while (cursor);
  const users = (await env.CAMPAIGNS.get('admin_users', 'json')) || [];
  const d = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
  await env.CAMPAIGNS.put('bak:' + d, JSON.stringify({ at: new Date().toISOString(), items, users }), { expirationTtl: 31 * 86400, metadata: { n: items.length, at: new Date().toISOString() } });
  return { d, n: items.length };
}
// فحص صحة يومي: المتجر، واتساب الجمعية، الرسائل النصية، خادم الواتساب، الأعطال
async function health(env, notify) {
  const R = [];
  const add = (name, ok, note) => R.push({ name, ok, note: note || '' });
  try {
    let link = ''; const l = await env.CAMPAIGNS.list({ prefix: 'c:' });
    for (const k of l.keys) { const c = await env.CAMPAIGNS.get(k.name, 'json'); if (c && c.link && c.status === 'active') { link = c.link; break; } }
    if (!link) add('قراءة المبالغ من المتجر', true, 'لا مشروع جارٍ للفحص');
    else { await caches.default.delete(new Request('https://cache.alfaqeed/store/' + (link.match(/\/p\/(\d+)/) || [])[1])); const st = await storeLive(link); add('قراءة المبالغ من المتجر', !!(st && st.ok), st && st.ok ? 'تعمل' : 'تعذّرت قراءة صفحة المشروع، قد يكون تصميم المتجر تغيّر'); }
  } catch (e) { add('قراءة المبالغ من المتجر', false, 'خطأ'); }
  try {
    if (!env.WA_TOKEN || !env.WA_PHONE_ID) add('واتساب الجمعية الرسمي', false, 'الأسرار غير موجودة');
    else { const r = await fetch('https://graph.facebook.com/v23.0/' + env.WA_PHONE_ID + '?fields=verified_name,quality_rating', { headers: { authorization: 'Bearer ' + env.WA_TOKEN } }); const d = await r.json().catch(() => ({})); add('واتساب الجمعية الرسمي', r.ok, r.ok ? (d.verified_name || '') + (d.quality_rating ? ' · الجودة ' + d.quality_rating : '') : 'الرمز منتهٍ أو مرفوض (' + r.status + ')'); }
  } catch (e) { add('واتساب الجمعية الرسمي', false, 'شبكة'); }
  add('الرسائل النصية OurSMS', !!env.OURSMS_TOKEN, env.OURSMS_TOKEN ? 'الرمز موجود' : 'الرمز غير موجود');
  try {
    if (env.RDB) {
      const row = await env.RDB.prepare("SELECT COUNT(*) n, MIN(c.created) m FROM queue q JOIN campaigns c ON c.id = q.campaign_id WHERE q.status = 'pending'").first();
      const m = row && row.m ? (row.m < 1e12 ? row.m * 1000 : row.m) : 0, age = m ? (Date.now() - m) / 6e4 : 0;
      add('خادم الواتساب (القروب)', !(row && row.n && age > 30), row && row.n ? ar0(row.n) + ' رسالة معلّقة منذ ' + Math.round(age) + ' دقيقة' + (age > 30 ? ' — الجهاز مغلق أو غير متصل؟' : '') : 'لا رسائل معلّقة');
    }
  } catch (e) { add('خادم الواتساب (القروب)', false, 'تعذّر الفحص'); }
  const errs = ((await env.CAMPAIGNS.get('errs', 'json')) || []).filter((e) => Date.now() - new Date(e.t).getTime() < 864e5);
  add('أعطال الإرسال آخر ٢٤ ساعة', errs.length === 0, errs.length ? errs.length + ' عطل — أعدها من اللوحة' : 'لا أعطال');
  const out = { at: new Date().toISOString(), items: R };
  await env.CAMPAIGNS.put('health', JSON.stringify(out));
  const bad = R.filter((x) => !x.ok);
  if (notify && bad.length && env.WA) { const prev = await env.WA.get('tg_out'); await env.WA.put('tg_out', (prev ? prev + '\n\n— — —\n\n' : '') + ['⚠️ فحص صحة «صدقة لعزيز عليك»', ...bad.map((x) => '✗ ' + x.name + ': ' + x.note), '', 'https://sadaqa.yanbuquran.app/admin'].join('\n')); }
  return out;
}
const ar0 = (n) => String(n);
// ===== كاشف الفشل المسبق: يرصد ما يوشك أن يتعطل قبل أن يتعطل (كل ساعة)، وينبّه مرة كل ٦ ساعات لكل تحذير
const SITES = [
  ['صدقة لعزيز عليك', 'https://sadaqa.yanbuquran.app/'], ['صفحة الطلب', 'https://sadaqa.yanbuquran.app/talab'],
  ['اللقاء الأسبوعي', 'https://liqaa.yanbuquran.app/'], ['حصاد', 'https://hasad.yanbuquran.app/'], ['المراجعة الداخلية', 'https://muraja.yanbuquran.app/'],
  ['شركاء النجاح', 'https://shuraka.yanbuquran.app/'], ['منصة التدريب', 'https://tadreeb.yanbuquran.app/'], ['حلقة الفاتحة', 'https://fatiha.yanbuquran.app/'],
  ['مطبوعات الفاتحة', 'https://print.yanbuquran.app/'], ['المشجرات', 'https://s.yanbuquran.app/a'],
];
const PAGES = ['index.html', 'talab.html', 'admin.html', 'ahl.html', 't.html', 'app.js'];
async function early(env) {
  const W = []; const warn = (k, name, note, team) => W.push({ k, name, note, team: !!team }); const okL = [];
  const ok = (name, note) => okL.push({ name, note });
  // ١) رصيد الرسائل النصية
  try {
    if (env.OURSMS_TOKEN) { const r = await fetch('https://api.oursms.com/billing/credits', { headers: { authorization: 'Bearer ' + env.OURSMS_TOKEN } }); const d = await r.json().catch(() => ({})); const n = Number(d.credits);
      if (!r.ok || isNaN(n)) warn('sms', 'رصيد الرسائل النصية', 'تعذّر قراءة الرصيد (' + r.status + ')'); else if (n < 50) warn('sms', 'رصيد الرسائل النصية', 'باقي ' + n + ' رسالة فقط؛ اشحن الرصيد قبل أن تتوقف رموز الدخول والبديل النصي'); else ok('رصيد الرسائل النصية', n + ' رسالة'); }
  } catch (e) { warn('sms', 'رصيد الرسائل النصية', 'تعذّر الاتصال بـOurSMS'); }
  // ٢) رفض Meta لرسائل الموقع (الدفع أو ارتفاع نسبة الرفض)
  try {
    if (env.RDB) { const rows = (await env.RDB.prepare("SELECT status, err FROM rasmi_msgs WHERE dir='out' AND template LIKE 'sq_%' AND ts > ? AND status IN ('failed','delivered','read','sent')").bind(Date.now() - 864e5).all()).results || [];
      const eco = rows.filter((x) => x.status === 'failed' && /ecosystem/i.test(x.err || '')).length;
      const f = rows.filter((x) => x.status === 'failed' && !/ecosystem/i.test(x.err || '')), pay = f.some((x) => /payment|billing/i.test(x.err || ''));
      if (pay) warn('meta_pay', 'فوترة Meta', 'رفضت Meta رسائل بسبب الدفع؛ سدّد من مركز الفوترة في Meta قبل أن تتوقف رسائل الأسر');
      else if (f.length >= 2 && f.length / rows.length > 0.1) warn('meta_fail', 'رفض رسائل الأسر', f.length + ' من ' + rows.length + ' رسالة رُفضت خلال ٢٤ ساعة: ' + String((f[0] || {}).err || '').slice(0, 80));
      else ok('رسائل الأسر عند Meta', (rows.length ? f.length + ' مرفوضة من ' + rows.length : 'لا رسائل في ٢٤ ساعة') + (eco ? '، و' + eco + ' حجبتها Meta لمستلم بعينه وتُرسل له من خادم الواتساب' : '')); }
  } catch (e) {}
  // ٣) جودة رقم الجمعية
  try {
    if (env.WA_TOKEN && env.WA_PHONE_ID) { const d = await (await fetch('https://graph.facebook.com/v23.0/' + env.WA_PHONE_ID + '?fields=quality_rating,messaging_limit_tier', { headers: { authorization: 'Bearer ' + env.WA_TOKEN } })).json().catch(() => ({}));
      if (d.quality_rating && d.quality_rating !== 'GREEN') warn('quality', 'جودة رقم الجمعية', 'تقييم الرقم عند Meta: ' + d.quality_rating + '؛ خفّفوا الإرسال حتى لا تُخفَّض الحدود'); else if (d.quality_rating) ok('جودة رقم الجمعية', 'GREEN'); }
  } catch (e) {}
  // ٤) روابط المتجر وقراءة المبالغ
  try {
    const act = []; let cursor;
    do { const l = await env.CAMPAIGNS.list({ prefix: 'c:', cursor }); for (const k of l.keys) { const c = await env.CAMPAIGNS.get(k.name, 'json'); if (c && !c.test && c.status === 'active' && c.link) act.push(c); } cursor = l.list_complete ? null : l.cursor; } while (cursor);
    const bad = [];
    for (const c of act) { const id = (c.link.match(/\/p\/(\d+)/) || [])[1]; if (id) await caches.default.delete(new Request('https://cache.alfaqeed/store/' + id)); const st = await storeLive(c.link); if (!st || !st.ok || !st.target) bad.push(c.name); }
    if (act.length && bad.length === act.length) warn('store_parse', 'قراءة المبالغ من المتجر', 'تعذّرت قراءة كل الروابط (' + act.length + ')؛ ربما تغيّر شكل صفحة المتجر', true);
    else if (bad.length) warn('store_link', 'روابط المتجر', 'لا تُقرأ صفحة: ' + bad.join('، ') + '؛ تأكدوا أن المنتج ما زال منشورًا', true);
    else ok('روابط المتجر', act.length + ' رابطًا تعمل');
  } catch (e) {}
  // ٥) خادم الواتساب (القروب)
  try {
    if (env.RDB) { const row = await env.RDB.prepare("SELECT COUNT(*) n, MIN(c.created) m FROM queue q JOIN campaigns c ON c.id = q.campaign_id WHERE q.status = 'pending'").first(); const m = row && row.m ? (row.m < 1e12 ? row.m * 1000 : row.m) : 0, age = m ? (Date.now() - m) / 6e4 : 0;
      if (row && row.n && age > 30) warn('evo', 'خادم الواتساب (القروب)', row.n + ' رسالة معلّقة منذ ' + Math.round(age) + ' دقيقة؛ الجهاز مغلق أو غير متصل'); else ok('خادم الواتساب (القروب)', 'لا رسائل معلّقة'); }
  } catch (e) {}
  // ٦) تحديث الصفحات من المستودع
  try {
    const stale = [];
    for (const f of PAGES) { const m = await env.CAMPAIGNS.getWithMetadata('pg:' + f, 'stream'); const before = m.metadata && m.metadata.h; await pullFile(env, f); const a = await env.CAMPAIGNS.getWithMetadata('pg:' + f, 'stream'); if (!a.metadata || !a.metadata.h) stale.push(f); void before; }
    if (stale.length) warn('pages', 'تحديث الصفحات', 'تعذّر سحب: ' + stale.join('، ') + ' من GitHub'); else ok('تحديث الصفحات', 'محدّثة من المستودع');
  } catch (e) { warn('pages', 'تحديث الصفحات', 'تعذّر الاتصال بـGitHub'); }
  // ٧) النسخة الاحتياطية
  try {
    const d0 = new Date(Date.now() + 3 * 36e5), k = (d) => 'bak:' + d.toISOString().slice(0, 10);
    const has = (await env.CAMPAIGNS.get(k(d0))) || (await env.CAMPAIGNS.get(k(new Date(d0 - 864e5))));
    if (!has) warn('backup', 'النسخ الاحتياطي', 'لا نسخة اليوم ولا أمس؛ احفظ نسخة من «الاستقرار»'); else ok('النسخ الاحتياطي', 'آخر نسخة حديثة');
  } catch (e) {}
  // ٨) القوالب
  try {
    const tp = (await env.CAMPAIGNS.get('tpls', 'json')) || {}; const bad = Object.entries(tp.have || {}).filter(([n, v]) => !/^APPROVED/.test(v) && !/^PENDING/.test(v));
    if (bad.length) warn('tpl', 'قوالب واتساب', bad.map(([n, v]) => n + ': ' + v).join('، ')); else ok('قوالب واتساب', 'كلها معتمدة أو قيد المراجعة');
  } catch (e) {}
  // ٩) مواقع الجمعية من الخارج: تفتح كما يفتحها الزائر، وتُنبّه إن تعطلت أو بطؤت
  const sites = [];
  await Promise.all(SITES.map(async ([name, url]) => {
    const t0 = Date.now(); let code = 0;
    try { const r = await fetch(url, { redirect: 'manual', cf: { cacheTtl: 0 }, signal: AbortSignal.timeout(12000) }); code = r.status; } catch (e) { code = 0; }
    const ms2 = Date.now() - t0, up = code >= 200 && code < 400;
    sites.push({ name, url, code, ms: ms2, up, slow: up && ms2 > 6000 });
  }));
  sites.sort((a, b) => SITES.findIndex((x) => x[0] === a.name) - SITES.findIndex((x) => x[0] === b.name));
  const down = sites.filter((x) => !x.up), slow = sites.filter((x) => x.slow);
  if (down.length) warn('down', 'مواقع لا تفتح', down.map((x) => x.name + ' (' + (x.code || 'لا استجابة') + ')').join('، '));
  if (slow.length) warn('slow', 'مواقع بطيئة', slow.map((x) => x.name + ' ' + (x.ms / 1000).toFixed(1) + ' ث').join('، '));
  if (!down.length && !slow.length) ok('مواقع الجمعية', sites.length + ' مواقع تفتح بسرعة');
  // ١٠) الإصلاح الذاتي: يعاد ما فشل إرساله تلقائيًا متى زال السبب (٣ محاولات كحد أقصى لكل رسالة)
  let healed = 0;
  try {
    const blocked = W.some((w) => w.k === 'meta_pay' || w.k === 'evo');
    let l = (await env.CAMPAIGNS.get('errs', 'json')) || [];
    for (const e of l.slice()) {
      if (blocked || (e.tries || 0) >= 3 || Date.now() - ms(e.t) < 10 * 6e4 || (e.kind !== 'group' && e.kind !== 'sms')) continue;
      l = ((await env.CAMPAIGNS.get('errs', 'json')) || []).filter((x) => x.id !== e.id); await env.CAMPAIGNS.put('errs', JSON.stringify(l));
      const good = e.kind === 'group' ? await groupSend(env, e.text, (e.label || '').replace(/^القروب: /, '').replace(/ — [^—]*$/, '') + ' (إعادة تلقائية)').catch(() => false) : await smsTo(env, e.to, e.body, true).catch(() => false);
      if (good) { healed++; continue; }
      l = ((await env.CAMPAIGNS.get('errs', 'json')) || []).filter((x) => !(x.kind === e.kind && (x.text || x.body) === (e.text || e.body) && x.id !== e.id));
      l.unshift(Object.assign({}, e, { tries: (e.tries || 0) + 1, t: new Date().toISOString() })); await env.CAMPAIGNS.put('errs', JSON.stringify(l.slice(0, 60)));
    }
  } catch (e) {}
  if (healed) ok('الإصلاح الذاتي', 'أُعيد إرسال ' + healed + ' رسالة فشلت سابقًا');
  const out = { at: new Date().toISOString(), warns: W, oks: okL, sites, healed };
  await env.CAMPAIGNS.put('early', JSON.stringify(out));
  // التنبيه: الجديد فقط، ومرة كل ٦ ساعات لكل تحذير
  const fresh = [];
  for (const w of W) { const key = 'early:sent:' + w.k; if (await env.CAMPAIGNS.get(key)) continue; await env.CAMPAIGNS.put(key, '1', { expirationTtl: 6 * 3600 }); fresh.push(w); }
  if (fresh.length) { const lg = ((await env.CAMPAIGNS.get('early:log', 'json')) || []).filter((x) => Date.now() - ms(x.at) < 30 * 864e5); for (const w of fresh) lg.unshift({ at: out.at, k: w.k, name: w.name, note: w.note.slice(0, 160) }); await env.CAMPAIGNS.put('early:log', JSON.stringify(lg.slice(0, 300))); }
  if (fresh.length) {
    const txt = ['🟡 تحذير مبكر — «صدقة لعزيز عليك»', ...fresh.map((w) => '• ' + w.name + ': ' + w.note), '', 'التفاصيل في اللوحة ← الاستقرار:', OFFICIAL_SITE + '/admin'].join('\n');
    if (env.WA) { const prev = await env.WA.get('tg_out'); await env.WA.put('tg_out', (prev ? prev + '\n\n— — —\n\n' : '') + txt); }
    // الأعطال والتحذيرات لعبدالمجيد وحده (تيليجرام)، ولا تُرسل إلى القروب
  }
  return out;
}
// المواعيد اليومية: ١٠ ص للقروب (ما ينتظر الاعتماد)، ١٢ ظ لفريق روابط المتجر (ما ينتظر الرابط) من رقم الجمعية
async function dailyQueue(env, h) {
  const all = []; let cursor;
  do { const l = await env.CAMPAIGNS.list({ prefix: 'c:', cursor }); all.push(...(await Promise.all(l.keys.map((k) => env.CAMPAIGNS.get(k.name, 'json')))).filter((c) => c && !c.test)); cursor = l.list_complete ? null : l.cursor; } while (cursor);
  const who = (c) => c.name + (c.suffix ? ' ' + c.suffix : '');
  if (h === 7) {
    const w = all.filter((c) => c.status === 'pending' && !c.verifiedAt);
    // ملخص حركة الطلبات صباحًا: الجديد في ٢٤ ساعة، والمتعثّر في كل محطة، والمكتمل الذي ينتظر الإغلاق
    const fresh = all.filter((c) => Date.now() - ms(c.created) < 864e5).length;
    const fl = [];
    for (const c of all) { if (c.status === 'closed' || c.status === 'rejected') continue; let live = 0; if (c.status === 'active' && c.link) { const st = await storeLive(c.link); live = st && st.ok ? Math.round(st.collected) : null; } const f = flowOf(c, live); if (f.stuck) fl.push([c, f.stuck, live]); }
    const toCloseL = fl.filter(([, s]) => s.k === 'close'), toClose = toCloseL.length, stuck = fl.filter(([, s]) => s.k !== 'close');
    if (fresh || fl.length || w.length) await groupSend(env, ['🗓️ *حركة الطلبات — صباح اليوم*', '━━━━━━━━━━',
      '*طلبات جديدة (آخر ٢٤ ساعة):* ' + fresh, '*متعثّرة:* ' + stuck.length, ...stuck.map(([c, s]) => '• ' + who(c) + ' — ' + s.l + ' منذ ' + hTxt(s.h)), '*اكتملت وتنتظر الإغلاق:* ' + toClose,
      ...toCloseL.map(([c, s, live]) => '• ' + who(c) + (live ? ' — جُمع ' + live + ' ريال' : '') + '\n  *المطلوب من لجنة التنمية:* كتابة «ماذا نُفّذ بالمبلغ؟» (الحلقة أو المجمع المستفيد) ثم «وثّق التنفيذ وأغلق»\n  ' + OFFICIAL_SITE + '/admin#c-' + c.id),
      ...(w.length ? ['━━━━━━━━━━', '*تنتظر الاعتماد:*', ...w.map((c, i) => (i + 1) + '. ' + who(c) + ' — ' + (PROJECT_NAMES[c.project] || c.project) + '\n' + OFFICIAL_SITE + '/ok/' + c.id + '/' + c.okKey)] : []),
      '━━━━━━━━━━', 'اللوحة:', OFFICIAL_SITE + '/admin'].join('\n'), 'حركة الطلبات اليومية');
  } else {
    const w = all.filter((c) => (c.status === 'pending' && c.verifiedAt && !c.link) || (c.status === 'active' && !c.link));
    if (!w.length) return;
    const us = await usersOf(env, 'store');
    for (const u of us.slice(0, 5)) {
      const to = ksaPhone(u.phone); if (!to) continue;
      const txt = w.length + ' ' + (w.length === 1 ? 'طلب' : 'طلبات') + ' بانتظار رابط المتجر: ' + w.map(who).join('، ') + '. افتحها في المتجر وضع روابطها من اللوحة.';
      if (((await metaThrottled(env, to)) || !(await waOfficial(env, to, 'صدقة لعزيز عليك — روابط المتجر', txt, OFFICIAL_SITE + '/admin', ['sq_team', 'روابط المتجر', txt, OFFICIAL_SITE + '/admin']).catch(() => false))) && !(await evoTo(env, to, '*روابط المتجر*\n' + txt + '\n\n' + OFFICIAL_SITE + '/admin'))) await smsTo(env, to, 'جمعية تحفيظ ينبع: ' + txt.slice(0, 120) + ' ' + OFFICIAL_SITE + '/admin');
    }
  }
}

// سطر المبادرة في التقرير اليومي للتبرعات (عامل واتسابي يقرأ daily_extra_sadaqa من مخزنه)
async function dailyLine(env) {
  const all = []; let cursor;
  do { const l = await env.CAMPAIGNS.list({ prefix: 'c:', cursor }); all.push(...(await Promise.all(l.keys.map((k) => env.CAMPAIGNS.get(k.name, 'json')))).filter((c) => c && !c.test)); cursor = l.list_complete ? null : l.cursor; } while (cursor);
  const day = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10), isToday = (t) => t && new Date(new Date(t).getTime() + 3 * 36e5).toISOString().slice(0, 10) === day;
  const act = all.filter((c) => c.status === 'active');
  let sum = 0; for (const c of act) sum += liveTotal(c, await storeLive(c.link));
  const txt = ['صدقة لعزيز عليك:', 'طلبات جديدة اليوم: ' + all.filter((c) => isToday(c.created)).length, 'بانتظار الاعتماد أو الرابط: ' + all.filter((c) => c.status === 'pending').length, 'مشاريع جارية: ' + act.length + ' — مجموعها ' + Math.round(sum) + ' ريال', 'أُغلقت اليوم: ' + all.filter((c) => c.status === 'closed' && isToday(c.closedAt)).length].join('\n');
  if (env.WA) await env.WA.put('daily_extra_sadaqa', txt, { expirationTtl: 2 * 86400 });
}
// دعوات الدخول من رقم الجمعية (KV invite_q: معرّفات المستخدمين)
async function sendInvites(env) {
  const q = (await env.CAMPAIGNS.get('invite_q', 'json')) || []; if (!q.length) return;
  await env.CAMPAIGNS.delete('invite_q');
  const us = (await env.CAMPAIGNS.get('admin_users', 'json')) || [];
  for (const id of q) {
    const u = us.find((x) => x.id === id); if (!u) continue;
    const to = ksaPhone(u.phone); if (!to) continue;
    const txt = 'أُضفت إلى لوحة «صدقة لعزيز عليك» بدور: ' + (ROLES[u.role] || '') + '. ادخل برقم جوالك ويصلك رمز الدخول على واتساب.';
    if (!(await waOfficial(env, to, 'دعوة: لوحة «صدقة لعزيز عليك»', txt, OFFICIAL_SITE + '/admin', ['sq_team', 'دعوة دخول', txt, OFFICIAL_SITE + '/admin']).catch(() => false))) await smsTo(env, to, 'جمعية تحفيظ ينبع: ' + txt.slice(0, 110) + ' ' + OFFICIAL_SITE + '/admin');
  }
}
async function hourly(env) {
  await endSweep(env);
  await flowSweep(env).catch(() => {});
  // لقطة أولى لحصيلة المشاريع حتى يقارن أول تقرير أسبوعي بها
  if (!(await env.CAMPAIGNS.get('wk:snap'))) await wkSnap(env).catch(() => {});
  const h = new Date().getUTCHours();
  if (h === 20) await dailyLine(env).catch(() => {});
  if (h === 7 || h === 9) await dailyQueue(env, h).catch(() => {});
  if (h === 23) await backup(env).catch(() => {});
  if (h === 4) { await health(env, true).catch(() => {}); await ensureTemplates(env).catch(() => {}); }
  await sendInvites(env).catch(() => {});
  await early(env).catch((e) => console.log('early', e.message));
  { const tp = await env.CAMPAIGNS.get('tpls', 'json'); if (!tp || Object.keys(TPLS).some((n) => !(tp.have || {})[n])) await ensureTemplates(env).catch(() => {}); }
  // رسالة الخميس للأسرة: الخميس ٤ عصرًا بتوقيت السعودية
  if (new Date().getUTCDay() === 4 && h === 13) await famWeekly(env).catch((e) => console.log('famWeekly', e.message));
  const ks = new Date(Date.now() + 3 * 36e5);
  if (ks.getUTCDate() === 1 && h === 6) await groupSend(env, ['📑 *تقرير «صدقة لعزيز عليك» الشهري جاهز*', 'تقرير الشهر الماضي للطباعة أو الحفظ PDF:', OFFICIAL_SITE + '/admin/report'].join('\n'), 'التقرير الشهري').catch(() => {});
}

// ملخص أسبوعي كل خميس للقروب وتيليجرام
// ضوابطها: لا تُرسل إلا إن تغيّر شيء أو ركد ٣ أيام، رسالة في الأسبوع، لا شيء آخر من الجمعية خلال ٤٨ ساعة،
// تتوقف عند ٨٠٪ والإغلاق، زر «أوقف التحديثات»، ٤ رسائل تحديث و٣ رسائل ركود كحد أقصى طوال المشروع
const STILL_AR = [
  (c, rest) => 'جهّزنا لكم نصًّا جديدًا بصيغة دعاء، تنشرونه اليوم في مجموعات العائلة.',
  (c, rest) => 'كل آية يحفظها طالب في ' + (c.project === 'halaqa' ? 'حلقة ' : 'صدقة ') + c.name + ' يجري أجرها له بإذن الله. جهّزنا لكم نصًّا عن هذا الأثر.',
  (c, rest) => 'باقي ' + rest + ' ريال وتكتمل صدقة ' + c.name + '. لو شارك كل قريب ١٠٠ ريال لاكتملت في أيام.',
];
async function famWeekly(env) {
  const now = Date.now(), H48 = 48 * 36e5, D3 = 3 * 864e5, snap = (await env.CAMPAIGNS.get('wk:snap', 'json')) || { t: {} }; let cursor;
  do {
    const l = await env.CAMPAIGNS.list({ prefix: 'c:', cursor });
    for (const k of l.keys) {
      const c = await env.CAMPAIGNS.get(k.name, 'json');
      if (!c || c.test || c.status !== 'active' || !c.link || !c.phone || !c.goal || !c.familySentAt || c.famStop) continue;
      const to = ksaPhone(c.phone); if (!to) continue;
      if ([c.familySentAt, c.midNotified, c.nearNotified, c.wkAt].some((t) => t && t !== 'skip' && now - ms(t) < H48)) continue;
      const t = liveTotal(c, await storeLive(c.link)), pct = Math.round(t / c.goal * 100);
      if (pct >= 80) continue;
      // أساس المقارنة: حصيلة آخر رسالة، وفي أول مرة لقطة التقرير الأسبوعي؛ وإن لم توجد تُحفظ الحصيلة أساسًا وتنتظر الأسبوع القادم
      const base = c.wkAt ? (c.wkT || 0) : snap.t[c.id];
      if (base === undefined) { c.wkT = t; c.wkAt = ''; await env.CAMPAIGNS.put(k.name, JSON.stringify(c)); continue; }
      const d = t - base, who = c.name + (c.suffix ? ' ' + c.suffix : ''), btn = c.id + '/' + c.key;
      let ok = false, what = '';
      if (d > 0 && (c.wkN || 0) < 4) {
        ok = await sendTpl(env, to, 'sq_weekly', Object.assign([who, String(t), String(c.goal), String(pct), String(d), String(Math.max(0, Math.ceil(c.goal * 0.8 - t)))], { btn }));
        if (ok) { c.wkN = (c.wkN || 0) + 1; what = 'رسالة الخميس (زاد ' + d + ' ريال)'; }
      } else if (d <= 0 && (c.stillN || 0) < 3 && ms(c.lastIncAt || c.started) < now - D3) {
        const line = STILL_AR[c.stillN || 0](c, Math.max(0, Math.ceil(c.goal - t)));
        ok = await sendTpl(env, to, 'sq_still', Object.assign([who, String(t), String(c.goal), String(pct), line], { btn }));
        if (ok) { c.stillN = (c.stillN || 0) + 1; c.still = c.stillN; what = 'رسالة ركود بزاوية جديدة (' + c.stillN + ' من ٣)'; }
      }
      if (ok) { c.wkAt = new Date(now).toISOString(); c.wkT = t; logIt(c, 'النظام', 'أُرسلت للأسرة ' + what); await env.CAMPAIGNS.put(k.name, JSON.stringify(c)); }
    }
    cursor = l.list_complete ? null : l.cursor;
  } while (cursor);
}
// صفحة «أوقف التحديثات» من زر الرسالة (وإعادة تشغيلها)
async function stopPage(req, env, id, key) {
  const c = id && (await env.CAMPAIGNS.get('c:' + id, 'json'));
  const page = (msg, btn) => new Response('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>تحديثات الصدقة</title><body style="font-family:system-ui,Tahoma;background:#F4F8FA;color:#163B55;display:grid;place-items:center;min-height:90vh;margin:0;padding:20px"><div style="background:#fff;border-radius:16px;padding:28px;max-width:420px;text-align:center;box-shadow:0 4px 20px #163b5512"><img src="/logo.png" alt="جمعية تحفيظ القرآن الكريم بينبع" style="height:56px"><p style="font-size:18px;line-height:1.9">' + msg + '</p>' + (btn || '') + '</div></body></html>', { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
  if (!c || !key || c.key !== key) return page('الرابط غير صحيح.');
  const ahl = '<p><a href="/ahl/' + c.id + '/' + c.key + '" style="color:#163B55">صفحتكم الخاصة</a></p>';
  if (req.method === 'POST') {
    const on = new URL(req.url).searchParams.get('on') === '1';
    c.famStop = on ? '' : new Date().toISOString(); logIt(c, c.requester || 'الأسرة', on ? 'أعادت الأسرة تشغيل تحديثات الخميس' : 'أوقفت الأسرة تحديثات الخميس');
    await env.CAMPAIGNS.put('c:' + c.id, JSON.stringify(c));
  }
  const who = c.name + (c.suffix ? ' ' + c.suffix : '');
  const form = (on, label, bg) => '<form method="post" action="/stop/' + c.id + '/' + c.key + (on ? '?on=1' : '') + '"><button style="font:inherit;font-size:16px;border:0;border-radius:999px;padding:12px 26px;background:' + bg + ';color:#fff;cursor:pointer">' + label + '</button></form>';
  if (c.famStop) return page('أُوقفت تحديثات الخميس عن صدقة ' + who + '. تبقى صفحتكم ورابط التبرع كما هما.', form(true, 'أعد تشغيل التحديثات', '#163B55') + ahl);
  return page('هل تريدون إيقاف رسائل التحديث الأسبوعية عن صدقة ' + who + '؟', form(false, 'نعم، أوقف التحديثات', '#9B1C1C') + ahl);
}
// صفحة الحالة العامة: لون واحد بنظرة، بلا تفاصيل حساسة (لا أرقام ولا رسائل)
async function statusPage(env) {
  const e = (await env.CAMPAIGNS.get('early', 'json')) || {}, h = (await env.CAMPAIGNS.get('health', 'json')) || {};
  const red = (h.items || []).filter((x) => !x.ok).length + (e.sites || []).filter((x) => !x.up).length, yel = (e.warns || []).length;
  const [col, bg, word] = red ? ['#B42318', '#FEE4E2', 'يوجد عطل'] : yel ? ['#9A6B00', '#FFF4D6', 'تحذير — يعمل مع ملاحظة'] : ['#2F7D3B', '#E6F4EA', 'كل شيء يعمل'];
  const when = e.at ? new Date(e.at).toLocaleString('ar-SA-u-nu-arab', { timeZone: 'Asia/Riyadh', dateStyle: 'medium', timeStyle: 'short' }) : '—';
  const row = (n, okk, w) => '<li><span>' + n + '</span><b style="color:' + (okk ? '#2F7D3B' : w ? '#9A6B00' : '#B42318') + '">' + (okk ? 'يعمل' : w ? 'تحذير' : 'متعطل') + '</b></li>';
  const items = [...(e.sites || []).map((x) => row(x.name, x.up && !x.slow, x.up)), ...(e.warns || []).filter((w) => w.k !== 'down' && w.k !== 'slow').map((w) => row(w.name, false, true))].join('');
  const html = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="300"><title>حالة مواقع الجمعية</title><body style="margin:0;font-family:system-ui,Tahoma;background:#F4F8FA;color:#163B55"><main style="max-width:520px;margin:0 auto;padding:28px 16px"><img src="/logo.png" alt="جمعية تحفيظ القرآن الكريم بينبع" style="height:56px;display:block;margin:0 auto 18px"><div style="background:' + bg + ';border:2px solid ' + col + ';border-radius:18px;padding:22px;text-align:center"><div style="width:22px;height:22px;border-radius:50%;background:' + col + ';margin:0 auto 10px"></div><h1 style="margin:0;font-size:24px;color:' + col + '">' + word + '</h1><p style="margin:8px 0 0;color:#5b6b75;font-size:14px">آخر فحص: ' + when + '</p></div><ul style="list-style:none;padding:0;margin:18px 0;background:#fff;border-radius:16px;border:1px solid #E3E9ED">' + items.replace(/<li>/g, '<li style="display:flex;justify-content:space-between;padding:12px 16px;border-bottom:1px solid #EEF2F5">') + '</ul><p style="text-align:center;color:#7b8a90;font-size:13px">تُحدَّث كل ساعة تلقائيًا</p></main></body></html>';
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...NOINDEX } });
}
async function wkSnap(env) {
  const t = {}; let cursor;
  do { const l = await env.CAMPAIGNS.list({ prefix: 'c:', cursor }); for (const k of l.keys) { const c = await env.CAMPAIGNS.get(k.name, 'json'); if (c && !c.test && (c.status === 'active' || c.status === 'closed')) t[c.id] = liveTotal(c, c.link ? await storeLive(c.link) : null); } cursor = l.list_complete ? null : l.cursor; } while (cursor);
  await env.CAMPAIGNS.put('wk:snap', JSON.stringify({ at: new Date().toISOString(), t }));
}
async function weekly(env) {
  const all = []; let cursor;
  do { const l = await env.CAMPAIGNS.list({ prefix: 'c:', cursor }); all.push(...(await Promise.all(l.keys.map((k) => env.CAMPAIGNS.get(k.name, 'json')))).filter((c) => c && !c.test)); cursor = l.list_complete ? null : l.cursor; } while (cursor);
  const now = Date.now(), wk = now - 7 * 864e5, n = (f) => all.filter(f).length, who = (c) => c.name + (c.suffix ? ' ' + c.suffix : '');
  // الحصيلة الحالية لكل مشروع، والفرق عن لقطة الأسبوع الماضي
  const snap = (await env.CAMPAIGNS.get('wk:snap', 'json')) || null, cur = {};
  let sum = 0, wsum = 0; const rows = [];
  for (const c of all) {
    if (c.status !== 'active' && c.status !== 'closed') continue;
    const t = liveTotal(c, c.link ? await storeLive(c.link) : null); cur[c.id] = t; sum += t;
    const d = snap ? Math.max(0, t - (snap.t[c.id] || 0)) : null; if (d) wsum += d;
    if (c.status === 'active') rows.push({ c, t, d, pct: c.goal ? Math.round(t / c.goal * 100) : 0 });
  }
  await env.CAMPAIGNS.put('wk:snap', JSON.stringify({ at: new Date(now).toISOString(), t: cur }));
  const best = snap ? rows.filter((r) => r.d > 0).sort((a, b) => b.d - a.d)[0] : rows.slice().sort((a, b) => b.pct - a.pct)[0];
  const still = rows.filter((r) => r.c.link && ms(r.c.started) < now - 3 * 864e5 && (!r.c.lastIncAt || ms(r.c.lastIncAt) < now - 3 * 864e5) && (!snap || !r.d));
  const ended = all.filter((c) => c.status === 'active' && c.started && now > ms(c.started) + DAYS(c.project) * 864e5);
  const act = [
    ...all.filter((c) => c.status === 'pending' && !c.verifiedAt).map((c) => '• اعتماد: ' + who(c)),
    ...all.filter((c) => (c.status === 'pending' && c.verifiedAt && !c.link) || (c.status === 'active' && !c.link)).map((c) => '• رابط المتجر: ' + who(c)),
    ...all.filter((c) => c.status === 'pending' && c.verifiedAt && c.link).map((c) => '• إطلاق: ' + who(c)),
    ...rows.filter((r) => r.c.goal && r.t >= r.c.goal * 0.8 && !r.c.officialAt).map((r) => '• نشر رسمي (' + r.pct + '٪): ' + who(r.c)),
    ...ended.map((c) => '• توثيق التنفيذ والإغلاق: ' + who(c)),
    ...all.filter((c) => c.status === 'closed' && !c.result).map((c) => '• كتابة ما نُفّذ بالمبلغ: ' + who(c)),
  ];
  const text = ['📊 *التقرير الأسبوعي — صدقة لعزيز عليك*', '━━━━━━━━━━',
    '*تبرعات هذا الأسبوع:* ' + (snap ? Math.round(wsum) + ' ريال' : 'تبدأ المقارنة من الأسبوع القادم'),
    '*إجمالي المجموع:* ' + Math.round(sum) + ' ريال',
    '*طلبات جديدة:* ' + n((c) => ms(c.created) > wk) + ' · *أُطلقت:* ' + n((c) => c.started && ms(c.started) > wk) + ' · *جارية:* ' + rows.length + ' · *مكتملة:* ' + n((c) => c.status === 'closed'),
    ...(best && (best.d || best.pct) ? ['', (snap ? '🏆 *الأفضل هذا الأسبوع:* ' : '🏆 *الأعلى نسبة:* ') + who(best.c) + ' — ' + (best.d ? '+' + Math.round(best.d) + ' ريال، ' : '') + best.pct + '٪'] : []),
    ...(still.length ? ['', '💤 *راكدة (لا تبرعات منذ ٣ أيام أو أكثر):*', ...still.map((r) => '• ' + who(r.c) + ' — ' + r.pct + '٪')] : []),
    '', act.length ? '📌 *ينتظر إجراءً منكم (' + act.length + '):*' : '✅ *لا شيء ينتظر إجراءً.*', ...act,
    '━━━━━━━━━━', 'اللوحة:', OFFICIAL_SITE + '/admin'].join('\n');
  await groupSend(env, text, 'التقرير الأسبوعي');
  const prev = await env.WA.get('tg_out'); await env.WA.put('tg_out', (prev ? prev + '\n\n— — —\n\n' : '') + text.replace(/\*/g, ''));
}

export default {
  async scheduled(event, env, ctx) { ctx.waitUntil(/^0 5 \* \* (SUN|0)$/i.test(event.cron) ? weekly(env) : hourly(env)); },
  async fetch(req, env, ctx) {
    const u = new URL(req.url), p = u.pathname.replace(/\/+$/, '') || '/';
    const ip = req.headers.get('cf-connecting-ip') || 'x';
    try {
      if (p === '/status') return await statusPage(env);
      if (p.startsWith('/stop/')) { const [id, key] = p.slice(6).split('/'); return await stopPage(req, env, id, key); }
      if (p.startsWith('/api/')) {
        if (p === '/api/request/otp' && req.method === 'POST') return await requestOtp(req, env, ip);
        if (p === '/api/request' && req.method === 'POST') return await createRequest(req, env, ip, ctx);
        if (p.startsWith('/api/c/') && req.method === 'GET') return await publicCampaign(env, p.slice(7), ctx);
        if (p.startsWith('/api/ahl/')) { const [id, key, action] = p.slice(9).split('/'); return await family(req, env, id, key, action || '', ctx); }
        if (p.startsWith('/api/login/')) return await login(req, env, p.slice(11), ip);
        if (p.startsWith('/api/t/') && req.method === 'GET') { const [id, key] = p.slice(7).split('/'); return await track(env, id, key, ctx); }
        if (p.startsWith('/api/t/') && p.endsWith('/confirm') && req.method === 'POST') { const [id, key] = p.slice(7).split('/'); return await confirmPhone(env, id, key); }
        if (p.startsWith('/api/ok/')) { const [id, k] = p.slice(8).split('/'); return await okRequest(req, env, id, k, ctx); }
        if (p === '/api/impact' && req.method === 'GET') {
          const hit = await caches.default.match(new Request('https://cache.alfaqeed/impact'));
          if (hit) return hit;
          const all = []; let cursor;
          do { const l = await env.CAMPAIGNS.list({ prefix: 'c:', cursor }); all.push(...(await Promise.all(l.keys.map((k) => env.CAMPAIGNS.get(k.name, 'json')))).filter((c) => c && !c.test && (c.status === 'active' || c.status === 'closed'))); cursor = l.list_complete ? null : l.cursor; } while (cursor);
          const by = {}; let sum = 0;
          for (const c of all) { const t = liveTotal(c, await storeLive(c.link)); sum += t; const b = by[c.project] || (by[c.project] = { n: 0, sum: 0, full: 0 }); b.n++; b.sum += t; if (c.goal && t >= c.goal) b.full++; }
          const res = new Response(JSON.stringify({ projects: all.length, closed: all.filter((c) => c.status === 'closed').length, sum: Math.round(sum), by, names: all.filter((c) => c.status === 'closed' && c.showPublic).map((c) => ({ name: c.name, suffix: c.suffix || '', project: PROJECT_NAMES[c.project] || c.project, result: c.result || '' })) }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=600' } });
          ctx.waitUntil(caches.default.put(new Request('https://cache.alfaqeed/impact'), res.clone()));
          return res;
        }
        if (p === '/api/done' && req.method === 'GET') {
          const out = []; let cursor;
          do { const l = await env.CAMPAIGNS.list({ prefix: 'c:', cursor }); for (const c of await Promise.all(l.keys.map((k) => env.CAMPAIGNS.get(k.name, 'json')))) if (c && c.status === 'closed' && c.showPublic && !c.test) out.push({ name: c.name, suffix: c.suffix || '', project: PROJECT_NAMES[c.project] || c.project, result: c.result || '', at: c.closedAt || '' }); cursor = l.list_complete ? null : l.cursor; } while (cursor);
          out.sort((a, b) => (a.at < b.at ? 1 : -1));
          return new Response(JSON.stringify({ items: out.slice(0, 24) }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300' } });
        }
        if (p.startsWith('/api/admin/')) return await admin(req, env, p.slice(11), ip, ctx);
        return json({ error: 'غير موجود' }, 404);
      }
      if (!['GET', 'HEAD'].includes(req.method)) return new Response('غير مسموح', { status: 405, headers: NOINDEX });
      const GO = { '/admin/tasmim': 'https://tasmim.yanbuquran.app/', '/admin/muktamila': 'https://tasmim.yanbuquran.app/muktamila', '/admin/halaqat': 'https://halqa.yanbuquran.app/lawha' };
      if (GO[p]) return Response.redirect(GO[p] + u.search, 302);
      if (FILES[p]) return await serveFile(FILES[p], env, ctx);
      if (/^\/c\/[a-z0-9]{6}$/.test(p)) return await serveFile('c.html', env, ctx);
      if (/^\/ahl\/[a-z0-9]{6}\/[a-z0-9]{10}$/.test(p)) return await serveFile('ahl.html', env, ctx);
      if (/^\/t\/[a-z0-9]{6}\/[a-z0-9]{10}$/.test(p)) return await serveFile('t.html', env, ctx);
      if (/^\/ok\/[a-z0-9]{6}\/[a-z0-9]{10}$/.test(p)) return await serveFile('ok.html', env, ctx);
      return Response.redirect(u.origin + '/', 302);
    } catch (e) {
      return json({ error: 'حدث خطأ غير متوقع.' }, 500);
    }
  },
};
