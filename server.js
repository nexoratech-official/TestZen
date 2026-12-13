// TestZen - AI-Powered Online Examination & Proctoring. Run: npm install && npm start  (set ADMIN_PASS to change the admin password)
const express=require('express'),fs=require('fs'),https=require('https'),path=require('path'),os=require('os'),crypto=require('crypto'),{spawn}=require('child_process'),mammoth=require('mammoth'),initSqlJs=require('sql.js'),mingo=require('mingo'),vm=require('vm'),pdf=require('pdf-parse');
if(process.env.DATA_DIR){fs.mkdirSync(process.env.DATA_DIR,{recursive:true});process.chdir(process.env.DATA_DIR)}
const pwFile=[path.join(process.cwd(),'admin-password.txt'),path.join(__dirname,'admin-password.txt')].find(f=>fs.existsSync(f));
// admin-password.txt may hold just the password, or a line like  ADMIN_PASS="MyPassword"  (quotes optional)
const readPw=f=>{try{for(let l of fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'').split(/\r?\n/)){l=l.trim();if(!l||l[0]==='#')continue;const m=l.match(/^(?:set\s+)?ADMIN_PASS\s*=\s*(.*)$/i);if(m)l=m[1].trim();if(l.length>1&&/^(["']).*\1$/.test(l))l=l.slice(1,-1);return l}}catch(e){}return ''};
const ADMIN_PASS=process.env.ADMIN_PASS||(pwFile?readPw(pwFile):'')||'admin123',PORT=process.env.PORT||3000,SPORT=+(process.env.HTTPS_PORT||3443),DB='data.json',WIN=process.platform==='win32';
fs.mkdirSync('photos',{recursive:true});
const db=fs.existsSync(DB)?JSON.parse(fs.readFileSync(DB)):{exams:[],subs:[]};db.faculty=db.faculty||[];db.settings=db.settings||{access:(process.env.ACCESS==='public'?'public':'local'),publicUrl:''};
const save=()=>fs.writeFileSync(DB,JSON.stringify(db));
const app=express(),tokens=new Map(),rid=()=>crypto.randomBytes(4).toString('hex');let HTTPS=0;
// short exam codes (students can paste the code or the link on the common student page)
const CL='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',mkcode=()=>{let c;do{c=Array.from({length:6},()=>CL[crypto.randomInt(CL.length)]).join('')}while(db.exams.some(e=>e.code===c));return c};
const normc=x=>String(x||'').replace(/[^a-z0-9]/gi,'').toUpperCase(),findExam=c=>{const n=normc(c);return n?db.exams.find(e=>e.id.toUpperCase()===n||e.code===n):undefined};
if(db.exams.some(e=>!e.code)){db.exams.forEach(e=>{if(!e.code)e.code=mkcode()});save()}
const hp=(p,s)=>crypto.scryptSync(String(p),s,32).toString('hex');
app.use(express.json({limit:'20mb'}));
// ---- who may open TestZen: 'local' = only devices on the college network / this PC, 'public' = any network (admin switches this in the dashboard) ----
const PROXYH=['x-forwarded-for','x-real-ip','cf-connecting-ip','forwarded','x-forwarded-host'];
const isLocal=q=>{if(PROXYH.some(h=>q.headers[h]))return false;let a=String((q.socket&&q.socket.remoteAddress)||'').replace(/^::ffff:/,'');
 return a==='::1'||/^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a)||/^f[cd][0-9a-f]{2}:/i.test(a)||/^fe80:/i.test(a)};
app.use((q,r,n)=>{if(db.settings.access==='public'||isLocal(q))return n();r.status(403).send('<meta name=viewport content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;max-width:480px;margin:60px auto;padding:0 16px;text-align:center"><h2>This exam is only available on the college network</h2><p>Connect to the college Wi-Fi / LAN and open the link again.</p></body>')});
// student exam links always go to the secure (https) address so phone cameras can open
app.use((q,r,n)=>{if(HTTPS&&!q.secure&&!PROXYH.some(h=>q.headers[h])&&(q.path.startsWith('/e/')||q.path==='/')&&!/^(localhost|127\.)/.test(q.hostname))return r.redirect('https://'+q.hostname+':'+SPORT+q.originalUrl);n()});
const zlib=require('zlib');
app.use((q,r,n)=>{if(!/gzip/.test(q.headers['accept-encoding']||''))return n();const jj=r.json.bind(r);r.json=o=>{const t=JSON.stringify(o);if(t.length<1400)return jj(o);r.set({'Content-Type':'application/json; charset=utf-8','Content-Encoding':'gzip',Vary:'Accept-Encoding'});return r.send(zlib.gzipSync(t))};n()});
const GZC={};
function sendGz(q,r,file){try{const st=fs.statSync(file);let c=GZC[file];if(!c||c.m!==st.mtimeMs){const raw=fs.readFileSync(file);c=GZC[file]={m:st.mtimeMs,raw,gz:zlib.gzipSync(raw),type:/\.html$/.test(file)?'text/html; charset=utf-8':/\.js$/.test(file)?'application/javascript; charset=utf-8':/\.json$/.test(file)?'application/json':'text/plain; charset=utf-8'}}
 const et='"'+st.mtimeMs+'"';r.set({'Content-Type':c.type,Vary:'Accept-Encoding','Cache-Control':'no-cache',ETag:et});if(q.headers['if-none-match']===et)return r.status(304).end();
 if(/gzip/.test(q.headers['accept-encoding']||'')){r.set('Content-Encoding','gzip');return r.send(c.gz)}r.send(c.raw)}catch(e){r.status(404).end()}}
app.get('/faculty',(q,r)=>sendGz(q,r,path.join(__dirname,'public','admin.html')));
app.get('/launcher',(q,r)=>sendGz(q,r,path.join(__dirname,'public','launcher.html')));
app.get('/warm',(q,r)=>sendGz(q,r,path.join(__dirname,'public','warm.html')));
app.use((q,r,n)=>{if(q.method!=='GET')return n();let p;try{p=decodeURIComponent(q.path)}catch(e){return n()}if(p==='/')p='/index.html';if(!/\.(html|js|css|json|txt|csv)$/.test(p))return n();const root=path.join(__dirname,'public'),f=path.join(root,p);if(!f.startsWith(root+path.sep)||!fs.existsSync(f))return n();sendGz(q,r,f)});
app.use(express.static(path.join(__dirname,'public')));app.use('/photos',express.static('photos'));
const auth=(q,r,n)=>{const u=tokens.get(q.headers['x-token']);if(!u)return r.status(401).json({error:'login'});q.user=u;n()};
const adminOnly=(q,r,n)=>q.user.role==='admin'?n():r.status(403).json({error:'Admin only'});
const mine=(q,e)=>e&&(q.user.role==='admin'||e.owner===q.user.id);
// ---- live monitoring: admin picks which faculty monitor an exam, how many students each, and what they may do ----
const facName=id=>(db.faculty.find(f=>f.id===id)||{name:'(removed faculty)'}).name;
// permissions of a logged-in user on an exam's live view (null = no access)
const ALLP={all:1,warn:1,warns:1,pause:1,reopen:1,save:1,cap:0};
const monOf=(u,e)=>{if(!u||!e)return null;if(u.role==='admin'||e.owner===u.id)return{...ALLP};
 const m=(e.monitors||[]).find(x=>x.id===u.id);return m?{all:0,warn:!!m.warn,warns:!!m.warns,pause:!!m.pause,reopen:!!m.reopen,save:!!m.save,cap:m.cap}:null};
// share active students between the monitor faculty (sticky; each faculty gets at most 'cap' students at a time)
function balance(e){const M=e.monitors||[];if(!M.length)return;const load={};M.forEach(m=>load[m.id]=0);
 const act=db.subs.filter(s=>s.examId===e.id&&!s.done);
 act.forEach(s=>{if(s.mon&&load[s.mon]!==undefined)load[s.mon]++;else s.mon=''});
 M.forEach(m=>{if(load[m.id]>m.cap){for(const s of act.filter(x=>x.mon===m.id).sort((a,b)=>b.startedAt-a.startedAt)){if(load[m.id]<=m.cap)break;s.mon='';load[m.id]--}}});
 act.filter(s=>!s.mon).sort((a,b)=>a.startedAt-b.startedAt).forEach(s=>{let best=null;M.forEach(m=>{if(load[m.id]<m.cap&&(!best||load[m.id]<load[best.id]))best=m});if(best){s.mon=best.id;load[best.id]++}})}
// saving images is OFF by default; admin / exam owner choose: photo at start, photo on camera alert, photo every N minutes (within a time window)
const isv=e=>{const c=(e&&e.imgSave)||{};return{start:!!c.start,alerts:!!c.alerts,every:Math.max(0,Math.floor(+c.every)||0),from:Math.max(0,Math.floor(+c.from)||0),to:Math.max(0,Math.floor(+c.to)||0)}};
const perAct=(s,e,now)=>{const c=isv(e);if(!c.every||s.done)return false;const m=(now-s.startedAt)/60000;return m>=c.from&&(!c.to||m<c.to)};
// sections (subjects) for MCQ: each question belongs to one section; students switch between sections (free) or finish one before the next (locked)
const cleanSections=(a,qs)=>{const out=[];(Array.isArray(a)?a:[]).slice(0,20).forEach(x=>{const name=String((x||{}).name||'').trim().slice(0,40);if(name&&!out.some(o=>o.name.toLowerCase()===name.toLowerCase())){const n=Math.floor(+x.show)||0;out.push({name,show:n>0?n:0})}});
 qs.forEach(q=>{if(q.type==='mcq'){if(out.length){const f=out.find(o=>o.name.toLowerCase()===String(q.section||'').trim().toLowerCase());q.section=f?f.name:out[0].name}else delete q.section}});return out};
const cleanImg=b=>{b=b||{};const n=(x,m)=>Math.min(m,Math.max(0,Math.floor(+x)||0));const c={start:!!b.start,alerts:!!b.alerts,every:n(b.every,120),from:n(b.from,600),to:n(b.to,600)};if(c.every&&c.to&&c.to<=c.from)c.to=0;return c};
const safeN=x=>String(x).replace(/[^a-z0-9]+/gi,'_').slice(0,24);let lastDisk=0;const soft=()=>{if(Date.now()-lastDisk>10000){lastDisk=Date.now();save()}};
const ex=(q,r)=>{const e=db.exams.find(x=>x.id===q.params.id);if(!mine(q,e)){r.status(404).json({error:'Not found'});return null}return e};
const ownerDept=e=>(db.faculty.find(f=>f.id===e.owner)||{}).department||'';
const ownerName=e=>!e.owner||e.owner==='admin'?'Admin':(db.faculty.find(f=>f.id===e.owner)||{name:'(removed faculty)'}).name;
const kinds=e=>{const m=e.questions.some(q=>q.type==='mcq'),c=e.questions.some(q=>q.type==='code');return m&&c?'both':c?'coding':'quiz'};
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=crypto.randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
// every student gets a random subset (pool) in random order; MCQ options are shuffled too
function assign(e){const mi=[],ci=[];e.questions.forEach((q,i)=>(q.type==='mcq'?mi:ci).push(i));
 const pick=(a,n)=>shuf(a).slice(0,n>0&&n<a.length?n:a.length);let qo;
 if((e.sections||[]).length){qo=[];e.sections.forEach(sx=>qo.push(...pick(mi.filter(i=>e.questions[i].section===sx.name),sx.show)))}else qo=pick(mi,e.quizShow);
 const order=[...qo,...pick(ci,e.codeShow)],omap={};
 order.forEach((k,p)=>{const q=e.questions[k];if(q.type==='mcq'){const ix=q.options.map((_,i)=>i);omap[p]=e.shuffleOptions===false?ix:shuf(ix)}});return{order,omap}}
const ensure=(s,e)=>{if(!s.order){s.order=e.questions.map((_,i)=>i);s.omap={}}return s};
const frames={},watched={};
// ---- student detail fields chosen per exam ----
const PRESET={name:'Full name',roll:'Roll number',section:'Section',adm:'Admission number',email:'Email',phone:'Phone number',class:'Class / Branch',dept:'Department'};
const LEGACY=[{key:'name',label:'Full name',unique:false},{key:'roll',label:'Roll number',unique:true},{key:'section',label:'Section',unique:false},{key:'adm',label:'Admission number',unique:true}];
const fieldsOf=e=>e.fields&&e.fields.length?e.fields:LEGACY;
const cleanFields=a=>{const out=[];(Array.isArray(a)?a:[]).slice(0,14).forEach(f=>{const key=String((f||{}).key||'');if(!Object.prototype.hasOwnProperty.call(PRESET,key)&&!/^x\d{1,2}$/.test(key))return;if(out.some(o=>o.key===key))return;const label=String(f.label||PRESET[key]||'').trim().slice(0,40);if(label)out.push({key,label,unique:!!f.unique})});return out.length?out:LEGACY};
const valsOf=s=>s.vals||{name:s.name,roll:s.roll,section:s.section,adm:s.adm};
const who=s=>s.name||s.roll||Object.values(s.vals||{}).find(Boolean)||'Student';
const dropTokens=id=>{for(const[t,u]of tokens)if(u.id===id)tokens.delete(t)};
// portable compilers: drop python / MinGW (gcc) / JDK folders into ./compilers and they are used automatically
try{const cd=path.join(__dirname,'compilers');if(fs.existsSync(cd)){const add=[];for(const n of fs.readdirSync(cd)){const b=path.join(cd,n);add.push(b,path.join(b,'bin'),path.join(b,'Scripts'))}process.env.PATH=add.filter(x=>fs.existsSync(x)).join(path.delimiter)+path.delimiter+process.env.PATH}}catch(e){}
const PY=WIN?'python':'python3';
const L={python:{f:'a.py',run:[PY,['a.py']]},javascript:{f:'a.js',run:[process.execPath,['a.js']]},ruby:{f:'a.rb',run:['ruby',['a.rb']]},
 java:{f:'Main.java',pre:['javac','Main.java'],run:['java',['-cp','.','Main']]},
 c:{f:'a.c',pre:['gcc','a.c','-o','a.exe'],run:['BIN',[]]},cpp:{f:'a.cpp',pre:['g++','a.cpp','-o','a.exe'],run:['BIN',[]]}};
const sh=(cmd,args,cwd,input)=>new Promise(res=>{let o='',p;try{p=spawn(cmd,args,{cwd})}catch(e){return res({out:String(e),code:1})}
 const t=setTimeout(()=>{p.kill('SIGKILL');o+='\n[Time limit exceeded]'},5000);
 p.stdout.on('data',d=>o+=d);p.stderr.on('data',d=>o+=d);
 p.on('error',e=>{clearTimeout(t);res({out:'Error: '+e.message+' (is the compiler installed?)',code:1})});
 p.on('close',c=>{clearTimeout(t);res({out:o.slice(0,5000),code:c})});p.stdin.on('error',()=>{});p.stdin.end(input||'')});
// which languages can run on this PC (JavaScript, SQL, MongoDB, HTML, CSS are built in; Python, C, C++, Java need their compiler installed once)
const READY={javascript:true,sql:true,mongodb:true,html:true,css:true,web:true};
const chk=(cmd,args)=>new Promise(res=>{let p;try{p=spawn(cmd,args)}catch(e){return res(false)}const t=setTimeout(()=>{try{p.kill()}catch(e){}res(false)},8000);p.on('error',()=>{clearTimeout(t);res(false)});p.on('close',c=>{clearTimeout(t);res(c===0)});p.stdout.on('data',()=>{});p.stderr.on('data',()=>{})});
async function checkLangs(){const[py,gcc,gpp,javac,java]=await Promise.all([chk(PY,['--version']),chk('gcc',['--version']),chk('g++',['--version']),chk('javac',['-version']),chk('java',['-version'])]);READY.python=py;READY.c=gcc;READY.cpp=gpp;READY.java=javac&&java;return READY}
checkLangs();
async function run(lang,code,input){const l=L[lang];if(!l)return{out:'Unsupported language',code:1};
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'ex'));fs.writeFileSync(path.join(d,l.f),code);
 try{if(l.pre){const r=await sh(l.pre[0],l.pre.slice(1),d);if(r.code)return r}
  return await sh(l.run[0]==='BIN'?path.join(d,'a.exe'):l.run[0],l.run[1],d,input)}finally{fs.rmSync(d,{recursive:true,force:true})}}

const LF=new Map(),cip=q=>String(q.headers['cf-connecting-ip']||String(q.headers['x-forwarded-for']||'').split(',').pop().trim()||(q.socket&&q.socket.remoteAddress)||'');
const lockedOut=q=>{const o=LF.get(cip(q));return !!o&&o.n>=8&&Date.now()-o.t<600000};
const failLogin=q=>{const k=cip(q),o=LF.get(k),n=Date.now();LF.set(k,o&&n-o.t<600000?{n:o.n+1,t:o.t}:{n:1,t:n})};
const adminRemote=()=>!!(process.env.ADMIN_REMOTE||db.settings.adminRemote);
app.post('/api/login',(q,r)=>{const{role,username,password}=q.body||{};
 if(lockedOut(q))return r.status(429).json({error:'Too many wrong attempts. Please wait 10 minutes and try again.'});
 if(role==='faculty'){const f=db.faculty.find(x=>x.username.toLowerCase()===String(username||'').trim().toLowerCase());
  if(!f||f.disabled||hp(password||'',f.salt)!==f.hash){failLogin(q);return r.status(401).json({error:'Wrong username or password (or account disabled)'})}
  LF.delete(cip(q));const t=crypto.randomUUID();tokens.set(t,{role:'faculty',id:f.id,name:f.name});return r.json({token:t,role:'faculty',name:f.name})}
 if(!isLocal(q)&&!adminRemote())return r.status(403).json({error:'Admin login is allowed only from the college network / the server PC (the admin can switch on internet admin login in the dashboard)'});
 if(password!==ADMIN_PASS){failLogin(q);return r.status(401).json({error:'Wrong password'})}LF.delete(cip(q));const t=crypto.randomUUID();tokens.set(t,{role:'admin',id:'admin',name:'Admin'});r.json({token:t,role:'admin',name:'Admin'})});
// ---- faculty accounts (admin only) ----
app.get('/api/faculty',auth,adminOnly,(q,r)=>r.json(db.faculty.map(f=>({id:f.id,name:f.name,department:f.department||'',username:f.username,disabled:!!f.disabled,exams:db.exams.filter(e=>e.owner===f.id).length}))));
app.post('/api/faculty',auth,adminOnly,(q,r)=>{const dept=String(q.body.department||'').trim().slice(0,60),name=String(q.body.name||'').trim(),un=String(q.body.username||'').trim(),pw=String(q.body.password||'');
 if(!name)return r.json({error:'Enter the faculty name'});if(!/^[a-z0-9._-]{3,30}$/i.test(un))return r.json({error:'Username: 3-30 letters, numbers, . _ -'});if(pw.length<6)return r.json({error:'Password must be at least 6 characters'});
 if(db.faculty.some(f=>f.username.toLowerCase()===un.toLowerCase()))return r.json({error:'That username already exists'});
 const salt=crypto.randomBytes(8).toString('hex');db.faculty.push({id:'f'+rid(),name,department:dept,username:un,salt,hash:hp(pw,salt),disabled:false,created:Date.now()});save();r.json({ok:1})});
app.post('/api/faculty/:id/department',auth,adminOnly,(q,r)=>{const f=db.faculty.find(x=>x.id===q.params.id);if(!f)return r.json({error:'Not found'});f.department=String(q.body.department||'').trim().slice(0,60);save();r.json({ok:1})});
app.post('/api/faculty/:id/password',auth,adminOnly,(q,r)=>{const f=db.faculty.find(x=>x.id===q.params.id),pw=String(q.body.password||'');if(!f)return r.json({error:'Not found'});if(pw.length<6)return r.json({error:'Password must be at least 6 characters'});
 f.salt=crypto.randomBytes(8).toString('hex');f.hash=hp(pw,f.salt);dropTokens(f.id);save();r.json({ok:1})});
app.post('/api/faculty/:id/toggle',auth,adminOnly,(q,r)=>{const f=db.faculty.find(x=>x.id===q.params.id);if(f){f.disabled=!f.disabled;if(f.disabled)dropTokens(f.id);save()}r.json({ok:1})});
app.post('/api/faculty/:id/delete',auth,adminOnly,(q,r)=>{const k=db.faculty.findIndex(x=>x.id===q.params.id);if(k>=0){dropTokens(db.faculty[k].id);db.faculty.splice(k,1);save()}r.json({ok:1})});
app.get('/api/exams',auth,(q,r)=>r.json(db.exams.filter(e=>mine(q,e)||monOf(q.user,e)).map(e=>({isOwner:!!mine(q,e),mon:monOf(q.user,e),monN:(e.monitors||[]).length,id:e.id,title:e.title,open:e.open,showMarks:e.showMarks!==false,img:isv(e),minutes:e.minutes,aiWarn:e.aiWarn!==false,camera:e.camera||'required',maxViolations:e.maxViolations===0?0:(e.maxViolations||3),type:e.type||kinds(e),nq:e.questions.filter(x=>x.type==='mcq').length,nc:e.questions.filter(x=>x.type!=='mcq').length,quizShow:e.quizShow||0,codeShow:e.codeShow||0,owner:ownerName(e),ownerDept:ownerDept(e),sections:(e.sections||[]).map(x=>x.name),sectionMode:e.sectionMode||'free',created:e.created||null,code:e.code,n:db.subs.filter(s=>s.examId===e.id).length}))));
app.post('/api/exams',auth,(q,r)=>{const b=q.body,qs=Array.isArray(b.questions)?b.questions:[];if(!qs.length)return r.json({error:'No questions'});
 const nm=qs.filter(x=>x.type==='mcq').length,nc=qs.length-nm,cl=(n,t)=>{n=Math.floor(+n)||0;return n>0&&n<t?n:0};
 const secs=cleanSections(b.sections,qs),e={...b,sections:secs,sectionMode:b.sectionMode==='locked'&&secs.length?'locked':'free',id:rid(),open:true,code:mkcode(),created:Date.now(),owner:q.user.id,imgSave:cleanImg(b.imgSave),camera:['optional','off'].includes(b.camera)?b.camera:'required',fields:cleanFields(b.fields),maxViolations:+b.maxViolations===0?0:Math.max(1,Math.floor(+b.maxViolations)||3),aiWarn:b.aiWarn!==false,type:kinds({questions:qs}),quizShow:cl(b.quizShow,nm),codeShow:cl(b.codeShow,nc),shuffleOptions:b.shuffleOptions!==false};db.exams.push(e);save();r.json({id:e.id,code:e.code})});
app.post('/api/exams/:id/toggle',auth,(q,r)=>{const e=ex(q,r);if(!e)return;e.open=!e.open;save();r.json({ok:1})});
app.post('/api/exams/:id/showmarks',auth,(q,r)=>{const e=ex(q,r);if(!e)return;e.showMarks=e.showMarks===false;save();r.json({showMarks:e.showMarks!==false})});
// delete a finished exam with its results and photos (owner faculty or admin)
app.post('/api/exams/:id/delete',auth,(q,r)=>{const e=ex(q,r);if(!e)return;if(e.open)return r.json({error:'Close the exam first (Close button), then delete it.'});
 const subs=db.subs.filter(s=>s.examId===e.id),act=subs.filter(s=>!s.done&&Date.now()<s.endsAt+5000).length;if(act&&!(q.body||{}).force)return r.json({active:act});
 subs.forEach(s=>{[s.photo,...(s.evidence||[]).map(x=>x.file)].filter(Boolean).forEach(f=>{try{fs.unlinkSync(path.join('photos',path.basename(f)))}catch(x){}});delete frames[s.id]});
 db.subs=db.subs.filter(s=>s.examId!==e.id);db.exams=db.exams.filter(x=>x.id!==e.id);save();r.json({ok:1})});
// stop / resume saving camera alert snapshots while the exam is running
app.post('/api/exams/:id/imagesave',auth,(q,r)=>{const e=ex(q,r);if(!e)return;const b=q.body||{},n=(x,m)=>Math.min(m,Math.max(0,Math.floor(+x)||0));
 const c={start:!!b.start,alerts:!!b.alerts,every:n(b.every,120),from:n(b.from,600),to:n(b.to,600)};if(c.every&&c.to&&c.to<=c.from)return r.json({error:'"Until minute" must be bigger than "From minute" (or 0 for until the end)'});
 e.imgSave=c;delete e.recording;save();r.json({ok:1,img:isv(e)})});
const csvc=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
function answerRows(e){
 const L='ABCDEFGH',F=fieldsOf(e),sk=(F.find(f=>f.key==='roll')||F[0]).key,rows=[[...F.map(f=>f.label),'Total','Out of','MCQ marks',...((e.sections||[]).map(x=>'Marks: '+x.name)),'Coding marks','Warnings','Evidence photos','Questions given',...e.questions.map((x,i)=>'Q'+(i+1)+(x.section?' ['+x.section+']':'')+' ('+x.marks+' marks)')]];
 db.subs.filter(s=>s.examId===e.id).sort((a,b)=>String(valsOf(a)[sk]||'').localeCompare(String(valsOf(b)[sk]||''),undefined,{numeric:true})).forEach(s=>{const A=s.answers||{},ord=s.order||e.questions.map((_,i)=>i);
  rows.push([...F.map(f=>valsOf(s)[f.key]||''),s.total??'',s.max??'',s.mcq??'',...((e.sections||[]).map(x=>{const o=(s.secs||[]).find(y=>y.n===x.name);return o?o.got+'/'+o.max:''})),s.code??'',s.violations.length,(s.evidence||[]).length,ord.map(k=>k+1).join(' '),...e.questions.map((x,k)=>{const p=ord.indexOf(k);if(p<0)return'(not given)';const a=A[p];
   if(x.type==='mcq'){if(typeof a!=='number')return'(not answered)';const o=s.omap&&s.omap[p]?s.omap[p][a]:a;return(L[o]||o+1)+') '+(x.options[o]||'')}
   return a&&a.code?'['+a.lang+']\n'+a.code:'(not answered)'})])});
 return rows}
app.get('/api/exams/:id/answers.csv',auth,(q,r)=>{const e=ex(q,r);if(!e)return;const rows=answerRows(e);r.setHeader('Content-Type','text/csv; charset=utf-8');r.send('\uFEFF'+rows.map(x=>x.map(csvc).join(',')).join('\r\n'))});
app.get('/api/exams/:id/answers',auth,(q,r)=>{const e=ex(q,r);if(!e)return;r.json({title:e.title,rows:answerRows(e)})});
// LIVE VIEW: admin sees everyone; a monitor faculty sees only the students assigned to them
app.get('/api/exams/:id/live',auth,(q,r)=>{const e=db.exams.find(x=>x.id===q.params.id),p=monOf(q.user,e);if(!e||!p)return r.status(404).json({error:'Not found (you are not a live monitor of this exam)'});balance(e);
 const PER=20,pg=Math.max(0,parseInt((q.query||{}).page)||0),now=Date.now();
 const all=db.subs.filter(s=>s.examId===e.id&&(p.all||s.mon===q.user.id)).sort((a,b)=>(a.done?1:0)-(b.done?1:0)||a.startedAt-b.startedAt);
 const unas=p.all&&(e.monitors||[]).length?db.subs.filter(s=>s.examId===e.id&&!s.done&&!s.mon).length:0;
 r.json({total:all.length,active:all.filter(s=>!s.done).length,page:pg,pages:Math.max(1,Math.ceil(all.length/PER)),me:{all:p.all,warn:p.warn,warns:p.warns,pause:p.pause,reopen:p.reopen,save:p.save,cap:p.cap},unassigned:unas,
  students:all.slice(pg*PER,pg*PER+PER).map(s=>{if(!s.done)watched[s.id]=now;const f=frames[s.id],al=(s.evidence||[]).filter(x=>!x.manual),la=al.slice(-1)[0];
  return{id:s.id,name:who(s),roll:s.roll||'',alertAge:la?now-la.at:null,lastKind:la?la.kind:'',done:!!s.done,noCamera:!!s.noCamera,violations:s.violations.length,alerts:al.length,age:f?now-f.t:null,frame:f&&!s.done?f.p:null,
   paused:!!s.paused,mon:s.mon?facName(s.mon):'',saving:s.saveUntil&&now<s.saveUntil?Math.ceil((s.saveUntil-now)/60000):0,msgs:(s.msgs||[]).length,reopens:(s.reopens||[]).length,auto:s.auto||'',
   suggest:Math.min(e.minutes,Math.max(5,Math.ceil(Math.max(0,s.endsAt-(s.lastSeen||s.submittedAt||s.startedAt))/60000)))}})})});
// admin: choose monitor faculty, students per faculty and permissions (can be changed any time, even while the exam runs)
app.get('/api/exams/:id/monitors',auth,(q,r)=>{const e=ex(q,r);if(!e)return;balance(e);const M=e.monitors||[];
 r.json({title:e.title,owner:ownerName(e),active:db.subs.filter(s=>s.examId===e.id&&!s.done).length,faculty:db.faculty.filter(f=>!f.disabled&&f.id!==e.owner).map(f=>{const m=M.find(x=>x.id===f.id);
  return{id:f.id,name:f.name,dept:f.department||'',on:!!m,cap:m?m.cap:20,warn:m?!!m.warn:true,warns:m?!!m.warns:false,pause:m?!!m.pause:false,reopen:m?!!m.reopen:false,save:m?!!m.save:true,load:db.subs.filter(s=>s.examId===e.id&&!s.done&&s.mon===f.id).length}})})});
app.post('/api/exams/:id/monitors',auth,(q,r)=>{const e=ex(q,r);if(!e)return;const out=[];
 for(const m of Array.isArray((q.body||{}).monitors)?q.body.monitors:[]){if(!db.faculty.some(f=>f.id===m.id)||m.id===e.owner||out.some(o=>o.id===m.id))continue;out.push({id:m.id,cap:Math.min(200,Math.max(1,Math.floor(+m.cap)||20)),warn:!!m.warn,warns:!!m.warns,pause:!!m.pause,reopen:!!m.reopen,save:!!m.save})}
 e.monitors=out;db.subs.filter(s=>s.examId===e.id).forEach(s=>{if(!out.some(m=>m.id===s.mon))s.mon=''});balance(e);save();r.json({ok:1,n:out.length})});
// helper for per-student actions by admin / monitor faculty
function stuCtx(q,r,need){const e=db.exams.find(x=>x.id===q.params.id),p=monOf(q.user,e);if(!e||!p){r.status(404).json({error:'Not found'});return null}
 if(need&&!p[need]){r.status(403).json({error:'Admin has not given you this permission for this exam'});return null}
 const s=db.subs.find(x=>x.id===q.params.sid&&x.examId===e.id);if(!s||(!p.all&&s.mon!==q.user.id)){r.status(404).json({error:'This student is not assigned to you'});return null}return{e,s,p}}
function liveSave(s,kind,data){const p=data||(frames[s.id]||{}).p;if(!p||!String(p).startsWith('data:image/jpeg;base64,'))return false;s.evidence=s.evidence||[];if(s.evidence.length>=250)return false;
 const f=rid()+'_'+safeN(s.roll||'')+'_'+safeN(who(s))+'_saved.jpg';fs.writeFileSync('photos/'+f,Buffer.from(String(p).split(',')[1]||'','base64'));s.evidence.push({kind,at:Date.now(),file:f,manual:1});save();return true}
// live message / warning to one student ("don't copy", "look at your own screen", ...)
app.post('/api/exams/:id/student/:sid/message',auth,(q,r)=>{const c=stuCtx(q,r,'warn');if(!c)return;const t=String((q.body||{}).text||'').trim().slice(0,300);if(!t)return r.json({error:'Type a message'});
 if(c.s.done)return r.json({error:'This student has already submitted'});(c.s.msgs=c.s.msgs||[]).push({at:Date.now(),by:q.user.name,text:t,w:!!q.body.warn});save();r.json({ok:1})});
// live view pictures are NOT saved by default; save one now, or for N minutes (about one picture per 10 s)
app.post('/api/exams/:id/student/:sid/savenow',auth,(q,r)=>{const c=stuCtx(q,r,'save');if(!c)return;r.json(liveSave(c.s,'Live view saved by '+q.user.name)?{ok:1}:{error:'No live picture yet (wait for the student camera to show "Live") or the photo limit is reached'})});
app.post('/api/exams/:id/student/:sid/savefor',auth,(q,r)=>{const c=stuCtx(q,r,'save');if(!c)return;const m=Math.min(120,Math.max(0,Math.floor(+(q.body||{}).minutes)||0));
 c.s.saveUntil=m?Date.now()+m*60000:0;c.s.lastLive=0;save();r.json({ok:1,minutes:m})});
// pause / resume one student's exam (their time stops while paused)
app.post('/api/exams/:id/student/:sid/pause',auth,(q,r)=>{const c=stuCtx(q,r,'pause');if(!c)return;const s=c.s;if(s.done)return r.json({error:'This student has already submitted'});
 if(!s.paused){s.paused=true;s.pausedAt=Date.now();(s.pauses=s.pauses||[]).push({at:Date.now(),by:q.user.name})}save();r.json({ok:1})});
app.post('/api/exams/:id/student/:sid/resume',auth,(q,r)=>{const c=stuCtx(q,r,'pause');if(!c)return;const s=c.s;if(s.paused){s.endsAt+=Date.now()-s.pausedAt;s.paused=false;s.pausedAt=0;save()}r.json({ok:1})});
// change a student's warnings: forgive the last one, or clear all (giving a warning = message with "count as warning")
app.post('/api/exams/:id/student/:sid/warnings',auth,(q,r)=>{const c=stuCtx(q,r,'warns');if(!c)return;const s=c.s,op=(q.body||{}).op;if(s.done)return r.json({error:'This student has already submitted'});
 if(op==='forgive')s.violations.pop();else if(op==='reset')s.violations=[];else return r.json({error:'Unknown action'});
 (s.warnLog=s.warnLog||[]).push({at:Date.now(),by:q.user.name,op});save();r.json({ok:1,warnings:s.violations.length})});
// edit exam settings while it is live (owner faculty or admin)
app.post('/api/exams/:id/settings',auth,(q,r)=>{const e=ex(q,r);if(!e)return;const b=q.body||{};
 if(typeof b.title==='string'&&b.title.trim())e.title=b.title.trim().slice(0,120);
 if(+b.minutes>=1)e.minutes=Math.min(600,Math.floor(+b.minutes));
 if(b.maxViolations!==undefined)e.maxViolations=+b.maxViolations===0?0:Math.max(1,Math.floor(+b.maxViolations)||3);
 if(b.aiWarn!==undefined)e.aiWarn=!!b.aiWarn;
 if(['required','optional','off'].includes(b.camera))e.camera=b.camera;
 const x=Math.min(240,Math.max(0,Math.floor(+b.extra)||0));if(x)db.subs.filter(s=>s.examId===e.id&&!s.done).forEach(s=>{s.endsAt+=x*60000});
 save();r.json({ok:1,extended:x})});
// allow a student whose exam closed/failed to submit to restart from the saved answers and finish
app.post('/api/exams/:id/student/:sid/reopen',auth,(q,r)=>{const c=stuCtx(q,r,'reopen');if(!c)return;const s=c.s,m=Math.min(180,Math.max(1,Math.floor(+(q.body||{}).minutes)||10));
 if(!s.done&&Date.now()<s.endsAt)return r.json({error:'This student is still writing the exam - nothing to restart'});
 s.draft=s.answers||s.draft||{};['answers','mcq','code','total','max','submittedAt','auto','codeDetail'].forEach(k=>delete s[k]);
 s.done=false;s.endsAt=Date.now()+m*60000;s.rejoin=true;s.lastSeen=Date.now();(s.reopens=s.reopens||[]).push({at:Date.now(),by:q.user.name,min:m});save();r.json({ok:1,minutes:m})});
app.get('/api/exams/:id/results',auth,(q,r)=>{const e=ex(q,r);if(!e)return;r.json({fields:fieldsOf(e).map(({key,label})=>({key,label})),subs:db.subs.filter(s=>s.examId===e.id).map(({examId,draft,...s})=>({...s,vals:valsOf(s)}))})});


// ---- question import (docx, pdf, txt, csv, json) ----
function mk(o){o=o||{};const text=String(o.text||o.question||'').trim();if(!text)return null;
 if(o.type==='code'||o.tests||o.kind){const kind=o.kind||'program',dl={sql:['sql'],mongodb:['mongodb'],web:['html','css']}[kind]||['python','cpp','c','java','javascript'];
  return{type:'code',kind,text,marks:+o.marks||10,grading:o.grading==='partial'?'partial':'all',setup:typeof o.setup==='string'?o.setup:o.setup?JSON.stringify(o.setup):'',base:typeof o.base==='string'?o.base.slice(0,20000):'',
   answer:o.answer?String(o.answer):'',required:[].concat(o.required||[]),langs:o.langs?[].concat(o.langs).join(',').split(',').map(x=>x.trim()).filter(Boolean):dl,
   tests:(o.tests||[]).map(t=>({input:String(t.input??'').replace(/\n?$/,'\n'),output:String(t.output??'').trim(),hidden:!!t.hidden}))}}
 const options=(o.options||[]).map(x=>String(x??'').trim()).filter(Boolean);if(options.length<2)return null;
 let a=o.answer,ai=-1;if(typeof a==='number')ai=a-1;else if(a!=null&&String(a).trim()!==''){const v=String(a).trim();
  if(/^[A-Ha-h]$/.test(v))ai=v.toUpperCase().charCodeAt(0)-65;else if(/^\d+$/.test(v))ai=+v-1;else ai=options.findIndex(x=>x.toLowerCase()===v.toLowerCase())}
 if(ai<0||ai>=options.length)ai=-1;return{type:'mcq',text,options,answer:ai,marks:+o.marks||1,section:String(o.section||o.subject||'').trim().slice(0,40)}}
function textQs(t){const qs=[];let cur=null;
 const qre=/^\s*(?:Q(?:uestion)?\s*)?\d+\s*[\.\):\-]\s*(.+)/i,ore=/^\s*\(?([A-Ha-h])[\.\)]\s*(.+)/,
  are=/^\s*(?:ans(?:wer)?|correct(?:\s*(?:ans(?:wer)?|option))?)\s*[:\-=]\s*\(?([A-Ha-h]|\d)\)?/i,mre=/\(?\s*(\d+(?:\.\d+)?)\s*marks?\s*\)?/i;
 for(let line of t.split(/\r?\n/)){line=line.trim();if(!line)continue;let m;
  if(cur&&(m=line.match(are))){cur.answer=m[1];continue}
  if(cur&&cur.options.length<8&&(m=line.match(ore))&&(cur.options.length>0||m[1].toUpperCase()==='A')){let o=m[2].trim();const star=/^\*|\*$|✓|✔/.test(o);
   o=o.replace(/^\*+|\*+$|[✓✔]/g,'').trim();cur.options.push(o);if(star)cur.answer=String(cur.options.length);continue}
  if((m=line.match(qre))&&(!cur||cur.options.length>=2)){cur={text:m[1],options:[],answer:'',marks:1};qs.push(cur);
   const mm=cur.text.match(mre);if(mm){cur.marks=+mm[1];cur.text=cur.text.replace(mre,'').trim()}continue}
  if(cur&&!cur.options.length)cur.text+='\n'+line;else if(cur)cur.options[cur.options.length-1]+=' '+line}
 return qs.map(mk)}
function parseCSV(t){const rows=[];let r=[],f='',q=false;for(let i=0;i<t.length;i++){const c=t[i];
 if(q){if(c=='"'){if(t[i+1]=='"'){f+='"';i++}else q=false}else f+=c}else if(c=='"')q=true;else if(c==','){r.push(f);f=''}
 else if(c=='\n'||c=='\r'){if(c=='\r'&&t[i+1]=='\n')i++;r.push(f);f='';rows.push(r);r=[]}else f+=c}
 if(f||r.length){r.push(f);rows.push(r)}return rows.filter(r=>r.some(x=>x.trim()))}
function csvQs(t){const R=parseCSV(t.replace(/^\uFEFF/,'')),h=R[0].map(x=>x.trim().toLowerCase());let qi=0,oi=[1,2,3,4],ai=5,mi=6,rows=R;
 if(h.includes('question')){rows=R.slice(1);qi=h.indexOf('question');oi=h.map((x,i)=>/^opt/.test(x)?i:-1).filter(i=>i>=0);
  ai=h.findIndex(x=>/^(answer|correct)/.test(x));mi=h.findIndex(x=>/^marks?/.test(x))}
 return rows.map(r=>mk({text:r[qi],options:oi.map(i=>r[i]),answer:ai>=0?r[ai]:'',marks:mi>=0?r[mi]:1}))}
app.post('/api/parse',auth,async(q,r)=>{try{const{name,data}=q.body,ext=path.extname(name).toLowerCase(),buf=Buffer.from(data,'base64');let qs;
 if(ext==='.json'){const j=JSON.parse(buf.toString('utf8').replace(/^\uFEFF/,''));qs=(Array.isArray(j)?j:j.questions||[]).map(mk)}
 else if(ext==='.csv')qs=csvQs(buf.toString('utf8'));
 else if(ext==='.docx')qs=textQs((await mammoth.extractRawText({buffer:buf})).value);
 else if(ext==='.pdf')qs=textQs((await pdf(buf)).text);
 else if(ext==='.txt')qs=textQs(buf.toString('utf8'));
 else return r.json({error:'Use .docx, .pdf, .json, .csv or .txt (for old .doc, save as .docx first)'});
 qs=qs.filter(Boolean);r.json(qs.length?{questions:qs}:{error:'No questions found. Check the file format.'})}catch(e){r.json({error:'Could not read file: '+e.message})}});


// ---- SQL / MongoDB / grading ----
let SQLP;async function sqlRows(setup,query){SQLP=SQLP||await initSqlJs();const d=new SQLP.Database();try{d.run(setup||'');const r=d.exec(query),t=r[r.length-1];return t?{cols:t.columns,rows:t.values}:{cols:[],rows:[]}}finally{d.close()}}
const seedOf=qn=>{try{return JSON.parse(qn.setup||'{}')}catch(e){return{}}};
function mongoEval(code,seed){const col=n=>seed[n]||[],db=new Proxy({},{get:(_,n)=>({
  find:(q,p)=>{const c=mingo.find(col(n),q||{},p||{});c.toArray=()=>c.all();return c},findOne:(q,p)=>mingo.find(col(n),q||{},p||{}).all()[0]??null,
  aggregate:p=>mingo.aggregate(col(n),p),countDocuments:q=>mingo.find(col(n),q||{}).all().length,
  distinct:(f,q)=>[...new Set(mingo.find(col(n),q||{}).all().map(d=>d[f]))]})});
 let v=vm.runInNewContext(code,{db,ObjectId:x=>x,ISODate:x=>new Date(x)},{timeout:2000});if(v&&typeof v.all==='function')v=v.all();return JSON.parse(JSON.stringify(v??null))}
const srt=(a,o)=>!Array.isArray(a)||o?a:[...a].sort((x,y)=>JSON.stringify(x)<JSON.stringify(y)?-1:1),same=(a,b,o)=>JSON.stringify(srt(a,o))===JSON.stringify(srt(b,o));
async function special(lang,code,qn){try{if(lang==='sql'){const r=await sqlRows(qn.setup,code);return r.cols.length?[r.cols.join(' | '),...r.rows.map(x=>x.join(' | '))].join('\n'):'(OK, no result rows)'}
 return JSON.stringify(mongoEval(code,seedOf(qn)),null,1)}catch(e){return'Error: '+e.message}}
const norm=x=>String(x).replace(/\s+/g,'').toLowerCase();
async function grade(qn,lang,code){const k=qn.kind||'program';let ok=0,of=1;
 if(k==='sql'){try{ok=same((await sqlRows(qn.setup,qn.answer)).rows,(await sqlRows(qn.setup,code)).rows,/order\s+by/i.test(qn.answer))?1:0}catch(e){}}
 else if(k==='mongodb'){try{ok=same(mongoEval(qn.answer,seedOf(qn)),mongoEval(code,seedOf(qn)),/sort/.test(qn.answer))?1:0}catch(e){}}
 else if(k==='web'){const req=qn.required||[];of=req.length||1;const c=norm(code);ok=req.filter(p=>c.includes(norm(p))).length}
 else{const T=qn.tests||[];of=T.length||1;for(const t of T){const o=await run(lang,code,t.input);if(o.code===0&&o.out.trim()===t.output.trim())ok++}}
 return{ok,of,marks:qn.grading==='partial'?qn.marks*ok/of:(ok===of?qn.marks:0)}}

const strip=(e,s)=>{ensure(s,e);return{id:e.id,title:e.title,camera:e.camera||'required',sectionMode:(e.sections||[]).length&&e.sectionMode==='locked'?'locked':'free',minutes:e.minutes,maxViolations:e.maxViolations===0?0:(e.maxViolations||3),aiWarn:e.aiWarn!==false,
 questions:s.order.map((k,p)=>{const{answer,tests,setup,required,...x}=e.questions[k];const o={...x,tests:(tests||[]).filter(t=>!t.hidden).map(({input,output})=>({input,output}))};
  if(x.type==='code'&&x.langs){const ok=x.langs.filter(l=>READY[l]!==false);o.langs=ok.length?ok:x.langs}
  if(x.type==='mcq')o.options=(s.omap[p]||x.options.map((_,i)=>i)).map(i=>x.options[i]);return o})}};
app.get('/e/:id',(q,r)=>sendGz(q,r,path.join(__dirname,'public','exam.html')));
// AI camera files (TensorFlow + COCO-SSD) are downloaded ONCE by this PC, kept in ./vendor-cache and served to students over the college network
const CDNH=['cdn.jsdelivr.net','storage.googleapis.com','tfhub.dev','www.kaggle.com','storage.cloud.google.com'];fs.mkdirSync('vendor-cache',{recursive:true});
function fetchUp(u,hops){hops=hops||0;return new Promise((ok,no)=>{if(hops>6)return no(new Error('too many redirects'));const rq=https.get(u,{headers:{'User-Agent':'TestZen'}},up=>{
 if([301,302,303,307,308].includes(up.statusCode)&&up.headers.location){up.resume();return ok(fetchUp(new URL(up.headers.location,u).href,hops+1))}
 if(up.statusCode!==200){up.resume();return no(new Error('HTTP '+up.statusCode))}const ch=[];let n=0;up.on('data',d=>{n+=d.length;if(n>90e6){up.destroy();no(new Error('file too big'))}else ch.push(d)});up.on('end',()=>ok({buf:Buffer.concat(ch),type:up.headers['content-type']||'application/octet-stream'}));up.on('error',no)});rq.on('error',no);rq.setTimeout(20000,()=>rq.destroy(new Error('timeout')))})}
app.get('/cdn/:host/*',async(q,r)=>{const h=q.params.host;if(!CDNH.includes(h))return r.status(403).end();const rest=q.originalUrl.slice(('/cdn/'+h).length),fp='vendor-cache/'+crypto.createHash('sha1').update(h+rest).digest('hex');
 try{let meta;if(fs.existsSync(fp+'.json'))meta=JSON.parse(fs.readFileSync(fp+'.json','utf8'));else{const u=await fetchUp('https://'+h+rest);fs.writeFileSync(fp,u.buf);meta={type:u.type};fs.writeFileSync(fp+'.json',JSON.stringify(meta))}
  r.set({'Content-Type':meta.type,'Cache-Control':'public, max-age=31536000, immutable'});r.sendFile(path.resolve(fp))}catch(e){r.status(502).send('AI files are not cached yet and this PC has no internet: '+e.message)}});
app.get('/api/system',async(q,r)=>{if((q.query||{}).refresh)await checkLangs();r.json({ready:READY,win:WIN})});
app.get('/api/launcher',(q,r)=>{const l=lanIps().filter(x=>!x.bad).map(x=>x.address);let n=0;try{n=fs.readdirSync('vendor-cache').filter(f=>!f.endsWith('.json')).length}catch(e){}
 r.json({access:db.settings.access,adminRemote:adminRemote(),strongPw:!(ADMIN_PASS==='admin123'||ADMIN_PASS.length<8),publicUrl:db.settings.publicUrl||'',port:PORT,httpsPort:HTTPS?SPORT:0,ips:l,ready:READY,aiFiles:n,local:isLocal(q),win:WIN})});
// ready-made launchers with this server's address already inside (just hand the file to faculty / students)
app.get('/dl/:name',(q,r)=>{const name=q.params.name;if(!/^TestZen-(Student|Faculty)\.(bat|command)$/.test(name))return r.status(404).end();let o;
 if(q.query.to==='public'){o=db.settings.publicUrl;if(!o)return r.status(400).send('Set the Public link in the admin dashboard first')}
 else{const l=lanIps().filter(x=>!x.bad).map(x=>x.address),h=String(q.hostname||''),ip=l.includes(h)?h:l[0];if(!ip)return r.status(400).send('No network address found');o=HTTPS?'https://'+ip+':'+SPORT:'http://'+ip+':'+PORT}
 let t=fs.readFileSync(path.join(__dirname,'Launchers',name),'utf8');const bat=name.endsWith('.bat');
 t=bat?t.replace(/(if not exist "%CFG%" mkdir "%CFG%"\r?\n)/,'$1>"%CFG%\\server.txt" echo('+o+'\r\n'):t.replace(/(CFG="\$HOME\/\.testzen"; mkdir -p "\$CFG"\n)/,'$1printf \'%s\\n\' "'+o+'" > "$CFG/server.txt"\n');
 r.set({'Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename="'+name+'"'});r.send(t)});
app.get('/api/resolve',(q,r)=>{const e=findExam((q.query||{}).c);r.json(!e?{error:'Exam not found. Check the exam code or link.'}:!e.open?{error:'This exam is closed'}:{id:e.id})});
app.get('/api/exam/:id',(q,r)=>{const e=findExam(q.params.id);r.json(!e?{error:'Exam not found'}:!e.open?{error:'This exam is closed'}:{title:e.title,camera:e.camera||'required',save:{start:isv(e).start,alerts:isv(e).alerts,periodic:isv(e).every>0},fields:fieldsOf(e).map(({key,label})=>({key,label})),maxViolations:e.maxViolations===0?0:(e.maxViolations||3)})});
app.post('/api/start',(q,r)=>{const b=q.body,e=findExam(b.examId);
 if(!e||!e.open)return r.json({error:'Exam closed'});
 const F=fieldsOf(e),vals={},bv=b.vals||{};for(const f of F){const v=String(bv[f.key]??b[f.key]??'').trim().slice(0,80);if(!v)return r.json({error:'Please fill: '+f.label});vals[f.key]=v}
 const UQ=F.filter(f=>f.unique),rj=UQ.length&&db.subs.find(x=>x.examId===e.id&&x.rejoin&&!x.done&&UQ.every(f=>String(valsOf(x)[f.key]||'').toLowerCase()===vals[f.key].toLowerCase()));
 if(rj&&Date.now()<rj.endsAt+5000){rj.rejoin=false;rj.lastSeen=Date.now();save();return r.json({subId:rj.id,exam:strip(e,rj),sec:rj.sec||0,endsAt:rj.endsAt,now:Date.now(),draft:rj.draft||null,rejoined:1})}
 for(const f of F)if(f.unique&&db.subs.some(s=>s.examId===e.id&&String(valsOf(s)[f.key]||'').toLowerCase()===vals[f.key].toLowerCase()))return r.json({error:'You have already attempted this exam ('+f.label+' already used). If your exam window closed by mistake, ask your faculty to allow a restart.'});
 const hasP=!!(b.photo&&String(b.photo).includes(','));if(!hasP&&(e.camera||'required')==='required')return r.json({error:'Camera photo is required'});
 const id=rid();const keepP=hasP&&isv(e).start;if(keepP)fs.writeFileSync('photos/'+id+'.jpg',Buffer.from(String(b.photo).split(',')[1]||'','base64'));
 const s={id,examId:e.id,name:vals.name||'',roll:vals.roll||'',section:vals.section||'',adm:vals.adm||'',vals,photo:keepP?id+'.jpg':'',noCamera:!hasP,startedAt:Date.now(),endsAt:Date.now()+e.minutes*60000,violations:[],evidence:[],done:false};
 Object.assign(s,assign(e));db.subs.push(s);save();r.json({subId:id,exam:strip(e,s),endsAt:s.endsAt,now:Date.now()})});
app.post('/api/resume',(q,r)=>{const s=db.subs.find(x=>x.id===q.body.subId);if(!s)return r.json({gone:1});if(s.done)return r.json({done:1});
 const e=db.exams.find(x=>x.id===s.examId);if(Date.now()>s.endsAt+5000)return r.json({expired:1});r.json({exam:strip(e,s),sec:s.sec||0,now:Date.now(),paused:!!s.paused,draft:s.draft||null,endsAt:s.endsAt,name:s.name,roll:s.roll,line:Object.values(valsOf(s)).filter(Boolean).slice(0,3).join(' | '),violations:s.violations.length})});
app.post('/api/evidence',(q,r)=>{const s=db.subs.find(x=>x.id===q.body.subId);if(!s||s.done)return r.json({});const ee=db.exams.find(x=>x.id===s.examId);if(!isv(ee).alerts)return r.json({skip:1});s.evidence=s.evidence||[];if(s.evidence.length>=40)return r.json({});
 const safe=x=>String(x).replace(/[^a-z0-9]+/gi,'_').slice(0,24),kind=safe(q.body.kind||'alert'),f=rid()+'_'+safe(s.roll||'')+'_'+safe(who(s))+'_'+kind+'.jpg';
 fs.writeFileSync('photos/'+f,Buffer.from(String(q.body.photo).split(',')[1]||'','base64'));s.evidence.push({kind:String(q.body.kind||'alert').slice(0,60),at:Date.now(),file:f});save();r.json({ok:1})});
app.post('/api/ping',(q,r)=>{const s=db.subs.find(x=>x.id===q.body.subId),e=s&&db.exams.find(x=>x.id===s.examId),now=Date.now();if(s&&!s.done){s.lastSeen=now;const sc=Math.floor(+q.body.sc);if(sc>(s.sec||0)&&sc<50)s.sec=sc}
 const sv=!!(s&&s.saveUntil&&now<s.saveUntil),seen=Math.max(0,+q.body.seen||0),ms=(s&&s.msgs)||[];
 const pa=!!(s&&e&&perAct(s,e,now));r.json({now:now,alerts:isv(e).alerts,live:!!(s&&watched[s.id]&&now-watched[s.id]<10000)||sv||pa,sv:sv||pa,
  paused:!!(s&&s.paused),rem:s&&s.paused?Math.max(0,s.endsAt-s.pausedAt):0,endsAt:s?s.endsAt:0,max:e?(e.maxViolations===0?0:(e.maxViolations||3)):3,aw:!e||e.aiWarn!==false,v:s?s.violations.length:0,
  msgs:ms.slice(seen).map(m=>({by:m.by,text:m.text,w:!!m.w})),n:ms.length})});
app.post('/api/frame',(q,r)=>{const s=db.subs.find(x=>x.id===q.body.subId),p=String(q.body.photo||'');if(!s||s.done||!p.startsWith('data:image/jpeg;base64,')||p.length>150000)return r.json({});frames[s.id]={t:Date.now(),p};s.lastSeen=Date.now();{const e=db.exams.find(x=>x.id===s.examId),n=Date.now();if(e&&perAct(s,e,n)&&n-(s.lastPer||0)>=isv(e).every*60000){s.lastPer=n;liveSave(s,'Scheduled photo (minute '+Math.floor((n-s.startedAt)/60000)+')')}}if(s.saveUntil&&Date.now()<s.saveUntil&&Date.now()-(s.lastLive||0)>=10000){s.lastLive=Date.now();liveSave(s,'Live view (timed save)')}r.json({})});
app.post('/api/violation',(q,r)=>{const s=db.subs.find(x=>x.id===q.body.subId);if(s){const n=Date.now(),a=+q.body.at;s.violations.push({t:String(q.body.type||'').slice(0,120),at:a>0&&a<=n?a:n});save()}r.json({})});
app.post('/api/run',async(q,r)=>{const s=db.subs.find(x=>x.id===q.body.subId);if(!s||s.done)return r.json({out:'Exam not active'});
 const e=db.exams.find(x=>x.id===s.examId),qn=e.questions[ensure(s,e).order[q.body.qi]]||{},{lang,code,input}=q.body;
 if(lang==='sql'||lang==='mongodb')return r.json({out:await special(lang,code,qn)});
 if(input&&input.trim())return r.json(await run(lang,code,input));
 const smp=(qn.tests||[]).filter(t=>!t.hidden);if(!smp.length)return r.json(await run(lang,code,''));
 const results=[];for(const t of smp){const o=await run(lang,code,t.input);results.push({input:t.input.trim(),expected:t.output,out:o.out.trim(),pass:o.code===0&&o.out.trim()===t.output.trim()})}
 r.json({results})});
// answers are auto-saved on the server while the student works, so a closed browser never loses them
app.post('/api/save',(q,r)=>{const s=db.subs.find(x=>x.id===q.body.subId);if(!s||s.done)return r.json({});const A=q.body.answers,P=q.body.patch;if(A&&typeof A==='object'&&JSON.stringify(A).length<2e6){s.draft=A;s.lastSeen=Date.now();soft()}else if(P&&typeof P==='object'&&JSON.stringify(P).length<2e6){s.draft=Object.assign(s.draft||{},P);s.lastSeen=Date.now();soft()}r.json({ok:1})});
// student chooses to save a picture of their own live view
app.post('/api/mysave',(q,r)=>{const s=db.subs.find(x=>x.id===q.body.subId);if(!s||s.done)return r.json({error:'Exam not active'});const p=String(q.body.photo||'');if(p.length>400000)return r.json({error:'Picture too large'});r.json(liveSave(s,'Saved by student',p)?{ok:1}:{error:'Could not save'})});
async function finalize(s,A,reason){if(s.done)return;s.done=true;delete frames[s.id];const e=db.exams.find(x=>x.id===s.examId);A=A||{};ensure(s,e);let mcq=0,code=0,max=0;s.codeDetail=[];const SM={},tl=(n,g,m)=>{const o=SM[n]||(SM[n]={n,got:0,max:0});o.got=+(o.got+g).toFixed(2);o.max+=m};
 for(let p=0;p<s.order.length;p++){const qn=e.questions[s.order[p]];max+=qn.marks;const sn=qn.type==='mcq'?(qn.section||'Quiz'):'Coding';tl(sn,0,qn.marks);
  if(qn.type==='mcq'){const sh=A[p],o=typeof sh==='number'&&s.omap[p]?s.omap[p][sh]:sh;if(o===qn.answer){mcq+=qn.marks;tl(sn,qn.marks,0)}}
  else if(A[p]&&A[p].code){const g=await grade(qn,A[p].lang,A[p].code);code+=g.marks;tl(sn,g.marks,0);s.codeDetail.push({q:p+1,passed:g.ok,of:g.of})}}
 if((e.sections||[]).length)s.secs=Object.values(SM);
 s.answers=A;delete s.draft;Object.assign(s,{mcq,code:+code.toFixed(2),total:+(mcq+code).toFixed(2),max,submittedAt:Date.now(),auto:String(reason||'').slice(0,80)});save()}
app.post('/api/submit',async(q,r)=>{const s=db.subs.find(x=>x.id===q.body.subId);if(!s||s.done)return r.json({ok:1});const e=db.exams.find(x=>x.id===s.examId);
 await finalize(s,q.body.answers,q.body.reason);r.json(e.showMarks===false?{ok:1}:{ok:1,total:s.total,max:s.max})});
// a student who closed the browser and never came back: after time is over (+90 s) the saved answers are submitted automatically
setInterval(()=>{const now=Date.now();db.subs.filter(s=>!s.done&&!s.paused&&now>s.endsAt+90000).forEach(s=>finalize(s,s.draft||{},'time over - saved answers submitted').catch(()=>{}))},30000);

function lanIps(){const out=[];for(const[name,list]of Object.entries(os.networkInterfaces()))for(const a of list||[]){if(a.family!=='IPv4'||a.internal)continue;
 const bad=/virtualbox|vmware|vethernet|vbox|docker|wsl|loopback|hyper-v/i.test(name)||/^192\.168\.56\./.test(a.address)||/^169\.254\./.test(a.address);out.push({name,address:a.address,bad})}
 return out.sort((x,y)=>x.bad-y.bad)}
app.post('/api/access',auth,adminOnly,(q,r)=>{const b=q.body||{};db.settings.access=b.access==='public'?'public':'local';let u=String(b.publicUrl||'').trim().replace(/\/+$/,'');if(u&&!/^https?:\/\/[^\s]+$/i.test(u))return r.json({error:'Public link must start with https://'});const ar=!!b.adminRemote;if(ar&&!process.env.ADMIN_REMOTE&&(ADMIN_PASS==='admin123'||ADMIN_PASS.length<8))return r.json({error:'Before allowing admin login from the internet, set a strong admin password (at least 8 characters): create a file named admin-password.txt next to server.js containing only the password, then restart TestZen.'});
 db.settings.adminRemote=ar;db.settings.publicUrl=u;save();r.json({ok:1,access:db.settings.access,publicUrl:u,adminRemote:ar})});
app.get('/api/info',(q,r)=>{const l=lanIps();r.json({access:db.settings.access,adminRemote:adminRemote(),strongPw:!(ADMIN_PASS==='admin123'||ADMIN_PASS.length<8),publicUrl:db.settings.publicUrl||'',port:PORT,httpsPort:HTTPS?SPORT:0,ips:l.filter(x=>!x.bad).map(x=>x.address),other:l.filter(x=>x.bad).map(x=>x.address)})});
async function makeCert(ips){const kf='cert/key.pem',cf='cert/cert.pem',mf='cert/ips.json',key=JSON.stringify(ips.slice().sort());
 try{if(fs.existsSync(kf)&&fs.existsSync(cf)&&fs.readFileSync(mf,'utf8')===key)return{key:fs.readFileSync(kf),cert:fs.readFileSync(cf)}}catch(e){}
 let sp;try{sp=require('selfsigned')}catch(e){return null}
 const alt=[{type:2,value:'localhost'},{type:7,ip:'127.0.0.1'},...ips.map(ip=>({type:7,ip}))];
 const p=await sp.generate([{name:'commonName',value:'TestZen'}],{days:825,keySize:2048,algorithm:'sha256',extensions:[{name:'subjectAltName',altNames:alt}]});
 fs.mkdirSync('cert',{recursive:true});fs.writeFileSync(kf,p.private);fs.writeFileSync(cf,p.cert);fs.writeFileSync(mf,key);return{key:p.private,cert:p.cert}}
(async()=>{const l=lanIps(),good=l.filter(x=>!x.bad);let tls=null;
 try{tls=await makeCert(l.map(x=>x.address))}catch(e){console.log('HTTPS setup failed: '+e.message)}
 if(tls){HTTPS=1;https.createServer(tls,app).listen(SPORT,'0.0.0.0')}
 app.listen(PORT,'0.0.0.0',()=>{console.log('\n  TestZen - AI-Powered Online Examination & Proctoring');
  console.log(`\nAdmin dashboard (this PC): http://localhost:${PORT}/admin.html   (password: ${process.env.ADMIN_PASS?'your ADMIN_PASS':'admin123 - change it with ADMIN_PASS'})`);
  console.log('Faculty login link (give to teachers):');(good.length?good:l).forEach(x=>console.log(`   http://${x.address}:${PORT}/faculty`));
  console.log('Student exam links are shown in the dashboard. Server address(es):');
  (good.length?good:l).forEach(x=>console.log(HTTPS?`   https://${x.address}:${SPORT}   (${x.name})`:`   http://${x.address}:${PORT}   (${x.name})`));
  if(!HTTPS)console.log('\n!! HTTPS is OFF: phone cameras will be blocked. Run "npm install" once (needs internet), then npm start again.');
  else console.log('\nStudents: the first time, tap Advanced > Proceed on the browser security warning (self-made certificate). This lets the phone camera open.');
  if(!l.length)console.log('   No network found - connect this PC to the same Wi-Fi/LAN as students.');
  console.log('Windows: if students cannot open it, run allow-firewall.bat once as Administrator.\n')})})();
