// مولّد Excel بلا مكتبات: ملف ZIP مخزّن (بلا ضغط) فيه أوراق RTL بتنسيق الهوية
const XE = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
const CRCT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u) { let c = 0xffffffff; for (let i = 0; i < u.length; i++) c = CRCT[(c ^ u[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function zip(files) {
  const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  for (const [name, data0] of files) {
    const nm = enc.encode(name), data = typeof data0 === "string" ? enc.encode(data0) : data0, crc = crc32(data);
    const h = new Uint8Array(30 + nm.length), v = new DataView(h.buffer);
    v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint16(8, 0, true); v.setUint32(14, crc, true); v.setUint32(18, data.length, true); v.setUint32(22, data.length, true); v.setUint16(26, nm.length, true); h.set(nm, 30);
    const c = new Uint8Array(46 + nm.length), w = new DataView(c.buffer);
    w.setUint32(0, 0x02014b50, true); w.setUint16(4, 20, true); w.setUint16(6, 20, true); w.setUint16(8, 0x0800, true); w.setUint32(16, crc, true); w.setUint32(20, data.length, true); w.setUint32(24, data.length, true); w.setUint16(28, nm.length, true); w.setUint32(42, off, true); c.set(nm, 46);
    parts.push(h, data); cen.push(c); off += h.length + data.length;
  }
  const cs = cen.reduce((s, x) => s + x.length, 0), e = new Uint8Array(22), ev = new DataView(e.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, cs, true); ev.setUint32(16, off, true);
  const all = new Uint8Array(off + cs + 22); let o = 0; for (const p of [...parts, ...cen, e]) { all.set(p, o); o += p.length; } return all;
}
const colL = (i) => { let s = ""; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
// sheets: [{ name, title, sub, cols:[{h, w, k, fmt:'int'|'dec'|'text', total:'sum'|'avg'|label}], rows:[{...}] }]
// brand: { name, primary:'123E52', accent:'3AAFC9', soft:'EAF4F8', logo: Uint8Array png, logoW, logoH, footer }
function xlsx(sheets, brand) {
  const P = brand.primary, A = brand.accent, SOFT = brand.soft;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="1"><numFmt numFmtId="164" formatCode="0.0"/></numFmts>
<fonts count="6"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="16"/><color rgb="FF${P}"/><name val="Arial"/></font><font><sz val="11"/><color rgb="FF6B7280"/><name val="Arial"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><b/><sz val="11"/><color rgb="FF${P}"/><name val="Arial"/></font><font><sz val="9"/><color rgb="FF6B7280"/><name val="Arial"/></font></fonts>
<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF${P}"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF${SOFT}"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF7F9FA"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFD9E1E5"/></left><right style="thin"><color rgb="FFD9E1E5"/></right><top style="thin"><color rgb="FFD9E1E5"/></top><bottom style="thin"><color rgb="FFD9E1E5"/></bottom><diagonal/></border><border><left/><right/><top/><bottom style="medium"><color rgb="FF${A}"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="13">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" readingOrder="2"/></xf>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="right" vertical="center" readingOrder="2"/></xf>
<xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1" readingOrder="2"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" wrapText="1" readingOrder="2"/></xf>
<xf numFmtId="1" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" wrapText="1" readingOrder="2"/></xf>
<xf numFmtId="1" fontId="0" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="164" fontId="0" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="4" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" readingOrder="2"/></xf>
<xf numFmtId="164" fontId="4" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="5" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="right" vertical="center" readingOrder="2"/></xf>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
  const files = [], sheetEntries = [], wbRels = [], ctOver = [];
  const hasLogo = !!brand.logo;
  sheets.forEach((sh, si) => {
    const n = sh.cols.length, last = colL(n - 1), R0 = 5; // صف العناوين
    const cell = (c, r, v, s, fmt) => { const ref = colL(c) + r; if (v == null || v === "") return `<c r="${ref}" s="${s}"/>`; if (typeof v === "number" && isFinite(v)) return `<c r="${ref}" s="${s}"><v>${v}</v></c>`; return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${XE(v)}</t></is></c>`; };
    let x = "";
    x += `<row r="1" ht="30" customHeight="1">${cell(0, 1, sh.title, 1)}${sh.cols.slice(1).map((_, i) => cell(i + 1, 1, "", 1)).join("")}</row>`;
    x += `<row r="2" ht="20" customHeight="1">${cell(0, 2, sh.sub, 2)}</row>`;
    x += `<row r="3" ht="18" customHeight="1">${cell(0, 3, brand.name, 12)}</row>`;
    x += `<row r="${R0}" ht="30" customHeight="1">${sh.cols.map((c, i) => cell(i, R0, c.h, 3)).join("")}</row>`;
    sh.rows.forEach((row, ri) => { const r = R0 + 1 + ri, z = ri % 2 === 1; x += `<row r="${r}" ht="22" customHeight="1">${sh.cols.map((c, i) => { const v = row[c.k]; const fmt = c.fmt || "text"; const s = fmt === "int" || fmt === "code" ? (z ? 8 : 5) : fmt === "dec" ? (z ? 9 : 6) : (z ? 7 : 4); return cell(i, r, (fmt === "int" || fmt === "dec") && v != null && v !== "" ? +v : v, s); }).join("")}</row>`; });
    const rl = R0 + sh.rows.length;
    if (sh.cols.some((c) => c.total) && sh.rows.length) {
      const r = rl + 1;
      x += `<row r="${r}" ht="24" customHeight="1">${sh.cols.map((c, i) => { const L = colL(i); if (c.total === "sum") return `<c r="${L}${r}" s="10"><f>SUM(${L}${R0 + 1}:${L}${rl})</f></c>`; if (c.total === "avg") return `<c r="${L}${r}" s="11"><f>IFERROR(AVERAGE(${L}${R0 + 1}:${L}${rl}),"")</f></c>`; if (c.total === "count") return `<c r="${L}${r}" s="10"><f>COUNTA(${L}${R0 + 1}:${L}${rl})</f></c>`; return cell(i, r, typeof c.total === "string" ? c.total : "", 10); }).join("")}</row>`;
    }
    const cols = `<cols>${sh.cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.w || 14}" customWidth="1"/>`).join("")}</cols>`;
    const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
<sheetViews><sheetView rightToLeft="1" workbookViewId="0" showGridLines="0"><pane ySplit="${R0}" topLeftCell="A${R0 + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="18"/>${cols}
<sheetData>${x}</sheetData>
${n > 1 ? `<mergeCells count="3"><mergeCell ref="A1:${last}1"/><mergeCell ref="A2:${last}2"/><mergeCell ref="A3:${last}3"/></mergeCells>` : ""}
${sh.rows.length ? `<autoFilter ref="A${R0}:${last}${rl}"/>` : ""}
<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.6" header="0.3" footer="0.3"/>
<pageSetup paperSize="9" orientation="${n > 7 ? "landscape" : "portrait"}" fitToWidth="1" fitToHeight="0"/>
<headerFooter><oddFooter>&amp;R&amp;"Arial"&amp;9${XE(brand.footer || brand.name)}&amp;L&amp;"Arial"&amp;9&amp;P / &amp;N</oddFooter></headerFooter>
${hasLogo ? `<drawing r:id="rId1"/>` : ""}
</worksheet>`;
    files.push([`xl/worksheets/sheet${si + 1}.xml`, xml]);
    sheetEntries.push(`<sheet name="${XE(sh.name).slice(0, 31)}" sheetId="${si + 1}" r:id="rId${si + 1}"/>`);
    wbRels.push(`<Relationship Id="rId${si + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${si + 1}.xml"/>`);
    ctOver.push(`<Override PartName="/xl/worksheets/sheet${si + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`);
    if (hasLogo) {
      // الشعار في الزاوية العليا اليسرى (آخر الأعمدة في ورقة من اليمين لليسار)
      const emuW = Math.round(brand.logoW * 9525), emuH = Math.round(brand.logoH * 9525);
      files.push([`xl/worksheets/_rels/sheet${si + 1}.xml.rels`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing${si + 1}.xml"/></Relationships>`]);
      files.push([`xl/drawings/drawing${si + 1}.xml`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><xdr:oneCellAnchor><xdr:from><xdr:col>${n - 1}</xdr:col><xdr:colOff>${Math.max(0, Math.round((sh.cols[n - 1].w || 14) * 7 * 9525) - emuW - 60000)}</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>40000</xdr:rowOff></xdr:from><xdr:ext cx="${emuW}" cy="${emuH}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="logo"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${emuW}" cy="${emuH}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>`]);
      files.push([`xl/drawings/_rels/drawing${si + 1}.xml.rels`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/logo.png"/></Relationships>`]);
      ctOver.push(`<Override PartName="/xl/drawings/drawing${si + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`);
    }
  });
  const k = sheets.length;
  files.unshift(["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${ctOver.join("")}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
    ["_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`],
    ["docProps/core.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${XE(sheets[0].title)}</dc:title><dc:creator>${XE(brand.name)}</dc:creator></cp:coreProperties>`],
    ["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${sheetEntries.join("")}</sheets><definedNames>${sheets.map((s, i) => `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${XE(s.name).replace(/'/g, "''")}'!$${5}:$${5}</definedName>`).join("")}</definedNames></workbook>`],
    ["xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${wbRels.join("")}<Relationship Id="rId${k + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", styles]);
  if (hasLogo) files.push(["xl/media/logo.png", brand.logo]);
  return zip(files);
}


// ===== التقارير: البيانات، PDF، Excel
const REP_KINDS = { all: ["tech", "exec", "coord", "approver"], permits: ["tech", "permit"] };
const arD = (s) => String(s).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
function hShort(d) { const h = hp(d); return h.d + "/" + h.m + "/" + h.y; }
function repPeriod(from, to) { const a = info(from), b = info(to); if (a.hMonth === b.hMonth) return a.hMonth; return a.hText + " — " + b.hText; }
async function repData(env, kind, from, to) {
  const td = today(), r1 = (x) => Math.round(x * 10) / 10;
  const L = (await env.DB.prepare("SELECT * FROM lectures WHERE test=0 AND stage<>'cancelled'").all()).results.map((l) => Object.assign(l, { d: realDate(l) })).filter((l) => l.d >= from && l.d <= to).sort((a, b) => (a.d < b.d ? -1 : 1));
  const ids = L.map((l) => l.id), IN = ids.join(",");
  const RT = ids.length ? Object.fromEntries((await env.DB.prepare("SELECT lid, AVG(stars) a, COUNT(*) n FROM ratings WHERE lid IN (" + IN + ") GROUP BY lid").all()).results.map((r) => [r.lid, r])) : {};
  const AT = ids.length ? Object.fromEntries((await env.DB.prepare("SELECT lid, COUNT(*) n FROM att WHERE lid IN (" + IN + ") GROUP BY lid").all()).results.map((r) => [r.lid, r.n])) : {};
  const dn = (l) => (l.day === "tue" ? "الثلاثاء " : "الأربعاء ") + hShort(l.d);
  const att = (l) => (l.attendees != null ? l.attendees : AT[l.id] || null);
  const ti = info(td), base = { kind, period: repPeriod(from, to), from, to, issued: ti.hText + " — " + ti.gText, issuedH: arD(hp(td).y + "/" + String(hp(td).m).padStart(2, "0") + "/" + String(hp(td).d).padStart(2, "0")) + "هـ" };
  if (kind === "permits") {
    const P = L.filter((l) => l.approved_at);
    const days = (l) => (l.permit_at ? r1((ts(l.permit_at) - ts(l.approved_at)) / 864e5) : "");
    const dd = P.filter((l) => l.permit_at).map((l) => days(l));
    return Object.assign(base, { brand: "dawa", title: "سجل الفسوح", sub: "برنامج «اللقاء الأسبوعي المتجدد» — طلبات فسح المحاضرات لدى وزارة الشؤون الإسلامية", org: "جمعية الدعوة والإرشاد وتوعية الجاليات بينبع",
      k: { permitReq: P.length, permitDone: dd.length, permitWait: P.filter((l) => l.stage === "permit").length, permitDays: dd.length ? r1(dd.reduce((s, x) => s + x, 0) / dd.length) : null },
      permits: P.map((l) => ({ date: dn(l), title: l.title, name: l.name, axis: l.axis || "", req: hShort(l.approved_at.slice(0, 10)), done: l.permit_at ? hShort(l.permit_at.slice(0, 10)) : "", days: days(l), permit: l.permit || "" })) });
  }
  const D = L.filter((l) => l.stage === "ready" && l.d < td), up = L.filter((l) => l.d >= td);
  const attSum = D.reduce((s, l) => s + (att(l) || 0), 0), attN = D.filter((l) => att(l) != null).length;
  const rs = D.map((l) => RT[l.id]).filter(Boolean), rN = rs.reduce((s, r) => s + r.n, 0), rAvg = rN ? r1(rs.reduce((s, r) => s + r.a * r.n, 0) / rN) : null;
  const phones = [...new Set(D.map((l) => l.phone))];
  const first = phones.length ? Object.fromEntries((await env.DB.prepare("SELECT phone, MIN(wed) w FROM lectures WHERE test=0 AND stage='ready' GROUP BY phone").all()).results.map((r) => [r.phone, r.w])) : {};
  const W = await weekRows(env, from, to), openW = W.filter((w) => w.status !== "closed").length;
  const ax = {}, sp = {};
  for (const l of D) { const a = (l.axis || "بدون محور").replace(/\s*\(يُحدَّد موضوعه بالتنسيق\)/, ""); ax[a] = ax[a] || { axis: a, n: 0, att: 0 }; ax[a].n++; ax[a].att += att(l) || 0; sp[l.phone] = sp[l.phone] || { name: l.name, n: 0, s: 0, c: 0 }; sp[l.phone].n++; if (RT[l.id]) { sp[l.phone].s += RT[l.id].a * RT[l.id].n; sp[l.phone].c += RT[l.id].n; } }
  const avgH = (f) => { const v = L.map(f).filter((x) => x > 0); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
  const dur = (h) => (h == null ? "—" : h < 24 ? Math.round(h) + " ساعة" : r1(h / 24) + " يوم");
  const CM = ids.length ? (await env.DB.prepare("SELECT r.comment, l.title FROM ratings r JOIN lectures l ON l.id=r.lid WHERE r.lid IN (" + IN + ") AND length(trim(r.comment))>3 ORDER BY r.id DESC LIMIT 6").all()).results : [];
  return Object.assign(base, { brand: "yq", title: "تقرير «اللقاء الأسبوعي المتجدد»", sub: "محاضرات نسائية عن بُعد بالتعاون مع جمعية الدعوة والإرشاد بينبع", org: "الجمعية الخيرية لتحفيظ القرآن الكريم بمحافظة ينبع",
    k: { done: D.length, att: attSum, attAvg: attN ? Math.round(attSum / attN) : null, rating: rAvg, ratingN: rN, speakers: phones.length, newSpk: phones.filter((p) => first[p] && first[p] >= from).length, occ: openW ? Math.round((L.length * 100) / openW) : null, upReady: up.filter((l) => l.stage === "ready").length, up: up.length, missingAtt: D.filter((l) => l.attendees == null).length },
    lectures: D.map((l) => ({ date: dn(l), title: l.title, name: l.name, axis: (l.axis || "").replace(/\s*\(يُحدَّد موضوعه بالتنسيق\)/, ""), att: att(l), attAuto: AT[l.id] || 0, rt: RT[l.id] ? r1(RT[l.id].a) : "", rn: RT[l.id] ? RT[l.id].n : 0, permit: l.permit || "" })),
    upcoming: up.map((l) => ({ date: dn(l), title: l.title, name: l.name, stage: l.stage })),
    axes: Object.values(ax).sort((a, b) => b.n - a.n), speakers: Object.values(sp).sort((a, b) => b.n - a.n).map((s) => ({ name: s.name, n: s.n, rt: s.c ? r1(s.s / s.c) : "" })),
    stages: [{ t: "من الحجز إلى الإرسال للاعتماد", v: dur(avgH((l) => l.sent_at && (ts(l.sent_at) - ts(l.booked_at)) / 36e5)) }, { t: "من الإرسال إلى الاعتماد", v: dur(avgH((l) => l.approved_at && l.sent_at && (ts(l.approved_at) - ts(l.sent_at)) / 36e5)) }, { t: "من الاعتماد إلى الفسح", v: dur(avgH((l) => l.permit_at && l.approved_at && (ts(l.permit_at) - ts(l.approved_at)) / 36e5)) }],
    comments: CM.map((c) => ({ text: c.comment.slice(0, 220), title: c.title })) });
}
async function repXlsx(env, D) {
  const ref = (await S(env, "asset_ref")) || "main", dawa = D.brand === "dawa";
  let logo = null; try { const r = await fetch("https://raw.githubusercontent.com/makh1551/yanbu-quran-grants/" + ref + "/apps/liqaa2/a/logo-" + (dawa ? "dawa" : "yq") + ".png"); if (r.ok) logo = new Uint8Array(await r.arrayBuffer()); } catch (e) {}
  const brand = dawa ? { name: "جمعية الدعوة والإرشاد وتوعية الجاليات بينبع — بالتعاون مع جمعية تحفيظ القرآن الكريم بينبع", footer: "جمعية الدعوة والإرشاد بينبع — اللقاء الأسبوعي المتجدد", primary: "0A5C86", accent: "D4A82A", soft: "EDF5FA", logo, logoW: 54, logoH: 60 } : { name: "الجمعية الخيرية لتحفيظ القرآن الكريم بمحافظة ينبع", footer: "جمعية تحفيظ القرآن الكريم بينبع — اللقاء الأسبوعي المتجدد", primary: "123E52", accent: "3AAFC9", soft: "EAF4F8", logo, logoW: 92, logoH: 60 };
  const sub = "الفترة: " + D.period + "   |   تاريخ الإصدار: " + D.issued, num = (a) => a.map((r, i) => Object.assign({ i: i + 1 }, r));
  let sheets;
  if (dawa) sheets = [{ name: "الفسوح", title: "سجل الفسوح — «اللقاء الأسبوعي المتجدد»", sub, cols: [{ h: "م", k: "i", w: 5, fmt: "int" }, { h: "موعد المحاضرة", k: "date", w: 22, fmt: "code", total: "الإجمالي" }, { h: "عنوان المحاضرة", k: "title", w: 36 }, { h: "الداعية", k: "name", w: 20 }, { h: "المحور", k: "axis", w: 18 }, { h: "طلب الفسح", k: "req", w: 14, fmt: "code" }, { h: "تاريخ الفسح", k: "done", w: 14, fmt: "code" }, { h: "المدة (يوم)", k: "days", w: 11, fmt: "dec", total: "avg" }, { h: "رقم الفسح", k: "permit", w: 14, fmt: "code" }], rows: num(D.permits) },
    { name: "الملخص", title: "ملخص الفسوح", sub, cols: [{ h: "المؤشر", k: "a", w: 34 }, { h: "القيمة", k: "b", w: 14, fmt: "dec" }], rows: [{ a: "طلبات الفسح في الفترة", b: D.k.permitReq }, { a: "فسوح مسجّلة", b: D.k.permitDone }, { a: "بانتظار الفسح", b: D.k.permitWait }, { a: "متوسط مدة الفسح (يوم)", b: D.k.permitDays }] }];
  else { const K = D.k; sheets = [{ name: "الملخص", title: "ملخص «اللقاء الأسبوعي المتجدد»", sub, cols: [{ h: "المؤشر", k: "a", w: 36 }, { h: "القيمة", k: "b", w: 14, fmt: "dec" }], rows: [{ a: "المحاضرات المنفّذة", b: K.done }, { a: "إجمالي الحاضرات", b: K.att }, { a: "متوسط الحاضرات لكل محاضرة", b: K.attAvg }, { a: "متوسط التقييم (من 5)", b: K.rating }, { a: "عدد التقييمات", b: K.ratingN }, { a: "الداعيات المشاركات", b: K.speakers }, { a: "داعيات جديدات", b: K.newSpk }, { a: "نسبة إشغال المواعيد (٪)", b: K.occ }, { a: "محاضرات قادمة", b: K.up }, { a: "محاضرات بلا عدد حاضرات", b: K.missingAtt }] },
    { name: "المحاضرات", title: "سجل المحاضرات", sub, cols: [{ h: "م", k: "i", w: 5, fmt: "int" }, { h: "التاريخ", k: "date", w: 20, fmt: "code", total: "الإجمالي" }, { h: "عنوان المحاضرة", k: "title", w: 38 }, { h: "الداعية", k: "name", w: 20 }, { h: "المحور", k: "axis", w: 20 }, { h: "الحاضرات", k: "att", w: 11, fmt: "int", total: "sum" }, { h: "سجّلن الحضور", k: "attAuto", w: 12, fmt: "int", total: "sum" }, { h: "التقييم", k: "rt", w: 10, fmt: "dec", total: "avg" }, { h: "عدد التقييمات", k: "rn", w: 12, fmt: "int", total: "sum" }, { h: "رقم الفسح", k: "permit", w: 14, fmt: "code" }], rows: num(D.lectures) },
    { name: "المحاور", title: "المحاور", sub, cols: [{ h: "المحور", k: "axis", w: 30, total: "الإجمالي" }, { h: "المحاضرات", k: "n", w: 12, fmt: "int", total: "sum" }, { h: "الحاضرات", k: "att", w: 12, fmt: "int", total: "sum" }], rows: D.axes },
    { name: "الداعيات", title: "الداعيات", sub, cols: [{ h: "م", k: "i", w: 5, fmt: "int" }, { h: "الداعية", k: "name", w: 28, total: "الإجمالي" }, { h: "المحاضرات", k: "n", w: 12, fmt: "int", total: "sum" }, { h: "متوسط التقييم", k: "rt", w: 14, fmt: "dec", total: "avg" }], rows: num(D.speakers) }]; }
  return xlsx(sheets, brand);
}
async function pdfOf(BR, url) {
  const acq = await BR.fetch("https://fake.host/v1/acquire"); if (!acq.ok) throw new Error("acquire " + acq.status);
  const { sessionId } = await acq.json();
  const res = await BR.fetch("https://fake.host/v1/connectDevtools?browser_session=" + sessionId, { headers: { Upgrade: "websocket" } });
  const ws = res.webSocket; if (!ws) throw new Error("no websocket"); ws.accept();
  let id = 0, buf = [], need = -1; const pend = new Map();
  ws.addEventListener("message", (ev) => { if (typeof ev.data === "string") return; const u = new Uint8Array(ev.data); if (need < 0) { need = new DataView(u.buffer, u.byteOffset).getUint32(0, true); buf = [u.slice(HS)]; } else buf.push(u); const got = buf.reduce((s, x) => s + x.length, 0); if (got < need) return; const all = new Uint8Array(got); let o = 0; for (const x of buf) { all.set(x, o); o += x.length; } need = -1; buf = []; const m = JSON.parse(new TextDecoder().decode(all)); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); } });
  const ping = setInterval(() => { try { ws.send("ping"); } catch (e) {} }, 1000);
  const cmd = (method, params = {}, sid) => new Promise((ok, no) => { const i = ++id; pend.set(i, { res: ok, rej: no }); for (const c of toChunks(JSON.stringify({ id: i, method, params, ...(sid ? { sessionId: sid } : {}) }))) ws.send(c); setTimeout(() => { if (pend.has(i)) { pend.delete(i); no(new Error("timeout " + method)); } }, 45000); });
  try {
    const { targetId } = await cmd("Target.createTarget", { url: "about:blank" });
    const { sessionId: s } = await cmd("Target.attachToTarget", { targetId, flatten: true });
    await cmd("Page.enable", {}, s); await cmd("Page.navigate", { url }, s);
    const t0 = Date.now();
    while (Date.now() - t0 < 25000) { const q = await cmd("Runtime.evaluate", { expression: "document.readyState==='complete' && window.READY===true", returnByValue: true }, s); if (q.result && q.result.value === true) break; await new Promise((z) => setTimeout(z, 300)); }
    await new Promise((z) => setTimeout(z, 300));
    const { data } = await cmd("Page.printToPDF", { printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true, headerTemplate: "<div></div>", footerTemplate: "<div style=\"width:100%;font-size:8px;text-align:center;color:#6b7280;font-family:Arial\"><span class=\"pageNumber\"></span> / <span class=\"totalPages\"></span></div>", marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0 }, s);
    await cmd("Target.closeTarget", { targetId }).catch(() => {});
    return Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  } finally { clearInterval(ping); try { ws.close(); } catch (e) {} }
}
function repRange(url) {
  const td = today(), f = String(url.searchParams.get("from") || ""), t = String(url.searchParams.get("to") || "");
  const ok = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d);
  let from = ok(f) ? f : null, to = ok(t) ? t : null;
  if (!from) { let d = td; const m = hp(td).m; while (hp(addD(d, -1)).m === m) d = addD(d, -1); from = d; }
  if (!to) to = td;
  if (from > to) [from, to] = [to, from];
  return { from, to };
}
async function repRoutes(req, env, ctx, p, m, url) {
  if (p === "/rep") return asset(env, ctx, "rep.html", "text/html; charset=utf-8");
  if (p === "/api/rep/view") {
    const kind = String(url.searchParams.get("kind") || ""), from = String(url.searchParams.get("from") || ""), to = String(url.searchParams.get("to") || ""), e = +url.searchParams.get("e") || 0;
    if (!REP_KINDS[kind] || e < Date.now() || url.searchParams.get("k") !== (await sigK(env, "rv|" + kind + "|" + from + "|" + to + "|" + e))) return E("رابط منتهٍ أو غير صالح", 403);
    return J(await repData(env, kind, from, to));
  }
  if (p === "/api/attend" && m === "POST") {
    let b = {}; try { b = await req.json(); } catch (e) {}
    const d = String(b.date || ""), td = today(), hr = +now().slice(11, 13);
    if (d !== td) return E("يُسجَّل الحضور يوم المحاضرة فقط");
    if (hr < 18 || hr > 22) return E("يُسجَّل الحضور وقت اللقاء فقط (بعد المغرب)");
    const l = await env.DB.prepare("SELECT * FROM lectures WHERE stage='ready' AND (wed=? OR (day='tue' AND wed=?))").bind(d, addD(d, 1)).first(); if (!l) return E("لا توجد محاضرة الليلة");
    const vh = (await sha((req.headers.get("cf-connecting-ip") || "") + "|" + (req.headers.get("user-agent") || "") + "|" + String(b.dev || "") + "|" + d)).slice(0, 24);
    await env.DB.prepare("INSERT OR IGNORE INTO att(lid,vh,at) VALUES(?,?,?)").bind(l.id, vh, now()).run();
    const n = (await env.DB.prepare("SELECT COUNT(*) n FROM att WHERE lid=?").bind(l.id).first()).n;
    return J({ ok: true, n });
  }
  if (p === "/api/rep/sum" || p === "/rep/pdf" || p === "/rep/xlsx") {
    const w = await who(req, env); if (!w) return p.startsWith("/api") ? E("يلزم الدخول", 401) : Response.redirect(SITE + "/go", 302);
    const kinds = Object.keys(REP_KINDS).filter((k) => REP_KINDS[k].some((r) => w.roles.includes(r)));
    const kind = String(url.searchParams.get("kind") || kinds[0] || ""); if (!kinds.includes(kind)) return E("لا تملك صلاحية هذا التقرير", 403);
    const { from, to } = repRange(url);
    if (p === "/api/rep/sum") return J(Object.assign(await repData(env, kind, from, to), { kinds }));
    const name = (kind === "permits" ? "سجل الفسوح" : "تقرير اللقاء الأسبوعي") + " " + from + " - " + to;
    if (p === "/rep/xlsx") { const out = await repXlsx(env, await repData(env, kind, from, to)); return new Response(out, { headers: { "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "content-disposition": "attachment; filename=\"liqaa-report.xlsx\"; filename*=UTF-8''" + encodeURIComponent(name + ".xlsx"), "cache-control": "no-store" } }); }
    if (!env.BR) return E("خدمة PDF غير متاحة", 503);
    if (!(await limit(env, "pdf|" + w.phone, 20, 3600))) return E("طلبات كثيرة، حاول بعد قليل", 429);
    const e = Date.now() + 5 * 60e3, k = await sigK(env, "rv|" + kind + "|" + from + "|" + to + "|" + e);
    try { const pdf = await pdfOf(env.BR, SITE + "/rep?kind=" + kind + "&from=" + from + "&to=" + to + "&e=" + e + "&k=" + k); return new Response(pdf, { headers: { "content-type": "application/pdf", "content-disposition": "inline; filename=\"liqaa-report.pdf\"; filename*=UTF-8''" + encodeURIComponent(name + ".pdf"), "cache-control": "no-store" } }); }
    catch (x) { console.log("pdf", x.message); return E("تعذّر إنشاء PDF، حاول مرة أخرى", 502); }
  }
  return null;
}
async function attRemind(env) {
  const td = today(), c = await person(env, "coord"); if (!c) return;
  const L = (await env.DB.prepare("SELECT * FROM lectures WHERE stage='ready' AND test=0 AND attendees IS NULL AND wed BETWEEN ? AND ?").bind(addD(td, -8), td).all()).results.filter((l) => realDate(l) < td);
  for (const l of L) {
    if (await S(env, "attrem_" + l.id)) continue;
    const n = (await env.DB.prepare("SELECT COUNT(*) n FROM att WHERE lid=?").bind(l.id).first()).n;
    await send(env, c.phone, "📝 لم يُسجَّل عدد الحاضرات لمحاضرة «" + l.title + "» للأستاذة " + l.name + " (" + when(l) + ")." + (n ? " سجّلت " + n + " حاضرة حضورها من صفحة المحاضرة." : "") + "\nسجّليه من هنا:\n" + SITE + "/go", "تحديث المنسقة", l.id);
    await setS(env, "attrem_" + l.id, now());
  }
}
