/* Server session: copies the signed-in user's records into the store the pages read. */
function api(method,url,body){const x=new XMLHttpRequest();x.open(method,url,false);if(body)x.setRequestHeader('Content-Type','application/json');x.send(body?JSON.stringify(body):null);let d={};try{d=JSON.parse(x.responseText)}catch(e){}return{ok:x.status<300,status:x.status,d}}
let SESSION=null;
if(!/login\.html$/.test(location.pathname)){const r=api('GET','/api/me');if(!r.ok)location.replace('login.html');else{SESSION=r.d;const u=SESSION.user,put=(k,v)=>localStorage.setItem('tga-'+k,JSON.stringify(v));
 if(localStorage.getItem('tga-uid')!==u.id){Object.keys(localStorage).filter(k=>k.startsWith('tga-')).forEach(k=>localStorage.removeItem(k));localStorage.setItem('tga-uid',u.id);put('att',[]);put('dates',[])}
 sessionStorage.setItem('tga',u.role);put('emp',SESSION.directory);
 put('me',{name:u.name,role:u.title||'',email:u.email,phone:u.phone||'',address:u.address||'',emergency:u.emergency||'',blood:u.blood||'',photo:u.photo||''});
 put('salary',[[u.name,u.basic||0,u.hra||0,u.allow||0,u.pf||0,u.pt||0,u.tds||0]])}}
const DOMAIN='theglobalassociates.com';
const NAV=[['dashboard','Dashboard','layout-grid'],['profile','My Profile','user'],['attendance','My Attendance','calendar-check'],['leave','Apply Leave','calendar-plus'],['payslips','My Payslips','file-text'],['performance','Performance','trending-up'],['training','Training & LMS','graduation-cap'],['rewards','Celebrations & Rewards','gift'],['directory','Employee Directory','users'],['announcements','Announcements','megaphone'],['documents','Documents','folder'],['holidays','Holiday Calendar','calendar'],['expenses','Expense Claims','receipt'],['tax','Tax Declaration','landmark'],['shifts','Shifts & Corrections','clock'],['settings','Settings','settings'],['help','Help & Support','help-circle']];
/* Sample data. Replace with API calls when the backend is ready. */
const store={get:(k,d)=>{try{return JSON.parse(localStorage.getItem('tga-'+k))??d}catch(e){return d}},set:(k,v)=>{if(k==='me')api('PUT','/api/me',v);if(k==='emp'&&SESSION?.user.role==='hr'){for(const[id,,,,m]of v){const o=SESSION.directory.find(x=>x[0]===id);if(o&&o[4]!==m)api('POST','/api/employees',{id,name:o[1],email:api('GET','/api/employees').d.find(x=>x.id===id).email,manager:m})}}try{localStorage.setItem('tga-'+k,JSON.stringify(v))}catch(e){}}};
/* One employee record drives every screen. */
const ME=SESSION?.user.id||'';
const USER=Object.assign({id:ME,name:'Prashanth C.',role:'Senior Associate',phone:'+91 98765 43210',email:'prashanth.c@'+DOMAIN,address:'Hyderabad, India',emergency:'Anjali C. (Spouse), +91 98765 43211',blood:'O+',photo:''},store.get('me',{}));
const SEED=[['TGA-001','Ravi Menon (sample)','Chief Executive Officer','Leadership',''],['TGA-010','Meera Iyer (sample)','Sub Director','Leadership','TGA-001'],['TGA-101','Archana Kemparaju','Director','Engineering','TGA-010'],['TGA-205','Neha Sharma','HR Manager','People Operations','TGA-010'],['TGA-301','Vikram Singh','Product Manager','Product','TGA-010'],['TGA-302','Jhumki','Lead UI/UX Designer','Design','TGA-101'],['TGA-303','Ananya Sen','UI Designer','Design','TGA-302'],[ME,'','','Software','TGA-101'],['TGA-612','Rohit Raj Karmuchi','Senior Engineer','Software',ME],['TGA-613','Harshavardhan Reddy G','Associate Engineer','Software',ME],['TGA-614','Sneha Rao','QA Lead','Quality',ME]];
const emps=()=>store.get('emp',SEED).map(([id,n,r,d,m])=>id===ME?{id,n:USER.name,r:USER.role,d,m}:{id,n,r,d,m});
const boss=(id=ME)=>emps().find(e=>e.id===emps().find(x=>x.id===id)?.m);
const PEOPLE=emps().map(e=>[e.n,e.r,e.d]);
const weekDays=()=>{const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);return ['Mon','Tue','Wed','Thu','Fri'].map(l=>{const k=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;d.setDate(d.getDate()+1);return [l,k]})};
const week=()=>weekDays().map(([l,k])=>[l,+(worked(attendance().find(r=>r[0]===k&&(r[2]||k===today())))/60).toFixed(1)]);
addEventListener('storage',e=>{if(e.key?.startsWith('tga-'))location.reload()});
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const PHOTOS=['archana','prashanth','rohit','jhumki','harshavardhan','neha','vikram','sneha'];
const av=n=>{if(n===USER.name)return `<img class="av" src="${USER.photo||'logo.png'}" alt="">`;const k=n.split(' ')[0].toLowerCase();return PHOTOS.includes(k)?`<img class="av" src="photo-${k}.jpg" alt="">`:`<span class="av">${esc(n.slice(0,2))}</span>`};
const card=(t,b)=>`<div class="card">${t?`<h2>${t}</h2>`:''}${b}</div>`;
const grid=(c,cls='')=>`<div class="grid ${cls}">${c.join('')}</div>`;
const stats=a=>grid(a.map(([l,v,n])=>card('',`<div class="mute">${l}</div><div class="big">${v}</div><div class="mute">${n||''}</div>`)));
const tag=t=>`<span class="tag">${t}</span>`;
const table=(h,r)=>`<table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${r.map(x=>`<tr>${x.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
const list=a=>a.map(([t,s,r])=>`<div class="item row">${av(t)}<div style="flex:1"><b>${t}</b><div class="mute">${s}</div></div>${r||''}</div>`).join('');
const bars=a=>a.map(([l,p,v])=>`<div class="item">${l} <span class="mute">${v||p+'%'}</span><div class="bar"><i style="width:${p}%"></i></div></div>`).join('');
const chart=a=>`<div class="chart">${a.map(([l,v])=>`<div><i style="height:${v*11}%" title="${v} hours"></i><span class="mute">${l}</span></div>`).join('')}</div>`;
const side=(a,b)=>`<div class="side"><div>${a}</div><div>${b}</div></div>`;
const donut=(p,t)=>`<div class="donut" style="--p:${p}"><b>${t}</b></div>`;
const links=a=>a.map(x=>`<div class="item">${x}</div>`).join('');
const WEEK=[['Mon',8],['Tue',7.5],['Wed',8.5],['Thu',6],['Fri',8]];
function icons(){window.lucide&&lucide.createIcons()}
function say(msg){const d=$('#say');d.textContent=msg}
function page(key,title,body,actions=''){
 let role;try{role=sessionStorage.getItem('tga')}catch(e){}
 if(!role){location.replace('login.html');return}
 const HR=[['admin','HR Admin','shield'],['holidays','Holidays & Celebrations','calendar'],['manager','Leave Approvals','check-square'],['recruitment','Recruitment','user-plus'],['onboarding','Onboarding','clipboard-check'],['exit','Exit','log-out'],['payroll','Payroll','banknote'],['expenses','Expense Claims','receipt'],['tax','Tax Declarations','landmark'],['shifts','Shifts & Corrections','clock'],['assets','Assets','laptop'],['reports','HR Reports','bar-chart-3'],['roles','Roles & Permissions','key']];
 const admin=role==='hr';
 if(!admin&&['admin','recruitment','onboarding','exit','payroll','assets','reports','roles'].includes(key)){location.replace('dashboard.html');return}
 if(key==='manager'&&role!=='mgr'&&role!=='hr'){location.replace('dashboard.html');return}
 const nav=(admin?HR:key==='manager'?[['manager','Leave approvals','check-square']]:NAV).map(([k,l,i])=>`<a href="${k}.html" class="${k===key?'on':''}"><i data-lucide="${i}"></i>${l}</a>`).join('');
 document.body.innerHTML=`<aside><div class="brand"><img src="logo.png" alt="The Global Associates"><div>TGA Connect+<span class="pill">${admin?'HR Admin':'Employee Self Service'}</span></div></div>
 <div class="me">${av(admin?'HR Team':USER.name)}<div>${admin?'HR Team<small>Administrator</small>':`${USER.name}<small>${USER.id}, ${USER.role}</small>`}</div></div>${nav}
 <a href="login.html" id="out"><i data-lucide="log-out"></i>Sign out</a></aside>
 <header><button class="alt" id="menu" aria-label="Open menu"><i data-lucide="menu"></i></button><img class="mark" src="logo.png" alt=""><nav class="tabs">${admin?'':[['dashboard','Dashboard'],['attendance','Attendance'],['leave','Leaves'],['directory','Directory'],['documents','Documents']].map(([k,l])=>`<a href="${k}.html" class="${k===key?'on':''}">${l}</a>`).join('')}</nav><input type="search" placeholder="Search pages" aria-label="Search pages" list="pl" id="gs"><datalist id="pl">${NAV.map(n=>`<option>${n[1]}</option>`).join('')}</datalist><span class="mute">${new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'short',year:'numeric'})}</span><span id="say" role="status"></span><span class="row"><a href="announcements.html" aria-label="Notifications"><i data-lucide="bell"></i></a><a href="help.html" aria-label="Help"><i data-lucide="help-circle"></i></a>${av(admin?'HR':USER.name)}</span></header>
 <main><p class="mute">Portal / ${NAV.find(n=>n[0]===key)?.[1]||title}</p><div class="top"><h1>${title}</h1><div class="row">${actions}</div></div>${body}</main>`;
 $('#gs').onchange=e=>{const p=NAV.find(n=>n[1]===e.target.value);if(p)location.href=p[0]+'.html'};
 $('#menu').onclick=()=>$('aside').classList.toggle('open');
 $('#out').onclick=()=>{try{api('POST','/api/logout');sessionStorage.removeItem('tga')}catch(e){}};
 document.addEventListener('click',e=>{const b=e.target.closest('main button');if(b&&b.type!=='submit'&&b.type!=='reset'&&!b.onclick&&!b.dataset.m)act(b)});
 if(!admin&&key!=='manager')tabbar(key);
 icons();
}

function pop(t,body){const d=document.createElement('dialog');d.innerHTML=`<h2>${t}</h2>${body}<form method="dialog"><button>Close</button></form>`;document.body.append(d);d.onclose=()=>d.remove();d.showModal()}
function save(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}));a.download=name;a.click()}
/* Front end behaviour for buttons. Replace with API calls later. */
function act(b){const t=b.textContent.trim(),row=b.closest('tr,.item,.card');
 if(/^(Download|Export)/.test(t)){const src=b.closest('.card')?.querySelector('table')||$('main table')||$('main');save(t.replace(/\W+/g,'-').toLowerCase()+'.txt','Sample data\n'+src.innerText);return say('File downloaded')}
 if(t.startsWith('Like')){const n=b.dataset.on?0:1;b.dataset.on=n||'';b.textContent=n?'Liked':'Like';return}
 const done={'Send wishes':'Wishes sent',Enroll:'Enrolled',Approve:'Approved',Reject:'Rejected',Resume:'Resumed','Continue learning':'Resumed',Redeem:'Requested'}[t];
 if(done){b.textContent=done;b.disabled=true;return}
 if(t==='View profile'){const c=b.closest('.card');return pop('Employee profile',c.innerHTML.replace(/<button.*?<\/button>/g,''))}
 if(t==='Leave policy')return pop('Leave policy','<p>Annual 18 days, sick or casual 6 days, compensatory off 2 days (sample).</p>');
 const F={Comment:['Comment'],'Send recognition':['Colleague name','Message'],'Edit profile':['Phone','Permanent address','Emergency contact'],'View Self-Evaluation':['Achievements this year','Areas to improve']}[t];
 if(F)return form(t,F);
 say(t+' needs the backend')}

function form(t,fields){const old=store.get(t,{});pop(t,`<form id="pf">${fields.map((f,i)=>`<label>${f}<textarea name="f${i}" rows="2" required>${esc(old['f'+i]||'')}</textarea></label>`).join('')}<button>Save</button></form><br>`);
 $('#pf').onsubmit=e=>{e.preventDefault();store.set(t,Object.fromEntries(new FormData(e.target)));e.target.closest('dialog').close();say(t+' saved on this device');if(t==='Edit profile')location.reload()}}
/* month and year arrows */
function stepper(el,list,i,onChange){const d=document.createElement('span');d.className='row';const draw=()=>{d.innerHTML=`<button class="alt" data-m="p" aria-label="Previous">&lsaquo;</button><b>${list[i]}</b><button class="alt" data-m="n" aria-label="Next">&rsaquo;</button>`};d.onclick=e=>{const b=e.target.closest('button');if(!b)return;i=Math.min(list.length-1,Math.max(0,i+(b.dataset.m==='n'?1:-1)));draw();onChange(i)};draw();el.replaceWith(d)}

/* Add, edit, remove and approve records. Stored in this browser until the backend exists. */
const isHR=()=>{try{return sessionStorage.getItem('tga')==='hr'}catch(e){return false}};
function crud(el,key,title,fields,seed,flow){
 let edit=-1;const get=()=>store.get(key,seed),put=r=>{store.set(key,r);edit=-1;draw()};
 const input=([n,t],v)=>Array.isArray(t)?`<select name="${n}">${t.map(o=>`<option ${o===v?'selected':''}>${o}</option>`).join('')}</select>`:`<input name="${n}" type="${t||'text'}" value="${esc(v||'')}" ${t==='number'?'min="0"':''} required>`;
 function draw(){const r=get(),v=r[edit]||[],n=fields.length;
  el.innerHTML=`<div class="split">${card(title,table([...fields.map(f=>f[0]),...(flow?['Status']:[]),''],r.map((x,i)=>[...fields.map((f,j)=>esc(x[j])),...(flow?[tag(esc(x[n]||'Pending'))]:[]),(flow&&isHR()?`<button class="green" data-m="Approved" data-i="${i}">Approve</button> <button class="amber" data-m="Rejected" data-i="${i}">Reject</button> `:'')+`<button class="alt" data-m="edit" data-i="${i}">Edit</button> <button class="red" data-m="del" data-i="${i}">Remove</button>`])))}${card(edit<0?'Add new':'Edit record',`<form>${fields.map((f,j)=>`<label>${f[0]}${input(f,v[j])}</label>`).join('')}<button type="submit">Save</button></form>`)}</div>`;
  el.querySelector('form').onsubmit=e=>{e.preventDefault();const r=get(),x=[...new FormData(e.target).values()];if(flow)x.push('Pending');edit<0?r.push(x):r[edit]=x;put(r);say('Saved on this device')};}
 el.onclick=e=>{const b=e.target.closest('button[data-m]');if(!b)return;const i=+b.dataset.i,r=get(),m=b.dataset.m;
  if(m==='edit'){edit=i;draw()}else if(m==='del'){if(b.textContent!=='Confirm'){b.textContent='Confirm';return}r.splice(i,1);put(r)}else{r[i][fields.length]=m;put(r)}};
 draw();
}

/* Holidays, leave balances, office location and celebrations (browser storage until the backend exists). */
const HOLIDAYS=[['2026-12-25','Christmas'],['2027-01-01','New Year'],['2027-01-26','Republic Day']];
const LEAVE={'Annual / Privileged Leave':[18,6],'Sick / Casual Leave':[6,2],'Compensatory Off':[2,0]};
const holidays=()=>store.get('hr-Holidays',HOLIDAYS);
const leaves=()=>store.get('leaves',[]);
const used=t=>LEAVE[t][1]+leaves().filter(l=>l.name===USER.name&&l.type===t&&l.status==='Approved').reduce((s,l)=>s+l.days,0);
const balance=t=>LEAVE[t][0]-used(t);
function workDays(a,b){let n=0;const off=holidays().map(h=>h[0]);for(let d=new Date(a+'T00:00:00Z');d<=new Date(b+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+1))if(d.getUTCDay()%6&&!off.includes(d.toISOString().slice(0,10)))n++;return n}
const DATES=[['Archana Kemparaju','1988-12-28','2020-01-05'],[USER.name,'1996-05-14','2022-10-12'],['Rohit Raj Karmuchi','1995-01-11','2024-12-25'],['Jhumki','1997-01-12','2023-03-01'],['Harshavardhan Reddy G','1999-12-24','2025-02-10']];
function events(){const now=new Date();now.setHours(0,0,0,0);
 return store.get('dates',DATES).flatMap(([n,b,j])=>[[n,b,'Birthday'],[n,j,'Work anniversary']]).map(([n,d,k])=>{const[y,m,day]=d.split('-').map(Number);let x=new Date(now.getFullYear(),m-1,day);if(x<now)x.setFullYear(x.getFullYear()+1);return{n,k,x,years:x.getFullYear()-y}})
 .filter(e=>(e.x-now)/864e5<=30&&(e.k==='Birthday'||e.years>0)).sort((a,b)=>a.x-b.x)
 .map(e=>[esc(e.n),e.k+(e.k==='Birthday'?'':`, ${e.years} years`)+' - '+(+e.x===+now?'Today':e.x.toLocaleDateString('en-IN',{day:'2-digit',month:'short'})),'<button class="alt">Send wishes</button>'])}
function atOffice(){return new Promise(done=>{const o=store.get('office',null);if(!o)return done([true,'Office location is not set, so it was not checked']);
 if(!navigator.geolocation)return done([false,'This browser cannot share location']);
 navigator.geolocation.getCurrentPosition(p=>{const r=Math.PI/180,x=(p.coords.longitude-o.lng)*r*Math.cos(o.lat*r),y=(p.coords.latitude-o.lat)*r,m=Math.round(Math.hypot(x,y)*6371000);done(m<=o.radius?[true,'Location confirmed']:[false,`You are about ${m} m from the office. Use Login WFH or contact HR`])},()=>done([false,'Allow location access to log in from office']),{enableHighAccuracy:true,timeout:10000})})}
/* phone: bottom bar and home screen support */
addEventListener('DOMContentLoaded',()=>{document.head.insertAdjacentHTML('beforeend','<link rel="manifest" href="manifest.json"><meta name="theme-color" content="#0b383b"><link rel="apple-touch-icon" href="logo.png">')});
function tabbar(key){document.body.insertAdjacentHTML('beforeend',`<nav class="bottom">${[['dashboard','Home','layout-grid'],['attendance','Attendance','calendar-check'],['leave','Leave','calendar-plus'],['payslips','Payslips','file-text'],['holidays','Holidays','calendar']].map(([k,l,i])=>`<a href="${k}.html" class="${k===key?'on':''}"><i data-lucide="${i}"></i>${l}</a>`).join('')}</nav>`)}

/* One source for attendance and pay, so every screen shows the same figures. */
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const ATT=[['2026-12-16','','','','Leave'],['2026-12-17','09:10','18:30','01h 05m','WFH'],['2026-12-18','09:20','18:22','00h 48m','WFH'],['2026-12-21','09:15','18:12','00h 45m','WFO'],['2026-12-22','09:28','18:15','00h 50m','WFO'],['2026-12-23','09:26','18:20','00h 50m','WFO']];
const attendance=()=>store.get('att',ATT);
const mins=t=>+t.slice(0,2)*60+ +t.slice(3,5),hm=m=>`${String(Math.floor(m/60)).padStart(2,'0')}h ${String(m%60).padStart(2,'0')}m`;
const nowT=()=>new Date().toTimeString().slice(0,5);
const todayRow=()=>attendance().find(r=>r[0]===today());
const worked=r=>r&&r[1]?Math.max(0,mins(r[2]||nowT())-mins(r[1])):0;
function clock(label){const all=attendance(),isIn=label.startsWith('Login');let r=all.find(x=>x[0]===today());
 if(isIn){if(r)return 'You have already logged in today';all.push([today(),nowT(),'','00h 00m',label.slice(-3)])}
 else{if(!r||r[2])return 'There is no open login for today';r[2]=nowT()}
 store.set('att',all);return ''}
const inr=n=>'₹'+Number(n).toLocaleString('en-IN',{minimumFractionDigits:2});
function pay(){const r=store.get('salary',[]).find(x=>x[0]===USER.name)||[USER.name,45000,18000,25000,2400,200,900];const[,b,h,a,pf,pt,tds]=r.map(Number);return{b,h,a,pf,pt,tds,gross:b+h+a,ded:pf+pt+tds,net:b+h+a-pf-pt-tds}}
/* glass highlight follows the pointer */
addEventListener('pointermove',e=>{const el=e.target.closest?.('.card,header,.login form,dialog,.node2,button.alt');if(!el)return;const r=el.getBoundingClientRect();el.style.setProperty('--x',e.clientX-r.left+'px');el.style.setProperty('--y',e.clientY-r.top+'px')});
/* files uploaded by HR */
addEventListener('load',()=>{const kind={'payslips.html':'payslip','training.html':'course'}[location.pathname.split('/').pop()];if(!kind||!$('main'))return;
 const f=api('GET','/api/files').d.filter(x=>x.kind===kind);
 $('.top').insertAdjacentHTML('afterend',card(kind==='payslip'?'Payslips from HR':'Courses from HR',f.map(x=>`<div class="item between"><b>${esc(x.title)}</b><a class="btn" href="/api/files/${x._id}">Download</a></div>`).join('')||'<p class="mute">Nothing uploaded yet</p>')+'<br>')});
