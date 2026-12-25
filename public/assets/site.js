/* Qais Photography — public site script */

/* ================= DATA & DEFAULTS ================= */
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const G=['g1','g2','g3','g4','g5','g6','g7','g8'];
const MOTIFS={wedding:'#m-rings',mehndi:'#m-henna',nikkah:'#m-arch',couple:'#m-heart'};
const HEIGHTS=['h1x','h2x','h3x','h4x'];
const DEF=window.QP_DEFAULTS;
// live state (null = use defaults)
const S={info:{},images:{},gallery:null,films:null,packages:null,reviews:null};
const info=()=>({...DEF.info,...S.info});
const imgs=()=>({...DEF.images,...S.images});
const media=p=>p?(/^https?:/.test(p)?p:window.QP_MEDIA(p)):'';
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n||0).toLocaleString('en-US');
const safeUrl=u=>/^https?:\/\//i.test(u||'')?u:'';

/* ================= RENDER ================= */
let io;
function observeReveals(root=document){root.querySelectorAll('.reveal:not(.in)').forEach(el=>io.observe(el))}
function setBg(el,id){if(!el)return;if(id){el.style.backgroundImage=`url("${media(id)}")`}else{el.style.removeProperty('background-image');if(!el.getAttribute('style'))el.removeAttribute('style')}}

function applyInfo(){const I=info();
 document.querySelectorAll('[data-f]').forEach(el=>{const k=el.dataset.f;if(I[k]!==undefined&&I[k]!=='')el.textContent=I[k]});
 document.querySelectorAll('[data-fc]').forEach(el=>{const v=+I[el.dataset.fc]||0;el.dataset.count=v;if(el.dataset.done)el.textContent=v+(v>100?'+':'')});
 document.querySelectorAll('[data-href]').forEach(a=>{const u=safeUrl(I[a.dataset.href]);a.href=u||'#';a.style.display=u||!anySocial(I)?'':'none'});
 document.title=`${I.name} — Wedding & Ceremony Photography`;
 const lw=document.getElementById('lword');if(lw){lw.innerHTML=[...String(I.logoWord||'QAIS')].map((c,i)=>`<span style="animation-delay:${.05+i*.1}s">${esc(c)}</span>`).join('')}
}
const anySocial=I=>['instagram','facebook','youtube','tiktok'].some(k=>safeUrl(I[k]));

function applyImages(){const M=imgs();
 document.querySelectorAll('[data-img]').forEach(el=>setBg(el,M[el.dataset.img]));
 const wrap=document.getElementById('heroBgs');const list=(M.hero||[]).filter(Boolean);
 const n=list.length||4;wrap.innerHTML='';
 for(let i=0;i<n;i++){const d=document.createElement('div');d.className='ph slide-bg '+G[[3,5,1,6][i%4]]+(i===0?' on':'');if(list[i])setBg(d,list[i]);wrap.append(d)}
 heroIdx=0;
}

function galleryItems(){return S.gallery&&S.gallery.length?S.gallery:DEF.gallery}
function renderGallery(){const items=galleryItems(),el=document.getElementById('gallery');
 el.innerHTML=items.map((g,i)=>`<div class="tile reveal tilt" data-c="${esc(g.cat||'wedding')}"><div class="ph ${G[(i*3+3)%8]} ${HEIGHTS[i%4]}" ${g.path?`style="background-image:url('${media(g.path)}')"`:''}><svg class="motif"><use href="${MOTIFS[g.cat]||'#m-flower'}"/></svg></div><div class="cap"><small>${esc(g.place)}</small><b>${esc(g.title)}</b></div></div>`).join('');
 // insta strip = first 6
 const ins=document.getElementById('insta');const six=[...items,...items].slice(0,6);
 ins.innerHTML=six.map((g,i)=>`<div class="ph ${G[(i*5+1)%8]}" ${g.path?`style="background-image:url('${media(g.path)}')"`:''}><svg class="motif"><use href="${MOTIFS[g.cat]||'#m-flower'}"/></svg></div>`).join('');
 document.querySelectorAll('#filters button').forEach(b=>b.classList.toggle('active',b.dataset.f==='all'));
 bindTiles();observeReveals(el);bindTilt(el);bindHover(el);
}

function renderFilms(){const items=S.films&&S.films.length?S.films:DEF.films,el=document.getElementById('filmGrid');
 el.innerHTML=items.slice(0,3).map((f,i)=>{const v=f.video_path;
  return `<div class="film reveal ${i?'d'+i:''}" data-i="${i}">${v?`<video src="${media(v)}" ${f.poster_path?`poster="${media(f.poster_path)}"`:''} muted loop playsinline preload="metadata"></video>`:`<div class="ph ${['g4','g8','g3'][i%3]}" ${f.poster_path?`style="background-image:url('${media(f.poster_path)}')"`:''}></div>`}
  ${v?'':'<span class="soon">Video coming soon</span>'}<div class="play"><svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z"/></svg></div><div class="meta"><small>${esc(f.sub)}</small><b>${esc(f.title)}</b></div></div>`}).join('');
 el.style.gridTemplateRows=items.length<3?'1fr':'';
 el.querySelectorAll('.film').forEach(fe=>{const f=items[+fe.dataset.i],v=fe.querySelector('video');
  if(v){fe.onmouseenter=()=>v.play().catch(()=>{});fe.onmouseleave=()=>v.pause()}
  fe.onclick=()=>{vmBox.innerHTML=f.video_path?`<video src="${media(f.video_path)}" controls autoplay playsinline></video>`:`<div class="empty">“${esc(f.title)}” — film coming soon</div>`;vm.classList.add('open')}});
 observeReveals(el);bindHover(el);
}

function renderPackages(){const items=S.packages&&S.packages.length?S.packages:DEF.packages,el=document.getElementById('pkgGrid');
 el.innerHTML=items.map((p,i)=>`<div class="pkg tilt ${p.featured?'featured':''} reveal ${i?'d'+Math.min(i,3):''}">
  ${p.featured?'<div class="glow-ring"></div><span class="tag">Most Loved</span>':''}
  <span class="sub">${esc(p.sub)}</span><h3>${esc(p.name)}</h3>
  <div class="price"><small>PKR</small><span data-price="${+p.price||0}">${fmt(p.price)}</span></div><div class="from">starting from</div>
  <ul>${(p.features||[]).filter(Boolean).map(f=>`<li>${esc(f)}</li>`).join('')}</ul>
  <a href="#contact" class="btn ${p.featured?'btn-gold':'btn-line'}" data-pkg="${esc(p.name)}">${p.featured?'Reserve Your Date':'Enquire'}</a></div>`).join('');
 const sel=document.getElementById('pk');sel.innerHTML=['Not sure yet',...items.map(p=>p.name),'Custom'].map(o=>`<option>${esc(o)}</option>`).join('');
 el.querySelectorAll('[data-pkg]').forEach(b=>b.addEventListener('click',()=>{sel.value=b.dataset.pkg}));
 el.querySelectorAll('[data-price]').forEach(x=>po.observe(x));
 observeReveals(el);bindTilt(el);bindMagnetic(el);bindHover(el);
}

let slides=[],dots=[],si=0,timer;
function renderReviews(){const real=S.reviews&&S.reviews.length;const items=real?S.reviews:DEF.reviews;
 document.getElementById('sampleTag').style.display=real?'none':'';
 document.getElementById('slides').innerHTML=items.map((r,i)=>`<div class="slide ${i?'':'on'}"><p>${esc(r.quote).split(' ').map((w,k)=>`<span class="tw" style="animation-delay:${k*.035}s">${w}</span>`).join(' ')}</p><div class="who"><div class="ph ${G[(i*3+1)%8]}"></div><div><b>${esc(r.names)}</b><span>${esc(r.event)}</span></div></div></div>`).join('');
 document.getElementById('dots').innerHTML=items.map((_,i)=>`<button class="${i?'':'on'}" aria-label="Review ${i+1}"></button>`).join('');
 slides=[...document.querySelectorAll('.slide')];dots=[...document.querySelectorAll('#dots button')];si=0;
 dots.forEach((d,i)=>d.onclick=()=>{go(i);auto()});auto();
}
function go(i){si=i;slides.forEach((s,k)=>{s.classList.toggle('on',k===i);if(k===i){const p=s.querySelector('p');p.innerHTML=p.innerHTML}});dots.forEach((d,k)=>d.classList.toggle('on',k===i))}
function auto(){clearInterval(timer);if(slides.length>1)timer=setInterval(()=>go((si+1)%slides.length),6500)}

/* ================= INTERACTIONS ================= */
const nav=document.getElementById('nav'),burger=document.getElementById('burger'),links=document.getElementById('links');
const onScroll=()=>nav.classList.toggle('scrolled',scrollY>60);onScroll();addEventListener('scroll',onScroll,{passive:true});
burger.onclick=()=>{links.classList.toggle('open');burger.classList.toggle('x')};
links.querySelectorAll('a').forEach(a=>a.onclick=()=>{links.classList.remove('open');burger.classList.remove('x')});

io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
const co=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const el=e.target;let t0=null;
  const step=t=>{const end=+el.dataset.count;t0??=t;const p=Math.min((t-t0)/1800,1);el.textContent=Math.round(end*(1-Math.pow(1-p,3)))+(p===1&&end>100?'+':'');if(p<1)requestAnimationFrame(step);else el.dataset.done=1};requestAnimationFrame(step);co.unobserve(el)}),{threshold:.6});
document.querySelectorAll('[data-count]').forEach(el=>co.observe(el));
const po=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const el=e.target,end=+el.dataset.price;if(reduce){po.unobserve(el);return}let t0;
 const st=t=>{t0??=t;const p=Math.min((t-t0)/1600,1);el.textContent=fmt(Math.round(end*(1-Math.pow(1-p,4))));if(p<1)requestAnimationFrame(st)};
 requestAnimationFrame(st);po.unobserve(el)}),{threshold:.8});

// gallery filter + lightbox
let tiles=[];
document.getElementById('filters').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  document.querySelectorAll('#filters button').forEach(x=>x.classList.toggle('active',x===b));
  const f=b.dataset.f;tiles.forEach(t=>t.classList.toggle('hide',f!=='all'&&t.dataset.c!==f));};
const lb=document.getElementById('lb'),lbImg=document.getElementById('lbImg'),lbCap=document.getElementById('lbCap');let cur=0;
const visible=()=>tiles.filter(t=>!t.classList.contains('hide'));
function show(i){const v=visible();if(!v.length)return;cur=(i+v.length)%v.length;const src=v[cur].querySelector('.ph');
  lbImg.className='ph '+[...src.classList].filter(c=>/^g\d$/.test(c)).join(' ');
  lbImg.setAttribute('style',(src.getAttribute('style')||'')+';background-size:contain;background-repeat:no-repeat;background-color:transparent');
  if(!src.style.backgroundImage)lbImg.setAttribute('style','');
  lbImg.querySelector('use').setAttribute('href',src.querySelector('use')?.getAttribute('href')||'#m-rings');
  lbCap.textContent=v[cur].querySelector('.cap b').textContent+' — '+v[cur].querySelector('.cap small').textContent}
function bindTiles(){tiles=[...document.querySelectorAll('.tile')];tiles.forEach(t=>t.onclick=()=>{show(visible().indexOf(t));lb.classList.add('open')})}
lb.querySelector('.close').onclick=()=>lb.classList.remove('open');
lb.querySelector('.prev').onclick=e=>{e.stopPropagation();show(cur-1)};
lb.querySelector('.next').onclick=e=>{e.stopPropagation();show(cur+1)};
lb.onclick=e=>{if(e.target===lb)lb.classList.remove('open')};
addEventListener('keydown',e=>{if(!lb.classList.contains('open'))return;if(e.key==='Escape')lb.classList.remove('open');if(e.key==='ArrowLeft')show(cur-1);if(e.key==='ArrowRight')show(cur+1)});

// films modal
const vm=document.getElementById('vm'),vmBox=document.getElementById('vmBox');
const closeVm=()=>{vm.classList.remove('open');vmBox.innerHTML=''};
vm.querySelector('.x').onclick=closeVm;vm.onclick=e=>{if(e.target===vm)closeVm()};
addEventListener('keydown',e=>{if(e.key==='Escape'&&vm.classList.contains('open'))closeVm()});

// form
const dt=document.getElementById('dt');dt.min=new Date().toISOString().split('T')[0];
document.getElementById('form').addEventListener('submit',e=>{e.preventDefault();let ok=true;
  const req=[['n1',v=>v.trim()],['ph',v=>v.replace(/\D/g,'').length>=7],['dt',v=>v],['ev',v=>v],['em',v=>!v||/^\S+@\S+\.\S+$/.test(v)]];
  req.forEach(([id,test])=>{const el=document.getElementById(id),f=el.closest('.field'),good=test(el.value);f.classList.toggle('bad',!good);if(!good)ok=false});
  if(!ok)return;
  const name=document.getElementById('n1').value.trim().split(' ')[0];
  const d=new Date(dt.value).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
  document.getElementById('successMsg').textContent=`Shukriya, ${name}! Your enquiry for ${d} is ready. To confirm availability, message us on WhatsApp at ${info().phone} — we reply within 24 hours.`;
  const btn=e.target.querySelector('[type=submit]');btn.disabled=true;
  const row={name:document.getElementById('n1').value.trim(),partner:document.getElementById('n2').value.trim(),phone:document.getElementById('ph').value.trim(),
   email:document.getElementById('em').value.trim(),event_date:dt.value,package:document.getElementById('pk').value,event_type:document.getElementById('ev').value,message:document.getElementById('msg').value.trim()};
  const done=sent=>{const I=info();document.getElementById('successMsg').textContent=sent
    ?`Shukriya, ${name}! We've received your enquiry for ${d} and will contact you within 24 hours. For a faster reply, WhatsApp us at ${I.phone}.`
    :`Shukriya, ${name}! To confirm availability for ${d}, please message us on WhatsApp at ${I.phone} — we reply within 24 hours.`;
   [...e.target.children].forEach(c=>{if(!c.classList.contains('success'))c.style.display='none'});
   document.getElementById('success').classList.add('show')};
  if(window.QP_DB){window.QP_DB.from('enquiries').insert(row).then(({error})=>done(!error),()=>done(false))}else done(false);
});

// loader / progress / parallax
addEventListener('load',()=>setTimeout(()=>document.getElementById('loader').classList.add('done'),reduce?0:1300));
setTimeout(()=>document.getElementById('loader').classList.add('done'),3500);
const prog=document.getElementById('progress');
addEventListener('scroll',()=>{const h=document.documentElement;prog.style.width=(h.scrollTop/(h.scrollHeight-h.clientHeight)*100)+'%'},{passive:true});
const pars=[...document.querySelectorAll('[data-par]')];
function parallax(){const y=scrollY;if(y<innerHeight)document.getElementById('heroBgs').style.transform=`translateY(${y*.35}px)`;
  pars.forEach(el=>{const r=el.getBoundingClientRect();el.style.translate=`0 ${(r.top-innerHeight/2)*+el.dataset.par}px`})}
if(!reduce){addEventListener('scroll',()=>requestAnimationFrame(parallax),{passive:true});parallax()}
// hero slideshow
let heroIdx=0;
if(!reduce)setInterval(()=>{const bgs=[...document.querySelectorAll('#heroBgs .slide-bg')];if(bgs.length<2)return;bgs[heroIdx%bgs.length].classList.remove('on');heroIdx=(heroIdx+1)%bgs.length;bgs[heroIdx].classList.add('on')},6000);
// particles
(()=>{if(reduce)return;const c=document.getElementById('particles'),x=c.getContext('2d');let W,H,P=[];
 const size=()=>{W=c.width=c.offsetWidth*devicePixelRatio;H=c.height=c.offsetHeight*devicePixelRatio};size();addEventListener('resize',size);
 for(let i=0;i<70;i++)P.push({x:Math.random(),y:Math.random(),r:Math.random()*2.2+.4,s:Math.random()*.0006+.0002,d:Math.random()*Math.PI*2,a:Math.random()*.6+.2});
 (function draw(){x.clearRect(0,0,W,H);P.forEach(p=>{p.y-=p.s;p.d+=.01;if(p.y<-.02){p.y=1.02;p.x=Math.random()}
  const px=(p.x+Math.sin(p.d)*.01)*W,py=p.y*H,r=p.r*devicePixelRatio;
  const g=x.createRadialGradient(px,py,0,px,py,r*4);g.addColorStop(0,`rgba(240,214,160,${p.a})`);g.addColorStop(1,'rgba(240,214,160,0)');
  x.fillStyle=g;x.beginPath();x.arc(px,py,r*4,0,7);x.fill()});requestAnimationFrame(draw)})();})();
// tilt / magnetic / cursor
const fine=matchMedia('(hover:hover)').matches&&!reduce;
function bindTilt(root){if(!fine)return;root.querySelectorAll('.tilt').forEach(el=>{
 el.addEventListener('mousemove',e=>{const r=el.getBoundingClientRect(),dx=(e.clientX-r.left)/r.width-.5,dy=(e.clientY-r.top)/r.height-.5;
  el.style.transform=`perspective(900px) rotateY(${dx*8}deg) rotateX(${-dy*8}deg) translateY(-6px)`});
 el.addEventListener('mouseleave',()=>el.style.transform='')})}
function bindMagnetic(root){if(!fine)return;root.querySelectorAll('.btn').forEach(b=>{b.classList.add('magnetic');
 b.addEventListener('mousemove',e=>{const r=b.getBoundingClientRect();b.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.25}px,${(e.clientY-r.top-r.height/2)*.35}px)`});
 b.addEventListener('mouseleave',()=>b.style.transform='')})}
const cursorEl=document.getElementById('cursor');let cx=0,cy=0,tx=0,ty=0;
addEventListener('mousemove',e=>{tx=e.clientX;ty=e.clientY});
(function loop(){cx+=(tx-cx)*.18;cy+=(ty-cy)*.18;cursorEl.style.left=cx+'px';cursorEl.style.top=cy+'px';requestAnimationFrame(loop)})();
function bindHover(root){root.querySelectorAll('a,button,.tile,.film').forEach(el=>{el.addEventListener('mouseenter',()=>cursorEl.classList.add('big'));el.addEventListener('mouseleave',()=>cursorEl.classList.remove('big'))})}
// ornaments + hero mouse parallax
document.querySelectorAll('.orn').forEach((o,k)=>{o.style.setProperty('--len',900);o.querySelectorAll('*').forEach(x=>x.style.animationDelay=(1.6+k*.15)+'s')});
const hi=document.querySelector('.hero-inner'),mand=document.querySelector('.mandala');
if(!reduce)document.querySelector('.hero').addEventListener('mousemove',e=>{const dx=e.clientX/innerWidth-.5,dy=e.clientY/innerHeight-.5;
 hi.style.transform=`translate(${dx*-18}px,${dy*-12}px)`;mand.style.marginLeft=dx*30+'px';mand.style.marginTop=dy*30+'px'});
// split headings
document.querySelectorAll('section h2').forEach(h=>{if(h.closest('.book-side'))return;h.classList.add('split');
 const walk=n=>{[...n.childNodes].forEach(c=>{if(c.nodeType===3){const frag=document.createDocumentFragment();
   c.textContent.split(/(\s+)/).forEach(w=>{if(!w)return;if(/^\s+$/.test(w)){frag.append(' ');return}
    const o=document.createElement('span');o.className='wd';const inn=document.createElement('span');inn.textContent=w;o.append(inn);frag.append(o)});c.replaceWith(frag)}
   else if(c.nodeType===1&&!c.classList.contains('wd'))walk(c)})};walk(h);
 h.querySelectorAll('.wd>span').forEach((w,k)=>w.style.transitionDelay=(k*.08)+'s');
 if(!h.classList.contains('reveal'))h.classList.add('reveal')});
// marquee
(()=>{const m=document.querySelector('.marquee div');if(!m||reduce)return;m.style.animation='none';let x=0,last=scrollY,v=0;
 (function tick(){const d=scrollY-last;last=scrollY;v+=(d*.6-v)*.1;x-=(.6+Math.abs(v));const half=m.scrollWidth/2;if(-x>=half)x+=half;m.style.transform=`translateX(${x}px)`;requestAnimationFrame(tick)})()})();
// petals
(()=>{if(reduce)return;const c=document.getElementById('petals'),x=c.getContext('2d');let W,H;const dpr=Math.min(devicePixelRatio,2);
 const size=()=>{W=c.width=innerWidth*dpr;H=c.height=innerHeight*dpr};size();addEventListener('resize',size);
 const cols=['#e8b4a8','#f3d1c4','#d99a8c','#f6e3c8','#e7c48f'];const n=innerWidth<700?10:18,P=[];
 const mk=(top)=>({x:Math.random()*W,y:top?-20*dpr:Math.random()*H,s:(Math.random()*6+6)*dpr,vy:(Math.random()*.5+.35)*dpr,vx:(Math.random()-.5)*.4*dpr,r:Math.random()*6.28,vr:(Math.random()-.5)*.03,f:Math.random()*6.28,c:cols[Math.random()*cols.length|0],a:Math.random()*.35+.35});
 for(let i=0;i<n;i++)P.push(mk(false));
 (function draw(){
  x.clearRect(0,0,W,H);P.forEach((p,i)=>{p.y+=p.vy;p.f+=.02;p.x+=p.vx+Math.sin(p.f)*.6*dpr;p.r+=p.vr;if(p.y>H+30*dpr)P[i]=mk(true);
  x.save();x.translate(p.x,p.y);x.rotate(p.r);x.scale(1,Math.abs(Math.cos(p.f))*.6+.4);x.globalAlpha=p.a;x.fillStyle=p.c;
  x.beginPath();x.moveTo(0,-p.s);x.bezierCurveTo(p.s*.9,-p.s*.6,p.s*.7,p.s*.6,0,p.s);x.bezierCurveTo(-p.s*.7,p.s*.6,-p.s*.9,-p.s*.6,0,-p.s);x.fill();x.restore()});
  requestAnimationFrame(draw)})()})();

/* ================= INITIAL RENDER ================= */
applyInfo();applyImages();renderGallery();renderFilms();renderPackages();renderReviews();
observeReveals();bindTilt(document);bindMagnetic(document);bindHover(document);


/* ================= LIVE DATA (Supabase) ================= */
(async()=>{const sb=window.QP_DB;if(!sb)return;
 try{
  const [set,gal,fil,pkg,rev]=await Promise.all([
   sb.from('site_settings').select('key,value'),
   sb.from('gallery').select('*').order('sort',{ascending:true}).order('created_at',{ascending:true}),
   sb.from('films').select('*').order('sort',{ascending:true}),
   sb.from('packages').select('*').order('sort',{ascending:true}),
   sb.from('reviews').select('*').order('sort',{ascending:true})]);
  (set.data||[]).forEach(r=>{if(r.key==='info')S.info=r.value||{};if(r.key==='images')S.images=r.value||{}});
  if(!gal.error)S.gallery=gal.data;if(!fil.error)S.films=fil.data;if(!pkg.error)S.packages=pkg.data;if(!rev.error)S.reviews=rev.data;
  applyInfo();applyImages();renderGallery();renderFilms();renderPackages();renderReviews();
 }catch(e){console.warn('Could not load site data, showing defaults',e)}
})();
