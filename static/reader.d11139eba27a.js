;(function(){
'use strict'
const modules=FDE.modules,loaded=Object.create(null)
function load(path){
 const name=path.replace(/\.js$/,'')
 if(loaded[name])return loaded[name].exports
 if(typeof modules[name]!=='function')throw Error('Missing module '+name)
 const mod=loaded[name]={exports:{}}
 const require=key=>{
  const keys=name.split('/');keys.pop()
  for(const k of key.split('/'))if(k==='..')keys.pop();else if(k!=='.')keys.push(k)
  return load(keys.join('/'))
 }
 require.async=key=>Promise.resolve(require(key))
 modules[name](mod,mod.exports,require)
 return mod.exports
}
const $=id=>document.getElementById(id),host=$('root'),dialog=$('dialog'),stack=[]
const cur=()=>stack[stack.length-1],render=FDE.render({},{}),files=new Map()
const storage=k=>'FDE.preview.'+k
let timer,closeDialog,nav=0
function prompt(o,sheet){
 const previous=document.activeElement
 dialog.replaceChildren();dialog.hidden=false
 const panel=document.createElement('section')
 const close=cb=>{dialog.hidden=true;closeDialog=null;previous?.focus?.({preventScroll:true});if(cb)cb()}
 const esc=()=>close(()=>sheet?o.fail?.({errMsg:'cancel'}):o.success?.({cancel:true}))
 closeDialog=esc
 dialog.append(panel)
 const btn=(label,fn,cls='')=>{
  const b=document.createElement('button')
  b.className=cls;b.type='button';b.textContent=label;b.onclick=()=>close(fn);panel.append(b)
 }
 if(sheet){
  o.itemList.forEach((v,i)=>btn(v,()=>o.success({tapIndex:i})))
  btn(cur()?.data.eng?'Cancel':'取消',()=>o.fail?.({errMsg:'cancel'}),'secondary')
 }else{
  const t=document.createElement('h3'),c=document.createElement('p')
  t.textContent=o.title;c.textContent=o.content;panel.append(t,c)
  btn(o.confirmText||'OK',()=>o.success?.({confirm:true}))
  if(o.showCancel!==false)btn(o.cancelText||'Cancel',()=>o.success?.({cancel:true}),'secondary')
 }
 panel.querySelector('button').focus()
}
function toast(o){
 clearTimeout(timer);$('toast').textContent=o.title;$('toast').hidden=false
 timer=setTimeout(()=>$('toast').hidden=true,o.duration||1900)
}
function selectFile(o){
 const input=document.createElement('input')
 input.type='file';input.accept='.json,application/json'
 input.addEventListener('cancel',()=>o.fail({errMsg:'cancel'}))
 input.onchange=async()=>{
  const f=input.files[0];if(!f)return o.fail({errMsg:'cancel'})
  if(f.size>12582912)return o.fail({errMsg:'SIZE'})
  try{
   files.set('import',await f.text())
   o.success({tempFiles:[{path:'import',size:f.size}]})
  }catch(e){o.fail(e)}
 }
 input.click()
}
function saveText(filename,data){
 const a=document.createElement('a')
 a.download=filename
 a.href=URL.createObjectURL(new Blob([data],{type:filename.endsWith('.md')?'text/markdown;charset=utf-8':'application/json'}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
window.wx={
 fieldBrowser:true,
 getWindowInfo:()=>({statusBarHeight:0,windowWidth:innerWidth,windowHeight:innerHeight}),
 getMenuButtonBoundingClientRect:()=>({height:40}),
 base64ToArrayBuffer:s=>{const b=atob(s),res=new Uint8Array(b.length);for(let i=0;i<b.length;i++)res[i]=b.charCodeAt(i);return res.buffer},
 getStorageSync(k){const s=localStorage.getItem(storage(k));return s?JSON.parse(s):''},
 setStorageSync(k,v){localStorage.setItem(storage(k),JSON.stringify(v))},
 removeStorageSync(k){localStorage.removeItem(storage(k))},
 previousEntries(){
  const a=[]
  for(let i=0;i<localStorage.length;i++){
   const k=localStorage.key(i)
   if(k&&/^(fde\.roadmap\.v1\.|fde\.study\.v2\.(visit|answers|tree)\.)/.test(k)&&k.length<600){
    const v=localStorage.getItem(k)
    if(typeof v==='string'&&v.length<=12000)a.push([k,v])
   }
  }
  return a
 },
 getStorageInfoSync:()=>({keys:Object.keys(localStorage).filter(k=>k.startsWith(storage(''))).map(k=>k.slice(storage('').length))}),
 getFileSystemManager:()=>({readFileSync:k=>{const raw=files.get(k);files.delete(k);return raw}}),
 showToast:toast,showActionSheet:o=>prompt(o,true),showModal:o=>prompt(o,false),
 chooseMessageFile:selectFile,saveText,
 async setClipboardData(o){
  try{await navigator.clipboard.writeText(o.data);o.success?.({});toast({title:cur()?.data.eng?'Copied':'已复制'})}
  catch(_){prompt({title:cur()?.data.eng?'Copy manually':'请手动复制',content:o.data,showCancel:false})}
 },
 openOutside(url){if(!/^https:\/\/[a-z0-9]/i.test(url))return;const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.click()},
 pageScrollTo:o=>{const now=cur();requestAnimationFrame(()=>{if(now===cur())scrollTo(0,o.scrollTop)})},
 focusLesson(id,offset){
  const p=cur()
  requestAnimationFrame(()=>{const el=$(id);if(el&&p===cur())scrollTo(0,Math.max(0,scrollY+el.getBoundingClientRect().top-offset))})
 },
 navigateTo:o=>route(o.url,'push'),redirectTo:o=>route(o.url,'replace'),reLaunch:o=>route(o.url,'home'),
 navigateBack:o=>{const n=Math.min(stack.length-1,Math.max(1,Number(o?.delta)||1));if(!n)return;if(n===1)return back()
  if(history.state?.fde===cur().nav&&stack.slice(-n).every((p,i)=>p.parent===stack[stack.length-n+i-1].nav))history.go(-n)
  else popTo(stack.length-n-1)
 }
}
window.getCurrentPages=()=>stack
function node(v,p){
 if(typeof v==='string'||typeof v==='number')return document.createTextNode(String(v))
 const el=document.createElement(v.tag||'wx-view'),a=v.attr||{}
 if(a.class)el.className=a.class
 if(a.style)el.style.cssText=a.style
 if(a.id)el.id=a.id
 if(v.tag==='wx-scroll-view'&&(a.scrollIntoView||a['scroll-into-view']))el.dataset.railFocus=a.scrollIntoView||a['scroll-into-view']
 if(a.ariaLabel||a['aria-label'])el.setAttribute('aria-label',a.ariaLabel||a['aria-label'])
 const data={}
 for(const key of Object.keys(a))if(key.startsWith('data-')){
  const name=key.slice(5);data[name]=a[key];el.setAttribute(key,String(a[key]??''))
 }
 const fire=(key,value)=>{
  const handler=a[key]
  if(handler&&cur()===p){
   if(typeof p[handler]!=='function')throw Error('Handler '+handler)
   return p[handler]({currentTarget:{dataset:data},detail:{value}})
  }
 }
 if(a.bindtap||a.catchtap){
  el.tabIndex=0;el.setAttribute('role','button')
  el.onclick=e=>{e.stopPropagation();if(e.currentTarget.__held){e.currentTarget.__held=false;return}fire(a.bindtap?'bindtap':'catchtap')}
  if(a.bindlongpress){
   el.oncontextmenu=e=>{e.preventDefault();e.stopPropagation();if(!e.currentTarget.__held)fire('bindlongpress')}
   el.onpointerdown=e=>{
    if(e.pointerType==='mouse')return
    const t=e.currentTarget;t.__held=false;clearTimeout(t.__wait)
    t.__wait=setTimeout(()=>{if(t.isConnected){t.__held=true;fire('bindlongpress');setTimeout(()=>{t.__held=false},650)}},530)
   }
   el.onpointercancel=el.onpointermove=el.onpointerup=el.onpointerleave=e=>clearTimeout(e.currentTarget.__wait)
  }
  el.onkeydown=keytap
 }
 if(v.tag==='wx-image'){
  const img=document.createElement('img')
  img.alt='';if(FDE.images[a.src])img.src=FDE.images[a.src]
  el.append(img)
 }else if(v.tag==='wx-input'||v.tag==='wx-textarea'){
  const note=v.tag==='wx-textarea',input=document.createElement(note?'textarea':'input')
  input.value=a.value??'';input.placeholder=a.placeholder||'';input.maxLength=Number(a.maxlength)||6000
  input.setAttribute('aria-label',a.placeholder||'Value')
  input.dataset.field=note?'note':a.type==='number'?'number':'search'
  if(a.type==='number'){input.inputMode='numeric';input.pattern='[0-9]*'}
  if(a.focus)input.dataset.auto='1'
  input.oninput=e=>{if(!e.isComposing)fire('bindinput',input.value);if(note)fit(input)}
  input.oncompositionend=()=>fire('bindinput',input.value)
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!note){e.preventDefault();fire('bindconfirm',input.value)}}
  el.append(input)
 }else for(const child of v.children||[])el.append(node(child,p))
 return el
}
function keytap(e){if((e.key==='Enter'||e.key===' ')&&e.target===e.currentTarget){e.preventDefault();e.currentTarget.click()}}
function fit(input){input.style.height='auto';input.style.height=Math.min(innerHeight*.57,Math.max(100,input.scrollHeight+3))+'px'}
function patch(a,b){
 if(a.nodeType!==b.nodeType||a.nodeName!==b.nodeName){a.replaceWith(b);return}
 if(a.nodeType===3){if(a.nodeValue!==b.nodeValue)a.nodeValue=b.nodeValue;return}
 if(a.tagName==='IMG'){if(a.src!==b.src)a.replaceWith(b);return}
 if(a.tagName==='TEXTAREA'||a.tagName==='INPUT'){
  if(a!==document.activeElement&&a.value!==b.value)a.value=b.value
  a.placeholder=b.placeholder;a.setAttribute('aria-label',b.getAttribute('aria-label')||'')
  return
 }
 for(const attr of Array.from(a.attributes))if(!b.hasAttribute(attr.name))a.removeAttribute(attr.name)
 for(const attr of Array.from(b.attributes))if(a.getAttribute(attr.name)!==attr.value)a.setAttribute(attr.name,attr.value)
 for(const k of ['onclick','onkeydown','oncontextmenu','onpointerdown','onpointercancel','onpointerup','onpointerleave','onpointermove'])a[k]=b[k]
 const children=Array.from(b.childNodes)
 while(a.childNodes.length>children.length)a.lastChild.remove()
 children.forEach((child,i)=>{if(!a.childNodes[i])a.append(child);else patch(a.childNodes[i],child)})
}
function draw(){
 const p=cur()
 if(!p||!p.data)return
 const fresh=node(p.gen(p.data),p)
 FieldApp.decorate(fresh,p)
 if(host.__page===p&&host.firstChild)patch(host.firstChild,fresh)
 else host.replaceChildren(fresh)
 const mounted=host.__page!==p
 host.__page=p
 for(const part of host.querySelectorAll('[data-rail-focus]')){
  const id=part.dataset.railFocus
  if(part.__aim===id)continue
  part.__aim=id
  const to=$(id),keep=mounted&&p.railPos
  if(keep)part.scrollTop=keep
  else if(to)part.scrollTop+=to.getBoundingClientRect().top-part.getBoundingClientRect().top
 }

 document.documentElement.lang=p.data.eng?'en':'zh-CN'
 permalink(p)
 const input=host.querySelector('input[data-auto="1"]')
 if(input&&!p.focused){p.focused=true;input.focus({preventScroll:true})}
 const note=host.querySelector('textarea')
 if(note){fit(note);if(!p.noteOpen){p.noteOpen=true;note.focus()}}
 else p.noteOpen=false
}
let queued=false
function queue(){if(queued)return;queued=true;queueMicrotask(()=>{queued=false;draw()})}
function remember(p){if(!p)return;p.scroll=scrollY;p.railPos=host.querySelector('[data-rail-focus]')?.scrollTop||0;p.onPageScroll?.({scrollTop:p.scroll})}
function restore(){
 const p=cur();if(!p)return
 p.onShow?.();draw();scrollTo(0,p.scroll||0)
}
function popTo(i){
 if(i<0||i>=stack.length)return
 remember(cur())
 while(stack.length>i+1)stack.pop().onUnload?.()
 restore()
}
function back(){
 if(stack.length===1)return
 if(history.state?.fde===cur().nav&&cur().parent===stack[stack.length-2].nav){history.back();return}
 popTo(stack.length-2)
}
function route(url,op){
 clearTimeout(timer);$('toast').hidden=true
 const [pg,q]=url.split('?'),prev=cur()
 remember(prev)
 if(op==='push')prev?.onHide?.()
 else if(op==='replace')stack.pop()?.onUnload?.()
 else while(stack.length)stack.pop()?.onUnload?.()
 const p=load('lib/controller')()
 p.route=pg.slice(1);p.gen=render(p.route+'.wxml')
 p.nav=++nav;p.parent=cur()?.nav
 p.setData=(obj,cb)=>{Object.assign(p.data,obj);if(cur()===p){queue();if(cb)queueMicrotask(()=>{if(cur()===p)cb()})}}
 stack.push(p)
 try{history[op==='push'?'pushState':'replaceState']({fde:p.nav},'')}catch(_){}
 p.onLoad(Object.fromEntries(new URLSearchParams(q||'')));p.onShow?.();draw();scrollTo(0,0)
}
window.addEventListener('scroll',()=>remember(cur()),{passive:true})
window.addEventListener('pagehide',()=>{remember(cur());cur()?.onHide?.()})
window.addEventListener('pageshow',e=>{if(e.persisted)restore()})
window.addEventListener('keydown',e=>{
 if($('info7').open)return
 if(e.key==='Escape'){if(closeDialog)closeDialog();else if(cur()?.p.editing)cur().tap({currentTarget:{dataset:{a:'cancelEdit'}}});else back()}
 if(e.key==='Tab'&&!dialog.hidden){
  const b=dialog.querySelectorAll('button')
  if(e.shiftKey&&document.activeElement===b[0]){e.preventDefault();b[b.length-1].focus()}
  if(!e.shiftKey&&document.activeElement===b[b.length-1]){e.preventDefault();b[0].focus()}
 }
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
  e.preventDefault()
  if(!dialog.hidden)return
  if(cur()?.p.m==='search')host.querySelector('input')?.focus()
  else cur().tap({currentTarget:{dataset:{a:'nav',k:'search'}}})
 }
})
// The URL is a public reading destination. Private search terms, notes, answers
// and the return trail stay in this tab. Fragments work on a Pages subpath.
const library=load('lib/registry')
const {by:paths,G:units,N:items,root:firstPath}=library
const start='/pages/desk/index'
const safe=/^[A-Za-z0-9_.-]{1,130}$/
const publicViews=['missions','audit','paths','search','docs','tools','history','settings','credits']
function uri(view){
 const {m,s,id,g}=view
 if(m==='map'){
  if(id==='browse')return '#browse'
  const mode=id==='shelf'?'catalog':id==='full'?'list':'path'
  if(s===firstPath&&!g&&mode==='path')return ''
  return '#'+mode+'/'+(s||firstPath)+(g?'/'+g:'')
 }
 if(m==='reader'||m==='calc'||m==='trial')return '#learn/'+id
 if(m==='license'&&safe.test(id))return '#license/'+id
 if(m==='refs'&&paths[s])return '#refs/'+s
 if(m==='docs'&&paths[s])return '#docs/'+s
 return publicViews.includes(m)?'#'+m:''
}
function entry(){
 const [mode,raw,part,extra]=location.hash.slice(1).split('/')
 if(!mode||extra!==undefined||[raw,part].some(i=>i!==undefined&&!safe.test(i)))return start
 const encode=encodeURIComponent
 if(!raw){
  if(mode==='browse')return start+'?m=map&s='+firstPath+'&id=browse'
  return publicViews.includes(mode)?start+'?m='+mode:start
 }
 if(mode==='learn'){
  const id=items[raw]?raw:library.resolve(raw,true),item=items[id]
  if(item&&item.kind!=='route'){
   const key=['calc','trial'].includes(item.kind)?item.kind:'reader'
   return start+'?m='+key+'&id='+encode(id)
  }
 }
 if(mode==='license'&&library.has(library.d.li,raw))return start+'?m=license&id='+encode(raw)
 const alias={github:'revision',git:'revision',sql:'sqlops',python:'scripting','python-data-analysis':'frames','forward-deployed-engineer':'delivery'}
 const s=paths[raw]?raw:(library.has(alias,raw)?alias[raw]:library.oldPath(raw)||raw)
 if(!paths[s]&&s!=='field')return start
 if((mode==='refs'||mode==='docs')&&paths[s])return start+'?m='+mode+'&s='+encode(s)
 if(!['path','catalog','list'].includes(mode))return start
 const group=part&&units[part]&&units[part].s===s?'&g='+encode(part):''
 return start+'?m=map&s='+encode(s)+(mode==='catalog'?'&id=shelf':mode==='list'?'&id=full':'')+group
}
function permalink(p){
 const eng=!!p.data.eng
 const heading=p.data.v?.title||''
 const name=eng?'FDE Learning Map':'FDE 学习地图'
 document.title=(heading&&heading!==name?heading+' · ':'')+name+' 7.0'
 const hash=uri(p.p)
 if(location.hash!==hash||history.state?.fde!==p.nav||history.state?.reader!==session7){
  try{history.replaceState({fde:p.nav,reader:session7},'',location.pathname+location.search+hash)}catch(_){}
 }
 FieldApp.sync(eng)
}
const session7=Date.now().toString(36)
history.scrollRestoration='manual'
window.addEventListener('popstate',e=>{
 if(closeDialog)closeDialog()
 FieldApp.dismiss()
 const i=e.state?.reader===session7?stack.findIndex(p=>p.nav===e.state.fde):-1
 if(i>=0&&uri(stack[i].p)===location.hash)popTo(i)
 else route(entry(),'home')
})
window.addEventListener('hashchange',()=>{
 if(cur()&&location.hash!==uri(cur().p))route(entry(),'home')
})
route(entry(),'home')
FieldApp.started()
})()
