// عامل موقع «شراكة نادي المجد» — majd.yanbuquran.app
// يقرأ الملفات من نسخة مثبّتة (commit) في المستودع، ويحفظها في ذاكرة الحافة؛ عند التحديث يُغيَّر REV إلى آخر commit ويُعاد رفع العامل.
const REV = 'd790a7cc115775fb4fa1533fd16c533ebc950184';
const BASE = 'https://raw.githubusercontent.com/makh1551/yanbu-quran-grants/' + REV + '/majd';
const FILES = { '/': 'index.html', '/team': 'team.html', '/style.css': 'style.css', '/logo.png': 'logo.png', '/deck.pdf': 'deck.pdf', '/letter.pdf': 'letter.pdf', '/laiha.pdf': 'laiha.pdf', '/agreement.pdf': 'agreement.pdf', '/kora': 'kora.html', '/rasmi': 'rasmi.html', '/kora-deck.pdf': 'kora-deck.pdf', '/kora-letter.pdf': 'kora-letter.pdf', '/khabar': 'khabar.html', '/khabar/cover.jpg': 'k-cover.jpg', '/khabar/post.jpg': 'k-post.jpg', '/khabar/story.jpg': 'k-story.jpg', '/khabar/majd-logo.png': 'majd-logo.png', '/khabar/ccover.jpg': 'k-ccover.jpg', '/khabar/cpost.jpg': 'k-cpost.jpg', '/khabar/cstory.jpg': 'k-cstory.jpg', '/khabar/press.jpg': 'k-press.jpg', '/khabar/press.pdf': 'k-press.pdf', '/khabar/news.docx': 'k-news.docx', '/khabar/all.zip': 'k-all.zip', '/khabar/press2.jpg': 'k-press2.jpg', '/khabar/press2.pdf': 'k-press2.pdf', '/khabar/pres.jpg': 'k-pres.jpg' };
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', png: 'image/png', jpg: 'image/jpeg', zip: 'application/zip', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', pdf: 'application/pdf' };
const H = { 'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin' };
const HIDDEN = ['/kora', '/kora-deck.pdf', '/kora-letter.pdf']; // النسخة الكروية مخفية مؤقتًا
const ALIAS = { '/team.html': '/team', '/kora.html': '/kora', '/rasmi.html': '/rasmi', '/index.html': '/' };
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    let path = url.pathname.replace(/\/+$/, '') || '/';
    if (path === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    path = ALIAS[path] || path;
    const file = HIDDEN.includes(path) ? null : FILES[path];
    if (!file || !['GET', 'HEAD'].includes(req.method)) return new Response('الصفحة غير موجودة', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', ...H } });
    const ext = file.split('.').pop();
    const key = new Request('https://majd-cache.local/' + REV + '/' + file);
    const cache = caches.default;
    let hit = await cache.match(key);
    if (!hit) {
      const r = await fetch(BASE + '/' + file, { cf: { cacheTtl: 31536000, cacheEverything: true } });
      if (!r.ok) return new Response('غير متاح مؤقتًا', { status: 502, headers: H });
      const body = await r.arrayBuffer();
      hit = new Response(body, { headers: { 'content-type': TYPES[ext], 'cache-control': 'public, max-age=31536000' } });
      ctx.waitUntil(cache.put(key, hit.clone()));
    }
    const browser = ext === 'html' ? 'public, max-age=300' : 'public, max-age=604800';
    return new Response(req.method === 'HEAD' ? null : hit.body, { headers: { 'content-type': TYPES[ext], 'cache-control': browser, 'x-rev': REV.slice(0, 7), ...H } });
  },
};
