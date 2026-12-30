// بوابة مركز آيات للتدريب القرآني — نسخة تجريبية. لا يوجد في هذا العامل أي ربط لإرسال رسائل.
const J=(o,s=200,h={})=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...h}});
const SEC={'x-robots-tag':'noindex, nofollow','x-content-type-options':'nosniff','referrer-policy':'no-referrer','x-frame-options':'DENY','strict-transport-security':'max-age=31536000','content-security-policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; form-action 'self'; base-uri 'none'"};
let DEMO=false;const page=h=>new Response(DEMO?h.replace('<html ','<html data-demo '):h,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-cache',...SEC}});
const bin=(b,t)=>new Response(Uint8Array.from(atob(b),c=>c.charCodeAt(0)),{headers:{'content-type':t,'cache-control':'public, max-age=604800'}});
const rnd=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>x.toString(16).padStart(2,'0')).join('');
const T=(s,n=120)=>String(s??'').replace(/[\u200e\u200f\u202a-\u202e]/g,'').trim().replace(/\s+/g,' ').slice(0,n);
const digits=x=>String(x||'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c));
const phone=x=>{let d=digits(x).replace(/\D/g,'');if(d.startsWith('00'))d=d.slice(2);if(/^05\d{8}$/.test(d))d='966'+d.slice(1);else if(/^5\d{8}$/.test(d))d='966'+d;return /^\d{10,15}$/.test(d)?d:''};
const today=()=>new Date(Date.now()+108e5).toISOString().slice(0,10);
const isDay=d=>/^\d{4}-\d\d-\d\d$/.test(d||'')&&!isNaN(Date.parse(d));
const ip=r=>r.headers.get('cf-connecting-ip')||'local';
async function limit(env,k,max,min){const w=Math.floor(Date.now()/(min*6e4));const r=await env.DB.prepare('INSERT INTO hits(k,w,n) VALUES(?,?,1) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN w=excluded.w THEN n+1 ELSE 1 END,w=excluded.w RETURNING n').bind(k,w).first();return r.n<=max}
const same=(a,b)=>{a=String(a);b=String(b);let x=a.length^b.length;for(let i=0;i<b.length;i++)x|=(a.charCodeAt(i)||0)^b.charCodeAt(i);return x===0};
async function authed(req,env){const t=(req.headers.get('cookie')||'').match(/(?:^|; )ay=([0-9a-f]{48})/);return !!t&&!!await env.DB.prepare('SELECT 1 FROM sessions WHERE t=? AND exp>?').bind(t[1],Date.now()).first()}
const CAT={t:'طالبة',b:'طالب',w:'امرأة',h:'عاملة منزلية',v:'من أهل القرى'},TIMES=['بعد العصر','بعد المغرب','كلاهما مناسب'];
const prog=r=>r&&{...r,cats:(r.cats||'').split(',').filter(Boolean),fields:JSON.parse(r.fields||'[]')};
const num=(v,max)=>{v=digits(v).replace(/[٫,]/g,'.').trim();if(v==='')return 0;return /^\d{1,4}(\.\d{1,2})?$/.test(v)&&+v<=max?+v:null};
function pf(b){return{cats:(Array.isArray(b.cats)?b.cats:[]).filter(c=>CAT[c]).join(),minn:Math.min(50,Math.max(1,parseInt(b.minn)||8)),pin:b.pin?1:0,name:T(b.name),audience:T(b.audience,300),goal:T(b.goal,1200),mode:T(b.mode,200),period:T(b.period,200),status:['open','soon','closed','hidden'].includes(b.status)?b.status:'hidden',days:Math.min(365,Math.max(0,parseInt(b.days)||0)),pct:Math.min(100,Math.max(1,parseInt(b.pct)||70)),seats:Math.max(0,parseInt(b.seats)||0),fields:JSON.stringify((Array.isArray(b.fields)?b.fields:[]).slice(0,10).map((f,i)=>({k:/^[a-z]{1,12}$/.test(f.k)?f.k:'x'+String.fromCharCode(97+i),label:T(f.label,80),en:T(f.en,80),type:f.type==='select'?'select':'text',opts:(f.opts||[]).slice(0,60).map(o=>T(o,80)).filter(Boolean),req:!!f.req,...(f.type==='select'&&f.no&&T(f.no.o)&&T(f.no.m)?{no:{o:T(f.no.o,80),m:T(f.no.m,300)}}:{})})).filter(f=>f.label))}}
// أيام الحضور ÷ أيام البرنامج المخططة، وإن لم تُحدَّد فأيام الحلقة التي حُضّرت فعلًا
const REGS=`SELECT r.*,p.name pname,p.pct,p.days pdays,g.name gname,t.name tname,(SELECT COUNT(*) FROM att a WHERE a.rid=r.id AND a.st='p') present,(SELECT COUNT(DISTINCT a.day) FROM att a JOIN regs q ON q.id=a.rid WHERE q.gid=r.gid) held,(SELECT code FROM certs c WHERE c.rid=r.id AND c.ok=1) cert FROM regs r JOIN programs p ON p.id=r.pid LEFT JOIN groups g ON g.id=r.gid LEFT JOIN teachers t ON t.id=g.tid`;
const calc=r=>{const tot=r.pdays||r.held||0,rate=tot?Math.min(100,Math.round(r.present/tot*100)):0;return{...r,extra:JSON.parse(r.extra||'{}'),total:tot,rate,due:tot>0&&r.present*100>=tot*r.pct}};
async function register(req,env){
 if(!await limit(env,'reg:'+ip(req),30,60))return J({error:'محاولات كثيرة، حاولي بعد ساعة'},429);
 const b=await req.json().catch(()=>({})),p=prog(await env.DB.prepare('SELECT * FROM programs WHERE id=?').bind(+b.pid||0).first());
 if(!p||p.status!=='open')return J({error:'التسجيل في هذا البرنامج غير متاح'},409);
 const name=T(b.name),ph=phone(b.phone);if(name.split(' ').length<2)return J({error:'اكتبي الاسم ثنائيًا على الأقل'},400);if(!ph)return J({error:'رقم الجوال غير صحيح'},400);
 if(!b.ok)return J({error:'يلزم الموافقة على حفظ البيانات'},400);
 const x={};for(const f of p.fields){const v=T((b.extra||{})[f.k],120);if(f.no&&v===f.no.o)return J({error:f.no.m},400);if(f.req&&!v)return J({error:'أكملي خانة: '+f.label},400);if(v&&f.type==='select'&&!f.opts.includes(v))return J({error:'اختيار غير صحيح: '+f.label},400);if(v)x[f.k]=v}
 const cat=/^طالب /.test(x.grade||'')?'b':/^طالبة /.test(x.grade||'')?'t':p.cats.length<2?p.cats[0]||'':p.cats.includes(b.cat)?b.cat:null;if(cat===null)return J({error:'اختاري الفئة'},400);
 const r=await env.DB.prepare("INSERT OR IGNORE INTO regs(pid,name,phone,extra,created,st,cat) SELECT ?1,?2,?3,?4,datetime('now'),'new',?6 WHERE ?5=0 OR (SELECT COUNT(*) FROM regs WHERE pid=?1 AND st!='no')<?5").bind(p.id,name,ph,JSON.stringify(x),p.seats,cat).run();
 if(r.meta.changes)return J({ok:1});
 const ex=await env.DB.prepare('SELECT 1 FROM regs WHERE pid=? AND phone=? AND name=?').bind(p.id,ph,name).first();return ex?J({ok:1,already:1}):J({error:'اكتمل العدد في هذا البرنامج'},409)}
async function interest(req,env){
 if(!await limit(env,'int:'+ip(req),20,60))return J({error:'محاولات كثيرة، حاولي بعد ساعة'},429);
 const b=await req.json().catch(()=>({})),name=T(b.name),ph=phone(b.phone);if(name.split(' ').length<2)return J({error:'اكتبي الاسم ثنائيًا على الأقل'},400);if(!ph)return J({error:'رقم الجوال غير صحيح'},400);
 if(!CAT[b.cat])return J({error:'اختاري الفئة'},400);if(!TIMES.includes(b.time))return J({error:'اختاري الوقت المناسب'},400);if(!b.ok)return J({error:'يلزم الموافقة على حفظ البيانات'},400);
 const p=await env.DB.prepare("SELECT id FROM programs WHERE id=? AND status!='hidden'").bind(+b.pid||0).first();
 await env.DB.prepare("INSERT INTO interest(name,phone,cat,time,place,pid,created) VALUES(?,?,?,?,?,?,datetime('now')) ON CONFLICT(phone,name) DO UPDATE SET cat=excluded.cat,time=excluded.time,place=excluded.place,pid=excluded.pid,done=0").bind(name,ph,b.cat,b.time,T(b.place,80),p?p.id:null).run();return J({ok:1})}
async function newCert(env,kind,rid,tid,pid,name,data){const code=rnd(6);const r=await env.DB.prepare("INSERT OR IGNORE INTO certs(code,kind,rid,tid,pid,name,data,created,ok) VALUES(?,?,?,?,?,?,?,?,1)").bind(code,kind,rid,tid,pid,name,JSON.stringify(data),today()).run();return r.meta.changes}
async function teacher(req,env,key,act){
 const t=await env.DB.prepare('SELECT id,name FROM teachers WHERE key=? AND active=1').bind(key).first();if(!t)return J({error:'الرابط غير صالح'},404);
 if(!act){const day=isDay(new URL(req.url).searchParams.get('day'))?new URL(req.url).searchParams.get('day'):today();
  const groups=(await env.DB.prepare("SELECT g.id,g.name,g.room,g.plan,p.name||CASE WHEN g.time!='' THEN '، '||g.time ELSE '' END pname FROM groups g JOIN programs p ON p.id=g.pid WHERE g.tid=? ORDER BY g.id").bind(t.id).all()).results;
  const regs=(await env.DB.prepare('SELECT r.id,r.name,r.phone,r.gid,r.extra,a.st,(SELECT COUNT(*) FROM att WHERE rid=r.id AND st=\'p\') present FROM regs r JOIN groups g ON g.id=r.gid LEFT JOIN att a ON a.rid=r.id AND a.day=?2 WHERE g.tid=?1 ORDER BY r.name').bind(t.id,day).all()).results.map(r=>({...r,extra:Object.values(JSON.parse(r.extra||'{}'))}));
  const daily=(await env.DB.prepare('SELECT d.* FROM daily d JOIN groups g ON g.id=d.gid WHERE g.tid=? ORDER BY d.day DESC LIMIT 400').bind(t.id).all()).results;
  return J({teacher:t.name,day,today:today(),groups:groups.map(g=>({...g,plan:JSON.parse(g.plan||'{}')})),regs,daily})}
 if(req.method!=='POST')return J({error:'غير متاح'},405);
 const b=await req.json().catch(()=>({}));
 if(act!=='/att'){const g=await env.DB.prepare('SELECT id FROM groups WHERE id=? AND tid=?').bind(+b.gid||0,t.id).first();if(!g)return J({error:'ليست حلقتك'},403);
  const h=num(b.hifz,2000),r=num(b.mur,2000),l=num(b.til,2000);if(h===null||r===null||l===null)return J({error:'اكتبي عدد الأوجه رقمًا، مثل 3 أو 2.5'},400);
  if(act==='/plan'){await env.DB.prepare('UPDATE groups SET plan=? WHERE id=?').bind(JSON.stringify({text:String(b.text||'').trim().slice(0,3000),hifz:h,mur:r,til:l}),g.id).run();return J({ok:1})}
  if(!isDay(b.day)||b.day>today())return J({error:'التاريخ غير صحيح'},400);
  const n=num(b.n,500);if(!n||n%1)return J({error:'اكتبي عدد الطالبات'},400);
  await env.DB.prepare('INSERT INTO daily(gid,day,n,hifz,mur,til,note) VALUES(?,?,?,?,?,?,?) ON CONFLICT(gid,day) DO UPDATE SET n=excluded.n,hifz=excluded.hifz,mur=excluded.mur,til=excluded.til,note=excluded.note').bind(g.id,b.day,n,h,r,l,T(b.note,300)).run();return J({ok:1})}
 if(!isDay(b.day)||b.day>today())return J({error:'التاريخ غير صحيح'},400);
 const own=await env.DB.prepare('SELECT 1 FROM regs r JOIN groups g ON g.id=r.gid WHERE r.id=? AND g.tid=?').bind(+b.rid||0,t.id).first();if(!own)return J({error:'ليست في حلقتك'},403);
 if(['p','a','e'].includes(b.st))await env.DB.prepare('INSERT INTO att(rid,day,st) VALUES(?,?,?) ON CONFLICT(rid,day) DO UPDATE SET st=excluded.st').bind(+b.rid,b.day,b.st).run();else await env.DB.prepare('DELETE FROM att WHERE rid=? AND day=?').bind(+b.rid,b.day).run();
 return J({ok:1})}
// بيانات وهمية للديمو فقط، ولا تعمل إلا مع DEMO=1
async function seedDemo(D){
 const W='زوم / Zoom',Y='الأمهات والكبيرات: الفاتحة وقصار السور',Z='الطالبات: مراجعة جزء عمّ',X=[
 [1,'Siti Aminah',{nation:'Indonesia',lang:'Bahasa Indonesia',way:W},9],[1,'Maria Santos',{nation:'Philippines',lang:'Filipino',way:W},7],[1,'Fatuma Ali',{nation:'Kenya',lang:'Kiswahili',way:'اتصال مباشر / Phone call'},5],[1,'Nasima Begum',{nation:'Bangladesh',lang:'বাংলা',way:W},-1],
 [2,'أحمد سالم',{grade:'طالب – الأول الابتدائي',guardian:'سالم محمد'},8],[2,'لين فهد',{grade:'طالبة – الرابع الابتدائي',guardian:'فهد علي'},10],[2,'جود ناصر',{grade:'طالبة – الأول المتوسط',guardian:'ناصر حسن'},6],[2,'ريم خالد',{grade:'طالبة – الثاني الابتدائي',guardian:'خالد عمر'},-1],
 [3,'سعاد عودة',{village:'نبط',track:Y},9],[3,'نورة سعد',{village:'الهيم',track:Z},7],[3,'عائشة مبارك',{village:'النجف',track:Y},4],[3,'شهد عبدالله',{village:'نبط',track:Z},10],[3,'مريم حامد',{village:'الفقعلي',track:Y},-1]];
 const q=['interest','daily','ads','att','certs','regs','groups','teachers','programs'].map(t=>D.prepare('DELETE FROM '+t));
 for(const p of A.seed)q.push(D.prepare("INSERT INTO programs(name,audience,goal,mode,period,status,days,pct,seats,cats,fields) VALUES(?,?,?,?,'تجربة لعشرة أيام','open',10,70,0,?,?)").bind(p.name,p.audience,p.goal,p.mode,p.cats.join(),JSON.stringify(p.fields)));
 ['منى الجهني','أمل الحربي','هدى الرفاعي'].forEach(n=>q.push(D.prepare('INSERT INTO teachers(name,key,active) VALUES(?,?,1)').bind(n,rnd(10))));
 [[1,'حلقة الفاتحة للعاملات',1,TIMES[0]],[2,'حلقة الصفوف الأولية',2,TIMES[1]],[3,'حلقة قرى نبط والهيم',3,TIMES[0]]].forEach(g=>q.push(D.prepare('INSERT INTO groups(pid,name,tid,time) VALUES(?,?,?,?)').bind(...g)));
 q.push(D.prepare('UPDATE groups SET plan=? WHERE id=3').bind(JSON.stringify({text:'إتقان سورة الفاتحة في الأسبوع الأول، ثم قصار السور من الناس إلى الضحى، مع مراجعة يومية.',hifz:4,mur:6,til:8})));
 for(let k=1;k<=6;k++)for(const[g,n,h,r,l]of[[1,3,2,3,5],[2,3,4,5,6],[3,4,3,6,8]])q.push(D.prepare('INSERT INTO daily VALUES(?,?,?,?,?,?,?)').bind(g,new Date(Date.now()+108e5-k*864e5).toISOString().slice(0,10),n,h+k%2,r+k%3,l-k%2,''));
 // اثنتا عشرة طالبة مقبولة بلا حلقة، لتجربة اقتراح ضم الصفين الثاني والثالث
 'رهف سعيد,دانة ماجد,غلا حمد,تالا يوسف,وسن عادل,لمار بدر,جنى راشد,سما وليد,حلا زياد,ميار صالح,رند فيصل,شوق نايف'.split(',').forEach((n,i)=>X.push([2,n,{grade:'طالبة – '+(i<5?'الثاني':'الثالث')+' الابتدائي',guardian:n.split(' ')[1]+' محمد'},-2]));
 X.forEach(([p,n,x,d],i)=>{x.time=p==1?A.seed[0].fields.at(-1).opts[i%2]:TIMES[i%3?0:1];q.push(D.prepare("INSERT INTO regs(pid,name,phone,extra,gid,created,st,cat) VALUES(?,?,?,?,?,datetime('now'),?,?)").bind(p,n,'9665000000'+(i+10),JSON.stringify(x),d<0?null:p,d==-1?'new':'ok',p==1?'h':p==3?'v':/^طالب /.test(x.grade)?'b':'t'));if(d>=0)for(let k=1;k<=10;k++)q.push(D.prepare('INSERT INTO att VALUES(?,?,?)').bind(i+1,new Date(Date.now()+108e5-(11-k)*864e5).toISOString().slice(0,10),k<=d?'p':k%2?'a':'e'))});
 q.push(D.prepare("INSERT INTO certs VALUES(?,'att',9,NULL,3,'سعاد عودة',?,?,1)").bind(rnd(6),JSON.stringify({program:A.seed[2].name,days:9}),today()));
 q.push(D.prepare("INSERT INTO interest(name,phone,cat,time,place,created) VALUES('أم خالد الجهني','966500000090','w',?,'ينبع البحر',datetime('now'))").bind(TIMES[1]));
 await D.batch(q)}
async function admin(req,env,p,m){
 const D=env.DB,b=m==='GET'?{}:await req.json().catch(()=>({}));let x;
 if(p==='all'&&m==='GET'){const [a,g,t,r,c,y,w]=await D.batch([D.prepare('SELECT p.*,(SELECT v FROM ads WHERE pid=p.id) ad FROM programs p ORDER BY p.id'),D.prepare('SELECT g.*,(SELECT COUNT(*) FROM regs WHERE gid=g.id) n FROM groups g ORDER BY g.id'),D.prepare('SELECT * FROM teachers WHERE active=1 ORDER BY id'),D.prepare(REGS+' ORDER BY r.id DESC'),D.prepare('SELECT c.*,p.name pname FROM certs c JOIN programs p ON p.id=c.pid ORDER BY c.created DESC,c.rowid DESC'),D.prepare('SELECT * FROM daily ORDER BY day DESC,gid LIMIT 5000'),D.prepare('SELECT i.*,p.name pname FROM interest i LEFT JOIN programs p ON p.id=i.pid ORDER BY i.done,i.id DESC')]);
  return J({cats:CAT,times:TIMES,interest:w.results,programs:a.results.map(prog),daily:y.results,groups:g.results.map(z=>({...z,plan:JSON.parse(z.plan||'{}')})),teachers:t.results,regs:r.results.map(calc),certs:c.results.map(c=>({...c,data:undefined}))})}
 if(m!=='POST')return J({error:'غير موجود'},404);
 if(p==='program'){const f=pf(b);if(!f.name)return J({error:'اكتبي اسم البرنامج'},400);const k=Object.keys(f),v=Object.values(f);
  if(b.id)await D.prepare(`UPDATE programs SET ${k.map(z=>z+'=?').join()} WHERE id=?`).bind(...v,+b.id).run();else x=await D.prepare(`INSERT INTO programs(${k.join()}) VALUES(${k.map(()=>'?').join()})`).bind(...v).run();return J({ok:1,id:+b.id||x.meta.last_row_id})}
 if(p==='ad'){const id=+b.id||0;if(!await D.prepare('SELECT 1 FROM programs WHERE id=?').bind(id).first())return J({error:'البرنامج غير موجود'},404);
  if(!b.img){await D.prepare('DELETE FROM ads WHERE pid=?').bind(id).run();return J({ok:1})}
  const im=String(b.img);if(!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(im)||im.length>1300000)return J({error:'تعذّر قبول الصورة، جرّبي صورة أخرى'},400);
  await D.prepare('INSERT INTO ads(pid,img,v) VALUES(?,?,?) ON CONFLICT(pid) DO UPDATE SET img=excluded.img,v=excluded.v').bind(id,im.slice(23),Date.now()).run();return J({ok:1})}
 if(p==='teacher'){const n=T(b.name);if(n.split(' ').length<2)return J({error:'اكتبي اسم المعلمة ثنائيًا على الأقل'},400);await D.prepare('INSERT INTO teachers(name,key,active) VALUES(?,?,1)').bind(n,rnd(10)).run();return J({ok:1})}
 if(p==='teacher-key'){await D.prepare('UPDATE teachers SET key=? WHERE id=?').bind(rnd(10),+b.id).run();return J({ok:1})}
 if(p==='teacher-del'){await D.batch([D.prepare('UPDATE teachers SET active=0,key=? WHERE id=?').bind(rnd(10),+b.id),D.prepare('UPDATE groups SET tid=NULL WHERE tid=?').bind(+b.id)]);return J({ok:1})}
 if(p==='group'){const n=T(b.name),room=T(b.room,300);if(!n||!+b.pid)return J({error:'اكتبي اسم الحلقة واختاري البرنامج'},400);if(room&&!/^https:\/\//.test(room))return J({error:'رابط القاعة يبدأ بـ https://'},400);
  if(b.id)await D.prepare('UPDATE groups SET name=?,tid=?,room=?,time=? WHERE id=?').bind(n,+b.tid||null,room,TIMES.includes(b.time)?b.time:'',+b.id).run();else x=await D.prepare('INSERT INTO groups(pid,name,tid,room,time) VALUES(?,?,?,?,?)').bind(+b.pid,n,+b.tid||null,room,TIMES.includes(b.time)?b.time:'').run();return J({ok:1,id:+b.id||x.meta.last_row_id})}
 if(p==='st'){if(!['new','ok','wait','no'].includes(b.st))return J({error:'قرار غير معروف'},400);let n=0;for(const id of (b.ids||[]).slice(0,300))n+=(await D.prepare("UPDATE regs SET st=?1,gid=CASE WHEN ?1='ok' THEN gid END WHERE id=?2").bind(b.st,+id).run()).meta.changes;return J({n})}
 if(p==='int-done'){await D.prepare('UPDATE interest SET done=1-done WHERE id=?').bind(+b.id).run();return J({ok:1})}
 if(p==='int-del'){await D.prepare('DELETE FROM interest WHERE id=?').bind(+b.id).run();return J({ok:1})}
 if(p==='assign'){const g=+b.gid||null;let n=0;for(const id of (b.ids||[]).slice(0,300)){const r=g?await D.prepare("UPDATE regs SET gid=?1 WHERE id=?2 AND st='ok' AND pid=(SELECT pid FROM groups WHERE id=?1)").bind(g,+id).run():await D.prepare('UPDATE regs SET gid=NULL WHERE id=?').bind(+id).run();n+=r.meta.changes}return J({n})}
 if(p==='reg-del'){await D.batch([D.prepare('DELETE FROM att WHERE rid=?').bind(+b.id),D.prepare('DELETE FROM certs WHERE rid=?').bind(+b.id),D.prepare('DELETE FROM regs WHERE id=?').bind(+b.id)]);return J({ok:1})}
 if(p==='issue'){const rs=(await D.prepare(REGS+' WHERE r.pid=?').bind(+b.pid).all()).results.map(calc).filter(r=>r.due&&!r.cert);let n=0;for(const r of rs)n+=await newCert(env,'att',r.id,null,r.pid,r.name,{program:r.pname,days:r.present,male:/^طالب /.test(r.extra.grade||'')});return J({n})}
 if(p==='thanks'){x=await D.prepare('SELECT t.id,t.name,p.id pid,p.name pname FROM teachers t JOIN groups g ON g.tid=t.id JOIN programs p ON p.id=g.pid WHERE t.id=? AND p.id=?').bind(+b.tid,+b.pid).first();if(!x)return J({error:'المعلمة ليست في هذا البرنامج'},400);return J({n:await newCert(env,'thx',null,x.id,x.pid,x.name,{program:x.pname})})}
 if(p==='reset'){if(!DEMO)return J({error:'غير متاح'},403);await seedDemo(D);return J({ok:1})}
 if(p==='cert-del'){await D.prepare('DELETE FROM certs WHERE code=?').bind(T(b.code)).run();return J({ok:1})}
 return J({error:'غير موجود'},404)}
export default{async fetch(req,env){const u=new URL(req.url),p=u.pathname,m=req.method;let x;DEMO=env.DEMO==='1';
 try{
 if(m!=='GET'&&m!=='POST')return J({error:'غير متاح'},405);
 if(m==='POST'&&req.headers.get('origin')!==u.origin)return J({error:'مصدر غير مسموح'},403);
 if(p==='/logo.png')return bin(A.logo,'image/png');
 if(x=p.match(/^\/f\/(a4|a7|l4|l7|k7|a8)\.woff2$/))return bin(A[x[1]],'font/woff2');
 if(x=p.match(/^\/ad\/(\d+)$/)){const r=await env.DB.prepare('SELECT a.img,p.status FROM ads a JOIN programs p ON p.id=a.pid WHERE a.pid=?').bind(+x[1]).first();if(!r||(r.status==='hidden'&&!await authed(req,env)))return J({error:'غير موجود'},404);const o=bin(r.img,'image/jpeg');o.headers.set('x-content-type-options','nosniff');if(r.status==='hidden')o.headers.set('cache-control','no-store');return o}
 if(p==='/robots.txt')return new Response('User-agent: *\nDisallow: /');
 if(p==='/'||p==='/interest'||/^\/p\/\d+$/.test(p))return page(A.pub);
 if(p==='/admin')return page(A.admin);
 if(/^\/t\/[0-9a-f]{20}$/.test(p))return page(A.teacher);
 if(/^\/c\/[0-9a-f]{12}$/.test(p))return page(A.cert);
 if(p==='/api/programs')return J({cats:CAT,times:TIMES,items:(await env.DB.prepare("SELECT p.id,p.name,p.audience,p.goal,p.mode,p.period,p.status,p.fields,p.seats,p.pin,p.cats,(SELECT v FROM ads WHERE pid=p.id) ad,(SELECT COUNT(*) FROM regs WHERE pid=p.id AND st!='no') n FROM programs p WHERE status!='hidden' ORDER BY p.pin DESC,p.id").all()).results.map(r=>{const q=prog(r);q.full=q.seats>0&&q.n>=q.seats;delete q.n;return q})});
 if(p==='/api/register'&&m==='POST')return register(req,env);
 if(p==='/api/interest'&&m==='POST')return interest(req,env);
 if(x=p.match(/^\/api\/cert\/([0-9a-f]{12})$/)){const c=await env.DB.prepare('SELECT kind,name,data,created,code FROM certs WHERE code=? AND ok=1').bind(x[1]).first();return c?J({...c,data:JSON.parse(c.data)}):J({error:'لا توجد شهادة بهذا الرمز'},404)}
 if(x=p.match(/^\/api\/t\/([0-9a-f]{20})(\/att|\/daily|\/plan)?$/))return teacher(req,env,x[1],x[2]);
 if(p==='/api/login'&&m==='POST'){if(!await limit(env,'login:'+ip(req),8,15))return J({error:'محاولات كثيرة، حاولي بعد ربع ساعة'},429);const b=await req.json().catch(()=>({}));if(!(b.key?env.LINK_KEY&&same(b.key,env.LINK_KEY):env.ADMIN_PIN&&same(digits(b.pin).trim(),env.ADMIN_PIN)))return J({error:'الرمز غير صحيح'},401);const t=rnd(24);await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE exp<?').bind(Date.now()),env.DB.prepare('INSERT INTO sessions(t,exp) VALUES(?,?)').bind(t,Date.now()+432e5)]);return J({ok:1},200,{'set-cookie':`ay=${t}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200`})}
 if(p.startsWith('/api/a/')){if(!await authed(req,env))return J({error:'الدخول مطلوب'},401);return admin(req,env,p.slice(7),m)}
 return J({error:'غير موجود'},404)
 }catch(e){console.error(e);return J({error:'خطأ في الخادم'},500)}
}};
