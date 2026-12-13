(()=>{
"use strict";
let deferred=null;
const dialog=document.getElementById("install-dialog"),guide=document.getElementById("install-guide");
const ru=()=>document.documentElement.lang!=="en";
const standalone=()=>window.matchMedia("(display-mode: standalone)").matches||window.matchMedia("(display-mode: window-controls-overlay)").matches||navigator.standalone===true;
const prefix="gen-projects:installed:v1:";
const contextKey="gen-projects:pwa-window:v1";
const routeAliases={"wow-3-3-5-macros":"wow-3-3-5-macros-v2","genopoisk":"filmotiv","genopoisk-media":"filmotiv","filmotiv-media":"filmotiv","lenia":"lenia-pond","lenia-aquarium":"lenia-pond","dev-skills":"skills-collection"};
const appKey=path=>{const match=path.match(/^\/launch\/([a-z0-9-]+)(?:\/|$)/);return match?(routeAliases[match[1]]||match[1]):"portal"};
const current=appKey(location.pathname);
const read=(store,key)=>{try{return store().getItem(key)}catch{return null}};
const write=(store,key,value)=>{try{store().setItem(key,value)}catch{}};
const local=()=>window.localStorage,session=()=>window.sessionStorage;
const memory=new Set();
let context=read(session,contextKey);
function detectLaunch(){
  if(!standalone())return;
  if(!context){context=current;write(session,contextKey,current)}
  memory.add(context);write(local,prefix+context,"1");
}
function isInstalled(key){return memory.has(key)||read(local,prefix+key)==="1"||Object.keys(routeAliases).some(a=>routeAliases[a]===key&&read(local,prefix+a)==="1")}
function mark(key){memory.add(key);write(local,prefix+key,"1");refresh()}
function refresh(){
  detectLaunch();
  const installed=isInstalled(current);
  document.querySelectorAll("[data-install]").forEach(b=>{b.hidden=installed;b.disabled=installed;b.setAttribute("aria-hidden",String(installed));b.textContent=ru()?"Установить":"Install"});
  document.querySelectorAll("a.shortcut,a.quick-pin").forEach(a=>{
    const key=appKey(new URL(a.getAttribute("href"),location.origin).pathname);
    if(!isInstalled(key))return;
    if(a.classList.contains("quick-pin")){a.textContent="✓";a.title=ru()?"Ярлык установлен":"Shortcut installed";a.setAttribute("aria-label",a.title)}
    else {const r=a.querySelector(".ru"),e=a.querySelector(".en");if(r)r.textContent="Ярлык";if(e)e.textContent="Shortcut"}
  });
  const confirm=document.querySelector("[data-confirm-installed]");
  if(confirm){confirm.textContent=ru()?"Уже установлено — скрыть предложение":"Already installed — hide suggestion";confirm.hidden=installed}
}
function showGuide(){
  if(isInstalled(current))return;
  const ua=navigator.userAgent;let r,e;
  if(/iPad|iPhone|iPod/.test(ua)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1){r="Safari → Поделиться → На экран «Домой». Если есть переключатель «Открывать как веб-приложение», включите его.";e="Safari → Share → Add to Home Screen. Enable Open as Web App if offered."}
  else if(/Android/i.test(ua)){r="Chrome → меню ⋮ → Установить приложение или Добавить на главный экран.";e="Chrome → menu ⋮ → Install app or Add to Home screen."}
  else if(/Macintosh/.test(ua)&&/Safari/.test(ua)&&!/Chrome|Edg/.test(ua)){r="Safari на macOS → Файл → Добавить в Dock (если доступно).";e="Safari on macOS → File → Add to Dock (if available)."}
  else{r="Chrome или Edge → значок установки в адресной строке либо меню → Установить приложение. Если пункта нет, создайте ярлык сайта.";e="Chrome or Edge → install icon in the address bar or menu → Install app. If unavailable, create a website shortcut."}
  if(standalone()){r="Откройте эту страницу в обычном браузере для установки отдельного ярлыка. "+r;e="Open this page in a normal browser to install a separate shortcut. "+e}
  if(guide)guide.textContent=ru()?r:e;
  if(dialog&&typeof dialog.showModal==="function"){if(!dialog.open)dialog.showModal()}else alert(ru()?r:e);
}
if(dialog&&!dialog.querySelector("[data-confirm-installed]")){
  const b=document.createElement("button");b.type="button";b.className="install-confirm";b.setAttribute("data-confirm-installed","");
  b.addEventListener("click",()=>{mark(current);if(dialog.open)dialog.close()});
  (dialog.firstElementChild||dialog).appendChild(b);
}
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=isInstalled(current)?null:e;refresh()});
window.addEventListener("appinstalled",()=>{deferred=null;mark(current)});
window.addEventListener("pageshow",refresh);
window.addEventListener("storage",e=>{if(e.key===null||e.key.startsWith(prefix))refresh()});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh()});
document.querySelectorAll("[data-install]").forEach(b=>b.addEventListener("click",async()=>{
  if(isInstalled(current))return;
  if(deferred){const p=deferred;deferred=null;try{await p.prompt();const choice=await p.userChoice;if(choice?.outcome==="accepted")mark(current)}catch{showGuide()}refresh()}else showGuide()
}));
document.querySelectorAll("[data-close-install]").forEach(b=>b.addEventListener("click",()=>dialog&&dialog.close()));
document.querySelectorAll("[data-lang]").forEach(b=>b.addEventListener("click",()=>{const h=document.querySelector("h1"),v=h?.querySelector("."+document.documentElement.lang);if(v)document.title=v.textContent+" · GEN Projects";refresh()}));
if("serviceWorker"in navigator)navigator.serviceWorker.register("/gen-projects-sw.js",{scope:"/"}).catch(()=>{});
refresh()
})();