'use strict';
const lang=localStorage.lang==='en'?'en':'ru',EN={"Ошибка": "Error", "Неверный пароль": "Wrong password", "Пароль": "Password", "Повторите пароль": "Repeat password", " Показать пароль": " Show password", "Пароль не короче 8 символов": "Password must be at least 8 characters", "Пароли не совпадают": "Passwords do not match", "Сейф закрыт.": "The vault is locked.", "Новый сейф. Забытый пароль восстановить нельзя.": "New vault. A forgotten password cannot be recovered.", "Открыть": "Unlock", "Создать сейф": "Create vault", "Восстановить из бэкапа": "Restore from backup", "Удалить заметку?": "Delete this entry?", "Название": "Title", "Текст": "Text", "Теги через пробел": "Tags separated by spaces", "Сохранить": "Save", "Отмена": "Cancel", "Файл бэкапа повреждён": "The backup file is damaged", "Файл базы повреждён": "The database file is damaged", "Заменить ВСЮ базу содержимым бэкапа?": "Replace the WHOLE database with this backup?", "Восстановлено. Войдите с паролем бэкапа.": "Restored. Sign in with the backup password.", "Введите Client ID в настройках": "Enter the Client ID in settings", "Модуль Google не загрузился. Проверьте интернет и откройте приложение заново.": "Google did not load. Check the internet and reopen the app.", "Google не ответил за 2 минуты": "Google did not respond in 2 minutes", "Закрыть": "Close", "Синхронизация": "Sync", "Вход в Google…": "Signing in to Google…", "Поиск базы на диске…": "Looking for the database on Drive…", "Скачивание…": "Downloading…", "Объединение…": "Merging…", "Отправка…": "Uploading…", "Выйти из Google": "Sign out of Google", "Синхронизация не завершена.": "Sync was not completed.", "Пароль облачной базы": "Cloud database password", "База на диске зашифрована другим ключом. Введите её пароль: он станет паролем и на этом устройстве.": "The database on Drive uses a different key. Enter its password: it will also become the password on this device.", "Продолжить": "Continue", "отменено": "cancelled", "Облачная база повреждена": "The cloud database is damaged", "В базе не хватает вложения": "An attachment is missing", "Есть несинхронизированные изменения.": "There are unsynced changes.", "Синхронизировать и закрыть": "Sync and lock", "Закрыть без синхронизации": "Lock without syncing", "Текущий пароль": "Current password", "Новый пароль": "New password", "Повторите новый": "Repeat new password", "Назад": "Back", "Смена пароля": "Change password", "Сменить пароль": "Change password", "Пароль изменён": "Password changed", "Импорт .txt, .json или .csv (пароли)": "Import .txt, .json or .csv (passwords)", " Заменить всё (иначе добавить)": " Replace everything (otherwise add)", " Добавлять #слова в теги": " Turn #words into tags", "Выбрать файл": "Choose file", "Копии": "Copies", "Сохранить на устройство": "Save to device", "Экспорт в незашифрованный HTML": "Export to unencrypted HTML", "Файл НЕ будет зашифрован: любой сможет прочитать все пароли. Продолжить?": "The file will NOT be encrypted: anyone could read all your passwords. Continue?", "В файле нет столбца Password": "The file has no Password column", "Копировать": "Copy", "Копировать логин": "Copy login", "Копировать пароль": "Copy password", "Показать": "Show", "Скрыть": "Hide", "Изменить": "Edit", "Удалить": "Delete", "Без названия": "Untitled", "Ничего не найдено.": "Nothing found.", "Пока пусто. Нажмите «+».": "Nothing here yet. Tap “+”.", "Поиск / search": "Search", "Закрыть сейф": "Lock vault", "Настройки": "Settings", "Сайт": "Website", "Логин": "Login", "Заметка (необязательно)": "Note (optional)", "Изменить пароль": "Edit password", "Заполните сайт и пароль": "Enter a website and a password", "Теги и вложения": "Tags and attachments", "Обычная заметка или файл": "Plain note or file"};
const L=(ru,en)=>lang==='en'?en:ru,tr=s=>L(s,EN[s]||s);
document.documentElement.lang=lang;document.querySelector('body>small').textContent=L('версия','version')+' 2.0';
const $=id=>document.getElementById(id),enc=new TextEncoder(),dec=new TextDecoder(),C=crypto.subtle;
const rnd=n=>crypto.getRandomValues(new Uint8Array(n)),uid=()=>Array.from(rnd(16),b=>b.toString(16).padStart(2,'0')).join('');
let db,key=null,raw,notes=[],timer,last=0,query='';
function el(tag,props,...kids){const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(Boolean));return e}
const btn=(t,f,c)=>el('button',{type:'button',textContent:t,className:c||'',onclick:()=>run(f)});
const show=(...n)=>$('app').replaceChildren(...n.filter(Boolean));
async function run(f){try{await f()}catch(e){alert(e.message||tr('Ошибка'))}}
/* база */
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
function openDB(){const r=indexedDB.open('vault',1);r.onupgradeneeded=()=>['meta','notes','files'].forEach(s=>r.result.createObjectStore(s,{keyPath:'id'}));return req(r)}
const ready=async()=>{try{db.transaction('meta')}catch{db=await openDB()}};
const all=async s=>{await ready();return req(db.transaction(s).objectStore(s).getAll())},get=async(s,id)=>{await ready();return req(db.transaction(s).objectStore(s).get(id))};
async function write(puts,dels=[],clear=false){await ready();if(clear)delete localStorage.rev;if(clear||puts.some(x=>x[0]==='notes'))localStorage.dirty=Date.now();return new Promise((ok,no)=>{const t=db.transaction(['meta','notes','files'],'readwrite');t.oncomplete=ok;t.onabort=t.onerror=()=>no(t.error);
 if(clear)['meta','notes','files'].forEach(s=>t.objectStore(s).clear());
 puts.forEach(([s,v])=>t.objectStore(s).put(v));dels.forEach(([s,id])=>t.objectStore(s).delete(id))})}
/* шифрование */
const aes=b=>C.importKey('raw',b,'AES-GCM',false,['encrypt','decrypt']);
async function seal(k,bytes){const iv=rnd(12);return{iv,data:await C.encrypt({name:'AES-GCM',iv},k,bytes)}}
const unseal=(k,r)=>C.decrypt({name:'AES-GCM',iv:r.iv},k,r.data);
async function kek(pw,salt){const base=await C.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveKey']);
 return C.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function makeMeta(pw,bytes){const salt=rnd(16);return{id:'key',salt,...await seal(await kek(pw,salt),bytes)}}
const openMeta=async(pw,m)=>{try{return new Uint8Array(await unseal(await kek(pw,m.salt),m))}catch{throw Error(tr('Неверный пароль'))}};
const sealNote=async(n,k=key)=>({id:n.id,...await seal(k,enc.encode(JSON.stringify(n)))});
/* вход */
function field(ph){return el('input',{type:'password',placeholder:ph,autocomplete:'off'})}
const reveal=(...f)=>{const c=el('input',{type:'checkbox',onchange:()=>f.forEach(i=>i.type=c.checked?'text':'password')});return el('label',{},c,tr(' Показать пароль'))};
const check=(a,b)=>{if(a.value.length<8)throw Error(tr('Пароль не короче 8 символов'));if(a.value!==b.value)throw Error(tr('Пароли не совпадают'))};
async function lockScreen(){key=raw=null;notes=[];query='';clearTimeout(timer);
 const m=await get('meta','key'),p=field(tr('Пароль')),q=m?null:field(tr('Повторите пароль'));
 const go=async()=>{if(m){raw=await openMeta(p.value,m)}else{check(p,q);raw=rnd(32);await write([['meta',await makeMeta(p.value,raw)]])}
  key=await aes(raw);await load();touch();home()};
 show(el('form',{onsubmit:e=>{e.preventDefault();run(go)}},el('p',{textContent:m?tr('Сейф закрыт.'):tr('Новый сейф. Забытый пароль восстановить нельзя.')}),p,q,reveal(...[p,q].filter(Boolean)),el('br'),el('button',{textContent:m?tr('Открыть'):tr('Создать сейф'),className:'main'})),
  btn(tr('Восстановить из бэкапа'),()=>pick('.vlt',restore)));p.focus()}
async function load(){notes=[];for(const r of await all('notes'))notes.push(JSON.parse(dec.decode(await unseal(key,r))));notes.sort((a,b)=>b.m-a.m)}
/* список */
const date=t=>new Date(t).toLocaleString(L('ru-RU','en-GB'));
function linked(text){const p=el('pre');text.split(/((?:https?:\/\/|www\.)[^\s<>"]+)/i).forEach((s,i)=>p.append(i%2?el('a',{textContent:s,href:/^www/i.test(s)?'https://'+s:s,target:'_blank',rel:'noopener noreferrer'}):s));return p}
const tagsOf=g=>g.includes('пароль')?[...new Set([...g,'password'])]:g.includes('password')?[...g,'пароль']:g;
function matches(n){const tags=tagsOf(n.g).join(' ').toLowerCase(),text=[n.t,n.x,tags,...n.f.map(f=>f.name+' '+(f.text||''))].join(' ').toLowerCase();
 return query.toLowerCase().split(/\s+/).filter(Boolean).every(w=>w[0]==='#'?tagsOf(n.g).some(g=>g.toLowerCase().startsWith(w.slice(1))):text.includes(w))}
const opened=new Set();
function account(n){const pass=line(n.x,'Пароль'),files=n.f.map(f=>btn(L('Скачать ','Download ')+f.name,async()=>save(f.name,await unseal(key,await get('files',f.id)),f.type)));
 const copy=(t,v)=>btn(t,()=>navigator.clipboard.writeText(v)),box=el('div',{className:'acc'});
 const extra=n.x.split('\n').filter(s=>!/^(Сайт|Логин|Пароль): /.test(s)).join('\n');
 if(pass!==undefined){const login=line(n.x,'Логин')||'',url=line(n.x,'Сайт')||'',secret=el('pre',{textContent:'••••••••'}),more=el('div');
  const eye=btn(tr('Показать'),()=>{const hidden=eye.textContent===tr('Показать');secret.textContent=hidden?pass:'••••••••';more.replaceChildren(...(hidden&&extra?[linked(extra)]:[]));eye.textContent=hidden?tr('Скрыть'):tr('Показать')});
  box.append(el('b',{textContent:login||n.t}),secret,more,...(url?[linked(url)]:[]),copy(tr('Копировать логин'),login),copy(tr('Копировать пароль'),pass),eye,btn(tr('Изменить'),()=>passForm(n)))}
 else box.append(linked(n.x),copy(tr('Копировать'),n.x),btn(tr('Изменить'),()=>edit(n)));
 box.append(btn(tr('Удалить'),()=>remove(n)),...files,el('small',{textContent:tagsOf(n.g).map(g=>'#'+g).join(' ')+' · '+date(n.c)+(n.m!==n.c?L(', изменена ',', edited ')+date(n.m):'')}));return box}
function list(){const groups=new Map();
 for(const n of notes.filter(n=>!n.del&&matches(n))){const pw=line(n.x,'Пароль')!==undefined,title=pw?site(line(n.x,'Сайт')||n.t)||n.t||tr('Без названия'):n.t||tr('Без названия'),k=pw?'s:'+title:n.id;
  if(!groups.has(k))groups.set(k,{k,title,pw,all:[]});groups.get(k).all.push(n)}
 $('list').replaceChildren(...[...groups.values()].sort((a,b)=>a.title.localeCompare(b.title,'ru')).map(g=>{
  const d=el('details',{open:opened.has(g.k)},el('summary',{},el('span',{textContent:g.title}),el('em',{textContent:(g.all.some(n=>n.g.includes('конфликт'))?'⚠ ':'')+(g.pw?g.all.length:'')})));
  const fill=()=>{if(d.open&&d.children.length<2)d.append(...g.all.map(account))};
  d.ontoggle=()=>{d.open?opened.add(g.k):opened.delete(g.k);if(!d.open)[...d.children].slice(1).forEach(c=>c.remove());fill()};fill();return d}));
 if(!groups.size)$('list').textContent=query?tr('Ничего не найдено.'):tr('Пока пусто. Нажмите «+».')}
function home(){const s=el('input',{type:'search',className:'search',placeholder:tr('Поиск / search'),value:query,oninput:()=>{query=s.value;list()}});
 const lock=btn('',closeVault,'lock');lock.title=tr('Закрыть сейф');lock.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
 const plus=btn('+',()=>passForm(),'main'),gear=btn('⚙\uFE0E',settings);plus.title=tr('Новый пароль');gear.title=tr('Настройки');
 show(el('div',{className:'bar'},lock,window.SINGLE?null:btn(tr('Синхронизация')+(localStorage.dirty?' •':''),sync)),s,el('div',{id:'list'}),el('div',{className:'fab'},plus,gear));list()}
function passForm(n){const v=k=>n?line(n.x,k)||'':'',u=el('input',{placeholder:tr('Сайт'),value:v('Сайт')}),l=el('input',{placeholder:tr('Логин'),value:v('Логин'),autocomplete:'off'}),p=field(tr('Пароль'));p.value=v('Пароль');
 const extra=el('textarea',{placeholder:tr('Заметка (необязательно)'),rows:4,value:n?n.x.split('\n').filter(s=>!/^(Сайт|Логин|Пароль): /.test(s)).join('\n'):''});
 show(el('h3',{textContent:n?tr('Изменить пароль'):tr('Новый пароль')}),u,l,p,reveal(p),extra,btn(tr('Сохранить'),async()=>{if(!u.value.trim()||!p.value)throw Error(tr('Заполните сайт и пароль'));
  const now=Date.now(),x=[`Сайт: ${u.value.trim()}`,`Логин: ${l.value}`,`Пароль: ${p.value}`,extra.value].filter(Boolean).join('\n');
  await write([['notes',await sealNote({id:n?.id||uid(),t:n?.t||site(u.value.trim()),x,g:n?.g||['пароль'],c:n?.c||now,m:now,f:n?.f||[]})]]);await load();home()},'main'),btn(tr('Отмена'),home),
  btn(n?tr('Теги и вложения'):tr('Обычная заметка или файл'),()=>edit(n)))}
async function remove(n){if(!confirm(tr('Удалить заметку?')))return;const tomb={id:n.id,del:true,t:'',x:'',g:[],f:[],c:n.c,m:Date.now()};
 await write([['notes',await sealNote(tomb)]],n.f.map(f=>['files',f.id]));await load();list()}
/* редактор */
async function addFile(name,type,buf){const id=uid(),isText=(type.startsWith('text/')||/\.(txt|md|csv|json|log)$/i.test(name))&&buf.byteLength<200000;
 return{info:{id,name,type,size:buf.byteLength,text:isText?dec.decode(buf):''},rec:['files',{id,...await seal(key,buf)}]}}
function edit(n){const t=el('input',{placeholder:tr('Название'),value:n?.t||''}),x=el('textarea',{placeholder:tr('Текст'),rows:10,value:n?.x||''}),g=el('input',{placeholder:tr('Теги через пробел'),value:n?.g.join(' ')||''}),fi=el('input',{type:'file',multiple:true});
 let kept=[...(n?.f||[])];const names=el('div');
 const draw=()=>names.replaceChildren(...kept.map(f=>btn(L('Убрать ','Remove ')+f.name,()=>{kept=kept.filter(k=>k!==f);draw()})));draw();
 show(t,x,g,names,fi,el('br'),btn(tr('Сохранить'),async()=>{const added=[];for(const f of fi.files)added.push(await addFile(f.name,f.type,await f.arrayBuffer()));
  const now=Date.now(),note={id:n?.id||uid(),t:t.value,x:x.value,g:g.value.split(/[\s,#]+/).filter(Boolean),c:n?.c||now,m:now,f:[...kept,...added.map(a=>a.info)]};
  await write([...added.map(a=>a.rec),['notes',await sealNote(note)]],(n?.f||[]).filter(f=>!kept.includes(f)).map(f=>['files',f.id]));await load();home()},'main'),btn(tr('Отмена'),home))}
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
 for(const s of['notes','files'])out[s]=toc[s].map(r=>{if(pos+r.len>buf.byteLength)throw Error(tr('Файл базы повреждён'));return{id:r.id,iv:un64(r.iv),data:buf.slice(pos,pos+=r.len)}});return out}
async function backup(){save(`reg-${stamp()}.vlt`,await pack())}
async function restore(file){const d=unpack(await file.arrayBuffer());if(!confirm(tr('Заменить ВСЮ базу содержимым бэкапа?')))return;
 await write([['meta',d.meta],...d.notes.map(r=>['notes',r]),...d.files.map(r=>['files',r])],[],true);alert(tr('Восстановлено. Войдите с паролем бэкапа.'));await lockScreen()}
/* Google Drive */
let auth=null;const API='https://www.googleapis.com/drive/v3/',FILE='reg-sync.vlt';
function token(){if(auth&&auth.until>Date.now())return Promise.resolve(auth.token);
 const cid=(localStorage.cid||'').trim();if(!cid)throw Error(tr('Введите Client ID в настройках'));
 if(!window.google?.accounts)throw Error(tr('Модуль Google не загрузился. Проверьте интернет и откройте приложение заново.'));
 return new Promise((ok,no)=>{const t=setTimeout(()=>no(Error(tr('Google не ответил за 2 минуты'))),120000);
  google.accounts.oauth2.initTokenClient({client_id:cid,scope:'https://www.googleapis.com/auth/drive.file',
   callback:r=>{clearTimeout(t);if(r.error)return no(Error('Google: '+r.error));auth={token:r.access_token,until:Date.now()+(r.expires_in-60)*1000};ok(auth.token)},
   error_callback:e=>{clearTimeout(t);no(Error(L('Окно Google закрыто или заблокировано (','Google window was closed or blocked (')+e.type+')'))}}).requestAccessToken()})}
async function api(url,opt={}){const r=await fetch(url,{...opt,headers:{Authorization:'Bearer '+auth.token,...opt.headers},signal:AbortSignal.timeout(180000)});
 if(!r.ok){if(r.status===401)auth=null;throw Error(L('Google Drive: ошибка ','Google Drive: error ')+r.status)}return r}
async function sync(){const t=token();
 const log=el('div'),shut=el('button',{textContent:tr('Закрыть'),hidden:true,onclick:()=>{box.remove();if(key)home()}}),box=el('dialog',{oncancel:e=>e.preventDefault()},el('h3',{textContent:tr('Синхронизация')}),log,shut);
 const say=s=>log.append(el('p',{textContent:s}));document.body.append(box);box.showModal();
 try{say(tr('Вход в Google…'));await t;
  say(tr('Поиск базы на диске…'));const q=encodeURIComponent(`name='${FILE}' and trashed=false`);
  const[found,about]=await Promise.all([api(API+'files?orderBy=modifiedTime desc&fields=files(id,md5Checksum)&q='+q).then(r=>r.json()),api(API+'about?fields=user(emailAddress)').then(r=>r.json())]);
  let id=found.files[0]?.id;const md5=found.files[0]?.md5Checksum,same=!!md5&&localStorage.rev===id+':'+md5;
  if(!same||localStorage.dirty){let cloud=null;
   if(same)cloud={notes:[],files:[]};
   else if(id){say(tr('Скачивание…'));const buf=await(await api(API+`files/${id}?alt=media`)).arrayBuffer();if(buf.byteLength)cloud=unpack(buf)}
   say(tr('Объединение…'));const differs=await merge(cloud,box);await load();const mark=localStorage.dirty;let sum=md5;
   if(same||differs){say(tr('Отправка…'));if(!id)id=(await(await api(API+'files',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:FILE})})).json()).id;
    const blob=await pack(),start=await api(`https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=resumable&fields=md5Checksum`,{method:'PATCH'});
    sum=(await(await api(start.headers.get('Location'),{method:'PUT',body:blob})).json()).md5Checksum}
   await write([],[['meta','prev']]);localStorage.rev=id+':'+sum;if(localStorage.dirty===mark)delete localStorage.dirty}
  else say(L('Изменений нет.','No changes.'));
  say(L('Готово. Заметок: ','Done. Entries: ')+notes.filter(n=>!n.del).length+L('. Аккаунт: ','. Account: ')+about.user.emailAddress+L('. Время: ','. Time: ')+date(Date.now()));
  box.append(btn(tr('Выйти из Google'),()=>{google.accounts.oauth2.revoke(auth?.token);auth=null;box.remove();home()}));
 }catch(e){say(L('Ошибка: ','Error: ')+(e.name==='TimeoutError'?L('превышено время ожидания','timed out'):e.message||L('не удалось','failed')));say(tr('Синхронизация не завершена.'))}
 shut.hidden=false}
function askPassword(box){return new Promise((ok,no)=>{const p=field(tr('Пароль облачной базы')),f=el('div',{},el('p',{textContent:tr('База на диске зашифрована другим ключом. Введите её пароль: он станет паролем и на этом устройстве.')}),p,reveal(p),el('br'),
 el('button',{textContent:tr('Продолжить'),onclick:()=>{f.remove();ok(p.value)}}),el('button',{textContent:tr('Отмена'),onclick:()=>{f.remove();no(Error(tr('отменено')))}}));box.append(f);p.focus()})}
async function merge(cloud,box){if(!cloud)return true;const cm=new Map();
 let ck=key,tk=key,meta=null;const probe=cloud.notes[0]||cloud.files[0],fits=async k=>{try{if(probe)await unseal(k,probe);return true}catch{return false}};
 if(!await fits(key)){const prev=await get('meta','prev'),old=prev&&await aes(await unseal(key,prev));
  if(old&&await fits(old))ck=old;else{const r=await openMeta(await askPassword(box),cloud.meta);ck=tk=await aes(r);meta={r,m:cloud.meta};if(!await fits(ck))throw Error(tr('Облачная база повреждена'))}}
 const map=new Map(notes.map(n=>[n.id,n]));
 for(const r of cloud.notes){const n=JSON.parse(dec.decode(await unseal(ck,r)));cm.set(n.id,n.m);if(!map.has(n.id)||n.m>map.get(n.id).m)map.set(n.id,n)}
 const mine=new Map((await all('files')).map(r=>[r.id,r])),theirs=new Map(cloud.files.map(r=>[r.id,r]));
 const plain=async id=>{if(mine.has(id))return unseal(key,mine.get(id));if(theirs.has(id))return unseal(ck,theirs.get(id));throw Error(tr('В базе не хватает вложения'))};
 const groups=new Map();for(const n of map.values())if(!n.del){const s=JSON.stringify([n.t,n.x,[...n.g].sort(),n.f.map(f=>f.name+':'+f.size).sort()]);groups.set(s,[...(groups.get(s)||[]),n])}
 for(const g of groups.values())if(g.length>1){const seen=new Set();for(const n of g.sort((a,b)=>b.m-a.m)){const h=[];for(const f of n.f)h.push(f.name+b64(new Uint8Array(await C.digest('SHA-256',await plain(f.id)))));
   const s=h.sort().join();if(seen.has(s))map.set(n.id,{...n,del:true,t:'',x:'',g:[],f:[],m:Date.now()});else seen.add(s)}}
 const puts=[],used=new Set();
 for(const n of map.values()){puts.push(['notes',await sealNote(n,tk)]);for(const f of n.f){used.add(f.id);if(tk!==key||!mine.has(f.id))puts.push(['files',{id:f.id,...await seal(tk,await plain(f.id))}])}}
 const dels=[...mine.keys()].filter(i=>!used.has(i)).map(i=>['files',i]);
 if(meta){puts.push(['meta',meta.m]);dels.push(['meta','prev'])}
 const differs=ck!==tk||cm.size!==map.size||[...map.values()].some(n=>cm.get(n.id)!==n.m);
 await write(puts,dels);if(meta){key=tk;raw=meta.r}return differs}
function closeVault(){if(window.SINGLE||!localStorage.cid||!localStorage.dirty)return lockScreen();
 show(el('p',{textContent:tr('Есть несинхронизированные изменения.')}),btn(tr('Синхронизировать и закрыть'),async()=>{await sync();const d=document.querySelector('dialog');if(d&&!localStorage.dirty){d.remove();await lockScreen()}},'main'),btn(tr('Закрыть без синхронизации'),lockScreen),btn(tr('Отмена'),home))}
/* настройки */
function settings(){const o=field(tr('Текущий пароль')),a=field(tr('Новый пароль')),b=field(tr('Повторите новый')),rep=el('input',{type:'checkbox'}),tags=el('input',{type:'checkbox'});
 const cid=el('input',{placeholder:'Client ID',value:localStorage.cid||'',oninput:()=>{localStorage.cid=cid.value.trim();auth=null}});
 show(btn(tr('Назад'),home),window.SINGLE?null:el('div',{},el('h3',{textContent:'Google Drive'}),cid),el('h3',{textContent:tr('Смена пароля')}),o,a,b,reveal(o,a,b),el('br'),btn(tr('Сменить пароль'),()=>change(o,a,b)),
  el('h3',{textContent:tr('Импорт .txt, .json или .csv (пароли)')}),el('label',{},rep,tr(' Заменить всё (иначе добавить)')),el('br'),el('label',{},tags,tr(' Добавлять #слова в теги')),el('br'),
  btn(tr('Выбрать файл'),()=>pick('.txt,.json,.csv',f=>importFile(f,rep.checked,tags.checked))),
  el('h3',{textContent:tr('Копии')}),btn(tr('Сохранить на устройство'),backup),btn(lang==='en'?'Язык: русский':'Language: English',()=>{localStorage.lang=lang==='en'?'ru':'en';location.reload()}),btn(tr('Восстановить из бэкапа'),()=>pick('.vlt',restore)),btn(tr('Экспорт в незашифрованный HTML'),exportHtml))}
async function change(o,a,b){check(a,b);await openMeta(o.value,await get('meta','key'));
 const nr=rnd(32),nk=await aes(nr),puts=[['meta',await makeMeta(a.value,nr)]];
 for(const s of['notes','files'])for(const r of await all(s))puts.push([s,{id:r.id,...await seal(nk,await unseal(key,r))}]);
 const prev=await get('meta','prev');puts.push(['meta',{id:'prev',...await seal(nk,prev?await unseal(key,prev):raw)}]);
 await write(puts);raw=nr;key=nk;alert(tr('Пароль изменён'));home()}
async function importFile(file,replace,hash){const buf=await file.arrayBuffer();let items;
 if(/\.csv$/i.test(file.name))return importCsv(dec.decode(buf));
 if(/\.json$/i.test(file.name))items=JSON.parse(dec.decode(buf)).notes;
 else{let s;try{s=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch{s=new TextDecoder('windows-1251').decode(buf)}
  items=s.replace(/\r/g,'').split(/\n\s*\n/).filter(v=>v.trim()).map(v=>{const[title,...r]=v.trim().split('\n');return{title,text:r.join('\n')}})}
 if(!confirm(L('Импортировать заметок: ','Entries to import: ')+items.length+'? '+(replace?L('ВСЕ текущие будут удалены.','ALL current entries will be deleted.'):'')))return;
 const puts=[],dels=[];
 if(replace)for(const n of notes.filter(n=>!n.del)){puts.push(['notes',await sealNote({...n,del:true,t:'',x:'',g:[],f:[],m:Date.now()})]);n.f.forEach(f=>dels.push(['files',f.id]))}
 for(const it of items){const files=[];for(const f of it.files||[]){const a=await addFile(f.name,f.type||'',un64(f.base64).buffer);puts.push(a.rec);files.push(a.info)}
  const d=Date.parse(it.date)||Date.now(),g=[].concat(it.tags||[]);if(hash)for(const h of String(it.text||'').matchAll(/(?<!\S)#([\p{L}\p{N}_]+)/gu))g.push(h[1]);
  puts.push(['notes',await sealNote({id:uid(),t:it.title||'',x:it.text||'',g:[...new Set(g)],c:d,m:d,f:files})])}
 await write(puts,dels);await load();home()}
async function exportHtml(){if(!confirm(tr('Файл НЕ будет зашифрован: любой сможет прочитать все пароли. Продолжить?')))return;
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
 if(!h.includes('password'))throw Error(tr('В файле нет столбца Password'));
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
 if(!confirm(L('Новых записей: ','New entries: ')+added+L('. Дубликатов пропущено: ','. Duplicates skipped: ')+dup+L('. Конфликтов паролей: ','. Password conflicts: ')+conflicts+L('. Импортировать?','. Import?')))return load();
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
