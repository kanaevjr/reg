'use strict';
const $=id=>document.getElementById(id),enc=new TextEncoder(),dec=new TextDecoder(),C=crypto.subtle;
const rnd=n=>crypto.getRandomValues(new Uint8Array(n)),uid=()=>Array.from(rnd(16),b=>b.toString(16).padStart(2,'0')).join('');
let db,key=null,raw,notes=[],timer,last=0,query='';
function el(tag,props,...kids){const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(Boolean));return e}
const btn=(t,f,c)=>el('button',{type:'button',textContent:t,className:c||'',onclick:()=>run(f)});
const show=(...n)=>$('app').replaceChildren(...n.filter(Boolean));
async function run(f){try{await f()}catch(e){alert(e.message||'Ошибка')}}
/* база */
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
function openDB(){const r=indexedDB.open('vault',1);r.onupgradeneeded=()=>['meta','notes','files'].forEach(s=>r.result.createObjectStore(s,{keyPath:'id'}));return req(r)}
const all=s=>req(db.transaction(s).objectStore(s).getAll()),get=(s,id)=>req(db.transaction(s).objectStore(s).get(id));
function write(puts,dels=[],clear=false){if(clear||puts.some(x=>x[0]==='notes'))localStorage.dirty=Date.now();return new Promise((ok,no)=>{const t=db.transaction(['meta','notes','files'],'readwrite');t.oncomplete=ok;t.onabort=t.onerror=()=>no(t.error);
 if(clear)['meta','notes','files'].forEach(s=>t.objectStore(s).clear());
 puts.forEach(([s,v])=>t.objectStore(s).put(v));dels.forEach(([s,id])=>t.objectStore(s).delete(id))})}
/* шифрование */
const aes=b=>C.importKey('raw',b,'AES-GCM',false,['encrypt','decrypt']);
async function seal(k,bytes){const iv=rnd(12);return{iv,data:await C.encrypt({name:'AES-GCM',iv},k,bytes)}}
const unseal=(k,r)=>C.decrypt({name:'AES-GCM',iv:r.iv},k,r.data);
async function kek(pw,salt){const base=await C.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveKey']);
 return C.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function makeMeta(pw,bytes){const salt=rnd(16);return{id:'key',salt,...await seal(await kek(pw,salt),bytes)}}
const openMeta=async(pw,m)=>{try{return new Uint8Array(await unseal(await kek(pw,m.salt),m))}catch{throw Error('Неверный пароль')}};
const sealNote=async(n,k=key)=>({id:n.id,...await seal(k,enc.encode(JSON.stringify(n)))});
/* вход */
function field(ph){return el('input',{type:'password',placeholder:ph,autocomplete:'off'})}
const reveal=(...f)=>{const c=el('input',{type:'checkbox',onchange:()=>f.forEach(i=>i.type=c.checked?'text':'password')});return el('label',{},c,' Показать пароль')};
const check=(a,b)=>{if(a.value.length<8)throw Error('Пароль не короче 8 символов');if(a.value!==b.value)throw Error('Пароли не совпадают')};
async function lockScreen(){key=raw=null;notes=[];query='';clearTimeout(timer);
 const m=await get('meta','key'),p=field('Пароль'),q=m?null:field('Повторите пароль');
 const go=async()=>{if(m){raw=await openMeta(p.value,m)}else{check(p,q);raw=rnd(32);await write([['meta',await makeMeta(p.value,raw)]])}
  key=await aes(raw);await load();touch();home()};
 show(el('form',{onsubmit:e=>{e.preventDefault();run(go)}},el('p',{textContent:m?'Сейф закрыт.':'Новый сейф. Забытый пароль восстановить нельзя.'}),p,q,reveal(...[p,q].filter(Boolean)),el('br'),el('button',{textContent:m?'Открыть':'Создать сейф',className:'main'})),
  btn('Восстановить из бэкапа',()=>pick('.vlt',restore)));p.focus()}
async function load(){notes=[];for(const r of await all('notes'))notes.push(JSON.parse(dec.decode(await unseal(key,r))));notes.sort((a,b)=>b.m-a.m)}
/* список */
const date=t=>new Date(t).toLocaleString('ru-RU');
function linked(text){const p=el('pre');text.split(/((?:https?:\/\/|www\.)[^\s<>"]+)/i).forEach((s,i)=>p.append(i%2?el('a',{textContent:s,href:/^www/i.test(s)?'https://'+s:s,target:'_blank',rel:'noopener noreferrer'}):s));return p}
function matches(n){const tags=n.g.join(' ').toLowerCase(),text=[n.t,n.x,tags,...n.f.map(f=>f.name+' '+(f.text||''))].join(' ').toLowerCase();
 return query.toLowerCase().split(/\s+/).filter(Boolean).every(w=>w[0]==='#'?n.g.some(g=>g.toLowerCase().startsWith(w.slice(1))):text.includes(w))}
const opened=new Set();
function account(n){const pass=line(n.x,'Пароль'),files=n.f.map(f=>btn('Скачать '+f.name,async()=>save(f.name,await unseal(key,await get('files',f.id)),f.type)));
 const copy=(t,v)=>btn(t,()=>navigator.clipboard.writeText(v)),box=el('div',{className:'acc'});
 const extra=n.x.split('\n').filter(s=>!/^(Сайт|Логин|Пароль): /.test(s)).join('\n');
 if(pass!==undefined){const login=line(n.x,'Логин')||'',url=line(n.x,'Сайт')||'',secret=el('pre',{textContent:'••••••••'}),more=el('div');
  const eye=btn('Показать',()=>{const hidden=eye.textContent==='Показать';secret.textContent=hidden?pass:'••••••••';more.replaceChildren(...(hidden&&extra?[linked(extra)]:[]));eye.textContent=hidden?'Скрыть':'Показать'});
  box.append(el('b',{textContent:login||n.t}),secret,more,...(url?[linked(url)]:[]),copy('Копировать логин',login),copy('Копировать пароль',pass),eye,btn('Изменить',()=>passForm(n)))}
 else box.append(linked(n.x),copy('Копировать',n.x),btn('Изменить',()=>edit(n)));
 box.append(btn('Удалить',()=>remove(n)),...files,el('small',{textContent:n.g.map(g=>'#'+g).join(' ')+' · '+date(n.c)+(n.m!==n.c?', изменена '+date(n.m):'')}));return box}
function list(){const groups=new Map();
 for(const n of notes.filter(n=>!n.del&&matches(n))){const pw=line(n.x,'Пароль')!==undefined,title=pw?site(line(n.x,'Сайт')||n.t)||n.t:n.t||'Без названия',k=pw?'s:'+title:n.id;
  if(!groups.has(k))groups.set(k,{k,title,pw,all:[]});groups.get(k).all.push(n)}
 $('list').replaceChildren(...[...groups.values()].sort((a,b)=>a.title.localeCompare(b.title,'ru')).map(g=>{
  const d=el('details',{open:opened.has(g.k)},el('summary',{},el('span',{textContent:g.title}),el('em',{textContent:(g.all.some(n=>n.g.includes('конфликт'))?'⚠ ':'')+(g.pw?g.all.length:'')})));
  const fill=()=>{if(d.open&&d.children.length<2)d.append(...g.all.map(account))};
  d.ontoggle=()=>{d.open?opened.add(g.k):opened.delete(g.k);if(!d.open)[...d.children].slice(1).forEach(c=>c.remove());fill()};fill();return d}));
 if(!groups.size)$('list').textContent=query?'Ничего не найдено.':'Пока пусто. Нажмите «+».'}
function home(){const s=el('input',{type:'search',className:'search',placeholder:'Поиск / search',value:query,oninput:()=>{query=s.value;list()}});
 const lock=btn('',closeVault,'lock');lock.title='Закрыть сейф';lock.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
 const plus=btn('+',()=>passForm(),'main'),gear=btn('⚙\uFE0E',settings);plus.title='Новый пароль';gear.title='Настройки';
 show(el('div',{className:'bar'},lock,window.SINGLE?null:btn('Синхронизация'+(localStorage.dirty?' •':''),sync)),s,el('div',{id:'list'}),el('div',{className:'fab'},plus,gear));list()}
function passForm(n){const v=k=>n?line(n.x,k)||'':'',u=el('input',{placeholder:'Сайт',value:v('Сайт')}),l=el('input',{placeholder:'Логин',value:v('Логин'),autocomplete:'off'}),p=field('Пароль');p.value=v('Пароль');
 const extra=el('textarea',{placeholder:'Заметка (необязательно)',rows:4,value:n?n.x.split('\n').filter(s=>!/^(Сайт|Логин|Пароль): /.test(s)).join('\n'):''});
 show(el('h3',{textContent:n?'Изменить пароль':'Новый пароль'}),u,l,p,reveal(p),extra,btn('Сохранить',async()=>{if(!u.value.trim()||!p.value)throw Error('Заполните сайт и пароль');
  const now=Date.now(),x=[`Сайт: ${u.value.trim()}`,`Логин: ${l.value}`,`Пароль: ${p.value}`,extra.value].filter(Boolean).join('\n');
  await write([['notes',await sealNote({id:n?.id||uid(),t:n?.t||site(u.value.trim()),x,g:n?.g||['пароль'],c:n?.c||now,m:now,f:n?.f||[]})]]);await load();home()},'main'),btn('Отмена',home),
  btn(n?'Теги и вложения':'Обычная заметка или файл',()=>edit(n)))}
async function remove(n){if(!confirm('Удалить заметку?'))return;const tomb={id:n.id,del:true,t:'',x:'',g:[],f:[],c:n.c,m:Date.now()};
 await write([['notes',await sealNote(tomb)]],n.f.map(f=>['files',f.id]));await load();list()}
/* редактор */
async function addFile(name,type,buf){const id=uid(),isText=(type.startsWith('text/')||/\.(txt|md|csv|json|log)$/i.test(name))&&buf.byteLength<200000;
 return{info:{id,name,type,size:buf.byteLength,text:isText?dec.decode(buf):''},rec:['files',{id,...await seal(key,buf)}]}}
function edit(n){const t=el('input',{placeholder:'Название',value:n?.t||''}),x=el('textarea',{placeholder:'Текст',rows:10,value:n?.x||''}),g=el('input',{placeholder:'Теги через пробел',value:n?.g.join(' ')||''}),fi=el('input',{type:'file',multiple:true});
 let kept=[...(n?.f||[])];const names=el('div');
 const draw=()=>names.replaceChildren(...kept.map(f=>btn('Убрать '+f.name,()=>{kept=kept.filter(k=>k!==f);draw()})));draw();
 show(t,x,g,names,fi,el('br'),btn('Сохранить',async()=>{const added=[];for(const f of fi.files)added.push(await addFile(f.name,f.type,await f.arrayBuffer()));
  const now=Date.now(),note={id:n?.id||uid(),t:t.value,x:x.value,g:g.value.split(/[\s,#]+/).filter(Boolean),c:n?.c||now,m:now,f:[...kept,...added.map(a=>a.info)]};
  await write([...added.map(a=>a.rec),['notes',await sealNote(note)]],(n?.f||[]).filter(f=>!kept.includes(f)).map(f=>['files',f.id]));await load();home()},'main'),btn('Отмена',home))}
/* файлы */
function save(name,data,type){const a=el('a',{href:URL.createObjectURL(new Blob([data],{type:type||'application/octet-stream'})),download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
function pick(accept,fn){document.querySelector('input.pick')?.remove();
 const i=el('input',{type:'file',className:'pick',hidden:true,onchange:()=>{const f=i.files[0];i.remove();if(f)run(()=>fn(f))}});
 if(accept!=='.vlt')i.accept=accept;document.body.append(i);i.click()}
const stamp=()=>{const d=new Date(),p=v=>String(v).padStart(2,'0');return`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`};
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function pack(){const m=await get('meta','key'),blocks=[],toc={v:1,meta:{salt:b64(m.salt),iv:b64(m.iv),data:b64(new Uint8Array(m.data))}};
 for(const s of['notes','files'])toc[s]=(await all(s)).map(r=>{blocks.push(r.data);return{id:r.id,iv:b64(r.iv),len:r.data.byteLength}});
 const head=enc.encode(JSON.stringify(toc)),len=new Uint8Array(4);new DataView(len.buffer).setUint32(0,head.length);return new Blob([len,head,...blocks])}
function unpack(buf){const n=new DataView(buf).getUint32(0),toc=JSON.parse(dec.decode(buf.slice(4,4+n)));let pos=4+n;
 const out={meta:{id:'key',salt:un64(toc.meta.salt),iv:un64(toc.meta.iv),data:un64(toc.meta.data).buffer}};
 for(const s of['notes','files'])out[s]=toc[s].map(r=>{if(pos+r.len>buf.byteLength)throw Error('Файл базы повреждён');return{id:r.id,iv:un64(r.iv),data:buf.slice(pos,pos+=r.len)}});return out}
async function backup(){save(`reg-${stamp()}.vlt`,await pack())}
async function restore(file){const d=unpack(await file.arrayBuffer());if(!confirm('Заменить ВСЮ базу содержимым бэкапа?'))return;
 await write([['meta',d.meta],...d.notes.map(r=>['notes',r]),...d.files.map(r=>['files',r])],[],true);alert('Восстановлено. Войдите с паролем бэкапа.');await lockScreen()}
/* Google Drive */
let auth=null;const API='https://www.googleapis.com/drive/v3/',FILE='reg-sync.vlt';
function token(){if(auth&&auth.until>Date.now())return Promise.resolve(auth.token);
 const cid=(localStorage.cid||'').trim();if(!cid)throw Error('Введите Client ID в настройках');
 if(!window.google?.accounts)throw Error('Модуль Google не загрузился. Проверьте интернет и откройте приложение заново.');
 return new Promise((ok,no)=>{const t=setTimeout(()=>no(Error('Google не ответил за 2 минуты')),120000);
  google.accounts.oauth2.initTokenClient({client_id:cid,scope:'https://www.googleapis.com/auth/drive.file',
   callback:r=>{clearTimeout(t);if(r.error)return no(Error('Google: '+r.error));auth={token:r.access_token,until:Date.now()+(r.expires_in-60)*1000};ok(auth.token)},
   error_callback:e=>{clearTimeout(t);no(Error('Окно Google закрыто или заблокировано ('+e.type+')'))}}).requestAccessToken()})}
async function api(url,opt={}){const r=await fetch(url,{...opt,headers:{Authorization:'Bearer '+auth.token,...opt.headers},signal:AbortSignal.timeout(180000)});
 if(!r.ok){if(r.status===401)auth=null;throw Error('Google Drive: ошибка '+r.status)}return r}
async function sync(){const t=token();
 const log=el('div'),shut=el('button',{textContent:'Закрыть',hidden:true,onclick:()=>{box.remove();if(key)home()}}),box=el('dialog',{oncancel:e=>e.preventDefault()},el('h3',{textContent:'Синхронизация'}),log,shut);
 const say=s=>log.append(el('p',{textContent:s}));document.body.append(box);box.showModal();
 try{say('Вход в Google…');await t;const mark=localStorage.dirty;
  say('Поиск базы на диске…');const q=encodeURIComponent(`name='${FILE}' and trashed=false`);
  let id=(await(await api(API+'files?orderBy=modifiedTime desc&fields=files(id)&q='+q)).json()).files[0]?.id,cloud=null;
  if(id){say('Скачивание…');const buf=await(await api(API+`files/${id}?alt=media`)).arrayBuffer();if(buf.byteLength)cloud=unpack(buf)}
  say('Объединение…');await merge(cloud,box);await load();
  say('Отправка…');if(!id)id=(await(await api(API+'files',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:FILE})})).json()).id;
  const blob=await pack(),start=await api(`https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=resumable`,{method:'PATCH'});
  await api(start.headers.get('Location'),{method:'PUT',body:blob});
  await write([],[['meta','prev']]);if(localStorage.dirty===mark)delete localStorage.dirty;
  const who=(await(await api(API+'about?fields=user(emailAddress)')).json()).user.emailAddress;
  say(`Готово. Заметок: ${notes.filter(n=>!n.del).length}. Аккаунт: ${who}. Время: ${date(Date.now())}.`);
  box.append(btn('Выйти из Google',()=>{google.accounts.oauth2.revoke(auth?.token);auth=null;box.remove();home()}));
 }catch(e){say('Ошибка: '+(e.name==='TimeoutError'?'превышено время ожидания':e.message||'не удалось'));say('Синхронизация не завершена.')}
 shut.hidden=false}
function askPassword(box){return new Promise((ok,no)=>{const p=field('Пароль облачной базы'),f=el('div',{},el('p',{textContent:'База на диске зашифрована другим ключом. Введите её пароль: он станет паролем и на этом устройстве.'}),p,reveal(p),el('br'),
 el('button',{textContent:'Продолжить',onclick:()=>{f.remove();ok(p.value)}}),el('button',{textContent:'Отмена',onclick:()=>{f.remove();no(Error('отменено'))}}));box.append(f);p.focus()})}
async function merge(cloud,box){if(!cloud)return;
 let ck=key,tk=key,meta=null;const probe=cloud.notes[0]||cloud.files[0],fits=async k=>{try{if(probe)await unseal(k,probe);return true}catch{return false}};
 if(!await fits(key)){const prev=await get('meta','prev'),old=prev&&await aes(await unseal(key,prev));
  if(old&&await fits(old))ck=old;else{const r=await openMeta(await askPassword(box),cloud.meta);ck=tk=await aes(r);meta={r,m:cloud.meta};if(!await fits(ck))throw Error('Облачная база повреждена')}}
 const map=new Map(notes.map(n=>[n.id,n]));
 for(const r of cloud.notes){const n=JSON.parse(dec.decode(await unseal(ck,r)));if(!map.has(n.id)||n.m>map.get(n.id).m)map.set(n.id,n)}
 const mine=new Map((await all('files')).map(r=>[r.id,r])),theirs=new Map(cloud.files.map(r=>[r.id,r]));
 const plain=async id=>{if(mine.has(id))return unseal(key,mine.get(id));if(theirs.has(id))return unseal(ck,theirs.get(id));throw Error('В базе не хватает вложения')};
 const groups=new Map();for(const n of map.values())if(!n.del){const s=JSON.stringify([n.t,n.x,[...n.g].sort(),n.f.map(f=>f.name+':'+f.size).sort()]);groups.set(s,[...(groups.get(s)||[]),n])}
 for(const g of groups.values())if(g.length>1){const seen=new Set();for(const n of g.sort((a,b)=>b.m-a.m)){const h=[];for(const f of n.f)h.push(f.name+b64(new Uint8Array(await C.digest('SHA-256',await plain(f.id)))));
   const s=h.sort().join();if(seen.has(s))map.set(n.id,{...n,del:true,t:'',x:'',g:[],f:[],m:Date.now()});else seen.add(s)}}
 const puts=[],used=new Set();
 for(const n of map.values()){puts.push(['notes',await sealNote(n,tk)]);for(const f of n.f){used.add(f.id);if(tk!==key||!mine.has(f.id))puts.push(['files',{id:f.id,...await seal(tk,await plain(f.id))}])}}
 const dels=[...mine.keys()].filter(i=>!used.has(i)).map(i=>['files',i]);
 if(meta){puts.push(['meta',meta.m]);dels.push(['meta','prev'])}
 await write(puts,dels);if(meta){key=tk;raw=meta.r}}
function closeVault(){if(window.SINGLE||!localStorage.cid||!localStorage.dirty)return lockScreen();
 show(el('p',{textContent:'Есть несинхронизированные изменения.'}),btn('Синхронизировать и закрыть',async()=>{await sync();const d=document.querySelector('dialog');if(d&&!localStorage.dirty){d.remove();await lockScreen()}},'main'),btn('Закрыть без синхронизации',lockScreen),btn('Отмена',home))}
/* настройки */
function settings(){const o=field('Текущий пароль'),a=field('Новый пароль'),b=field('Повторите новый'),rep=el('input',{type:'checkbox'}),tags=el('input',{type:'checkbox'});
 const cid=el('input',{placeholder:'Client ID',value:localStorage.cid||'',oninput:()=>{localStorage.cid=cid.value.trim();auth=null}});
 show(btn('Назад',home),window.SINGLE?null:el('div',{},el('h3',{textContent:'Google Drive'}),cid),el('h3',{textContent:'Смена пароля'}),o,a,b,reveal(o,a,b),el('br'),btn('Сменить пароль',()=>change(o,a,b)),
  el('h3',{textContent:'Импорт .txt, .json или .csv (пароли)'}),el('label',{},rep,' Заменить всё (иначе добавить)'),el('br'),el('label',{},tags,' Добавлять #слова в теги'),el('br'),
  btn('Выбрать файл',()=>pick('.txt,.json,.csv',f=>importFile(f,rep.checked,tags.checked))),
  el('h3',{textContent:'Копии'}),btn('Сохранить на устройство',backup),btn('Восстановить из бэкапа',()=>pick('.vlt',restore)),btn('Экспорт в незашифрованный HTML',exportHtml))}
async function change(o,a,b){check(a,b);await openMeta(o.value,await get('meta','key'));
 const nr=rnd(32),nk=await aes(nr),puts=[['meta',await makeMeta(a.value,nr)]];
 for(const s of['notes','files'])for(const r of await all(s))puts.push([s,{id:r.id,...await seal(nk,await unseal(key,r))}]);
 const prev=await get('meta','prev');puts.push(['meta',{id:'prev',...await seal(nk,prev?await unseal(key,prev):raw)}]);
 await write(puts);raw=nr;key=nk;alert('Пароль изменён');home()}
async function importFile(file,replace,hash){const buf=await file.arrayBuffer();let items;
 if(/\.csv$/i.test(file.name))return importCsv(dec.decode(buf));
 if(/\.json$/i.test(file.name))items=JSON.parse(dec.decode(buf)).notes;
 else{let s;try{s=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch{s=new TextDecoder('windows-1251').decode(buf)}
  items=s.replace(/\r/g,'').split(/\n\s*\n/).filter(v=>v.trim()).map(v=>{const[title,...r]=v.trim().split('\n');return{title,text:r.join('\n')}})}
 if(!confirm(`Импортировать заметок: ${items.length}? ${replace?'ВСЕ текущие будут удалены.':''}`))return;
 const puts=[],dels=[];
 if(replace)for(const n of notes.filter(n=>!n.del)){puts.push(['notes',await sealNote({...n,del:true,t:'',x:'',g:[],f:[],m:Date.now()})]);n.f.forEach(f=>dels.push(['files',f.id]))}
 for(const it of items){const files=[];for(const f of it.files||[]){const a=await addFile(f.name,f.type||'',un64(f.base64).buffer);puts.push(a.rec);files.push(a.info)}
  const d=Date.parse(it.date)||Date.now(),g=[].concat(it.tags||[]);if(hash)for(const h of String(it.text||'').matchAll(/(?<!\S)#([\p{L}\p{N}_]+)/gu))g.push(h[1]);
  puts.push(['notes',await sealNote({id:uid(),t:it.title||'',x:it.text||'',g:[...new Set(g)],c:d,m:d,f:files})])}
 await write(puts,dels);await load();home()}
async function exportHtml(){if(!confirm('Файл НЕ будет зашифрован: любой сможет прочитать все пароли. Продолжить?'))return;
 const root=el('body');for(const n of notes.filter(n=>!n.del)){const a=el('article',{},el('h2',{textContent:n.t}),el('small',{textContent:date(n.c)}),linked(n.x),el('p',{textContent:n.g.map(g=>'#'+g).join(' ')}));
  for(const f of n.f)a.append(el('p',{},el('a',{textContent:f.name,download:f.name,href:`data:application/octet-stream;base64,${b64(new Uint8Array(await unseal(key,await get('files',f.id))))}`})));root.append(a)}
 save(`reg-export-${stamp()}.html`,'<!doctype html><meta charset="utf-8"><style>pre{white-space:pre-wrap}</style>'+root.outerHTML,'text/html')}
/* импорт CSV из Google и Apple */
function parseCsv(s){const rows=[[]];let v='',q=false;s=s.replace(/^\uFEFF/,'');
 for(let i=0;i<s.length;i++){const c=s[i];
  if(q){if(c!=='"')v+=c;else if(s[i+1]==='"'){v+='"';i++}else q=false}
  else if(c==='"')q=true;else if(c===','){rows.at(-1).push(v);v=''}
  else if(c==='\n'){rows.at(-1).push(v);v='';rows.push([])}else if(c!=='\r')v+=c}
 rows.at(-1).push(v);return rows.filter(r=>r.some(x=>x))}
const site=u=>{try{return new URL(u.includes('://')?u:'https://'+u).hostname.toLowerCase().replace(/^www\./,'')}catch{return u.toLowerCase()}};
const line=(x,name)=>x.match(new RegExp('^'+name+': (.*)$','m'))?.[1];
async function importCsv(text){const[head,...rows]=parseCsv(text),h=(head||[]).map(x=>x.trim().toLowerCase());
 if(!h.includes('password'))throw Error('В файле нет столбца Password');
 const col=(r,...names)=>{for(const n of names){const i=h.indexOf(n);if(i>=0)return r[i]||''}return''};
 const groups=new Map(),changed=new Set();let added=0,dup=0;
 const put=n=>{const k=JSON.stringify([site(line(n.x,'Сайт')||n.t),(line(n.x,'Логин')||'').toLowerCase()]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(n)};
 notes.filter(n=>!n.del&&line(n.x,'Пароль')!==undefined).forEach(put);
 for(const r of rows){const url=col(r,'url'),user=col(r,'username'),pass=col(r,'password'),name=col(r,'name','title')||site(url),
   extra=[col(r,'note','notes'),col(r,'otpauth')&&'Код 2FA: '+col(r,'otpauth')].filter(Boolean),now=Date.now();
  const n={id:uid(),t:name,x:`Сайт: ${url}\nЛогин: ${user}\nПароль: ${pass}`,g:['пароль'],c:now,m:now,f:[]};
  const same=groups.get(JSON.stringify([site(url||name),user.toLowerCase()]))?.find(o=>line(o.x,'Пароль')===pass);
  if(same){dup++;for(const e of extra)if(!same.x.includes(e)){same.x+='\n'+e;same.m=now;changed.add(same)}continue}
  if(extra.length)n.x+='\n'+extra.join('\n');put(n);changed.add(n);added++}
 let conflicts=0;
 for(const g of groups.values())if(new Set(g.map(n=>line(n.x,'Пароль'))).size>1){conflicts++;for(const n of g)if(!n.g.includes('конфликт')){n.g=[...n.g,'конфликт'];n.m=Date.now();changed.add(n)}}
 if(!confirm(`Новых записей: ${added}. Дубликатов пропущено: ${dup}. Конфликтов паролей: ${conflicts}. Импортировать?`))return load();
 const puts=[];for(const n of changed)puts.push(['notes',await sealNote(n)]);
 await write(puts);await load();home()}
/* автоблокировка */
const LIMIT=600000;
function touch(){if(!key)return;if(last&&Date.now()-last>LIMIT){last=0;return run(lockScreen)}last=Date.now();clearTimeout(timer);timer=setTimeout(()=>{last=0;run(lockScreen)},LIMIT)}
['pointerdown','keydown','input','scroll'].forEach(e=>addEventListener(e,touch,true));
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&key&&Date.now()-last>LIMIT){last=0;run(lockScreen)}});
run(async()=>{db=await openDB();await lockScreen()});
if(!window.SINGLE)document.head.append(el('script',{src:'https://accounts.google.com/gsi/client',async:true}));
if(!window.SINGLE&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
