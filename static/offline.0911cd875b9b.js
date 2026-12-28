'use strict'
window.FieldApp=(()=>{
 const $=id=>document.getElementById(id)
 const panel=$('info7'),sw=navigator.serviceWorker
 const base=new URL('./',location.href)
 const apple=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 const wechat=/MicroMessenger/i.test(navigator.userAgent)
 const standalone=()=>matchMedia('(display-mode: standalone)').matches||!!navigator.standalone
 const desktop=()=>matchMedia('(min-width: 880px)').matches
 const github='https://github.com/enoughnow/fde-map'
 const I={
  sync:'<path d="M7 18H6a5 5 0 0 1-.25-10A6.5 6.5 0 0 1 18 8.2a5 5 0 0 1-.1 9.8H17"/><path d="M12 10v11m-4-4 4 4 4-4"/>',
  ready:'<path d="M6 19a5.5 5.5 0 0 1-.5-11 6.7 6.7 0 0 1 12.8.4A5.3 5.3 0 0 1 18 19Z"/><path d="m9 13.2 2.2 2.2 4.1-4.4"/>',
  link:'<path d="M10 13a5 5 0 0 0 7.2.1l3-3a5 5 0 0 0-7.1-7.2l-1.7 1.8"/><path d="M14 11a5 5 0 0 0-7.2-.1l-3 3a5 5 0 0 0 7.1 7.2l1.7-1.8"/>',
  github:'<circle cx="6" cy="5" r="2.5"/><circle cx="18" cy="5" r="2.5"/><circle cx="12" cy="19" r="2.5"/><path d="M6 7.5V9q0 2 2 2h8q2 0 2-2V7.5M12 11v5.5"/>'
 }
 const icon=id=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+I[id]+'</svg>'
 let en=false,installation,reg,clickedUpdate=false,booted=false,activeCache='',leaving=false
 let phase=!sw?'unsupported':'loading',done=0,total=0,verifying=false
 const t=(zh,eng)=>en?eng:zh
 const network=()=>navigator.onLine!==false
 const state=()=>reg?.waiting?'update':phase
 const percent=()=>total?Math.min(99,Math.floor(done*100/total)):0
 const title=()=>({
  update:t('新版已就绪','Update ready'),
  ready:network()?t('可离线阅读','Offline ready'):t('离线阅读中','Reading offline'),
  loading:t('正在保存','Saving')+(total?' '+percent()+'%':'…'),
  unsupported:t('在线阅读','Online only'),
  error:t('缓存未完成','Not saved')
 })[state()]
 function decorate(root,p){
  en=!!p.data.eng
  const cap=root.querySelector('.capin'),target=cap?.querySelector('[data-a="lang"]')
  if(!target)return
  const button=(css,svg,action,name)=>{
   const el=document.createElement('button')
   el.className='capbtn '+css
   el.type='button';el.title=name;el.setAttribute('aria-label',name)
   el.innerHTML=icon(svg)+'<span></span>'
   el.onclick=action
   cap.insertBefore(el,target)
   return el
  }
  const view=p.p.m
  if(!['history','settings','search'].includes(view)){
   const a=button('link7','link',share,t('分享当前页面','Share this page'))
   a.querySelector('span').textContent=t('分享','Share')
  }
  button('web7',state()==='ready'?'ready':'sync',open,t('离线阅读与安装','Offline access and installation'))
  const foot=root.querySelector('.railbase')
  if(foot){
   const a=document.createElement('a')
   a.href=github;a.target='_blank';a.rel='noopener noreferrer';a.className='gh7'
   a.innerHTML=icon('github')+'<span>GitHub</span> ↗';foot.append(a)
  }
  const setup=root.querySelector('.offline7')
  if(setup){
   const b=document.createElement('button')
   b.type='button';b.className='info-action';b.onclick=open
   b.textContent=t('管理离线内容与安装','Offline library and installation')
   setup.appendChild(b)
  }
 }
 function paint(){
  const mode=state()
  document.documentElement.dataset.cache=mode
  const label=title()
  const el=document.querySelector('.web7')
  if(el){
   el.title=label+' · '+t('安装与离线阅读','Install and read offline')
   el.setAttribute('aria-label',el.title)
   el.querySelector('span').textContent=label
   const picture=mode==='ready'?'ready':'sync'
   if(el.dataset.icon!==picture){el.querySelector('svg').outerHTML=icon(picture);el.dataset.icon=picture}
  }
  if(!panel.open)return
  const set=(k,zh,eng)=>$(k).textContent=t(zh,eng)
  set('info-title','离线阅读与安装','Read offline and install')
  set('info-scope','74 条路线、全部实训和 180 篇双语文献可保存在这台设备上。原站链接和外部视频需要网络。','Save 74 paths, every workshop and 180 bilingual readings on this device. Publisher links and external videos need a connection.')
  $('info-status').textContent=label
  $('info-percent').textContent=mode==='ready'?'✓':mode==='loading'&&total?(done/1e6).toFixed(1)+' / '+(total/1e6).toFixed(1)+' MB':''
  const bar=$('info-progress')
  if(mode==='loading'&&!total)bar.removeAttribute('value')
  else bar.value=['ready','update'].includes(mode)?100:percent()
  bar.hidden=mode==='unsupported'
  const text={
   loading:t('首次加载时请保持联网。保存完成后，可从同一浏览器再次打开本站。','Keep this tab connected until saving completes. Return in the same browser.'),
   ready:t('内容已保存在当前浏览器。如清理网站数据或设备空间不足，请联网重新打开。','Saved in this browser. Reconnect if site data is cleared or storage is reclaimed.'),
   update:t('新版本已下载。先保存笔记，再重新加载页面。','Save any edits before applying this update.'),
   unsupported:t('此浏览器暂时无法离线保存，请用系统浏览器打开 HTTPS 网址。','Offline storage is unavailable. Open this HTTPS address in your system browser.'),
   error:t('课程可继续在线阅读。请检查网络和设备空间，然后重试。','You can still read online. Check your connection and available space, then retry.')
  }
  $('info-detail').textContent=text[mode]
  $('check7').textContent=mode==='update'?t('刷新到新版','Apply update'):mode==='error'?t('重新保存','Retry saving'):verifying?t('校验中…','Checking…'):t('校验离线内容','Verify offline copy')
  $('check7').hidden=!['ready','update','error'].includes(mode)
  $('check7').disabled=verifying&&mode==='ready'
  const launched=standalone()
  $('install7').hidden=!installation||launched
  set('install7','安装 FDE 学习地图','Install FDE Learning Map')
  $('info-help').textContent=launched?t('已从主屏幕打开','Standalone mode'):desktop()?t('安装到电脑','Install on your computer'):t('添加到主屏幕','Add to your Home Screen')
  $('info-steps').textContent=launched?t('可在系统应用列表中再次打开。','Open it again from the device app list.'):wechat?t('点右上角「…」，选择在浏览器中打开，再添加到主屏幕。','Use the top right menu to open this page in your system browser.'):apple?t('在 Safari 中打开，轻点分享，选择「添加到主屏幕」，再点「添加」。首次从图标启动时请保持联网。','Open in Safari. Tap Share, Add to Home Screen, then Add. Stay connected on first launch.'):desktop()?t('在 Chrome 或 Edge 的地址栏或浏览器菜单里选择「安装」。也可以直接收藏本页。','Choose Install in Chrome or Edge from the address bar or menu, or bookmark this page.'):t('在浏览器菜单中选择「安装应用」或「添加到主屏幕」。','Use Install app or Add to Home Screen in the browser menu.')
  set('start7','选起点','Start here')
  set('credits7','来源与许可','Credits')
  set('privacy7','隐私说明','Privacy')
 }
 function open(){
  if(!panel.open){
   if(panel.showModal)panel.showModal()
   else panel.setAttribute('open','')
  }
  paint()
 }
 function dismiss(){
  if(panel.open){if(panel.close)panel.close();else panel.removeAttribute('open')}
 }
 async function share(){
  const url=base.href+location.hash
  try{
   if(!desktop()&&navigator.share)await navigator.share({title:document.title,url})
   else{await navigator.clipboard.writeText(url);wx.showToast({title:t('已复制当前页面链接','Page link copied')})}
  }catch(e){if(e.name!=='AbortError')window.prompt(t('复制此链接分享','Copy this link'),url)}
 }
 function observe(worker){
  if(!worker)return
  worker.addEventListener('statechange',()=>{
   if(worker.state==='redundant'&&!reg?.active)phase='error'
   if(worker.state==='activated')worker.postMessage('status')
   paint()
  })
 }
 async function register(){
  if(!sw||!isSecureContext){phase='unsupported';paint();return}
  try{
   reg=await sw.register('./sw.js',{scope:'./',updateViaCache:'none'})
   reg.onupdatefound=()=>observe(reg.installing)
   observe(reg.installing)
   if(reg.active)reg.active.postMessage('status')
   paint()
  }catch(_){phase='error';paint()}
 }
 if(sw){
  sw.addEventListener('message',event=>{
   if(event.data?.type!=='fde7'||event.source?.scriptURL!==new URL('sw.js',base).href)return
   const m=event.data
   if(!['ready','loading','error'].includes(m.phase))return
   if(m.phase==='ready'&&/^[a-f0-9]{16}$/.test(m.revision))activeCache='fde-reader-v7:'+base.pathname+':'+m.revision
   if(m.phase!=='loading')verifying=false
   phase=m.phase;done=m.done||0;total=m.required||0;paint()
  })
  sw.addEventListener('controllerchange',()=>{
   if(clickedUpdate)location.reload()
   else sw.controller?.postMessage('status')
  })
 }
 $('check7').onclick=async()=>{
  if(reg?.waiting){clickedUpdate=true;reg.waiting.postMessage('activate');return}
  if(reg?.active){
   verifying=true;paint();reg.active.postMessage('verify')
   reg.update().catch(()=>{})
  }else{phase='loading';paint();await register()}
 }
 $('install7').onclick=async()=>{
  if(!installation)return
  try{await installation.prompt();await installation.userChoice}catch(_){}
  installation=null;paint()
 }
 panel.addEventListener('click',e=>{if(e.target===panel&&e.clientX&&!(e.clientX>=panel.getBoundingClientRect().left&&e.clientX<=panel.getBoundingClientRect().right&&e.clientY>=panel.getBoundingClientRect().top&&e.clientY<=panel.getBoundingClientRect().bottom))dismiss()})
 $('credits7').onclick=dismiss
 $('reload').onclick=e=>{e.preventDefault();location.reload()}
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installation=e;paint()})
 window.addEventListener('appinstalled',()=>{installation=null;paint()})
 window.addEventListener('online',()=>{if(phase==='error')register();else paint()})
 window.addEventListener('offline',paint)
 window.addEventListener('pagehide',()=>{leaving=true})
 window.addEventListener('pageshow',e=>{leaving=false;if(e.persisted)reg?.active?.postMessage('status')})
 function failed(){
  if(booted||!$('failed'))return
  $('loading').hidden=true;$('failed').hidden=false
 }
 window.addEventListener('load',failed)
 setTimeout(failed,15000)
 async function file(url){
  const uri=new URL(url,base)
  if(!uri.href.startsWith(base.href))throw Error('Out of scope')
  if(activeCache){
   try{
    const copy=await caches.match(uri.href,{cacheName:activeCache})
    if(copy)return copy
   }catch(_){}
  }
  if(leaving)throw Error('Navigation')
  const r=await fetch(uri,{credentials:'omit',mode:'same-origin'})
  if(!r.ok)throw Error('Unavailable content')
  return r
 }
 register()
 return {decorate,dismiss,open,file,sync(eng){en=eng;paint()},started(){booted=true}}
})()
