import { get, put } from '@vercel/blob';
import { timingSafeEqual } from 'node:crypto';

const SITE='https://gen-projects.vercel.app';
const PAGES='https://genocide12.github.io';
const ACCOUNT='Genocide12';
const OWNER='telegram/owner.json', SNAPSHOT='telegram/public-repos.json';
const commands=[{command:'start',description:'Главное меню / Main menu'},{command:'projects',description:'Все публичные проекты / All public projects'},{command:'suite',description:'GEN Engineering Suite'},{command:'updates',description:'Проверить обновления / Check updates'},{command:'status',description:'Статус подписки / Subscription status'},{command:'stop',description:'Отключить уведомления / Stop notifications'}];
const fixed={'genocide12.github.io':SITE,'-GEN-Engineering-Suite':'https://gen-engineering-suite.vercel.app/','norsu-site':'https://norsu-ii.vercel.app/','edelnera':'https://edelnera.vercel.app/'};
const published=[{name:'Genopoisk',site:PAGES+'/gp/'},{name:'Filmotiv',site:PAGES+'/fm/'}];
const equal=(a,b)=>{if(typeof a!=='string'||typeof b!=='string'||!a||!b)return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)};
const safeUrl=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}};
const githubUrl=n=>'https://github.com/'+ACCOUNT+'/'+encodeURIComponent(n);
const publicSite=r=>safeUrl(fixed[r.name.toLowerCase()]||r.homepage)||(r.has_pages?PAGES+'/'+encodeURIComponent(r.name)+'/':null);
const reply=(res,status,data)=>{res.setHeader('Cache-Control','private, no-store');return res.status(status).json(data)};
async function tg(method,data={}){
  const token=process.env.TELEGRAM_BOT_TOKEN;
  if(!token)throw Error('bot_not_configured');
  let r;
  try{r=await fetch('https://api.telegram.org/bot'+token+'/'+method,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(12000)})}catch{throw Error('telegram_network')};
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
    all.push(...v.filter(x=>x.private===false&&x.owner?.login?.toLowerCase()===ACCOUNT.toLowerCase()&&!x.archived));
    if(v.length<100)break;
    if(page===10)throw Error('github_pagination_limit');
  }
  return all.sort((a,b)=>a.name.localeCompare(b.name,'en'));
}
function privateProjects(){
  if(!process.env.OWNER_PROJECTS_JSON)return [];
  const rows=JSON.parse(process.env.OWNER_PROJECTS_JSON);
  if(!Array.isArray(rows))throw Error('private_inventory_format');
  return rows.filter(r=>typeof r.name==='string'&&/^[A-Za-z0-9_.-]+$/.test(r.name)&&/^\d+$/.test(String(r.id))).map(r=>({id:String(r.id),name:r.name,pushed:r.pushed??null,site:safeUrl(r.site),private:true}));
}
const rowsFor=(items,mine=[])=>items.map(r=>({name:r.name,site:publicSite(r),code:githubUrl(r.name)})).concat(mine.map(r=>({name:r.name+' 🔒',site:r.site,code:githubUrl(r.name)})),published.filter(p=>!mine.some(r=>r.name===p.name)));
const snapshot=items=>Object.fromEntries(items.filter(x=>x.name.toLowerCase()!=='genocide12.github.io').map(x=>[String(x.id),{name:x.name,pushed:x.pushed_at,site:publicSite(x)}]).concat(privateProjects().map(x=>[x.id,{name:x.name,pushed:x.pushed,site:x.site,private:true}])));
const nav=[[{text:'🌐 GEN Projects',url:SITE},{text:'GitHub Pages',url:PAGES}],[{text:'📂 Все проекты / All projects',callback_data:'p:0'}],[{text:'GEN Suite',url:SITE+'/catalog/suite/'},{text:'📊 Статистика / Stats',url:SITE+'/catalog/stats/'}],[{text:'🔔 Обновления / Updates',callback_data:'updates'}]];
const send=(chat,text,keyboard)=>tg('sendMessage',{chat_id:chat,text,link_preview_options:{is_disabled:true},...(keyboard?{reply_markup:{inline_keyboard:keyboard}}:{})});
async function page(chat,n=0,messageId=null){
  const owner=await read(OWNER);const isOwner=owner?.chat===chat;const rows=rowsFor(await repos(),isOwner?privateProjects():[]);const size=7,total=Math.max(1,Math.ceil(rows.length/size));n=Math.max(0,Math.min(n,total-1));
  const buttons=rows.slice(n*size,(n+1)*size).map(x=>{
    if(x.site&&x.code)return [{text:x.name.slice(0,42)+' ↗',url:x.site},{text:'GitHub',url:x.code}];
    return [{text:x.name.slice(0,55)+' ↗',url:x.site||x.code}];
  });
  const pager=[];if(n>0)pager.push({text:'←',callback_data:'p:'+(n-1)});pager.push({text:(n+1)+' / '+total,callback_data:'noop'});if(n+1<total)pager.push({text:'→',callback_data:'p:'+(n+1)});
  buttons.push(pager,[{text:'⌂ Меню / Menu',callback_data:'menu'}]);
  const text='GEN Projects\n'+(isOwner?'Все проекты / All projects: ':'Публичные проекты / Public projects: ')+rows.length+'\nСтраница / Page '+(n+1)+' / '+total;
  if(messageId)return tg('editMessageText',{chat_id:chat,message_id:messageId,text,reply_markup:{inline_keyboard:buttons}});
  return send(chat,text,buttons);
}
async function configure(){
  const me=await tg('getMe');
  if(!me?.username||!me.is_bot)throw Error('invalid_bot');
  if(!process.env.TELEGRAM_WEBHOOK_SECRET)throw Error('missing_webhook_secret');
  await tg('setWebhook',{url:SITE+'/api/telegram',secret_token:process.env.TELEGRAM_WEBHOOK_SECRET,allowed_updates:['message','callback_query']});
  await tg('setMyCommands',{commands});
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
async function digest(manualChat=null){
  const owner=await read(OWNER);
  if(!owner||!owner.enabled){if(manualChat)await send(manualChat,'Подписка не активна. / Subscription is inactive.',nav);return {active:false}}
  if(manualChat&&manualChat!==owner.chat){await send(manualChat,'Уведомления доступны владельцу. / Owner-only notifications.',nav);return {active:false}}
  const current=snapshot(await repos()),previous=await read(SNAPSHOT);
  if(!previous){await write(SNAPSHOT,current);if(manualChat)await send(owner.chat,'Список проектов сохранён. / Baseline saved.',nav);return {active:true,changes:0}}
  const added=[],changed=[];
  for(const [id,p] of Object.entries(current)){const old=previous[id];if(!old)added.push(p);else if(old.pushed!==p.pushed||old.name!==p.name||old.site!==p.site)changed.push(p)}
  const total=added.length+changed.length;
  if(total||manualChat){
    const lines=['GEN Projects — обновления / Updates',''];
    if(added.length)lines.push('🆕 Новые / New: '+added.length,...added.slice(0,12).map(p=>'• '+p.name+(p.private?' 🔒':'')+' — '+githubUrl(p.name)));
    if(changed.length)lines.push('🔄 Изменения / Updated: '+changed.length,...changed.slice(0,12).map(p=>'• '+p.name+(p.private?' 🔒':'')+' — '+githubUrl(p.name)));
    if(!total)lines.push('Новых изменений нет. / No new changes.');
    lines.push('','Каталог / Catalogue: '+SITE+'/catalog/');
    await send(owner.chat,lines.join('\n').slice(0,3900),nav);
  }
  await write(SNAPSHOT,current);
  return {active:true,changes:total};
}
async function handleUpdate(u){
  const cb=u.callback_query;
  if(cb){
    const chat=cb.message?.chat?.id;
    if(!chat||cb.message?.chat?.type!=='private')return;
    await tg('answerCallbackQuery',{callback_query_id:cb.id});
    if(cb.data==='noop')return;
    if(cb.data==='menu')return send(chat,'GEN Projects — главное меню / Main menu',nav);
    if(cb.data==='updates')return digest(chat);
    if(/^p:\d{1,4}$/.test(cb.data||''))return page(chat,Number(cb.data.slice(2)),cb.message.message_id);
    return;
  }
  const m=u.message;if(!m||m.chat?.type!=='private'||typeof m.text!=='string')return;
  const chat=m.chat.id;
  const [raw,arg]=m.text.trim().split(/\s+/,2),cmd=raw.split('@')[0].toLowerCase();
  if(cmd==='/start'&&arg)return subscribe(chat,arg);
  if(cmd==='/subscribe')return subscribe(chat,arg);
  if(cmd==='/projects')return page(chat);
  if(cmd==='/suite')return send(chat,'GEN Engineering Suite — 17 приложений / applications',[[{text:'GEN Suite',url:SITE+'/catalog/suite/'},{text:'GitHub',url:'https://github.com/Genocide12/-GEN-Engineering-Suite'}]]);
  if(cmd==='/updates')return digest(chat);
  if(cmd==='/stop'||cmd==='/status'){
    const owner=await read(OWNER);
    if(!owner||owner.chat!==chat)return send(chat,'Уведомления не привязаны к этому чату. / No subscription for this chat.',nav);
    if(cmd==='/stop'){await write(OWNER,{chat,enabled:false});return send(chat,'Уведомления отключены. / Notifications disabled.',nav)}
    return send(chat,owner.enabled?'Уведомления включены. / Notifications enabled.':'Уведомления отключены. / Notifications disabled.',nav);
  }
  return send(chat,'GEN Projects\nКаталог приложений, исходников и обновлений. / Application catalogue, source links and updates.',nav);
}
export default async function handler(req,res){
  try{
    if(req.method==='GET'){
      if(!equal(req.headers.authorization,'Bearer '+process.env.CRON_SECRET)||!process.env.CRON_SECRET)return reply(res,401,{error:'unauthorized'});
      const info=await tg('getWebhookInfo');
      if(!info.url)await configure();
      if(info.url&&info.url!==SITE+'/api/telegram')return reply(res,409,{error:'webhook_changed'});
      return reply(res,200,{ok:true,...await digest()});
    }
    if(req.method!=='POST')return reply(res,405,{error:'method'});
    const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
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
