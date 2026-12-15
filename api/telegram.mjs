import { get, put, list, del } from '@vercel/blob';
import { registry } from '../catalog/registry.mjs';
import { identity } from './_lib/github-oidc.mjs';
import { timingSafeEqual } from 'node:crypto';

const SITE='https://gen-projects.vercel.app';
const PAGES='https://genocide12.github.io';
const ACCOUNT='Genocide12';
// Retired aliases stay reachable but are not separate projects.
const retired=new Set([...Object.keys(registry.aliases),...registry.hiddenProjects].map(n=>n.toLowerCase()));
const OWNER='telegram/owner.json', SNAPSHOT='telegram/public-repos.json', CHAT_LINK='telegram/chat-link.json', PROFILE='telegram/profile-v6.json';
const commands=[{command:'progress',description:'Ход работы / Work progress'},{command:'test',description:'Проверить доставку / Test notifications'},{command:'resume',description:'Включить уведомления / Resume notifications'},{command:'app',description:'Открыть приложение / Open app'},{command:'menu',description:'Главное меню / Main menu'},{command:'chat',description:'Открыть ChatGPT / Open ChatGPT'},{command:'linkchat',description:'Привязать чат / Link your chat'},{command:'profile',description:'Обновить оформление / Refresh bot profile'},{command:'digest',description:'Ежедневная сводка / Daily digest'},{command:'start',description:'Главное меню / Main menu'},{command:'projects',description:'Все публичные проекты / All public projects'},{command:'suite',description:'GEN Tools'},{command:'updates',description:'Проверить обновления / Check updates'},{command:'status',description:'Статус подписки / Subscription status'},{command:'stop',description:'Отключить уведомления / Stop notifications'}];
const absolute=u=>u?.startsWith('/')?SITE+u:u;
const fixed=Object.fromEntries(registry.entries.flatMap(e=>e.repos.map(r=>[r.name.toLowerCase(),absolute(e.site)])));
fixed['genocide12.github.io']=SITE; fixed['-gen-engineering-suite']=registry.suite.url;
const equal=(a,b)=>{if(typeof a!=='string'||typeof b!=='string'||!a||!b)return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)};
const safeUrl=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}};
const githubUrl=n=>'https://github.com/'+ACCOUNT+'/'+encodeURIComponent(n);
const publicSite=r=>safeUrl(fixed[r.name.toLowerCase()]||r.homepage)||(r.has_pages?PAGES+'/'+encodeURIComponent(r.name)+'/':null);
const reply=(res,status,data)=>{res.setHeader('Cache-Control','private, no-store');return res.status(status).json(data)};
async function tg(method,data={}){
  const token=process.env.TELEGRAM_BOT_TOKEN;
  if(!token)throw Error('bot_not_configured');
  let r;
  try{r=await fetch('https://api.telegram.org/bot'+token+'/'+method,{method:'POST',...(data instanceof FormData?{body:data}:{headers:{'content-type':'application/json'},body:JSON.stringify(data)}),signal:AbortSignal.timeout(12000)})}catch{throw Error('telegram_network')};
  const v=await r.json().catch(()=>({}));
  if(!r.ok||!v.ok)throw Error('telegram_'+r.status);
  return v.result;
}
async function read(path){
  const r=await get(path,{access:'private',useCache:false});
  if(!r)return null;
  if(r.statusCode!==200||!r.stream)throw Error('storage_read');
  return new Response(r.stream).json();
}
async function write(path,v,overwrite=true){
  return put(path,JSON.stringify(v),{access:'private',addRandomSuffix:false,allowOverwrite:overwrite,contentType:'application/json',cacheControlMaxAge:60});
}
async function repos(){
  let all=[];
  for(let page=1;page<=10;page++){
    const r=await fetch('https://api.github.com/users/'+ACCOUNT+'/repos?type=owner&sort=full_name&per_page=100&page='+page,{headers:{accept:'application/vnd.github+json','user-agent':'GEN-Projects-Notifications'},signal:AbortSignal.timeout(10000)});
    if(!r.ok)throw Error('github_'+r.status);
    const v=await r.json();if(!Array.isArray(v))throw Error('github_format');
    all.push(...v.filter(x=>x.private===false&&x.owner?.login?.toLowerCase()===ACCOUNT.toLowerCase()&&!x.archived&&!retired.has(x.name.toLowerCase())));
    if(v.length<100)break;
    if(page===10)throw Error('github_pagination_limit');
  }
  return all.sort((a,b)=>a.name.localeCompare(b.name,'en'));
}
function privateProjects(){
  if(!process.env.OWNER_PROJECTS_JSON)return [];
  const rows=JSON.parse(process.env.OWNER_PROJECTS_JSON);
  if(!Array.isArray(rows))throw Error('private_inventory_format');
  return rows.filter(r=>typeof r.name==='string'&&!retired.has(r.name.toLowerCase())&&/^[A-Za-z0-9_.-]+$/.test(r.name)&&/^\d+$/.test(String(r.id))).map(r=>({id:String(r.id),name:r.name,pushed:r.pushed??null,site:safeUrl(r.site),private:true}));
}
const rowsFor=(items,mine=[])=>{
  const byName=new Map(items.map(r=>[r.name.toLowerCase(),r]));const used=new Set();const rows=[];
  for(const entry of registry.entries){const matches=entry.repos.map(r=>byName.get(r.name.toLowerCase())).filter(Boolean);if(entry.repos.length&&!matches.length)continue;if(!entry.repos.length&&mine.some(r=>r.name.toLowerCase()===entry.id))continue;matches.forEach(r=>used.add(r.name.toLowerCase()));const code=entry.code&&matches.some(r=>githubUrl(r.name)===entry.code)?entry.code:null;rows.push({name:entry.name,site:absolute(entry.site)||null,code:code||(!entry.site&&matches.length?githubUrl(matches[0].name):null)});}
  for(const r of items)if(!used.has(r.name.toLowerCase()))rows.push({name:r.name,site:publicSite(r),code:githubUrl(r.name)});
  for(const r of mine)rows.push({name:(r.name.toLowerCase()==='filmotiv'?'Filmotiv / Genopoisk':r.name)+' 🔒',site:r.name.toLowerCase()==='filmotiv'?SITE+'/launch/filmotiv/':r.site,code:githubUrl(r.name)});return rows;
};
const snapshot=items=>Object.fromEntries(items.filter(x=>x.name.toLowerCase()!=='genocide12.github.io').map(x=>[String(x.id),{name:x.name,pushed:x.pushed_at,site:publicSite(x)}]).concat(privateProjects().map(x=>[x.id,{name:x.name,pushed:x.pushed,site:x.site,private:true}])));
const appButton={text:'🚀 Приложение / App',web_app:{url:SITE+'/'}};
const nav=[[appButton,{text:'🏠 Меню / Menu',callback_data:'menu'}],[{text:'🌐 GEN Projects',url:SITE},{text:'🔗 GitHub Pages',url:PAGES}],[{text:'📂 Все проекты / All projects',callback_data:'p:0'}],[{text:'🧰 GEN Suite',url:'https://my-craft-suite-hub.vercel.app/'},{text:'📊 Статистика / Stats',url:SITE+'/catalog/stats/'}],[{text:'🔔 Обновления / Updates',callback_data:'updates'},{text:'📈 Состояние / Health',url:SITE+'/catalog/status/'}],[{text:'💬 ChatGPT',callback_data:'chat'},{text:'📋 Ход работы / Progress',callback_data:'progress'}]];
const images={menu:'menu',projects:'projects',suite:'suite',digest:'digest',status:'status',chat:'chat',event:'event',error:'status'};
const sendText=(chat,text,keyboard)=>tg('sendMessage',{chat_id:chat,text,link_preview_options:{is_disabled:true},...(keyboard?{reply_markup:{inline_keyboard:keyboard}}:{})});
async function artwork(name,ext='png'){
  for(const base of [SITE,PAGES,'https://raw.githubusercontent.com/Genocide12/genocide12.github.io/main']){
    try{const r=await fetch(base+'/bot/art/'+name+'.'+ext,{signal:AbortSignal.timeout(4500)});
      if(!r.ok||!r.headers.get('content-type')?.match(/^(image\/|application\/octet-stream)/i))continue;
      const bytes=await r.arrayBuffer();if(bytes.byteLength<100||bytes.byteLength>10000000)continue;
      return new Blob([bytes],{type:ext==='jpg'?'image/jpeg':'image/png'});
    }catch{}
  }
  throw Error('artwork_unavailable');
}
async function send(chat,text,keyboard,kind='menu'){
  const name=images[kind]||images.menu;
  const caption=text.length<=950?text:'GENRepos • '+(kind==='digest'?'Ежедневная сводка / Daily report':kind==='event'?'Обновление / Project update':'GEN Projects');
  try{
    const form=new FormData();form.append('chat_id',String(chat));form.append('photo',await artwork(name),name+'.png');form.append('caption',caption);
    if(keyboard&&text.length<=950)form.append('reply_markup',JSON.stringify({inline_keyboard:keyboard}));
    const photo=await tg('sendPhoto',form);
    if(text.length<=950)return photo;
  }catch(e){console.warn('GEN artwork:',String(e?.message||'').match(/^(?:telegram_\d+|telegram_network|artwork_unavailable)$/)?.[0]||'image_failed')}
  return sendText(chat,text,keyboard);
}
async function showAppKeyboard(chat,lang='ru'){
  const en=String(lang).toLowerCase().startsWith('en');
  return tg('sendMessage',{chat_id:chat,text:en?'Quick access: open the app inside Telegram or use Menu.':'Быстрый доступ: приложение откроется внутри Telegram, меню команд останется доступно.',reply_markup:{keyboard:[[{text:en?'App':'Приложение',web_app:{url:SITE+'/'}},{text:en?'Menu':'Меню'}]],resize_keyboard:true,is_persistent:true,one_time_keyboard:false,input_field_placeholder:en?'Choose an action or enter a command':'Выбери действие или введи команду'}});
}
async function page(chat,n=0,messageId=null){
  const owner=await read(OWNER);const isOwner=owner?.chat===chat;const rows=rowsFor(await repos(),isOwner?privateProjects():[]);const size=7,total=Math.max(1,Math.ceil(rows.length/size));n=Math.max(0,Math.min(n,total-1));
  const iconFor=name=>/film|kino|poisk/i.test(name)?'🎬':/cad|dxf|norsu|engineer/i.test(name)?'📐':/game|wow|eden|lenia/i.test(name)?'🎮':/voice|dirtygen|sound/i.test(name)?'🎵':/ai|neuro|skill/i.test(name)?'🧠':'📦';
  const buttons=rows.slice(n*size,(n+1)*size).map(x=>{
    if(x.site&&x.code)return [{text:iconFor(x.name)+' '+x.name.slice(0,40)+' ↗',url:x.site},{text:'🔗 GitHub',url:x.code}];
    return [{text:iconFor(x.name)+' '+x.name.slice(0,52)+' ↗',url:x.site||x.code}];
  });
  const pager=[];if(n>0)pager.push({text:'←',callback_data:'p:'+(n-1)});pager.push({text:(n+1)+' / '+total,callback_data:'noop'});if(n+1<total)pager.push({text:'→',callback_data:'p:'+(n+1)});
  buttons.push(pager,[appButton,{text:'⌂ Меню / Menu',callback_data:'menu'}]);
  const text='GEN Projects\n'+(isOwner?'Все проекты / All projects: ':'Публичные проекты / Public projects: ')+rows.length+'\nСтраница / Page '+(n+1)+' / '+total;
  if(messageId){try{return await tg('editMessageCaption',{chat_id:chat,message_id:messageId,caption:text,reply_markup:{inline_keyboard:buttons}})}catch{try{return await tg('editMessageText',{chat_id:chat,message_id:messageId,text,reply_markup:{inline_keyboard:buttons}})}catch{}}}
  return send(chat,text,buttons,'projects');
}
async function refreshProfile(force=false){
  if(!force){const done=await read(PROFILE).catch(()=>null);if(done?.ok)return done}
  const me=await tg('getMe');
  if(String(me?.username||'').toLowerCase()!=='gen_repos_bot')throw Error('unexpected_bot');
  const ru='GENRepos — единый центр цифровых проектов GEN. 🚀 Открывай приложения и GEN Suite прямо в Telegram. 📂 Каталог GitHub и Vercel, релизы и ссылки на сайты. 📊 Статусы сборок, ежедневные сводки и прогресс работы. 💬 Быстрый переход в ChatGPT. Личные уведомления доступны владельцу.';
  const en='GENRepos — the GEN digital project hub. 🚀 Launch apps and GEN Suite inside Telegram. 📂 Explore GitHub, Vercel, releases and live sites. 📊 Build status, daily reports and work progress. 💬 Quick access to ChatGPT. Private notifications are owner-only.';
  const sr='🚀 GENRepos — приложения, GEN Suite, GitHub, Vercel, релизы и ежедневный прогресс.',se='🚀 GENRepos — apps, GEN Suite, GitHub, Vercel, releases and daily progress.';
  const calls=[];
  for(const [lang,name,desc,short] of [['','GENRepos | Project Hub',ru,sr],['ru','GENRepos | Проекты',ru,sr],['en','GENRepos | Project Hub',en,se]]){
    const l=lang?{language_code:lang}:{};
    calls.push(['name'+lang,'setMyName',{name,...l}],['description'+lang,'setMyDescription',{description:desc,...l}],['short'+lang,'setMyShortDescription',{short_description:short,...l}],['commands'+lang,'setMyCommands',{commands:commands.map(x=>({command:x.command,description:lang?x.description.split(' / ')[lang==='en'?1:0]||x.description:x.description})),...l}]);
  }
  calls.push(['menu','setChatMenuButton',{menu_button:{type:'commands'}}]);
  const checks=Object.fromEntries(await Promise.all(calls.map(async ([key,method,data])=>[key,await tg(method,data).then(()=>true).catch(()=>false)])));
  try{const form=new FormData();form.append('photo',JSON.stringify({type:'static',photo:'attach://avatar'}));form.append('avatar',await artwork('avatar','jpg'),'genrepos.jpg');await tg('setMyProfilePhoto',form);const photos=await tg('getUserProfilePhotos',{user_id:me.id,limit:1});checks.avatar=photos?.total_count>0}catch{checks.avatar=false}
  for(const [lang,,desc,short] of [['','',ru,sr],['ru','',ru,sr],['en','',en,se]]){
    const l=lang?{language_code:lang}:{};
    try{const v=await tg('getMyDescription',l);checks['description'+lang]=v.description===desc}catch{checks['description'+lang]=false}
    try{const v=await tg('getMyShortDescription',l);checks['short'+lang]=v.short_description===short}catch{checks['short'+lang]=false}
  }
  const result={ok:Object.values(checks).every(Boolean),checks,updated:new Date().toISOString()};
  await write(PROFILE,result).catch(()=>{});return result;
}
function privateChatUrl(raw){
  const m=String(raw||'').match(/^https:\/\/(?:chatgpt\.com|chat\.openai\.com)\/c\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i);
  return m?'https://chatgpt.com/c/'+m[1]:null;
}
async function chatMenu(chat){
  const owner=await read(OWNER);if(owner?.chat!==chat)return send(chat,'Личная связь доступна только владельцу. / Owner-only chat link.',nav,'chat');
  const record=await read(CHAT_LINK),url=privateChatUrl(record?.url);
  const buttons=[[{text:url?'Открыть этот чат / Open linked chat':'Открыть ChatGPT / Open ChatGPT',url:url||'https://chatgpt.com/'}],[{text:'⌂ Меню / Menu',callback_data:'menu'}]];
  return send(chat,(url?'Ссылка на личный чат сохранена. Открывай её, чтобы продолжить диалог.':'Скопируй личный URL из браузера (chatgpt.com/c/...) и отправь /linkchat URL. Не создавай публичную ссылку Share.')+'\n\nTelegram не может записывать сообщения прямо в существующий чат ChatGPT. Кнопка открывает диалог, где можно отправить сообщение вручную. / Direct message injection is not supported.',buttons,'chat');
}
async function configure(){
  const me=await tg('getMe');
  if(!me?.username||!me.is_bot)throw Error('invalid_bot');
  if(!process.env.TELEGRAM_WEBHOOK_SECRET)throw Error('missing_webhook_secret');
  await tg('setWebhook',{url:SITE+'/api/telegram',secret_token:process.env.TELEGRAM_WEBHOOK_SECRET,allowed_updates:['message','callback_query']});
  await tg('setMyCommands',{commands});
  await refreshProfile().catch(()=>{});
  return me.username;
}
async function subscribe(chat,code){
  if(!equal(code,process.env.BOT_SETUP_CODE))return send(chat,'Неверный код активации. / Invalid activation code.');
  const existing=await read(OWNER);
  if(existing&&existing.chat!==chat)return send(chat,'Уведомления уже привязаны к владельцу. / Notifications already linked to the owner.');
  if(!existing){
    const baseline=snapshot(await repos());
    // The first successful registration wins, even if requests arrive concurrently.
    await write(OWNER,{chat,enabled:true},false);
    await write(SNAPSHOT,baseline);
  }else await write(OWNER,{chat,enabled:true});
  await send(chat,'Уведомления подключены. Новые репозитории и изменения будут проверяться ежедневно. / Notifications enabled; repositories and changes are checked daily.',nav);
}
const EVENTS='telegram/events/';
const LAST='telegram/last-delivery.json';
async function progressText(){
  const r=await fetch('https://raw.githubusercontent.com/Genocide12/genocide12.github.io/main/catalog/progress.json',{signal:AbortSignal.timeout(6000),cache:'no-store'});
  if(!r.ok)throw Error('progress_unavailable');
  const p=await r.json();
  if(p.mode!=='canonical-suite'||p.site!=='https://my-craft-suite-hub.vercel.app/'||!Array.isArray(p.tasks))throw Error('progress_schema');
  return 'GENRepos — состояние GEN Suite\n'+p.scope+'\n\n'+p.tasks.map(t=>(t.state==='done'?'Проверено: ':t.state==='blocked'?'Проблема: ':'Не проверено: ')+t.ru).join('\n\n')+'\n\nОбновлено: '+p.updated+'\nHTTP-доступность не означает проверку всех функций. Это отчёт проверок, не трансляция внутренних действий ChatGPT.\nGEN Suite: '+p.site+'\n'+SITE+'/catalog/status/';
}
async function progressMenu(chat){
  const owner=await read(OWNER);if(owner?.chat!==chat)return send(chat,'Доступ только владельцу.',nav,'status');
  return send(chat,await progressText(),nav,'status');
}
async function deliverEvent(owner,event){
  const name=event.repo.split('/')[1];
  try {
    const msg=event.progress?await progressText():'GENRepos — обновление проекта\n\n'+name+'\n'+(event.message||'Новый коммит')+'\n\nКоммит: https://github.com/'+event.repo+'/commit/'+event.sha+'\nПроверка: https://github.com/'+event.repo+'/actions/runs/'+event.run;
    const result=await send(owner.chat,msg,nav,event.progress?'status':'event');
    const delivered=Number.isInteger(result?.message_id);
    const reason=delivered?'telegram_accepted':'telegram_no_message_id';
    await write(LAST,{at:new Date().toISOString(),delivered,reason}).catch(()=>{});
    return {delivered,reason};
  }catch(e){const reason=/^telegram_(?:\d+|network)$/.test(e?.message||'')?e.message:'delivery_error';await write(LAST,{at:new Date().toISOString(),delivered:false,reason}).catch(()=>{});return {delivered:false,reason}}
}
async function acceptEvent(req,body){
  const who=await identity(req.headers.authorization);if(!who)return {status:403,error:'event_unauthorized'};
  const profile=who.repo==='Genocide12/genocide12.github.io'&&body.profile===true?await refreshProfile().catch(()=>({ok:false,checks:{}})):null;
  const receipt=profile?{profile}:{}; 
  const raw=typeof body.message==='string'?body.message:'';
  const event={repo:who.repo,sha:who.sha,run:who.run,message:raw.replace(/[\x00-\x1f\x7f]/g,' ').slice(0,240),received:new Date().toISOString()};
  const path=EVENTS+who.repo.split('/')[1].toLowerCase()+'-'+who.run+'.json';
  event.progress=who.repo==='Genocide12/genocide12.github.io'&&body.progress===true;
  let existing=null;
  try{await write(path,event,false)}catch(e){existing=await read(path);if(!existing)throw e}
  if(existing?.delivered===true)return {status:200,ok:true,queued:true,delivered:true,reason:'already_delivered',...receipt};
  const owner=await read(OWNER);
  if(!owner?.enabled)return {status:200,ok:true,queued:true,delivered:false,reason:owner?'subscription_disabled':'owner_not_linked',...receipt};
  const result=await deliverEvent(owner,existing||event);
  if(result.delivered)await write(path,{...(existing||event),delivered:true});
  console.info('GEN delivery:',result.reason);
  return {status:200,ok:true,queued:true,...result,...receipt};
}
async function pendingEvents(){
  const result=await list({prefix:EVENTS,limit:100});
  const entries=[];
  for(let i=0;i<result.blobs.length;i+=10){const group=result.blobs.slice(i,i+10);const items=await Promise.all(group.map(async b=>({path:b.pathname,event:await read(b.pathname)})));entries.push(...items.filter(x=>x.event))}
  return entries;
}
async function digest(manualChat=null){
  const owner=await read(OWNER);
  if(!owner||!owner.enabled){if(manualChat)await send(manualChat,'Подписка не активна. / Subscription is inactive.',nav);return {active:false}}
  if(manualChat&&manualChat!==owner.chat){await send(manualChat,'Уведомления доступны владельцу. / Owner-only notifications.',nav);return {active:false}}
  const current=snapshot(await repos()),previous=await read(SNAPSHOT),events=await pendingEvents();
  if(!previous){await write(SNAPSHOT,current);await send(owner.chat,'GENRepos — первоначальный список сохранён. Отслеживается '+Object.keys(current).length+' проектов.',nav,'digest');return {active:true,changes:0}}
  const added=[],changed=[];
  for(const [id,p] of Object.entries(current)){const old=previous[id];if(!old)added.push(p);else if(old.pushed!==p.pushed||old.name!==p.name||old.site!==p.site)changed.push(p)}
  const total=added.length+changed.length;
  const date=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',dateStyle:'long'}).format(new Date());
  const lines=['GENRepos — '+date,'','Новые репозитории: '+added.length+' · Изменения: '+changed.length,'Всего отслеживается: '+Object.keys(current).length,''];
  const sections=[['Новые проекты',added],['Обновлённые проекты',changed]];
  for(const [title,items] of sections){
    if(!items.length)continue;
    lines.push(title);
    for(const p of items){
      lines.push('• '+p.name+(p.private?' 🔒':'')+'\nРепозиторий: '+githubUrl(p.name)+(p.site?'\nСайт: '+p.site:''));
    }
    lines.push('');
  }
  if(!total)lines.push('Изменений по снимку репозиториев за период нет.');
  if(events.length){lines.push('','Технические события GitHub: '+events.length);for(const {event:e} of events){const name=e.repo.split('/')[1];lines.push('• '+name+' — '+(e.message||'Обновление')+'\nКоммит: https://github.com/'+e.repo+'/commit/'+e.sha+'\nПроверка: https://github.com/'+e.repo+'/actions/runs/'+e.run+(fixed[name.toLowerCase()]?'\nСайт: '+fixed[name.toLowerCase()]:'') );}}
  try{lines.push('',await progressText())}catch{}
  lines.push('','Статус приложений: '+SITE+'/catalog/status/','Каталог: '+SITE+'/catalog/','История чатов ChatGPT не подключена к этому серверу.');
  // Split on entry boundaries, not in the middle of URLs.
  const chunks=[];let chunk='';
  for(const line of lines){if(chunk.length+line.length+1>3700){chunks.push(chunk);chunk=''}chunk+=(chunk?'\n':'')+line}
  if(chunk)chunks.push(chunk);
  for(let i=0;i<chunks.length;i++)await (i===0?send(owner.chat,chunks[i],nav,'digest'):sendText(owner.chat,chunks[i],i===chunks.length-1?nav:undefined));
  await write(SNAPSHOT,current);
  if(events.length)await del(events.map(e=>e.path));
  return {active:true,changes:total,events:events.length};
}
const menuText='GENRepos — центр проектов / Project Hub\n\n🚀 Приложения / Apps — запуск веб-программ\n🧰 GEN Suite — единое рабочее пространство\n📂 Каталог / Projects — сайты и GitHub\n📊 Статистика / Stats — проекты и сборки\n🔔 Сводка / Digest — изменения и релизы\n📋 Прогресс / Progress — результаты проверок\n💬 ChatGPT — перейти в диалог';
async function handleUpdate(u){
  const cb=u.callback_query;
  if(cb){
    const chat=cb.message?.chat?.id;
    if(!chat||cb.message?.chat?.type!=='private')return;
    await tg('answerCallbackQuery',{callback_query_id:cb.id});
    if(cb.data==='noop')return;
    if(cb.data==='menu')return send(chat,menuText,nav,'menu');
    if(cb.data==='updates')return digest(chat);
    if(cb.data==='chat')return chatMenu(chat);
    if(cb.data==='progress')return progressMenu(chat);
    if(/^p:\d{1,4}$/.test(cb.data||''))return page(chat,Number(cb.data.slice(2)),cb.message.message_id);
    return;
  }
  const m=u.message;if(!m||m.chat?.type!=='private'||typeof m.text!=='string')return;
  const chat=m.chat.id;
  const [raw,arg]=m.text.trim().split(/\s+/,2),cmd=raw.split('@')[0].toLowerCase();
  if(cmd==='/app')return showAppKeyboard(chat,m.from?.language_code);
  if(cmd==='/menu'||['меню','menu'].includes(m.text.trim().toLowerCase()))return send(chat,menuText,nav,'menu');
  if(cmd==='/start'&&arg){const result=await subscribe(chat,arg);await showAppKeyboard(chat,m.from?.language_code).catch(()=>{});return result}
  if(cmd==='/subscribe')return subscribe(chat,arg);
  if(cmd==='/progress')return progressMenu(chat);
  if(cmd==='/test'||cmd==='/resume'){
    const owner=await read(OWNER);if(owner?.chat!==chat)return send(chat,'Подписка не привязана к этому чату. Активируйте её личным кодом.',nav,'status');
    if(cmd==='/resume')await write(OWNER,{chat,enabled:true});
    const result=await send(chat,'GENRepos — тест доставки. Если видишь это сообщение, Telegram принял отправку. '+(cmd==='/resume'?'Уведомления включены.':''),nav,'status');
    await write(LAST,{at:new Date().toISOString(),delivered:Number.isInteger(result?.message_id),reason:'manual_test'});
    return;
  }
  if(cmd==='/chat')return chatMenu(chat);
  if(cmd==='/linkchat'||cmd==='/unlinkchat'||cmd==='/profile'){
    const owner=await read(OWNER);if(owner?.chat!==chat)return send(chat,'Доступ только владельцу. / Owner only.',nav,'status');
    if(cmd==='/profile'){const result=await refreshProfile(true);const ok=Object.entries(result.checks).filter(x=>x[1]).length;return send(chat,'GENRepos — оформление\nНастройки Telegram: '+ok+'/'+Object.keys(result.checks).length+'\nАватар: '+(result.checks.avatar?'обновлён':'не подтверждён')+'\n'+(result.ok?'Профиль обновлён.':'Не все настройки приняты Telegram.'),nav,'status')}
    if(cmd==='/unlinkchat'){await write(CHAT_LINK,{url:null});return send(chat,'Привязка удалена. / Link removed.',nav,'chat')}
    const url=privateChatUrl(arg);if(!url)return send(chat,'Используй /linkchat https://chatgpt.com/c/… (личная ссылка, не Share).',nav,'chat');
    await write(CHAT_LINK,{url});return chatMenu(chat);
  }
  if(cmd==='/projects')return page(chat);
  if(cmd==='/suite')return send(chat,'🧰 GEN Suite — единое рабочее пространство / Integrated workspace\nЕдиная рабочая среда: инженерия, графика, документы и медиа. / Integrated workspace for engineering, graphics, documents and media.',[[{text:'🧰 GEN Suite',url:'https://my-craft-suite-hub.vercel.app/'},{text:'GitHub',url:'https://github.com/Genocide12/-GEN-Engineering-Suite'}]],'suite');
  if(cmd==='/updates'||cmd==='/digest')return digest(chat);
  if(cmd==='/stop'||cmd==='/status'){
    const owner=await read(OWNER);
    if(!owner||owner.chat!==chat)return send(chat,'Уведомления не привязаны к этому чату. / No subscription for this chat.',nav);
    if(cmd==='/stop'){await write(OWNER,{chat,enabled:false});return send(chat,'Уведомления отключены. / Notifications disabled.',nav)}
    const last=await read(LAST).catch(()=>null);
    return send(chat,(owner.enabled?'Уведомления включены.':'Уведомления отключены. /resume — включить.')+'\nПоследняя отправка: '+(last?(last.delivered?'принята Telegram':'не подтверждена')+' · '+last.at+' · '+last.reason:'нет записей')+'\n/progress — ход работы\n/test — проверка доставки',nav,'status');
  }
  if(cmd==='/start'){const owner=await read(OWNER);if(owner?.chat===chat)await refreshProfile().catch(()=>{});await showAppKeyboard(chat,m.from?.language_code).catch(()=>{})}
  return send(chat,menuText,nav,'menu');
}
export default async function handler(req,res){
  try{
    if(req.method==='GET'){
      if(!equal(req.headers.authorization,'Bearer '+process.env.CRON_SECRET)||!process.env.CRON_SECRET)return reply(res,401,{error:'unauthorized'});
      const info=await tg('getWebhookInfo');
      if(!info.url)await configure();
      if(info.url&&info.url!==SITE+'/api/telegram')return reply(res,409,{error:'webhook_changed'});
      await refreshProfile().catch(()=>{});
      return reply(res,200,{ok:true,...await digest()});
    }
    if(req.method!=='POST')return reply(res,405,{error:'method'});
    const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
    if(body?.action==='event'){const result=await acceptEvent(req,body);return reply(res,result.status,result)}
    if(body?.action==='setup'){
      if(!equal(body.code,process.env.BOT_SETUP_CODE))return reply(res,403,{error:'invalid_code'});
      const username=await configure();
      return reply(res,200,{ok:true,username});
    }
    if(!equal(req.headers['x-telegram-bot-api-secret-token'],process.env.TELEGRAM_WEBHOOK_SECRET))return reply(res,403,{error:'forbidden'});
    if(!body||typeof body!=='object')return reply(res,400,{error:'invalid_update'});
    await handleUpdate(body);
    return reply(res,200,{ok:true});
  }catch(e){
    // Never log tokens, incoming messages, chat IDs, or full upstream URLs.
    const msg=String(e?.message||'').match(/^(?:telegram_\d+|telegram_network|github_\d+|github_format|github_pagination_limit|storage_read|bot_not_configured|invalid_bot|missing_webhook_secret)$/)?.[0]||'internal_error';
    console.error('GEN bot:',msg);
    return reply(res,500,{error:msg});
  }
}
