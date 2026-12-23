import {Miniflare} from 'miniflare';import {chromium} from 'playwright';import fs from 'fs';import assert from 'assert';
const mf=new Miniflare({modules:true,script:fs.readFileSync('dist/worker.js','utf8'),compatibilityDate:'2025-01-01',d1Databases:['DB'],bindings:{ADMIN_PIN:'11223344',DEMO:'1',LINK_KEY:'ab'.repeat(16)},port:8799});
const O=(await mf.ready).origin,db=await mf.getD1Database('DB');for(const s of fs.readFileSync('dist/init.sql','utf8').split(/;\n/).filter(x=>x.trim()))await db.prepare(s).run();
let ck='';const post=async(p,b,o=O)=>{const r=await fetch(O+p,{method:'POST',headers:{'content-type':'application/json',origin:o,cookie:ck},body:JSON.stringify(b)});return{s:r.status,j:await r.json(),c:r.headers.get('set-cookie')}},get=async p=>{const r=await fetch(O+p,{headers:{cookie:ck}});return{s:r.status,j:await r.json()}};
let n=0;const ok=(c,t)=>{assert(c,t);console.log('✓',t);n++};
ok((await get('/api/a/all')).s==401,'اللوحة مغلقة بلا دخول');ok((await post('/api/login',{pin:'1'})).s==401,'رمز خاطئ مرفوض');
const R=(pid,name,extra,phone='0500000001')=>post('/api/register',{pid,name,phone,extra,ok:1});
ok((await R(3,'سارة تجربة',{})).s==400,'القرية إلزامية');ok((await R(3,'سارة تجربة',{village:'جدة',track:'x'})).s==400,'قرية خارج القائمة مرفوضة');
const V={village:'نبط',track:'الطالبات: مراجعة جزء عمّ'};for(const x of['سارة تجربة','نورة تجربة','هند تجربة'])ok((await R(3,x,V)).j.ok,'تسجيل '+x);ok((await R(3,'سارة تجربة',V)).j.already,'منع التكرار، وقبول الأخوات بجوال واحد');
ok((await R(2,'أحمد تجربة',{grade:'طالب – الأول الابتدائي',guardian:'ولي تجربة'})).j.ok,'تسجيل الإتقان');ok((await R(1,'Siti Test',{nation:'Indonesia',lang:'Bahasa Indonesia',way:'زوم / Zoom'})).j.ok,'تسجيل العاملات');
ok((await post('/api/register',{},'https://evil.test')).s==403,'مصدر غريب مرفوض');
const l=await post('/api/login',{pin:'١١٢٢٣٣٤٤'});ok(l.j.ok,'الدخول بأرقام عربية');ck=l.c.split(';')[0];
await post('/api/a/teacher',{name:'معلمة تجربة'});await post('/api/a/teacher',{name:'أخرى تجربة'});await post('/api/a/group',{pid:3,name:'حلقة نبط',tid:1});
let d=(await get('/api/a/all')).j;const id=x=>d.regs.find(r=>r.name==x).id;const ids=['سارة تجربة','نورة تجربة','هند تجربة'].map(id);
ok((await post('/api/a/assign',{ids:[...ids,id('أحمد تجربة')],gid:1})).j.n==3,'التوزيع يرفض مسجلة من برنامج آخر');
await post('/api/a/program',{...d.programs[2],days:10});const K=d.teachers[0].key,K2=d.teachers[1].key;
const day=i=>new Date(Date.now()-i*864e5).toISOString().slice(0,10);for(let i=0;i<10;i++){await post(`/api/t/${K}/att`,{rid:ids[0],day:day(i),st:'p'});await post(`/api/t/${K}/att`,{rid:ids[1],day:day(i),st:i<7?'p':'a'});await post(`/api/t/${K}/att`,{rid:ids[2],day:day(i),st:i<6?'p':'e'})}
ok((await post(`/api/t/${K2}/att`,{rid:ids[0],day:day(0),st:'a'})).s==403,'معلمة أخرى لا تعدّل حلقة غيرها');ok((await post(`/api/t/${K}/att`,{rid:ids[0],day:'2030-01-01',st:'p'})).s==400,'يوم مستقبلي مرفوض');
d=(await get('/api/a/all')).j;const due=x=>d.regs.find(r=>r.name==x).due;ok(due('سارة تجربة')&&due('نورة تجربة')&&!due('هند تجربة'),'70% مستحقة و60% غير مستحقة');
ok((await post('/api/a/issue',{pid:3})).j.n==2,'صدرت شهادتان');ok((await post('/api/a/issue',{pid:3})).j.n==0,'لا تكرار للشهادات');ok((await post('/api/a/thanks',{tid:1,pid:3})).j.n==1,'شهادة شكر المعلمة');
d=(await get('/api/a/all')).j;const cA=d.certs.find(c=>c.kind=='att').code,cT=d.certs.find(c=>c.kind=='thx').code;
const br=await chromium.launch({executablePath:fs.existsSync('/opt/pw-browsers/chromium')&&fs.statSync('/opt/pw-browsers/chromium').isFile()?'/opt/pw-browsers/chromium':undefined}).catch(async()=>chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux/chrome'}));
const errs=[];const shot=async(p,f,w,h,act,full=true)=>{const c=await br.newContext({viewport:{width:w,height:h}});await c.addCookies([{name:'ay',value:ck.slice(3),url:O}]);const g=await c.newPage();g.on('pageerror',e=>errs.push(p+e));g.on('console',m=>m.type()=='error'&&errs.push(p+m.text()));await g.goto(O+p,{waitUntil:'networkidle'});if(act)await act(g);const o=await g.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(o>0)errs.push(p+' overflow '+o);await g.screenshot({path:'shots/'+f,fullPage:full});if(p.startsWith('/c/'))await g.pdf({path:'shots/'+f+'.pdf',preferCSSPageSize:true,printBackground:true});await c.close()};
await shot('/','home.png',390,844);await shot('/p/1','reg1.png',390,844);await shot('/t/'+K,'teacher.png',390,844,async g=>{await g.click('[data-s=a]');await g.waitForSelector('#e.ok')});await shot('/admin','ov.png',1100,800);
await shot('/admin','regs.png',390,844,async g=>{await g.click('[data-tab=regs]');await g.selectOption('#fp','3')});await shot('/admin','certs.png',1100,800,async g=>{await g.click('[data-tab=certs]');await g.selectOption('#fp','3')});
await shot('/admin','prog.png',1100,900,async g=>{await g.click('[data-tab=progs]');await g.click('[data-a=pedit]');await g.click('dialog button');await g.waitForFunction(()=>document.getElementById('say').textContent);await g.click('[data-a=pedit]')},false);
const p1=(await get('/api/a/all')).j.programs[0];ok(p1.fields[0].en=='Nationality'&&p1.fields[1].opts.length==9,'حفظ البرنامج لا يفسد خاناته');
{const c=await br.newContext(),g=await c.newPage();await g.goto(O+'/admin#k='+'ab'.repeat(16));await g.waitForSelector('.k');ok(!g.url().includes('k='),'الدخول المباشر بالرابط وإخفاء المفتاح من العنوان');const c2=await br.newContext(),h=await c2.newPage();await h.goto(O+'/admin#k='+'cd'.repeat(16));await h.waitForSelector('#p');ok(true,'رابط خاطئ يطلب الرمز');await c.close();await c2.close()}
for(const[n,w]of[['m',390],['d',1200]]){await shot('/','v2home_'+n+'.png',w,844);await shot('/p/3','v2reg_'+n+'.png',w,844);await shot('/admin','v2ov_'+n+'.png',w,844);for(const q of['regs','groups','progs','certs'])await shot('/admin','v2'+q+'_'+n+'.png',w,844,async g=>{await g.click('[data-tab='+q+']');if(await g.$('#fp'))await g.selectOption('#fp','3')});await shot('/t/'+K,'v2t_'+n+'.png',w,844)}
await shot('/c/'+cA,'certA.png',1200,860);await shot('/c/'+cT,'certT.png',1200,860);
ok((await post('/api/a/reset',{})).j.ok,'إعادة بيانات الديمو');d=(await get('/api/a/all')).j;ok(d.regs.length==13&&d.programs.length==3&&d.groups.map(g=>g.n).join()=='3,3,4'&&d.certs.length==1,'بيانات الديمو مكتملة ومترابطة');ok((await(await fetch(O+'/')).text()).includes('<html data-demo '),'لافتة الديمو ظاهرة');
for(let i=0;i<9;i++)var z=await post('/api/login',{pin:'0'});ok(z.s==429,'إيقاف التخمين');
console.log(n,'اختبار؛ أخطاء المتصفح:',errs);await br.close();await mf.dispose();process.exit(0)
