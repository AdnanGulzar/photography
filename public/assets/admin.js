/* Qais Photography — admin panel (Supabase) */
const sb=window.QP_DB, DEF=window.QP_DEFAULTS, BUCKET='media';
const media=p=>p?window.QP_MEDIA(p):'';
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const adMain=$('adMain');
const S={info:{},images:{},gallery:[],films:[],packages:[],reviews:[],enquiries:[]};
let tab='enquiries',dirty=false;

function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),2800)}
async function safe(fn,okMsg){try{await fn();if(okMsg)toast(okMsg);return true}catch(e){console.error(e);toast(e.message||'Something went wrong, please try again');return false}}
const must=({data,error})=>{if(error)throw new Error(error.message);return data};

/* ---------------- auth ---------------- */
const IDLE_MINUTES=30;
async function boot(){
 if(!sb){$('loginNote').innerHTML='Supabase is not configured yet.<br>Add <b>SUPABASE_URL</b> and <b>SUPABASE_ANON_KEY</b> in Vercel (see README).';$('loginForm').style.display='none';return}
 sb.auth.onAuthStateChange((ev)=>{if(ev==='PASSWORD_RECOVERY')showReset();if(ev==='SIGNED_OUT'&&!$('login').offsetParent)location.replace('/admin')});
 if(/type=recovery/.test(location.hash))return; // reset flow handles itself
 const {data:{session}}=await sb.auth.getSession();
 if(session)await enter();
}
let tries=0,lockUntil=0;
$('loginForm').onsubmit=async e=>{e.preventDefault();$('lErr').textContent='';
 if(Date.now()<lockUntil){$('lErr').textContent=`Too many attempts. Try again in ${Math.ceil((lockUntil-Date.now())/1000)} s.`;return}
 const b=e.target.querySelector('button');b.disabled=true;
 const {error}=await sb.auth.signInWithPassword({email:$('lEmail').value.trim(),password:$('lPass').value});
 b.disabled=false;
 if(error){tries++;if(tries>=5){lockUntil=Date.now()+60000*Math.min(tries-4,10)}$('lErr').textContent='Incorrect email or password.';$('lPass').value='';return}
 tries=0;$('lPass').value='';await enter()};
async function enter(){
 const {data:ok,error}=await sb.rpc('is_admin');
 if(error||!ok){await sb.auth.signOut();$('lErr').textContent='This account does not have admin access.';return}
 $('login').style.display='none';$('admin').classList.add('open');startIdleTimer();await loadAll();renderAdmin();
}
$('logout').onclick=async()=>{await sb.auth.signOut();location.replace('/admin')};
// auto sign-out after inactivity
let idleT;
function startIdleTimer(){const reset=()=>{clearTimeout(idleT);idleT=setTimeout(async()=>{await sb.auth.signOut();alertOut()},IDLE_MINUTES*60000)};
 ['click','keydown','mousemove','touchstart','scroll'].forEach(ev=>addEventListener(ev,reset,{passive:true}));reset()}
function alertOut(){location.replace('/admin#signed-out')}
if(location.hash==='#signed-out'){$('loginNote').textContent='You were signed out after '+IDLE_MINUTES+' minutes of inactivity.';history.replaceState(null,'','/admin')}
// forgot / reset password
$('forgot').onclick=async e=>{e.preventDefault();const email=$('lEmail').value.trim();if(!email){$('lErr').textContent='Enter your email above first.';return}
 await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/admin'});
 $('lErr').style.color='var(--gold-3)';$('lErr').textContent='If that email is an admin account, a reset link has been sent.'};
function showReset(){$('loginNote').textContent='Choose a new password';$('loginForm').style.display='none';$('resetForm').style.display='grid'}
$('resetForm').onsubmit=async e=>{e.preventDefault();const a=$('np1').value,b2=$('np2').value;
 if(a.length<10){$('rErr').textContent='Use at least 10 characters.';return}if(a!==b2){$('rErr').textContent='Passwords do not match.';return}
 const {error}=await sb.auth.updateUser({password:a});if(error){$('rErr').textContent=error.message;return}
 history.replaceState(null,'','/admin');$('resetForm').style.display='none';await enter()};

/* ---------------- data ---------------- */
async function loadSettings(){const rows=must(await sb.from('site_settings').select('key,value'));S.info={};S.images={};rows.forEach(r=>S[r.key]=r.value||{})}
async function loadTable(t){S[t]=must(await sb.from(t).select('*').order(t==='enquiries'?'created_at':'sort',{ascending:t!=='enquiries'}))}
async function loadAll(){await safe(async()=>{await Promise.all([loadSettings(),...['gallery','films','packages','reviews','enquiries'].map(loadTable)])});updateCount()}
function updateCount(){const n=S.enquiries.filter(e=>!e.handled).length;const b=$('enqCount');b.hidden=!n;b.textContent=n}
const info=()=>({...DEF.info,...S.info});
const imgs=()=>({...DEF.images,...S.images});
const nextSort=list=>list.length?Math.max(...list.map(x=>x.sort??0))+1:0;

/* ---------------- uploads ---------------- */
async function compressImage(file){if(!/^image\/(jpeg|png|webp)$/.test(file.type))return file;
 try{const bmp=await createImageBitmap(file);const max=2400,sc=Math.min(1,max/Math.max(bmp.width,bmp.height));
  if(sc===1&&file.size<1.5e6)return file;const c=document.createElement('canvas');c.width=Math.round(bmp.width*sc);c.height=Math.round(bmp.height*sc);
  c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(b=>r(b?new File([b],file.name.replace(/\.\w+$/,'.jpg'),{type:'image/jpeg'}):file),'image/jpeg',.86))}catch(e){return file}}
async function upload(file,folder,kind='image'){
 if(kind==='video'&&file.size>50*1024*1024)throw new Error('Video is larger than 50 MB — please trim or compress it');
 const f=kind==='image'?await compressImage(file):file;
 const ext=(f.name.split('.').pop()||'bin').toLowerCase().replace(/[^a-z0-9]/g,'');
 const path=`${folder}/${Date.now()}-${Math.random().toString(36).slice(2,8)}.${ext}`;
 must(await sb.storage.from(BUCKET).upload(path,f,{contentType:f.type,cacheControl:'31536000',upsert:false}));return path}
const removeFiles=paths=>{paths=paths.filter(Boolean);if(paths.length)sb.storage.from(BUCKET).remove(paths).catch(()=>{})};
function pick(accept,multiple){return new Promise(res=>{const i=document.createElement('input');i.type='file';i.accept=accept;i.multiple=!!multiple;i.onchange=()=>res([...i.files]);i.click()})}

/* ---------------- shell ---------------- */
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{if(dirty){toast('You have unsaved changes — press Save first');return}
 tab=b.dataset.tab;document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('on',x===b));renderAdmin();refresh(['info','images'].includes(tab)?'settings':tab)});
function header(title,sub){return `<div class="ad-top"><div><h2>${title}</h2><div class="ad-status">${sub||''}</div></div></div>`}
function renderAdmin(){dirty=false;({enquiries:adEnquiries,info:adInfo,images:adImages,gallery:adGallery,films:adFilms,packages:adPackages,reviews:adReviews})[tab]()}
async function refresh(t){await safe(()=>t==='settings'?loadSettings():loadTable(t));updateCount();renderAdmin()}

/* generic list helpers */
function bindFieldSave(table){adMain.querySelectorAll('[data-id][data-k]').forEach(inp=>{
 inp.addEventListener('input',()=>dirty=true);
 inp.addEventListener('change',async()=>{const k=inp.dataset.k;
  const v=inp.type==='checkbox'?inp.checked:k==='price'?(+inp.value||0):k==='features'?inp.value.split('\n').map(s=>s.trim()).filter(Boolean):inp.value.trim();
  const ok=await safe(async()=>must(await sb.from(table).update({[k]:v}).eq('id',inp.dataset.id)),'Saved ✓');
  if(ok){dirty=false;const row=S[table].find(r=>String(r.id)===inp.dataset.id);if(row)row[k]=v}})})}
function bindMove(table){adMain.querySelectorAll('[data-mv]').forEach(b=>b.onclick=async()=>{const list=S[table],i=+b.dataset.i,j=i+ +b.dataset.mv;if(j<0||j>=list.length)return;
 await safe(async()=>{must(await sb.from(table).update({sort:j}).eq('id',list[i].id));must(await sb.from(table).update({sort:i}).eq('id',list[j].id));
  for(let k=0;k<list.length;k++)if(k!==i&&k!==j&&list[k].sort!==k)must(await sb.from(table).update({sort:k}).eq('id',list[k].id))});refresh(table)})}
const armed=new Set();
function bindDelete(table,filesOf=()=>[]){adMain.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{const row=S[table][+b.dataset.del];
 if(!armed.has(row.id)){armed.add(row.id);b.textContent='Confirm?';setTimeout(()=>{armed.delete(row.id);b.textContent='Delete'},3000);return}
 if(await safe(async()=>must(await sb.from(table).delete().eq('id',row.id)),'Deleted'))removeFiles(filesOf(row));refresh(table)})}
const moveBtns=i=>`<button class="abtn" data-mv="-1" data-i="${i}" title="Move earlier">◀</button><button class="abtn" data-mv="1" data-i="${i}" title="Move later">▶</button><span style="flex:1"></span><button class="abtn del" data-del="${i}">Delete</button>`;

/* ---------------- enquiries ---------------- */
function adEnquiries(){const list=S.enquiries;
 adMain.innerHTML=header('Enquiries',`${list.length} total · ${list.filter(e=>!e.handled).length} new`)+
 (list.length?list.map((e,i)=>{const wa=(e.phone||'').replace(/[^\d]/g,'').replace(/^0/,'92');
  return `<div class="enq ${e.handled?'done':''}"><div class="top"><b>${esc(e.name)}${e.partner?' &amp; '+esc(e.partner):''}</b><span class="meta">${new Date(e.created_at).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'})}</span></div>
  <div><span class="pill">${esc(e.event_type)}</span><span class="pill">${e.event_date?new Date(e.event_date).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}):'No date'}</span><span class="pill">${esc(e.package)}</span></div>
  <div class="meta">📞 ${esc(e.phone)}${e.email?' · ✉ '+esc(e.email):''}</div>${e.message?`<div class="msg">${esc(e.message)}</div>`:''}
  <div class="row" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${wa?`<a class="abtn pri" href="https://wa.me/${wa}" target="_blank" rel="noopener">WhatsApp</a>`:''}
  <button class="abtn" data-h="${i}">${e.handled?'Mark as new':'Mark as handled'}</button><span style="flex:1"></span><button class="abtn del" data-del="${i}">Delete</button></div></div>`}).join('')
 :`<div class="ad-empty">No enquiries yet. When someone fills in the booking form on the website, it appears here.</div>`);
 adMain.querySelectorAll('[data-h]').forEach(b=>b.onclick=async()=>{const e=list[+b.dataset.h];await safe(async()=>must(await sb.from('enquiries').update({handled:!e.handled}).eq('id',e.id)));refresh('enquiries')});
 bindDelete('enquiries');
}

/* ---------------- studio info ---------------- */
const INFO_FIELDS=[['Business',[['name','Business name'],['logoWord','Logo word (big letters)'],['logoSub','Logo sub-line'],['signature','Signature line']]],
 ['Contact',[['phone','Phone / WhatsApp'],['email','Email'],['address','Studio address',1],['bookingText','Booking section text',1]]],
 ['Social links',[['instagram','Instagram link'],['facebook','Facebook link'],['youtube','YouTube link'],['tiktok','TikTok link']]],
 ['Hero section',[['heroScript','Small script line'],['heroText','Intro paragraph',1]]],
 ['About section',[['about1','Paragraph 1',1],['about2','Paragraph 2',1],['weddings','Weddings count','n'],['years','Years of experience','n'],['places','Villages & towns','n']]],
 ['Services',[['s1t','Service 1 title'],['s1d','Service 1 text'],['s2t','Service 2 title'],['s2d','Service 2 text'],['s3t','Service 3 title'],['s3d','Service 3 text'],['s4t','Service 4 title'],['s4d','Service 4 text']]]];
function adInfo(){const I=info();
 adMain.innerHTML=header('Studio Info','Edit text across the website, then press Save.')+`<form id="infoForm">`+
 INFO_FIELDS.map(([t,fs])=>`<div class="card"><h4>${t}</h4><div class="grid2">${fs.map(([k,l,m])=>`<div class="af ${m===1?'full':''}"><label>${l}</label>${m===1?`<textarea name="${k}">${esc(I[k])}</textarea>`:`<input name="${k}" ${m==='n'?'type="number" min="0"':''} value="${esc(I[k])}">`}</div>`).join('')}</div></div>`).join('')+
 `<button class="abtn pri" type="submit">Save changes</button></form>`;
 const f=$('infoForm');f.oninput=()=>dirty=true;
 f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('[type=submit]');b.disabled=true;const data={};
  new FormData(f).forEach((v,k)=>{data[k]=['weddings','years','places'].includes(k)?(+v||0):String(v).trim()});
  ['instagram','facebook','youtube','tiktok'].forEach(k=>{if(data[k]&&!/^https?:\/\//i.test(data[k]))data[k]='https://'+data[k]});
  if(await safe(async()=>must(await sb.from('site_settings').upsert({key:'info',value:data})),'Saved ✓')){S.info=data;dirty=false}b.disabled=false}}

/* ---------------- main photos ---------------- */
const SLOTS=[['about1','About — large photo'],['about2','About — small photo'],['svc1','Service 1 — Weddings'],['svc2','Service 2 — Mehndi'],['svc3','Service 3 — Nikkah'],['svc4','Service 4 — Pre-Wedding'],['booking','Booking section background']];
async function saveImages(next){const v={...DEF.images,...S.images,...next};must(await sb.from('site_settings').upsert({key:'images',value:v}));S.images=v}
function adImages(){const M=imgs();const hero=(M.hero||[]).filter(Boolean);
 adMain.innerHTML=header('Main Photos','Photos are resized automatically for fast loading.')+
 `<div class="card"><h4>Hero slideshow (top of page)</h4><p class="ad-status" style="margin-bottom:12px">Add 1–6 wide, landscape photos. They fade from one to the next.</p><div class="slots">${hero.map((p,i)=>`<div class="slot"><div class="th" style="background-image:url('${media(p)}')"></div><div class="bar"><b>Slide ${i+1}</b>${i?`<button class="abtn" data-hup="${i}">◀</button>`:''}<button class="abtn del" data-hdel="${i}">Remove</button></div></div>`).join('')}
 ${hero.length<6?`<div class="slot"><div class="th">No photo</div><div class="bar"><button class="abtn pri" id="heroAdd">+ Add slide</button></div></div>`:''}</div></div>`+
 `<div class="card"><h4>Section photos</h4><div class="slots">${SLOTS.map(([k,l])=>`<div class="slot"><div class="th" ${M[k]?`style="background-image:url('${media(M[k])}')"`:''}>${M[k]?'':'Placeholder'}</div><div class="bar"><b>${l}</b><button class="abtn pri" data-up="${k}">${M[k]?'Replace':'Upload'}</button>${M[k]?`<button class="abtn del" data-rm="${k}">Remove</button>`:''}</div></div>`).join('')}</div></div>`;
 const h=$('heroAdd');if(h)h.onclick=async()=>{const fs=await pick('image/*',true);if(!fs.length)return;h.disabled=true;h.textContent='Uploading…';
  await safe(async()=>{const ps=[];for(const f of fs.slice(0,6-hero.length))ps.push(await upload(f,'hero'));await saveImages({hero:[...hero,...ps]})},'Slideshow updated ✓');renderAdmin()};
 adMain.querySelectorAll('[data-hdel]').forEach(b=>b.onclick=async()=>{const i=+b.dataset.hdel;if(await safe(()=>saveImages({hero:hero.filter((_,k)=>k!==i)}),'Removed'))removeFiles([hero[i]]);renderAdmin()});
 adMain.querySelectorAll('[data-hup]').forEach(b=>b.onclick=async()=>{const i=+b.dataset.hup,a=[...hero];[a[i-1],a[i]]=[a[i],a[i-1]];await safe(()=>saveImages({hero:a}));renderAdmin()});
 adMain.querySelectorAll('[data-up]').forEach(b=>b.onclick=async()=>{const [f]=await pick('image/*');if(!f)return;b.disabled=true;b.textContent='Uploading…';const k=b.dataset.up,old=M[k];
  if(await safe(async()=>{const p=await upload(f,'site');await saveImages({[k]:p})},'Photo updated ✓'))removeFiles([old]);renderAdmin()});
 adMain.querySelectorAll('[data-rm]').forEach(b=>b.onclick=async()=>{const k=b.dataset.rm,old=M[k];if(await safe(()=>saveImages({[k]:''}),'Removed'))removeFiles([old]);renderAdmin()});
}

/* ---------------- gallery ---------------- */
function adGallery(){const list=S.gallery;
 adMain.innerHTML=header('Gallery',`${list.length} photo${list.length===1?'':'s'} · changes save automatically`)+
 `<div class="drop" id="drop"><b>Click or drag photos here</b> to add to the portfolio<br><small>JPG/PNG · several at once is fine</small></div><br>`+
 (list.length?'':`<div class="ad-note">The website is showing sample placeholders until you add the first photo.</div>`)+
 `<div class="items">${list.map((g,i)=>`<div class="item"><div class="th" style="background-image:url('${media(g.path)}')"></div><div class="body">
  <div class="af"><label>Title</label><input data-id="${g.id}" data-k="title" value="${esc(g.title)}"></div>
  <div class="af"><label>Event · Place</label><input data-id="${g.id}" data-k="place" value="${esc(g.place)}"></div>
  <div class="af"><label>Category</label><select data-id="${g.id}" data-k="cat">${[['wedding','Wedding'],['mehndi','Mehndi'],['nikkah','Nikkah'],['couple','Couple']].map(([v,l])=>`<option value="${v}" ${g.cat===v?'selected':''}>${l}</option>`).join('')}</select></div>
  <div class="row">${moveBtns(i)}</div></div></div>`).join('')}</div>`;
 const add=async fs=>{fs=fs.filter(f=>f.type.startsWith('image/'));if(!fs.length)return;const d=$('drop');let n=0,o=nextSort(list),ok=0;
  for(const f of fs){d.innerHTML=`<b>Uploading ${++n} of ${fs.length}…</b>`;
   if(await safe(async()=>{const p=await upload(f,'gallery');must(await sb.from('gallery').insert({path:p,title:f.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' '),place:'Wedding · Bhalwal',cat:'wedding',sort:o++}))}))ok++}
  toast(`${ok} photo${ok===1?'':'s'} added ✓`);refresh('gallery')};
 const d=$('drop');d.onclick=async()=>add(await pick('image/*',true));
 d.ondragover=e=>{e.preventDefault();d.classList.add('over')};d.ondragleave=()=>d.classList.remove('over');
 d.ondrop=e=>{e.preventDefault();d.classList.remove('over');add([...e.dataTransfer.files])};
 bindFieldSave('gallery');bindMove('gallery');bindDelete('gallery',r=>[r.path]);
}

/* ---------------- films ---------------- */
function adFilms(){const list=S.films;
 adMain.innerHTML=header('Films','The first 3 films appear on the website · MP4 up to 50 MB each')+
 `<div class="card"><h4>Add a film</h4><div class="grid2"><div class="af"><label>Title</label><input id="fT" placeholder="Wedding Highlight Film"></div><div class="af"><label>Event · Place</label><input id="fS" placeholder="Mehndi · Bhalwal"></div></div><br><button class="abtn pri" id="fAdd">Choose video & upload</button></div>`+
 (list.length?'':`<div class="ad-note">The website shows “coming soon” film cards until you add one.</div>`)+
 `<div class="items">${list.map((f,i)=>`<div class="item">${f.video_path?`<video class="th" src="${media(f.video_path)}" ${f.poster_path?`poster="${media(f.poster_path)}"`:''} controls preload="metadata"></video>`:'<div class="th"></div>'}<div class="body">
  <div class="af"><label>Title</label><input data-id="${f.id}" data-k="title" value="${esc(f.title)}"></div>
  <div class="af"><label>Event · Place</label><input data-id="${f.id}" data-k="sub" value="${esc(f.sub)}"></div>
  <div class="row"><button class="abtn" data-poster="${i}">${f.poster_path?'Change':'Add'} cover photo</button><button class="abtn" data-rv="${i}">Replace video</button></div>
  <div class="row">${moveBtns(i)}</div></div></div>`).join('')}</div>`;
 $('fAdd').onclick=async e=>{const [f]=await pick('video/mp4,video/webm,video/quicktime');if(!f)return;const b=e.target;b.disabled=true;b.textContent='Uploading video… (this can take a minute)';
  await safe(async()=>{const p=await upload(f,'films','video');must(await sb.from('films').insert({video_path:p,title:$('fT').value.trim()||'Wedding Film',sub:$('fS').value.trim()||'Bhalwal',sort:nextSort(list)}))},'Film added ✓');refresh('films')};
 adMain.querySelectorAll('[data-poster]').forEach(b=>b.onclick=async()=>{const f=list[+b.dataset.poster];const [file]=await pick('image/*');if(!file)return;b.disabled=true;b.textContent='Uploading…';
  if(await safe(async()=>{const p=await upload(file,'films');must(await sb.from('films').update({poster_path:p}).eq('id',f.id))},'Cover updated ✓'))removeFiles([f.poster_path]);refresh('films')});
 adMain.querySelectorAll('[data-rv]').forEach(b=>b.onclick=async()=>{const f=list[+b.dataset.rv];const [file]=await pick('video/mp4,video/webm,video/quicktime');if(!file)return;b.disabled=true;b.textContent='Uploading…';
  if(await safe(async()=>{const p=await upload(file,'films','video');must(await sb.from('films').update({video_path:p}).eq('id',f.id))},'Video replaced ✓'))removeFiles([f.video_path]);refresh('films')});
 bindFieldSave('films');bindMove('films');bindDelete('films',r=>[r.video_path,r.poster_path]);
}

/* ---------------- packages ---------------- */
function adPackages(){const list=S.packages;
 if(!list.length){adMain.innerHTML=header('Packages')+`<div class="ad-note">The website is showing the 3 starter packages. Press below to copy them here so you can edit prices and details.</div><button class="abtn pri" id="seed">Start editing packages</button>`;
  $('seed').onclick=async e=>{e.target.disabled=true;await safe(async()=>must(await sb.from('packages').insert(DEF.packages.map((p,i)=>({...p,sort:i})))),'Ready to edit ✓');refresh('packages')};return}
 adMain.innerHTML=header('Packages','Changes save automatically when you leave a field')+`<div class="items">${list.map((p,i)=>`<div class="item"><div class="body">
  <div class="af"><label>Name</label><input data-id="${p.id}" data-k="name" value="${esc(p.name)}"></div>
  <div class="af"><label>Subtitle</label><input data-id="${p.id}" data-k="sub" value="${esc(p.sub)}"></div>
  <div class="af"><label>Price (PKR)</label><input type="number" min="0" data-id="${p.id}" data-k="price" value="${+p.price||0}"></div>
  <div class="af"><label>What's included (one per line)</label><textarea rows="6" data-id="${p.id}" data-k="features">${esc((p.features||[]).join('\n'))}</textarea></div>
  <label style="display:flex;gap:8px;align-items:center;font-size:.88rem"><input type="checkbox" data-id="${p.id}" data-k="featured" ${p.featured?'checked':''}> Highlight as “Most Loved”</label>
  <div class="row">${moveBtns(i)}</div></div></div>`).join('')}</div><br><button class="abtn pri" id="pAdd">+ Add package</button>`;
 bindFieldSave('packages');bindMove('packages');bindDelete('packages');
 $('pAdd').onclick=async()=>{await safe(async()=>must(await sb.from('packages').insert({name:'New Package',sub:'Custom',price:0,featured:false,features:['Describe what is included'],sort:nextSort(list)})),'Package added ✓');refresh('packages')};
}

/* ---------------- reviews ---------------- */
function adReviews(){const list=S.reviews;
 adMain.innerHTML=header('Reviews','Add real words from happy couples')+
 (list.length?'':`<div class="ad-note">The website is showing 3 sample reviews (marked as samples). As soon as you add a real review, the samples disappear.</div>`)+
 `<div class="card"><h4>Add a review</h4><div class="grid2"><div class="af full"><label>Review</label><textarea id="rQ"></textarea></div><div class="af"><label>Couple's names</label><input id="rN" placeholder="Sana & Bilal"></div><div class="af"><label>Event · Place</label><input id="rE" placeholder="Wedding · Bhalwal"></div></div><br><button class="abtn pri" id="rAdd">Add review</button></div>`+
 `<div class="items">${list.map((r,i)=>`<div class="item"><div class="body">
  <div class="af"><label>Review</label><textarea rows="5" data-id="${r.id}" data-k="quote">${esc(r.quote)}</textarea></div>
  <div class="af"><label>Names</label><input data-id="${r.id}" data-k="names" value="${esc(r.names)}"></div>
  <div class="af"><label>Event · Place</label><input data-id="${r.id}" data-k="event" value="${esc(r.event)}"></div>
  <div class="row">${moveBtns(i)}</div></div></div>`).join('')}</div>`;
 $('rAdd').onclick=async()=>{const q=$('rQ').value.trim();if(!q){toast('Please write the review text');return}
  await safe(async()=>must(await sb.from('reviews').insert({quote:q,names:$('rN').value.trim()||'Happy Couple',event:$('rE').value.trim(),sort:nextSort(list)})),'Review added ✓');refresh('reviews')};
 bindFieldSave('reviews');bindMove('reviews');bindDelete('reviews');
}

setInterval(()=>{if($('admin').classList.contains('open')&&!dirty)safe(()=>loadTable('enquiries')).then(()=>{updateCount();if(tab==='enquiries')renderAdmin()})},60000);
boot();
