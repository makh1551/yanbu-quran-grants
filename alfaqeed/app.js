// أدوات مشتركة لمبادرة «صدقة لعزيز عليك»
const isDead = (suffix) => /رحم/.test(suffix || '');
// نوع الصدقة يُستنتج من الدعاء: متوفى / مريض / حي / مولود
const SFX = { dead: ['رحمه الله', 'رحمها الله'], sick: ['شفاه الله', 'شفاها الله'], alive: ['حفظه الله', 'حفظها الله'], newborn: ['بارك الله فيه', 'بارك الله فيها'] };
const kindOf = (suffix) => /رحم/.test(suffix || '') ? 'dead' : /شفا/.test(suffix || '') ? 'sick' : /بارك/.test(suffix || '') ? 'newborn' : 'alive';
const KIND = {
  dead: { label: 'متوفى', eye: 'صدقةٌ جارية عن فقيدنا', top: 'عظّم الله أجرنا وأجركم', end: 'ولا تنسوه من دعائكم', open: (n, s) => 'عظّم الله أجرنا وأجركم في فقيدنا ' + n + ' ' + s + '.', close: 'جزاكم الله خيرًا، ولا تنسوه من دعائكم.', share: 'رسالة للمعزّين والمحبين' },
  sick: { label: 'مريض', eye: 'صدقةٌ بنيّة الشفاء', top: 'داووا مرضاكم بالصدقة', end: 'وادعوا له بالشفاء والعافية', open: (n, s) => 'السلام عليكم ورحمة الله\nصدقة بنيّة الشفاء عن عزيزنا ' + n + ' ' + s + '.', close: 'جزاكم الله خيرًا، ولا تنسوه من دعائكم بالشفاء.', share: 'رسالة للأهل والمحبين' },
  alive: { label: 'حي', eye: 'صدقةٌ جارية لعزيز علينا', top: 'أثرٌ يتجدّد مع القرآن', end: 'وكل ريال يُكتب أجره بإذن الله', open: (n, s) => 'السلام عليكم ورحمة الله\nصدقة جارية عن عزيزنا ' + n + (s ? ' ' + s : '') + '.', close: 'جزاكم الله خيرًا على المشاركة والنشر.', share: 'رسالة للأهل والمحبين' },
  newborn: { label: 'مولود', eye: 'صدقةٌ عن مولودنا', top: 'أنبته الله نباتًا حسنًا', end: 'وادعوا له بالبركة والصلاح', open: (n, s) => 'السلام عليكم ورحمة الله\nصدقة جارية عن مولودنا ' + n + ' ' + s + '، شكرًا لله على نعمته.', close: 'جزاكم الله خيرًا، ولا تنسوه من دعائكم.', share: 'رسالة للأهل والمهنئين' },
};
const fem = (suffix) => /(ها|فيها) الله|فيها$/.test(suffix || '') || /ها الله/.test(suffix || '');
const kTxt = (t, suffix) => fem(suffix) ? t.replace(/تنسوه/g, 'تنسوها').replace(/ له /g, ' لها ').replace(/ له$/g, ' لها').replace(/مولودنا/g, 'مولودتنا').replace(/فقيدنا/g, 'فقيدتنا').replace(/عزيزنا/g, 'عزيزتنا').replace(/أنبته/g, 'أنبتها') : t;
const SITE = 'https://sadaqa.yanbuquran.app';
const WA = '966553671414';
const PROJECTS = {
  halaqa: { name: 'كفالة حلقة قرآنية', unit: 7000, goal: 7000, unitLabel: 'حلقة سنويًا', countLabel: 'الحلقات المكفولة', desc: 'حلقةٌ يُحفظ فيها كتاب الله عامًا دراسيًا كاملًا.', link: 'https://store.yq.org.sa' },
  mushaf: { name: 'ورِّث مصحفًا', unit: 30, goal: 3000, unitLabel: 'مصحف', countLabel: 'المصاحف', desc: 'مصاحف يُتلى فيها كتاب الله آناء الليل وأطراف النهار.', link: 'https://store.yq.org.sa' },
  student: { name: 'كفالة طالب أو طالبة', unit: 300, goal: 3000, unitLabel: 'طالب سنويًا', countLabel: 'الطلاب المكفولون', desc: 'طالبٌ يحفظ كتاب الله عامًا دراسيًا كاملًا.', link: 'https://store.yq.org.sa' },
  waqf: { name: 'أسهم في وقف الأم', unit: 100, goal: 3000, unitLabel: 'سهم', countLabel: 'أسهم الوقف', desc: 'وقفٌ قائم ينفع ما بقي.', link: 'https://store.yq.org.sa/p/173745' },
};
// باقات الطلب (مطابقة لنموذج «صدقة لعزيز عليك»): [الكمية، المبلغ]
const PACKAGES = {
  halaqa: [[1, 7000], [2, 14000]],
  mushaf: [[50, 1500], [100, 3000], [150, 4500], [200, 6000]],
  waqf: [[30, 3000], [50, 5000], [100, 10000]],
};
const pkgLabel = (project, q, amount) => (project === 'halaqa' ? (q === 1 ? 'حلقة واحدة' : q === 2 ? 'حلقتان' : ar(q) + ' حلقات') : ar(q) + ' ' + (project === 'mushaf' ? (q % 100 ? 'مصحفًا' : 'مصحف') : (q % 100 ? 'سهمًا' : 'سهم'))) + ' — ' + ar(amount) + ' ريال';
const ar = (n) => Number(n || 0).toLocaleString('ar-SA', { maximumFractionDigits: 0 });
const latinDigits = (s) => String(s || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const waLink = (text, to) => 'https://wa.me/' + (to || WA) + '?text=' + encodeURIComponent(text);
const shareLink = (text) => 'https://wa.me/?text=' + encodeURIComponent(text);

// الرسالة المعتمدة للنشر (نموذج لجنة التنمية): الاسم، المشروع، الحديث، الدعاء، رابط المساهمة، والتواصل لطلب صدقة جديدة
const MODEL_LINE = { halaqa: 'حلقةٌ قرآنية باسمه في جمعية تحفيظ القرآن بينبع، يُتلى فيها كتاب الله ويُحفظ، ويبقى أجرها له بإذن الله.', mushaf: 'مصاحف تُوقف باسمه في جمعية تحفيظ القرآن بينبع، يُتلى فيها كتاب الله، ويبقى أجرها له بإذن الله.', waqf: 'أسهمٌ باسمه في «وقف الأم» بجمعية تحفيظ القرآن بينبع، يُنفق ريعها على حلقات القرآن، ويبقى أجرها له بإذن الله.' };
const MODEL_DUA = { dead: 'بالرحمة', sick: 'بالشفاء والعافية', alive: 'بالحفظ والبركة', newborn: 'بالبركة والصلاح' };
function modelMessage(name, suffix, project, link) {
  const k = kindOf(suffix), f = fem(suffix), g = (t) => f ? t.replace(/باسمه/g, 'باسمها').replace(/ له /g, ' لها ') : t;
  return ['صدقةٌ جارية عن ' + name + (suffix ? ' ' + suffix : ''),
    g(MODEL_LINE[project] || MODEL_LINE.halaqa),
    k === 'dead' ? 'قال ﷺ: «إذا مات الإنسان انقطع عمله إلا من ثلاث: صدقةٍ جارية، أو علمٍ يُنتفع به، أو ولدٍ صالحٍ يدعو له» رواه مسلم.' : 'قال ﷺ: «خيركم من تعلّم القرآن وعلّمه» رواه البخاري.',
    g('شارك ولو بالقليل، وادعُ له ' + MODEL_DUA[k] + '.'),
    'رابط المساهمة:', link || SITE, '',
    'ولمن أراد صدقةً جارية باسم عزيزٍ عليه، يقدّم طلبه من هنا:', 'https://sadaqa.yanbuquran.app/talab?src=model'].join('\n');
}
function mournerMessage(name, suffix, projectKey, url) {
  const p = PROJECTS[projectKey] || PROJECTS.mushaf;
  const K = KIND[kindOf(suffix)];
  return kTxt(K.open(name, suffix), suffix) + '\n' +
    'أنشأنا له صدقة جارية لدى الجمعية الخيرية لتحفيظ القرآن الكريم بمحافظة ينبع، في مشروع «' + p.name + '».\n' +
    'من أراد أن يُهدي له برًّا فهذا رابط مشروعه:\n' + (url || SITE) + '\n' +
    kTxt(KIND[kindOf(suffix)].close, suffix);
}

function loadImg(src) {
  return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
}
let _logo;
// يرسم بطاقة الصدقة ١٠٨٠×١٠٨٠ على لوحة canvas
async function drawCard(canvas, o) {
  const name = (o.name || 'فلان بن فلان').trim(), suffix = o.suffix !== undefined ? o.suffix : 'رحمه الله';
  const p = PROJECTS[o.project] || PROJECTS.mushaf;
  const W = 1080, c = canvas.getContext('2d');
  canvas.width = W; canvas.height = W;
  try {
    await Promise.all([
      document.fonts.load('700 80px "IBM Plex Sans Arabic"', name),
      document.fonts.load('600 32px "IBM Plex Sans Arabic"', p.name),
      document.fonts.load('400 46px "Amiri"', suffix),
    ]);
  } catch (e) {}
  if (_logo === undefined) _logo = await loadImg('/logo.png');
  c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = '#142f47'; c.fillRect(0, 0, W, W);
  // الموجتان
  c.fillStyle = 'rgba(98,178,204,.45)'; c.beginPath(); c.moveTo(0, 1034); c.bezierCurveTo(220, 998, 420, 1070, 620, 1034); c.bezierCurveTo(820, 998, 960, 1004, 1080, 1028); c.lineTo(1080, 1080); c.lineTo(0, 1080); c.fill();
  c.fillStyle = '#358141'; c.beginPath(); c.moveTo(0, 1052); c.bezierCurveTo(240, 1020, 460, 1082, 680, 1048); c.bezierCurveTo(880, 1020, 980, 1026, 1080, 1046); c.lineTo(1080, 1080); c.lineTo(0, 1080); c.fill();
  // الشعار
  const lw = 300, lh = _logo ? Math.round(lw * _logo.height / _logo.width) : 110;
  c.fillStyle = '#fff'; roundRect(c, (W - lw) / 2 - 26, 70, lw + 52, lh + 28, 22); c.fill();
  if (_logo) c.drawImage(_logo, (W - lw) / 2, 84, lw, lh);
  c.fillStyle = '#e6f3f8'; c.font = '400 44px "Amiri", serif'; c.fillText(kTxt(KIND[kindOf(suffix)].top, suffix), W / 2, 330);
  c.fillStyle = '#C8A24A'; c.font = '600 32px "IBM Plex Sans Arabic", Tahoma'; c.fillText(kTxt(KIND[kindOf(suffix)].eye, suffix), W / 2, 400);
  let fs = 84; c.fillStyle = '#fff';
  do { c.font = '700 ' + fs + 'px "IBM Plex Sans Arabic", Tahoma'; fs -= 4; } while (c.measureText(name).width > 940 && fs > 36);
  c.fillText(name, W / 2, 520);
  c.fillStyle = '#E0C27A'; c.font = '400 52px "Amiri", serif'; c.fillText(suffix, W / 2, 600);
  const pill = 'المشروع: ' + p.name;
  c.font = '700 30px "IBM Plex Sans Arabic", Tahoma';
  const pw = c.measureText(pill).width + 76;
  c.fillStyle = '#358141'; roundRect(c, (W - pw) / 2, 648, pw, 66, 33); c.fill();
  c.fillStyle = '#fff'; c.fillText(pill, W / 2, 692);
  // الرمز والدعوة
  const url = o.url || SITE;
  const hasQR = drawQR(c, url, 150, 790, 170);
  c.textAlign = hasQR ? 'right' : 'center';
  const tx = hasQR ? 930 : W / 2;
  c.fillStyle = '#fff'; c.font = '700 36px "IBM Plex Sans Arabic", Tahoma'; c.fillText('أهدِه برًّا يصل إليه', tx, 850);
  c.fillStyle = '#e6f3f8'; c.font = '400 26px "IBM Plex Sans Arabic", Tahoma';
  c.fillText(hasQR ? 'امسح الرمز للمشاركة' : 'للمشاركة عبر رابط المشروع', tx, 900);
  c.fillText(kTxt(KIND[kindOf(suffix)].end, suffix), tx, 944);
}
function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function drawQR(c, text, x, y, size) {
  if (typeof qrcode !== 'function') return false;
  try {
    const q = qrcode(0, 'M'); q.addData(text); q.make();
    const n = q.getModuleCount(), cell = size / n;
    c.fillStyle = '#fff'; roundRect(c, x - 14, y - 14, size + 28, size + 28, 16); c.fill();
    c.fillStyle = '#142f47';
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) c.fillRect(x + k * cell, y + r * cell, Math.ceil(cell), Math.ceil(cell));
    return true;
  } catch (e) { return false; }
}
function downloadCanvas(canvas, filename) {
  canvas.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
}

// هدف المشروع: ٣٠٠٠ ريال حدًّا أدنى مستهدفًا (وكفالة الحلقة: قيمة الحلقة)، والمتبقي لبلوغه
function campaignGoal(projectKey, total, goal) {
  const p = PROJECTS[projectKey] || PROJECTS.mushaf, t = total || 0, g = goal > 0 ? goal : p.goal;
  return { p, goal: g, reached: t >= g, remaining: Math.max(0, g - t), over: Math.max(0, t - g), pct: Math.min(100, Math.round(t / g * 100)), units: Math.floor(g / p.unit) };
}
// الذكرى السنوية: تاريخ الذكرى القادمة للمشروع، وهل حان وقت التذكير (قبلها بأسبوعين)
function anniversary(c, now) {
  const d = new Date(c.created); d.setFullYear(d.getFullYear() + (c.year || 1));
  const open = new Date(d); open.setDate(open.getDate() - 14);
  const t = now || new Date();
  const due = !!c.remind && ['active', 'closed'].includes(c.status) && t >= open && !(c.reminded && new Date(c.reminded) >= open);
  return { date: d, due };
}
