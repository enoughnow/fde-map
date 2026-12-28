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
 const fresh=Stream.render(p,()=>node(p.gen(p.data),p))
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
 Stream.post(p,mounted)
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
 Stream.prepare(cur(),'', 'pop')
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
 Stream.prepare(prev,url,op)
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
 if(e.key==='Escape'&&!closeDialog&&!cur()?.p.editing&&Stream.escape(e))return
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
 if(m==='map'&&view.flowURL!=null)return view.flowURL
 if(m==='reader'&&view.fragment!=null&&view.doc&&view.pages?.pages[view.index]&&view.fragment>=view.pages.pages[view.index][0]&&view.fragment<view.pages.pages[view.index][1])return '#read/'+id.slice(2)+'/'+view.fragment
 if(m==='reader'&&view.fragment!=null&&!view.ready&&items[id]?.kind==='doc')return '#read/'+id.slice(2)+'/'+view.fragment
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
 if(mode==='branch'&&/^[1-5]-[a-z0-9]+$/.test(raw)){
  const s=raw.slice(2)
  if(!library.has(paths,s))return start
  const group=part&&units[part]?.s===s?'~'+part:''
  return start+'?m=map&s='+firstPath+'&q=branch-'+raw+group
 }
 if(mode==='read'&&/^[a-f0-9]{16}$/.test(raw)&&items['b.'+raw]?.bin&&/^[0-9]{1,6}$/.test(part||''))return start+'?m=reader&id=b.'+raw+'&cite='+part
 if(mode==='stage'&&/^[1-5]$/.test(raw))return start+'?m=map&s='+firstPath+'&q=stage-'+raw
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
 const heading=Stream.track(p)||p.data.v?.title||''
 const name=eng?'FDE Learning Map':'FDE 学习地图'
 document.title=(heading&&heading!==name?heading+' · ':'')+name+' 7.1'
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
const Stream=(()=>{
// The branch and the reading pane share the original course registry and progress store.
const A=library, S=load('lib/records'), M=load('lib/models'), V=load('lib/volumes'), D=load('lib/guide')
const {N,G,by,routes,root,seq}=A
const {completed,status,pad,progress}=M
const header=$('head71'),way=$('path71'),pane=$('pane71'),bar=$('bar71'),turn=$('turn71'),dock=$('dock71'),menu=$('more71')
const html=document.documentElement,media=matchMedia('(max-width: 859px)'),small=()=>media.matches
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const L=(zh,en)=>S.curr().lang==='en'?en:zh,T=pair=>pair?L(pair[0],pair[1]||pair[0]):''
const esc=value=>String(value??'').replace(/[&<>"']/g,u=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[u]))
const val=pair=>esc(T(pair)),ta=(z,e)=>esc(L(z,e)),attr=(k,v)=>' '+k+'="'+esc(v)+'"'
const cls=(s,x)=>x?' '+s:''
const label=(z,e)=>attr('aria-label',L(z,e))
const both=()=>S.curr().lang==='both'
const cap=(v,max=100)=>{const s=String(v||'');return s.length>max?s.slice(0,max).trimEnd()+'…':s}
const pc=(a,b)=>Math.round(100*a/Math.max(b,1))
const pathsFor=r=>r.s===root?L('FDE 交付主线','FDE delivery path'):T(r.t)
const activeTopic=id=>N[id]?.kind==='fusion'?N[id].parent:id
const stages=[
 {id:0,units:[0,1,2],short:['需求','Discovery'],name:['读懂现场与需求','Understand the field problem'],goal:['跟一次真实业务，把客户的诉求写成可验证的交付目标。','Follow one transaction and turn a request into a verifiable goal.'],art:'compass',branch:['discovery','outcomes','manuals']},
 {id:1,units:[3,4],short:['方案','Design'],name:['核对数据与设计方案','Reconcile data and design the solution'],goal:['沿着数据找出偏差，确定系统边界和可以接受的取舍。','Trace a discrepancy, define system boundaries and document trade-offs.'],art:'layers',branch:['sqlops','frames','boundaries']},
 {id:2,units:[5,6],short:['实现','Build'],name:['实现原型与系统集成','Build a prototype and integrate systems'],goal:['让一个业务样本跑完整条链路，再验证重试和异常处理。','Run a sample end to end, then test retries and failures.'],art:'code',branch:['revision','scripting','contracts']},
 {id:3,units:[7,8],short:['智能化','AI'],name:['构建 AI 应用与智能体','Build AI applications and agents'],goal:['让回答有依据，让每个工具动作都在授权范围内。','Ground responses in evidence and constrain the actions an agent can take.'],art:'spark',branch:['grounded','tooluse','models']},
 {id:4,units:[9,10,11],short:['交付','Deliver'],name:['验证、上线与持续交付','Test, release and sustain delivery'],goal:['演练回退和交接，用上线后的结果检验价值。','Rehearse rollback and handover. Verify results after release.'],art:'flag',branch:['checking','shipping','cloudcheck']}
]
const main=by[root],stageOf={},parentOf={},firstOf={}
for(const s of stages){
 s.groups=s.units.map(i=>main.groups[i])
 s.keys=s.groups.flatMap(g=>g.keys)
 for(const g of s.groups)stageOf[g.id]=s.id
 for(const k of s.keys)for(const r of N[k].paths||[])if(!firstOf[r])firstOf[r]=k
}
for(const s of stages){
 const branches=new Set(s.keys.flatMap(k=>N[k].paths||[]))
 for(const r of routes.slice(1))if(s.keys.includes(r.pivot))branches.add(r.s)
 const order=Array.from(new Set([...s.branch.filter(k=>branches.has(k)),...branches]))
 s.branches=order
 for(const k of order)if(parentOf[k]==null||s.keys.includes(by[k].pivot))parentOf[k]=s.id
}
const pict={
 next:'M5 12h14m-6-6 6 6-6 6',prev:'M19 12H5m6-6-6 6 6 6',right:'m9 5 7 7-7 7',left:'m15 5-7 7 7 7',chev:'m6 9 6 6 6-6',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',x:'M6 6l12 12M6 18 18 6',check:'m5 12 4 4L19 6',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',menu:'M4 6h16M4 12h16M4 18h16',
 map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
 compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Zm-6-4-3 5-5 3 3-5z',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 book:'M12 6Q9 3 2.5 4v15q6.5-1 9.5 2 3-3 9.5-2V4Q15 3 12 6Zm0 0v15',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6v6l4 2',
 layers:'m2 7 10-5 10 5-10 5Zm0 5 10 5 10-5M2 17l10 5 10-5',
 code:'m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18',
 spark:'m10 3 2.3 6.7L19 12l-6.7 2.3L10 21l-2.3-6.7L1 12l6.7-2.3ZM19 1v6m-3-3h6m-3 13v5m-2.5-2.5h5',
 flag:'M5 21V4c6-4 8 4 15 0v10c-7 4-9-4-15 0',
 play:'M7.5 4.5 19 12 7.5 19.5Z',branch:'M6 4v11c0 2 1 3 3 3h9m-3-4 4 4-4 4M6 5h11m-3-3 3 3-3 3',
 expand:'M5 9h14M5 15h14M9 5l3-3 3 3m-6 14 3 3 3-3',
 collapse:'M5 9h14M5 15h14M9 2l3 3 3-3m-6 20 3-3 3 3',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20Z',
 mark:'M5 4q0-1 1-1h12q1 0 1 1v17l-7-5-7 5Z',
 focus:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 1v5m0 12v5M1 12h5m12 0h5m-12 0h2',
 tools:'M9 6V3h6v3M3 6h18v15H3Zm0 5q9 5 18 0m-9 2v3',
 verify:'M5 3h14v18H5Zm4 5h6m-6 5 2 2 4-4',
 settings:'M3 6h10m4 0h4M3 12h4m4 0h10M3 18h10m4 0h4M13 4v4M7 10v4m6 2v4',
 doc:'M6 2h8l5 5v15H5V2Zm7 0v6h6M9 12h6m-6 4h5',
 external:'M13 4h7v7m0-7L9 15M9 5H4v15h15v-5',
 return:'m9 5-6 6 6 6m-6-6h11q6 0 6 6v2',
 list:'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',
 top:'m5 12 7-7 7 7m-7-7v15',
 codebranch:'M8 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM21 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM14.5 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM5.5 8.5V10q0 2 3 2h7q3 0 3-2V8.5M12 12v3',
 quote:'M4 12h6v7H3v-7q0-5 7-7M15 12h6v7h-7v-7q0-5 7-7',
 home:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z'
}
function icon(name,n=18,cls=''){
 return `<svg class="glyph ${cls}" width="${n}" height="${n}" aria-hidden="true" viewBox="0 0 24 24" fill="${['play','quote'].includes(name)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${pict[name]||pict.next}"/></svg>`
}
function but(action,key,html,kind='',more=''){
 return `<button type="button" class="${kind}" data-u="${action}" data-k="${esc(key)}"${more}>${html}</button>`
}
function go(id,html,kind='',more=''){
 return `<a class="${kind}" data-u="open" data-k="${esc(id)}" href="#learn/${esc(id)}"${more}>${html}</a>`
}
const chunk=(s,k,render)=>s.reduce((tot,row,i)=>tot+render(row,i,k),'')
const exp=v=>' aria-expanded="'+String(!!v)+'"'
function trend(a,n){
 return `<span class="meter71" role="progressbar" aria-label="${L('已掌握','Mastered')}" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${a}"><i style="width:${pc(a,n)}%"></i></span>`
}
const store71='FDE.map71.display'
const blank=()=>({seen:false,open:[],units:[],depth:[],branches:[],optional:[],catalog:[],topic:[],activity:'',hot:'',origin:'',place:null})
const settings=(()=>{
 const def=blank()
 try{
  const o=JSON.parse(localStorage.getItem(store71)||'{}')
  for(const [k,v] of Object.entries(def)){
   if(Array.isArray(v)&&Array.isArray(o[k]))def[k]=o[k].filter(x=>typeof x==='string'&&x.length<125).slice(0,800)
   if(typeof v==='string'&&typeof o[k]==='string'&&o[k].length<140)def[k]=o[k]
  }
  def.seen=!!o.seen
  if(o.place&&N[o.place.id])def.place={id:o.place.id}
 }catch(_){}
 return def
})()
const is=(type,k)=>settings[type].includes(String(k))
function set(type,key,v){
 const k=String(key),l=settings[type],at=l.indexOf(k)
 if(v&&at<0)l.push(k)
 if(!v&&at>=0)l.splice(at,1)
}
const fold=(type,k)=>{const on=!is(type,k);set(type,k,on);return on}
const save=()=>{try{localStorage.setItem(store71,JSON.stringify(settings))}catch(_){}}
let space={type:'home',s:root},selected='',rendered='',sheet=false,shown=false,readerID='',previousPage=null,heading='',lastAnchor='',activeScope='',resizeID,headerState='',lastMode='',deepTarget='',lastClose=null
let catalogFilter='',guideCache=null,markTick=0,drawerDepth=0
const mapLike=p=>p?.p.m==='map'&&p.p.s!=='field'&&p.p.id!=='full'
const lessonLike=p=>!!(p&&p.p.m==='reader'&&D.learnable(p.p.id))
const samePath=(k,r)=>!!(N[k]&&N[k].s===r.s)
const markKey=(type,key)=>String(type)+'-'+String(key).replace(/[^a-z0-9_-]/gi,'_')
const rowID=k=>'topic71-'+k
const upperTitle=id=>{let x=N[id];return x?T(x.t):''}
const tap=(a,k='',j='')=>cur()?.tap({currentTarget:{dataset:{a,k,j}}})
const goto=(params,replace=false)=>route(start+(params?'?'+new URLSearchParams(params):''),replace?'replace':'push')
const activeRoute=()=>space.type==='route'?by[space.s]:main
const textOnly=s=>String(s??'').trim()
function announce(s){$('announce71').textContent='';requestAnimationFrame(()=>{$('announce71').textContent=s})}
function pairs(value,c=''){
 if(!value)return ''
 return M.pair(value).filter(Boolean).map((s,i)=>`<p class="${c}${i?' dual71':''}"${i?' lang="en"':''}>${esc(s)}</p>`).join('')
}

// This view groups existing identities. No lesson is duplicated or renumbered.
const cues={"a084ac065374":["输入规模与工作量","Work independent of input size"],"ac7f44c8756f":["按比例缩小范围","Discard a fixed fraction"],"a69dd9be23eb":["逐条校验","Validate each record"],"a686fe0507bc":["嵌套循环的预算","Cost of nested loops"],"a73b8e74d5ad":["开关组合","Switch combinations"],"a484de28c47a":["任务全排列","Task permutations"],"acff262cc71e":["按下标取值","Direct indexing"],"aa075f882055":["候选数减半","Halving candidates"],"ad3108ef752b":["扫描与字符数","Rows versus characters"],"a09393164250":["两两比较","Pairwise comparisons"],"aac8c553200c":["子集枚举","Enumerate subsets"],"a7c63c1841cb":["新增一项的代价","Cost of one more task"],"ad6ce25a844a":["地址计算与扩容","Addressing and growth"],"a68dee5dc0c3":["头部插入","Insert at the front"],"a448b24e1184":["已知前驱时修改","Update with a predecessor"],"a991cb33a9d5":["按序号查找","Find a position"],"a2bd3fa1f003":["撤销顺序","Undo order"],"a416ebee6b02":["逐步出栈","Trace successive pops"],"abc2a841411c":["服务顺序","Service order"],"a4b4280c2157":["环形数组的首尾","Wraparound and capacity"],"ade9f4415131":["冲突与退化","Collisions and degradation"],"a04e2b847e1e":["键比较与负载","Key comparison and load"],"aa8b90b27432":["左右子树的位置","Left and right subtrees"],"a4369942244e":["序列化空位","Serialize empty slots"],"a0d33538f0c7":["递归深度","Recursion depth"],"aa3c6f7401a1":["还原单侧分支","Reconstruct one-sided trees"],"a42de71a7297":["验证有序性","Validate ordering"],"a0181d53985f":["目录大小","Directory sizes"],"ab6c294ffe4b":["传递路径前缀","Pass down path prefixes"],"a2044d2c1170":["依序输出键","Emit keys in order"],"a88a1636da03":["汇总子树开销","Aggregate subtree costs"],"aa671be49439":["显式栈回溯","Backtrack with a stack"],"a4437643e7e7":["排除子树","Eliminate a subtree"],"a7d671c3dea8":["重复键的规则","Duplicate-key policy"],"a6356a6ac2c2":["高度差与旋转","Height and rotations"],"a12c65338ce7":["右旋示例","Right rotation"],"a1f0ea670f4d":["共享前缀","Share prefixes"],"a952a91d9a37":["单词结束标记","Mark word endings"],"a544cd7e2903":["任务依赖","Task dependencies"],"aaa8e6bc04b3":["反向关系","Reverse edges"],"afdde6be335a":["邻接表表示","Adjacency lists"],"a18971de126f":["顶点的度数","Vertex degree"],"ac8f93379944":["逆序输入","Reverse-sorted input"],"a3bc7ab16dda":["每轮交换上限","Swaps per pass"],"a5dd0062874e":["稳定性","Stability"],"aa28d6953138":["枢轴选择","Pivot choice"],"ad709a8da024":["最坏时间界","Worst-case bound"],"aa4cd0fdb704":["小批增量","Small incremental batches"],"a34d049bb8de":["写入成本","Write cost"],"afc1ed7d6dd0":["辅助空间","Auxiliary space"],"a998cd9f22a2":["三路划分","Three-way partitioning"],"a9a23b6b5dd9":["反复取堆顶","Repeated extraction"],"a0fb3f3759c9":["所有匹配位置","Find all matches"],"a0c93c8ce62c":["查找失败","Missing values"],"a8024aaeec72":["单调条件","Monotone predicates"],"ab16b5e69bb1":["左边界","Left boundary"],"ad1a67409be0":["Python 订单号","Order numbers in Python"],"a8d4c9ceab49":["Python 计数","Counting in Python"],"a802a8320f00":["Python 小数精度","Decimal precision in Python"],"a2d93e9568a7":["Python 与缺失值","Missing values in Python"],"a89248c4e427":["Ruby 的 Integer","Ruby Integer"],"a6e4f131dab1":["Ruby 的 Float","Ruby Float"],"a7153173faff":["Ruby 的真假判断","Truth in Ruby"],"ab22004f9561":["Ruby 的 String","Ruby String"],"a72818be2a82":["Python 排序接口","Python sorting APIs"],"ad3e3f091d94":["比较与移动次数","Comparisons and moves"],"a67aabd8d04f":["属性是否存在","Property presence"],"ae2f67e21dc6":["JavaScript 码元","JavaScript code units"],"a0cc3262847a":["TypeScript 类型","TypeScript types"],"ab80bef3e360":["可选参数","Optional arguments"],"ab48e6ba492c":["兼容头文件","Compatible headers"],"a55c766b3d99":["布局与调用约定","Layout and calling convention"],"a790c3c2b979":["平台取值范围","Platform limits"],"a2046f737a62":["为缺失值选类型","Model missing readings"],"a60fc464a1a7":["返回值与输出存储","Return values and output storage"],"a01366669dc0":["避免悬空引用","Dangling references"],"a0555d0dc92f":["初始化中途失败","Partial initialization"],"ae15e3660038":["循环引用","Reference cycles"],"aa31b8e2313c":["访问所需的条件","Access conditions"],"afb39bd9de16":["属主与权限位","Owner and mode bits"],"aa7f6e479d6f":["查看进程状态","Inspect process state"],"abfec1957021":["Shell 作业","Shell jobs"],"a376cf6a3894":["命令退出状态","Command exit status"],"a6809f0de838":["文件检查条件","File tests"],"aad879b73271":["停止条件","Termination criteria"],"a9964838642d":["逐个处理参数","Iterate over arguments"],"a96d4976cff6":["字符映射的边界","Limits of translation"],"a92640d9cae7":["替换与删除","Replace or delete"],"a8ab8d4d6a5a":["区域设置","Locale rules"],"a22e2d8e5905":["排序键的范围","Key field boundaries"],"a28ac263922a":["最小输入","Minimal input"],"a816b9365032":["Bash 语法检查","Bash syntax check"],"a50f702001ea":["架构与脚本","Architecture and scripts"],"a4705c7e684e":["组织一次提交","Scope a commit"],"a56074844e1b":["追溯行为变化","Trace behavior changes"],"af3ba18fc986":["核对工作区差异","Inspect local changes"],"a5d39cbb78cf":["示例与测试","Examples and tests"],"ad0e385a8428":["保留失败证据","Reproduction evidence"],"a5c8fcfe9769":["用程序验收","Run the result"],"a6d23aa0849c":["核对分支","Check the active branch"],"a37291bcceae":["在项目间切换","Switch projects"],"a319625ce31e":["Codex 命令帮助","Codex help"],"aea8afd5506e":["Codex 命令行","Codex CLI"],"afbf95679c4c":["Codex 版本管理","Codex versions"],"ada27e153bd8":["Codex 会话","Codex session"],"ac046f84c01c":["Grok 命令帮助","Grok help"],"a6031eca8bb6":["Grok 版本管理","Grok versions"],"a75bf44569d3":["Grok 命令行","Grok CLI"],"a052b7123611":["Grok 会话","Grok session"],"a88887f30fa3":["只读任务","Read-only tasks"],"a816ec2981a3":["核对运行边界","Verify environment limits"],"a1ba9160fa28":["保留关键细节","Retain critical details"],"ae8ce99e21de":["交接记录","Handover notes"],"a49a8bec7621":["拆分问题","Separate questions"],"aef1f457df0c":["比较两种方案","Compare alternatives"],"ab15f18bb98f":["启动时选型","Select at launch"],"ab545c28115f":["区分实验轮次","Separate runs"],"abeb1be43781":["复现配置","Repeat a configuration"],"abfde48cbcbf":["固定约束做比较","Compare under fixed constraints"],"abcba92706a3":["分支与目录","Branches and directories"],"a5b65ab69e4a":["共享的外部资源","Shared external resources"],"a5de11db6a04":["交付物与证据","Deliverables and evidence"],"a82daf35b29d":["集成复验","Integrated verification"],"a514e36ce328":["只读审查","Read-only review"],"a34f824aa4be":["发布权限","Release permissions"],"a7c6ba50d5af":["结果的形状","Shape of results"],"a1e1221f6eac":["EXISTS 查存在性","Existence with EXISTS"],"aa34cf1a2279":["命名与物化","Naming and materialization"],"a172f287cfdf":["核对执行计划","Inspect the query plan"],"a124a56ef1f5":["按性质设计失败测试","Test each guarantee"],"ae4846229454":["库存扣减示例","Stock deduction"],"a2eb8dd7718e":["可见性与隔离","Visibility and isolation"],"ad2654b1cd87":["写入与可见时间","Write and visibility times"],"a6fabf658532":["商品名称建模","Model product names"],"a2fedd128245":["中英混排分词","Mixed-language analysis"],"a6a9fd405620":["全文与精确匹配","Text versus exact matching"],"a7848990ecd9":["召回与排序","Recall and ranking"],"aaab0be63f1b":["复用绘图逻辑","Reuse plotting logic"],"a33388478367":["画布与坐标轴","Figure and axes"],"a81a78b7461c":["避免重复汇总","Avoid double aggregation"],"ae9cae59ac54":["估计方法","Estimator choice"],"a7becb60a8cd":["门店对比","Compare stores"],"a5df9bcdb956":["数值与颜色","Color encoding"],"afb331331042":["保留关联条件","Retain join keys"],"a90ca36e39b0":["分组与总体占比","Groups and overall shares"],"a8e64c041461":["汇总与工时估算","Estimate workload"],"a5e96b349456":["平均等待时间","Mean waiting time"],"a78df8350bb9":["排序后取中间值","The middle observation"],"addda441e935":["并列众数","Tied modes"],"adefc034c690":["按问题选择指标","Choose a measure"],"ae9485a8d983":["各店样本量与权重","Weight by store volume"],"adeeaaefa79f":["偶数个观测","Even sample sizes"],"a840e8235050":["按频数找众数","Count occurrences"],"a3f6f901d7dd":["差异的度量","Measure variation"],"afcbfc34d6fa":["最大值与最小值","Maximum and minimum"],"a13fde2a308c":["样本方差估计","Estimate sample variance"],"a9811732c973":["长尾与方向","Tail direction"],"a8d26b4d5588":["高阶矩","Higher moments"],"a707cf92bbf7":["高峰和异常值","Peaks and outliers"],"a512a116e35d":["同均值的门店","Stores with equal means"],"aae99ca4de2a":["样本极值","Sample extremes"],"ae6333cfb380":["插值规则","Interpolation rules"],"a32ab87668f5":["偏差的平方","Squared deviations"],"aa8d39d96f67":["分布不对称性","Asymmetry"],"a6cf1b71d61c":["峰度与超额峰度","Excess kurtosis"],"ad9e2ff3220b":["正确理解 p 值","Interpret a p-value"],"a54754883e57":["多重检验","Multiple testing"],"a095f1ef6e3e":["效应与不确定性","Effect and uncertainty"],"a05555946ddd":["分组差异","Between-group differences"],"a26ef6f48724":["非线性关系","Nonlinear patterns"],"a7dec1104d70":["按群组查误差","Check group errors"],"a0b5ea24fc63":["残差和周期","Residual patterns"],"af7308f8e615":["任务与数据区间","Tasks and data intervals"],"a38c14fc1197":["失败重跑","Retry failed runs"],"a19b839aa43c":["Vue 的响应式数据","Reactive data in Vue"],"adbec72a951c":["加载与空状态","Loading versus empty"],"ac89c8365aeb":["响应式行为","Reactive behavior"],"abd51a58ad50":["复用元素行为","Reuse element behavior"],"a276efd5e06f":["设备借用记录","Equipment loans"],"ab18b20240f8":["belongs_to 关联","belongs_to association"],"a63ebba1db50":["分开创建与使用","Construction and use"],"ac86536ccd05":["构造器注入","Constructor injection"],"ac5041ba408c":["输入和新值","Inputs and new values"],"a2acbe94a799":["库存判定","Stock decisions"],"a2d9d530388e":["模式分类","Pattern families"],"a75e6b3cb503":["接口与策略替换","Interfaces and strategies"],"a867d2cdab72":["可以读到旧数据吗","Tolerating stale reads"],"abf8508ea191":["哪些操作可以等待","Operations that can wait"],"af0de83ae709":["扣减与浏览","Debits versus browsing"],"af0be35e050a":["生成客户端与验证兼容","Generated clients"],"af0dbbaa66dd":["并发条件更新","Conditional updates"],"aa19a2e246f0":["查询成本","Bound query cost"],"a103ac9c0443":["无状态请求","Stateless requests"],"aa51a10b518e":["批量加载","Batch field resolution"],"ad25b8ab3d06":["消息演进","Message evolution"],"aca14a3db34e":["未命中代价","Miss cost"],"a6334a5a59d1":["集中失效","Simultaneous expiration"],"ac08121c61fd":["重连后重建订阅","Restore subscriptions"],"afc17e61bda4":["限量与重连","Limits and reconnection"],"aa1d31ce5148":["重复触发","Duplicate triggers"],"a13c46e0d543":["跨实例协调","Coordinate instances"],"aeb7c53c4f43":["标签和召回率","Labels and recall"],"a46ffd339e49":["用历史结果训练","Train on past outcomes"],"ad90ad97624b":["寻找分布结构","Find hidden structure"],"ab2b283c3879":["消费行为聚类","Cluster behavior"],"a0d6fcd8c71f":["奖励信号","Reward signals"],"aad02712397b":["延迟反馈","Delayed feedback"],"a00d29a3fcf2":["文本的计算表示","Represent text"],"ae040ffca6c7":["定义任务输出","Define the output"],"a21a1d6bb31c":["候选服务的数据范围","Provider data handling"],"ae09b55a501d":["回退路径与费用","Fallbacks and cost"],"a6422b57086f":["解释与因果","Explanation and causation"],"a1d74f3a585a":["改变输入再观察","Vary one input"],"a0eff2a16bcf":["优先保留的证据","Prioritize evidence"],"a5a72ca4c3e7":["为输出预留空间","Reserve output space"],"a35b61c40a43":["权重与训练信息","Weights and training details"],"a6ead69b4ce9":["部署环境","Deployment environment"],"ab9d3ccd9c17":["规则的执行边界","Enforce constraints"],"ab675048e3f5":["稳定职责与业务变量","Stable roles and variable rules"],"a94045639fdc":["可用的资料范围","Permitted references"],"acb8191a3241":["数据字典与工单","Data dictionary and tickets"],"a4c3cea3e758":["映射不同内容","Represent different inputs"],"a56d26a63c25":["近义表达","Paraphrases"],"ac12f6b6097d":["精确条件匹配","Exact filters"],"a47a020bb615":["相近型号的反例","Similar models as negatives"],"a87feb264a6c":["用工单检索","Retrieve by ticket details"],"ab46fbff573c":["依据条款作答","Cite relevant clauses"],"ae1ded07c167":["比较协作成本","Coordination costs"],"a826966d5464":["处理结论冲突","Resolve conflicting results"],"a3b4877fce08":["建议与写回","Advice versus file changes"],"ab8e7b204723":["工单状态","Ticket state"],"a3a0ce685492":["评审范围","Scope of review"],"ae1c9d663b62":["流程间的状态","State across runs"],"a2e77961adfc":["识别调用错误","Detect call errors"],"ad8a02dc49c0":["校验业务请求","Validate business requests"],"abb4a805b6a7":["资源访问边界","Access to resources"],"a267d8dba4c1":["接入前核对边界","Review service boundaries"],"a0032bd4c420":["库存服务","Inventory service"],"a90f7a572fe8":["用户意图与同意","Intent and consent"],"aedb797474dd":["区分错误来源","Protocol and service errors"],"a1b0c5569445":["对象级授权","Per-object authorization"],"a10440459e14":["能力与实际权限","Capabilities and permissions"],"a90f3578f606":["区分同名工具","Distinguish tool names"],"a2d484af6cf5":["隔离的界面","Isolated interface"],"aa617b2a44a4":["只读查询","Read-only lookup"],"a38df485eb1b":["按编号查手册","Manual lookup by ID"],"afa78a3601ae":["时间线展示","Timeline display"],"a2422fedd8e9":["决定与未决事项","Decisions and open items"],"ad615a445e34":["前缀与费用","Prefixes and cost"],"a28826c330f0":["否定与时效","Negation and validity"],"a6b44fc638db":["命中与答案质量","Hits and answer quality"],"a0a0ae3f02f7":["用户与租户","Users and tenants"],"a36c2c2032d8":["增加干扰材料","Add distractors"],"a74630a2ef4c":["对比精简后的输入","Compare a shorter input"],"a8903677577f":["索引与缓存","Index and cache"],"a4adf9e68edc":["广播域","Broadcast domains"],"af4273f61f7c":["共享信道","Shared channels"],"a0a05d2caaa6":["本地服务","Local services"],"a4f002a4ea7c":["排队延迟","Queueing delay"],"adcff4c3259e":["分层职责","Layer responsibilities"],"a4a06c6836fd":["业务确认","Application acknowledgement"],"a376e69c7f84":["连接的标识","Connection identity"],"a6af8ab0f6a0":["消息边界","Message boundaries"],"a72452910985":["地址规划","Address planning"],"aeb6f03dfec4":["可用接口数","Usable addresses"],"acb6709bf569":["前缀与地址总量","Prefix and block size"],"a72af37eb3ff":["多网络接口","Multiple interfaces"],"a94e99fbeee1":["等分示例","Equal-size blocks"],"abfe3d9cbd65":["预留与重叠","Reservations and overlap"],"a87ec8ee9b61":["IPv4 与 IPv6","IPv4 and IPv6"],"ac7286321a18":["网关地址","Gateway address"],"a5e16ef45d84":["租约与续期","Leases and renewal"],"a3b9b5bedf06":["重连后的会话","Session after reconnecting"],"a864953905b5":["配置生效时间","Configuration changes"],"a18991919040":["解析来源","Resolver identity"],"ac3637dd7c5a":["地址族的区别","Address families"],"aca570058ee6":["环境与读距","Read distance"],"a3eb68fc355a":["交互确认","User confirmation"],"a1be77b48989":["AWS 规则模型","AWS rule model"],"a75b1c935b16":["有状态的允许规则","Stateful allow rules"],"affcce0e21b5":["往返时间的含义","Meaning of round trips"],"a418198d5fe9":["连接与活动用户","Connections versus active users"],"aea569b53ab8":["应答与丢失","Replies and loss"],"a190ba61a81c":["实验结果的边界","Limits of lab results"],"af9f41acfb9a":["接口与应用","Interfaces and applications"],"a2a0b394d8b6":["样本的完整性","Sample completeness"],"a2565ab4a1fd":["策略对结果的影响","Effects of policy"],"a42fbb164b8d":["跨记录对照","Correlate records"],"a313a272cedd":["资源瓶颈","Resource bottlenecks"],"a24caa2db1e2":["规格与响应时间","Instance size and latency"],"a4d5dc448e76":["S3 对象","S3 objects"],"a4a0af8e7d04":["对象键与元数据","Object keys and metadata"],"ac6493f35799":["RDS 的职责","Role of RDS"],"a9b89f000456":["备份与补丁","Backups and patching"],"a9d13eef475c":["版本保留","Version retention"],"aa9e0ff14460":["ECR 镜像","ECR images"],"ad3f12932639":["审批与长期声明","Approved desired state"],"acf0fbf8406a":["自动协调与覆盖","Reconciliation"],"a386f88e11f6":["资源漂移","Resource drift"],"ad251be2eef9":["环境隔离","Environment separation"],"a9af405beaa8":["团队共享状态","Shared state"],"ae94970171c1":["重建时保护数据","Data across rebuilds"],"a0b00798503e":["最小权限","Least privilege"],"ad5902efcd93":["按任务分配上下文","Per-job contexts"],"a8493e91e22d":["提交与制品","Commits and artifacts"],"a6409922cb6b":["保存报告","Preserve reports"],"aecde9d1ab36":["发布边界","Release boundaries"],"af23e30a4e6a":["从用户期望出发","User expectations"],"a20b29f4abfe":["告警响应","Alert response"],"ad1246f1cab1":["有限缓冲","Bounded buffers"],"ae4aaf6a8f14":["过载策略","Overload policy"],"a8f3c19223bd":["身份与权限","Identity and permissions"],"a06ed99f00b7":["可信身份来源","Trusted identity"],"a8fa0757d845":["登录状态变化","Session changes"],"a00625316b26":["分数样例","Scoring anchors"],"aa08133bf2e9":["独立判断与分歧","Independent judgments"],"ad485ce365aa":["受控时钟","Controlled time"],"a6e09b132bc3":["清理模拟与计时器","Mock and timer cleanup"],"abd958d3dac6":["审查覆盖范围","Review coverage"],"ab49df62c4fb":["结果与提交版本","Results by revision"],"a8917f6535a4":["对齐时间线","Align timelines"],"a75ee4208600":["区分重复请求和渲染","Duplicate requests or renders"],"a53b04ab29a2":["构建与运行目标","Run destination"],"a86850035008":["平台与部署版本","Deployment target"],"a765b0936e57":["表单提交条件","Submission state"],"a9551f1866fa":["独立测试转换","Test state transitions"],"a1a8b558b3a7":["SwiftUI 声明","SwiftUI declaration"],"a3c3bb7de890":["返回列表","Return to a list"],"af78001c0a0a":["控制路径","Control the path"],"a6c6681db7e8":["目标类型","Destination type"],"a38e849acbba":["统一入口标识","Common identifiers"],"ab8d138ca73a":["UIKit 层级","UIKit hierarchy"],"ae16389401dc":["托管对象的归属","Managed objects"],"a5a6a9c71bf1":["跨上下文读取","Read across contexts"],"a68525c89fea":["重试与底层错误","Retries and underlying errors"],"a7f27e207d3f":["服务端错误文档","Error documents"],"a6c2a3f7380f":["测试用例与断言","Test cases and assertions"],"a223eeb24d97":["异步回调","Asynchronous callbacks"],"a66f2378765a":["跨平台验收","Platform checks"],"aedf437ee1cb":["原生能力替换","Platform-specific features"],"a85af8bf3d47":["巡检信息与隐私","Private inspection details"],"a75c6b2a6b90":["课程状态同步","Refresh course status"],"adde81544f28":["提取图像特征","Image features"],"a62b6070cf35":["学习对局特征","Game sequences"],"ac4a5a1f6d69":["卸货前查进度","Progress before unloading"],"a38f56914f14":["识别触发情境","Identify the trigger"],"af785a0eff48":["量出异常提前量","Earlier detection"],"a568be5f0961":["减少追问","Fewer follow-ups"],"ae43c0568faf":["比较替代渠道","Compare alternatives"],"aab391fa602c":["断网收货演练","Offline receiving"],"a03295ccb7cf":["纸面走查","Paper walkthrough"],"a45375753b77":["选择保真度","Choose fidelity"],"ab5ade06d615":["识别放弃原因","Reasons for dropping out"],"a0522b3bee68":["失败后的去向","Recovery paths"],"a23730442ae8":["首次成功","First success"],"ae20badd1dfc":["可重置的工单","Resettable ticket"],"ad1823d50938":["受影响的岗位","Affected roles"],"a7a5db1edcaa":["新旧报表并行","Run reports in parallel"]}
const routeIds=routes.slice(1).map(r=>r.s)
const groupsByCategory=A.d.cats.map((title,i)=>({id:i,title,items:routes.slice(1).filter(r=>r.c===i)})).filter(c=>c.items.length)
const unitName=g=>T(g.caption||g.t)
function river(index,done){
 const marks=[[20,150],[117,117],[212,130],[293,62],[399,29]]
 const d='M20 150 C75 152 66 119 117 117 S158 150 212 130 C277 107 225 64 293 62 S333 21 399 29'
 let contours='',points=''
 for(let j=-9;j<=11;j++){
  contours+=`<path d="${d}" transform="translate(${j*5},${j*8})" opacity="${(0.24-Math.abs(j)*.012).toFixed(3)}"/>`
 }
 for(const [i,[x,y]] of marks.entries()){
  const here=i===index
  points+=`<g transform="translate(${x} ${y})">${here?'<circle r="19" fill="#8bf6d0" fill-opacity=".18"/><circle r="28" stroke="#9bfad4" stroke-opacity=".28" fill="none"/>':''}<circle r="${here?8:5.4}" fill="${here?'#d9ffdd':done[i]?'#81f3c6':'#0f6357'}" stroke="${here?'#c2ffdf':'#a5e3cb'}" stroke-width="2.8"/>${here?'<circle r="3.3" fill="#087c64"/>':''}</g>`
 }
 return `<svg class="river71" viewBox="-10 -20 452 240" preserveAspectRatio="xMidYMid meet" aria-hidden="true" fill="none"><g stroke="#92e8cc" stroke-width=".82">${contours}</g><path d="${d}" stroke="#b6f0d6" stroke-width="1.7" stroke-dasharray="3 4" stroke-linecap="round"/>${points}</svg>`
}
const stageIndex=k=>stageOf[N[activeTopic(k)]?.g]??0
function resume(r){
 const top=D.focus(r)
 const last=settings.place?.id
 if(last&&N[last]?.s===r.s&&D.learnable(last)&&!completed(last)&&status(last)!=='skip'&&S.curr().trail[r.s])return last
 return top
}
function banner(r){
 const rootCourse=r===main,focus=resume(r),idx=stageIndex(focus),m=progress(r.keys),done=m.count===m.n
 const touched=!!(S.curr().trail[r.s]||m.count||m.learning),first=done?r.keys[0]:focus
 const count=pad(N[activeTopic(first)]?.i+1||1)
 const next=done?L('重新回顾','Review path'):touched?L('继续学习','Resume'):L('从这里开始','Start here')
 const summary=rootCourse?L('5 个阶段 · 12 个单元 · 118 节主课','5 stages · 12 units · 118 lessons'):L(r.groups.length+' 个单元 · '+r.n+' 个知识点 · '+r.q+' 项检查',r.groups.length+' units · '+r.n+' topics · '+r.q+' checks')
 const name=rootCourse?L('从客户需求到上线交付','From discovery to delivery'):T(r.t)
 const pct=pc(m.count,m.n)
 const doneStages=stages.map(s=>s.keys.every(completed))
 const image=river(rootCourse?idx:Math.min(4,Math.floor(pct/21)),doneStages)
 const prev=firstOf[r.s]||r.pivot
 const tally=`<span class="hero-count71"><span>${ta('已掌握','Mastered')}</span> <b>${m.count}</b><span> / ${m.n}</span></span>`
 const meta=rootCourse?'':`<div class="where71">${but('home','',icon('map',15)+L('学习主线','Main path'),'subtle71')}${icon('right',13)}${but('browse','',ta('专题索引','Topics'),'subtle71')}${icon('right',13)}<span>${val(A.d.cats[r.c])}</span></div>`
 const extra=!rootCourse?`<p class="lead71">${val(r.goal)}</p>`:''
 const origin=r!==main&&N[prev]?`<div class="route-source71">${icon('branch',16)}<span>${ta('主线入口','From the main path')}</span>${go(prev,esc(upperTitle(prev)),'quiet-link71')}</div>`:''
 return meta+`<section class="hero71${rootCourse?'':' sub71'}">${image}
 <div class="hero-copy71"><div class="hero-label71"><span>${rootCourse?L('FDE 交付主线','FDE DELIVERY'):L('专题学习','SPECIALTY')}</span><i></i>${summary}</div>
 <h1>${esc(name)}</h1>${extra}
 <div class="hero-action71">${go(first,esc(next)+icon('next',18),'primary71',' data-resume="1"')}${tally}<span class="hero-name71">${ta('第 '+count+' 课','Lesson '+count)}<span class="hero-sep71"> · </span>${esc(upperTitle(first))}</span></div></div>
 </section>${origin}`
}
function crumb(chip,root=false){return `<span class="smallcap71${root?' path-root':''}">${esc(chip)}</span>`}
function quick(id){
 const x=N[id],ok=completed(id)
 return but('mark',id,`<i>${ok?icon('check',13):''}</i>`,'quick71'+cls('checked71',ok),attr('aria-pressed',ok)+attr('title',ok?L('取消掌握','Remove mark'):L('标为已掌握','Mark as known'))+attr('aria-label',(ok?L('取消掌握','Remove mark'):L('标为已掌握','Mark as known'))+' · '+T(x.t)))
}
function leaf(id,focus,group='',child=false,source=''){
 const x=N[id],now=selected===id,at=now||(!selected&&focus===id),ok=completed(id)
 const n=x.children?.length||0,k=group+'|'+id,extra=is('depth',k)
 const label=ok?L('已掌握','Known'):at?L(selected?'正在读':'下一课',selected?'Reading':'Next'):status(id)==='learning'?L('在学','Active'):status(id)==='skip'?L('稍后','Later'):x.kind==='check'?L('自检','Check'):''
 const state=label?`<span class="tag71">${label}</span>`:''
 return `<li class="leaf71${cls('current71',at)}${cls('complete71',ok)}${cls('child71',child)}" data-node="${esc(id)}">
 <div class="leafrow71">${quick(id)}${go(id,`<small>${child?'↳':pad(x.local+1)}</small><span>${val(x.t)}${cues[id]?'<em class="cue71"> · '+val(cues[id])+'</em>':''}</span>${state}`,'lesson71',(now?' aria-current="page"':'')+(source?attr('data-parent',source):''))}
 ${n?but('deep',k,icon('branch',14)+n+icon('chev',13),'hasmore71',exp(extra)+labelDeep(n)):icon('right',14,'leaf-go71')}</div>
 ${n&&extra?`<ol class="nested71 reveal71">${x.children.map(t=>leaf(t,focus,group,true,id)).join('')}</ol>`:''}</li>`
}
function labelDeep(n){return label('展开 '+n+' 个深入主题','Show '+n+' in-depth topics')}
function lessonList(g,scope,origin=''){
 const focus=resume(by[g.s])
 let content=''
 for(const [i,part]of g.parts.entries()){
  const k=scope+'|'+part.entry
  const active=part.keys.includes(activeTopic(selected))
  const counts=progress(part.keys)
  const lead=g.parts.length>1?`<div class="part-head71"><span>${L('主干','Core')} · ${pad(N[part.entry].local+1)}–${pad(N[part.keys.at(-1)].local+1)}</span></div>`:''
  if(!part.opt){content+=lead+`<ol class="leaves71">${part.keys.map(id=>leaf(id,focus,scope,false,origin)).join('')}</ol>`;continue}
  const opened=is('optional',k)
  content+=`<div class="optional71${cls('hot71',active)}">
   ${but('optional',k,`${icon('branch',15)}<span>${L('选学','Optional')} · ${val(N[part.entry].t)}</span><small>${counts.count} / ${counts.n}</small>${icon('chev',16)}`,'opt-btn71',exp(opened))}
   ${opened?`<div class="reveal71"><div class="returnline71">${L('接在','From')} ${esc(upperTitle(part.from))}</div><ol class="leaves71">${part.keys.map(id=>leaf(id,focus,scope,false,origin)).join('')}</ol></div>`:''}</div>`
 }
 return content
}
function unit(g,scope='main',origin=''){
 const k=scope+'|'+g.id
 const opened=is('units',k),r=by[g.s],m=progress(g.keys),isMain=r===main
 const focus=selected||resume(r),active=N[focus]?.g===g.id
 const badge=m.count===m.n?icon('check',15):pad(g.j+1)
 const details=isMain?`<div class="unitdesc71">${val(g.t)}</div>`:g.need.length?`<div class="unitdesc71">${ta('建议先读','Before starting')}　${g.need.map(id=>go(id,esc(upperTitle(id)),'prereq71')).join(' · ')}</div>`:''
 const n=g.keys.length,complete=m.count===n,allOpen=!isMain&&g.parts.some(p=>p.opt)
 const optionalAll=allOpen&&g.parts.filter(p=>p.opt).every(p=>is('optional',scope+'|'+p.entry))
 const groupBtn=allOpen?but('unitall',k,(optionalAll?icon('collapse',14):icon('expand',14))+(optionalAll?ta('收起选学','Hide options'):ta('展开选学','Show options')),'part-switch71'):''
 const counter=!m.count&&isMain?L(n+' 节',n+' lessons'):m.count+' / '+n
 return `<div class="unit71${cls('open71',opened)}${cls('active-unit71',active)}${cls('finished71',complete)}" data-unit="${esc(k)}">
 ${but('unit',k,`<span class="badge71">${badge}</span><span class="unit-title71">${esc(unitName(g))}</span><span class="ucount71">${counter}</span>${icon('chev',17)}`,'unit-head71',exp(opened)+attr('aria-controls',markKey('unit',k)))}
 ${opened?`<div id="${markKey('unit',k)}" class="unit-body71 reveal71"><div class="unit-tip71">${details}${groupBtn}</div>${lessonList(g,scope,origin)}</div>`:''}</div>`
}
function progressCaption(keys){
 const m=progress(keys)
 return `<span class="count71${cls('completed71',m.count===m.n)}">${m.count===m.n?icon('check',13):''}${m.count}<span> / ${m.n}</span></span>`
}
function branchTitle(s){
 // Use concise labels in the previews and narrow breadcrumb. Full names stay in the opened map.
 const names={
  machine:['计算机基础','Computing'],collections:['数据结构','Structures'],solving:['算法','Algorithms'],browsercode:['JavaScript','JavaScript'],jvm:['JVM','JVM'],streams:['Scala','Scala'],memory:['C / C++','C / C++'],ownership:['Rust','Rust'],concurrent:['Go','Go'],process:['Linux','Linux'],batch:['Shell','Shell'],
  durable:['PostgreSQL','PostgreSQL'],documents:['文档数据库','Documents'],keyspace:['缓存','Cache'],retrieval:['搜索索引','Search'],datapipe:['数据工程','Pipelines'],metrics:['业务指标','Metrics'],dashboard:['Power BI','Power BI'],surface:['HTML / CSS','HTML / CSS'],webflow:['浏览器','Browser'],components:['React','React'],viewmodel:['Vue / Angular','Vue / Angular'],discoverable:['站点发布','Publishing'],
  webforms:['Django','Django'],phpsvc:['PHP','PHP'],jvmsvc:['Spring','Spring'],eventloop:['Node.js','Node.js'],distributed:['分布式系统','Distribution'],querygraph:['GraphQL','GraphQL'],jobs:['消息与队列','Messaging'],prediction:['机器学习','ML'],serving:['模型服务','Serving'],modelops:['MLOps','MLOps'],assistant:['岗位助手','Assistants'],
  network:['网络','Networking'],serviceedge:['边缘服务','Edge'],images:['容器','Containers'],provision:['Terraform','Terraform'],pipeline:['构建流水线','Builds'],overload:['性能与负载','Load'],cloudcheck:['云上值守','Cloud ops'],identity:['身份与权限','Access'],supply:['软件供应链','Supply chain'],modeltests:['AI 评测','AI evaluation'],review:['代码评审','Code review'],webspeed:['页面性能','Web speed'],
  androidapp:['Android','Android'],apple:['iOS / Swift','iOS / Swift'],hybrid:['跨端应用','Cross-platform'],render:['渲染','Rendering'],rooms:['多人会话','Multiplayer'],ledger:['账本','Ledgers'],visual:['交互设计','UX design'],
  sqlops:['SQL 查询','SQL queries'],frames:['Python 数据分析','Python data analysis'],revision:['Git 与 GitHub','Git & GitHub'],discovery:['现场研究','Field research'],outcomes:['交付收益','Measuring impact'],
  manuals:['技术写作','Technical writing'],models:['模型选择','Model selection'],scripting:['Python 与 Ruby','Python & Ruby'],
  grounded:['提示与检索','Prompts & retrieval'],tooluse:['智能体工具调用','Agent tools'],shipping:['发布与恢复','Releases & recovery'],checking:['测试与验收','Testing & acceptance'],
  infrastructure:['云资源','Cloud resources'],trustzone:['系统防护','System protection'],requests:['后端请求','Service requests'],
  contracts:['接口契约','API contracts'],statistics:['统计分析','Statistics'],cost:['架构取舍','Trade-offs'],copilot:['编程助手','Coding assistants'],boundaries:['系统边界','Boundaries']
 }
 return T(names[s]||by[s].t)
}
function attachBranch(s,scope,origin=''){
 const r=by[s],m=progress(r.keys)
 const src=origin||r.pivot||firstOf[s]
 return `<section class="branch-panel71 reveal71" data-attached="${esc(scope)}">
  <div class="branch-head71">${icon('branch',17)}<strong>${val(r.t)}</strong>${but('separate',s,ta('专题全貌','Full path')+icon('right',14),'branch-full71',attr('data-from',src))}
  </div><p>${val(r.goal)}</p>
  <div class="branch-list71">${r.groups.map(g=>unit(g,scope,src)).join('')}</div>
  <div class="afterbranch71">${but('list',s,ta('完整清单与任务','Checklist and tasks')+icon('right',14),'subtle71')}<span>${m.count} / ${m.n}</span></div>
 </section>`
}
function selectBranch(s,i,smallPreview=false){
 const k=i+'|'+s,focus=settings.activity===k
 return but('branch',k,(smallPreview?'':icon('branch',14))+`<span>${esc(smallPreview?branchTitle(s):T(by[s].t))}</span>${icon(focus?'minus':'plus',14)}`,'branch-choice71'+cls('opened71',focus),exp(focus)+attr('title',T(by[s].t)))
}
function branches(s){
 const display=is('branches',s.id)
 return `<aside class="branches71" aria-label="${ta('按需学习','Optional paths')}"><div class="dashed71"></div>
  <div class="branch-tag71">${icon('branch',15)} ${ta('选学专题','Side paths')}</div>
  <div class="branch-links71">${s.branches.slice(0,2).map(k=>selectBranch(k,s.id,true)).join('')}</div>
  ${but('branches',s.id,'<span class="branch-wide71">'+(display?ta('收起专题','Show fewer'):ta('全部 '+s.branches.length+' 个专题','All '+s.branches.length+' paths'))+'</span><span class="branch-short71">'+(display?ta('收起','Less'):ta('全部 '+s.branches.length,'All '+s.branches.length))+'</span>'+icon('chev',14),'branch-all71',exp(display)+label('展开或收起 '+s.branches.length+' 个选学专题','Toggle '+s.branches.length+' optional paths'))}
 </aside>`
}
function groupCard(s,focus){
 const opened=is('open',s.id),selectedNow=focus===s.id
 const m=progress(s.keys),ok=m.n===m.count
 const display=is('branches',s.id)
 const on=settings.activity.startsWith(s.id+'|')?settings.activity.split('|')[1]:''
 const focused=s.branches.includes(on)
 const title=`<span class="stage-name71">${val(s.name)}${selectedNow?`<small>${ta('当前','Current')}</small>`:''}</span>`
 const count=`<span class="stage-facts71">${L(s.groups.length+' 个单元 · '+m.n+' 节',s.groups.length+' units · '+m.n+' lessons')}</span>`
 const trigger=`<span class="stage-copy71">${count}${title}<span class="stage-goal71">${val(s.goal)}</span></span><span class="opener71">${icon('chev',20)}</span>`
 return `<li class="stage71${cls('unfold71',opened)}${cls('present71',selectedNow)}${cls('finish71',ok)}" data-phase="${s.id}">
 <div class="axis71">${but('phase',s.id,ok?icon('check',20):pad(s.id+1),'dot71',exp(opened)+attr('aria-label',T(s.name)))}</div>
 <article class="phase-card71">
 ${but('phase',s.id,trigger,'phase-head71',exp(opened))}
 ${m.count?`<div class="phase-count71">${trend(m.count,m.n)} ${progressCaption(s.keys)}</div>`:''}
 ${opened?`<div class="phase-details71 reveal71">${s.groups.map(g=>unit(g)).join('')}</div>`:''}
 </article>
 ${branches(s)}
 ${display||focused?`<div class="stage-attach71 reveal71">
 ${display?`<div class="all-label71">${ta('本阶段关联专题','Explore this stage')}<span>${s.branches.length}</span></div><div class="all-branches71">${s.branches.map(k=>selectBranch(k,s.id)).join('')}</div>`:''}
 ${focused?attachBranch(on,'branch-'+s.id+'-'+on,s.keys.find(k=>N[k].paths.includes(on))):''}</div>`:''}
 </li>`
}
function fully(r,scope){return r.groups.every(g=>is('units',scope+'|'+g.id)&&g.parts.every(p=>!p.opt||is('optional',scope+'|'+p.entry))&&g.keys.every(id=>!N[id].children?.length||is('depth',scope+'|'+id)))&&(r!==main||stages.every(s=>is('open',s.id)))}
function mapToolbar(r){
 const isMain=r===main,full=fully(r,isMain?'main':'route')
 const what=sheet?L('当前路线','Outline'):isMain?L('学习路线','Learning path'):L('单元目录','Units')
 const byModes=but('home','',icon('map',17)+ta('按顺序学','In order'),'switch71 on71',' aria-pressed="true"')+but('browse','',icon('grid',16)+ta('按分类查','By topic'),'switch71',' aria-pressed="false"')
 return `<div class="map-toolbar71">
 ${isMain&&!sheet?`<div class="modes71">${byModes}</div>`:`<div class="outline-caption71">${icon('list',17)}${esc(what)}</div>`}
 <div class="actions71">
 ${sheet?but('locate','',icon('focus',16)+ta('定位','Locate'),'subtle71'):''}
 ${but('all','',icon(full?'collapse':'expand',16)+ta(full?'全部收起':'全部展开',full?'Collapse all':'Expand all'),'subtle71',exp(full))}</div></div>`
}
function guideFoot(r){
 return `<section class="appendix71">
 ${but('list',r.s,icon('verify',16)+ta('完整清单与任务','All tasks & checks')+icon('right',14),'minor71')}
 ${but('docs',r.s,icon('book',16)+ta('相关文献','Readings')+icon('right',14),'minor71')}
 ${but('refs',r.s,icon('doc',16)+ta('路线参考来源','Path references')+icon('right',14),'minor71')}</section>
 <div class="end71"><span>FDE 7.1 · enoughnow</span>${but('nav','credits',ta('来源、许可与 AI 说明','Sources, license & AI'),'subtle71')}<a href="https://github.com/enoughnow/fde-map" target="_blank" rel="noopener noreferrer">GitHub ${icon('external',13)}</a></div>`
}
function recentBranch71(){
 const last=settings.place?.id
 if(!last||!D.learnable(last)||N[last]?.s===root||!by[N[last]?.s])return ''
 const r=by[N[last].s],target=resume(r)
 if(!N[target]||!S.curr().trail[r.s]||r.keys.every(completed))return ''
 const title=branchTitle(r.s)+' · '+upperTitle(target)
 return go(target,icon('branch',15)+`<small>${ta('继续专题','Resume topic')}</small><span>${esc(title)}</span>`+icon('next',16),'recent71',attr('title',title)+' data-resume="1"')
}
function mapHome(){
 const r=main,focus=selected&&samePath(selected,r)?selected:resume(r)
 const idx=stageIndex(focus)
 const other=selected&&N[selected]&&N[selected].s!==root
 const panelTitle=`<div class="path-name71">${ta('FDE 交付主线','FDE delivery path')}${progressCaption(r.keys)}</div>`
 return `<div class="sheet-map71">${sheet?panelTitle:banner(r)+recentBranch71()}${mapToolbar(r)}
 <ol class="flow71">${stages.map(s=>groupCard(s,other?Number(settings.activity.split('|')[0]):idx)).join('')}</ol>
 <div class="end-node71">${icon('flag',17)} <span>${ta('完成交付，复盘结果','Review delivery outcomes')}</span></div>${guideFoot(r)}</div>`
}
function topicMap(){
 const r=activeRoute()
 const headerBlock=sheet?`<div class="path-name71">${but('home','',icon('left',16),'subtle71',label('返回主线','Main path'))}<span>${val(r.t)}</span>${progressCaption(r.keys)}</div>`:banner(r)
 const rootKey=settings.origin||r.pivot||firstOf[r.s]
 const orient=r.need.length?`<div class="route-need71"><span>${ta('推荐先读','Before you begin')}</span>${r.need.map(k=>go(k,esc(upperTitle(k))+icon('right',13),'r-need71')).join('')}</div>`:''
 const links=r.follow.filter(k=>by[k]).map(k=>but('separate',k,val(by[k].t)+icon('right',14),'r-need71')).join('')
 return `<div class="topic-map71">${headerBlock}${mapToolbar(r)}
 ${settings.origin&&N[settings.origin]?go(settings.origin,icon('return',14)+ta('返回原课','Return')+' · '+esc(upperTitle(settings.origin)),'origin71'):''}
 ${orient}<div class="unit-tree71">${r.groups.map(g=>unit(g,'route',settings.origin)).join('')}</div>
 ${links?`<div class="route-need71 route-next71"><span>${ta('后续方向','Continue with')}</span>${links}</div>`:''}
 ${guideFoot(r)}</div>`
}
function inFilter(r,words){
 const pattern=A.norm(words)
 return !pattern||A.norm([...r.t,...r.goal,r.s,...(A.d.cats[r.c]||[])].join(' ')).includes(pattern)
}
function catalogue(){
 const filter=A.norm(catalogFilter)
 const selectedC=selected?by[N[selected]?.s]?.c:null
 const matches=groupsByCategory.map(c=>({...c,items:c.items.filter(r=>inFilter(r,filter))})).filter(c=>c.items.length)
 const intro=sheet?`<div class="path-name71">${ta('专题索引','Topic index')}${but('locate','',icon('focus',16)+ta('定位','Locate'),'subtle71')}</div>`:`<div class="cat-head71"><div><h1>${ta('专题索引','Topic index')}</h1><p>${L('18 个方向 · 73 条专题路线','18 fields · 73 specialty paths')}</p></div>
 <label class="filter71">${icon('search',18)}<input type="search" id="scope71" value="${esc(catalogFilter)}" placeholder="${ta('按路线名称筛选','Filter paths')}" aria-label="${ta('按路线名称筛选','Filter paths')}" autocomplete="off"></label></div>
 <div class="map-toolbar71"><div class="modes71">${but('home','',icon('map',17)+ta('按顺序学','In order'),'switch71')}${but('browse','',icon('grid',16)+ta('按分类查','By topic'),'switch71 on71',' aria-pressed="true"')}</div>
 ${but('cats','',icon('expand',15)+(settings.catalog.length>=groupsByCategory.length?ta('收起方向','Collapse'):ta('展开方向','Expand fields')),'subtle71')}</div>`
 const result=matches.map(c=>{
  const opened=is('catalog',c.id)||!!filter
  return `<section class="category71${cls('open71',opened)}${cls('hot71',selectedC===c.id)}" data-category="${c.id}">
   ${but('cat',c.id,`<i class="cat-ico71"><img src="${FDE.images['/art/s-c'+c.id+'.png']||''}" width="20" height="20" alt=""></i><b>${val(c.title)}</b><span>${L(c.items.length+' 条路线',c.items.length+' paths')}</span>${icon('chev',17)}`,'cat-btn71',exp(opened))}
   ${opened?`<div class="categories71 reveal71">${c.items.map(r=>{
    const on=is('topic',r.s),m=progress(r.keys)
    return `<div class="route-row71" data-route="${r.s}">${but('catalog-path',r.s,icon('right',15)+`<span>${val(r.t)}<small>${L(r.groups.length+' 个单元 · '+r.n+' 个知识点',r.groups.length+' units · '+r.n+' topics')}</small></span>`+progressCaption(r.keys),'topic-btn71',exp(on))}
     ${on?attachBranch(r.s,'cat-'+r.s):''}</div>`
   }).join('')}</div>`:''}</section>`
 }).join('')
 return `<div class="catalog71">${intro}<div id="groups71">${result||`<div class="empty71">${ta('没有匹配的路线。试试全局搜索。','No matching paths. Try global search.')}${but('nav','search',ta('全局搜索','Search'),'subtle71')}</div>`}</div>
 <div class="end71">${but('nav','paths',ta('查看全部路线与任务','All paths and tasks')+icon('next',15),'subtle71')}</div></div>`
}

// The original components own progress, notes, quizzes and exercises. Move those live
// components into the reading flow so every lesson still uses its original identifier.
function element(tag,style,content=''){
 const el=document.createElement(tag)
 el.className=style
 if(content)el.innerHTML=content
 return el
}
const blockTitle=(idx,zh,en,iconName='')=>`<div class="part71">${iconName?icon(iconName,19):'<span>'+idx+'</span>'}<h2>${ta(zh,en)}</h2></div>`
const external=(url,text,cl='')=>/^https?:\/\//i.test(url)?`<a class="${cl}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)}${icon('external',13)}</a>`:esc(text)
function makeBar(p,withPath,student,arriving){
 const k=p.p.id,v=p.data.v||{},track=student&&v.track,x=N[k]
 const m=p.p.m
 turn.hidden=!track
 bar.hidden=mapLike(p)
 if(bar.hidden){turn.replaceChildren();return}
 const context=student?(x.s===root?pad(stageIndex(k)+1)+' · '+T(stages[stageIndex(k)].short):T(by[x.s].t)):withPath?upperTitle(selected):''
 const compact=student&&x.s!==root?branchTitle(x.s):''
 const unit=student?unitName(G[x.g]):v.docView?L('双语文献','Library'):v.title||''
 const close=withPath?but('outline','',icon('x',20),'close71',label('关闭阅读并回到目录','Close reading and show the map')):''
 const up=withPath&&!student?L('返回课程','Lesson'):withPath?L('目录','Outline'):stack.length>1?L('返回','Back'):L('主线','Path')
 const backButton=but(withPath&&student?'outline':'back','',icon('left',17)+'<span>'+esc(up)+'</span>','bar-back71')
 const step=track?`<span class="step71">${track.current} / ${track.total}</span>`:''
 const font=m==='reader'?but('font','','Aa','font-btn71',label('切换字号','Change type size')):''
 const head=`<div class="ribbon71">${backButton}<div class="crumbs71${compact?' subcrumb71':''}" title="${esc([context,unit].filter(Boolean).join(' · '))}">${context?'<span>'+(compact?'<i>'+esc(compact)+'</i><b>'+esc(context)+'</b>':esc(context))+'</span>'+icon('right',14):''}<strong>${esc(unit)}</strong></div>${step}${font}${close}</div>`
 if(head!==bar.__key){bar.innerHTML=head;bar.__key=head}
 if(!track){turn.replaceChildren();turn.__key='';return}
 const t=track
 const prev=t.prev?but('prev',t.prev.id,icon('prev',17)+ta('上一节','Previous'),'prev71',attr('title',t.prev.name)):but('outline','',icon('map',17)+ta('目录','Map'),'prev71')
 const next=t.next?but(t.returnAfter?'return':'next',t.next.id,ta(t.returnAfter?'返回上级':'下一节',t.returnAfter?'Return':'Next')+icon('next',17),'next71',attr('title',t.next.name)):t.delay?but('along',t.delay,ta('稍后学','Deferred')+icon('next',17),'next71'):''
 const done=but('done',k,icon('check',18)+`<span>${esc(t.moveText)}</span>`,'action71')
 const content=`<div class="turn-inner71">${prev}${done}${next}</div>`
 if(content!==turn.__key){turn.innerHTML=content;turn.__key=content}
}
function decorateNotes(fresh){
 const lists=[['专题单元共读.csv','专题单元共读','Unit readings'],['阅读指引.csv','文献导读','Reading notes'],['课程页码索引.csv','讲义章节页码','PDF page guide'],['服务设计短引与出处.csv','服务设计原文','Service design sources'],['技术文献短引与出处.csv','技术原文与许可','Technical sources and licenses'],['THIRD_PARTY_NOTICES.txt','第三方声明','Third-party notices'],['许可分区.json','许可清单','License register']]
 const n=fresh.querySelector('.main')
 if(!n)return
 if(cur()?.p.m==='credits'&&location.protocol!=='file:'){
  const registers=element('section','registers71 guide-note71',`<h2>${ta('原文与许可清单','Reading and license registers')}</h2>${pairs(['每课的精读标有出处。单元共读提供这一组课的共同参考，部分关联课程由主题与关键词匹配。点击下方文件可下载清单。','Excerpts are credited on each lesson. Unit readings span a group of lessons. Some cross-links use topic and keyword matches. Download the registers below.'])}<div>${lists.map(([f,z,en])=>`<a href="./${esc(f)}" download="${esc(f)}">${ta(z,en)} <small>${f.split('.').pop().toUpperCase()}</small></a>`).join('')}</div>`)
  n.querySelector('.box')?.before(registers)
 }
 n.append(element('div','guide-note71',pairs(['展开的目录和当前知识点会保存在本机。选读讲义时仅在当前标签页中核验、提取和显示本地文件内容。关闭标签页或断开讲义即可释放文件。','The expanded outline and current lesson are stored on this device. A selected PDF is verified, read and displayed only inside this tab. Disconnect it or close the tab to release the file.'])+'<a href="./privacy.html" target="_blank" rel="noopener">'+ta('阅读隐私说明','Privacy details')+'</a>'))
}
function makeCard(p,fresh){
 const v=p.data.v,t=v.track,k=p.p.id,x=N[k]
 const old=fresh.querySelector('.s-reader'),practice=fresh.querySelector('#workshop')
 if(!old||!practice)return
 const card=element('article','knowledge71')
 card.dataset.lesson=k
 old.before(card)
 const move=(root,selector,target=card)=>{for(const n of root.querySelectorAll(selector))target.append(n)}
 move(old,'.s-origin')
 const h=element('section','intro71')
 const trackName=x.kind==='fusion'?L('深入学习','In depth'):x.kind==='check'?L('检查项','Checkpoint'):x.s===root?L('主线课程','Core lesson'):L('专题课程','Topic lesson')
 const index=x.kind==='fusion'?N[x.parent].i+1:x.i+1
 h.append(element('div','lecture-tag71',`<span>${trackName} · ${pad(index)}</span>${cues[k]?'<span>'+val(cues[k])+'</span>':''}${t.meta?'<span>'+esc(t.meta)+'</span>':''}`))
 const headline=old.querySelector('.s-headline')
 if(headline){
  const tt=headline.querySelector('.s-title')
  if(tt){tt.setAttribute('role','heading');tt.setAttribute('aria-level','1')}
  h.append(headline)
 }
 h.append(element('nav','read-nav71',[['idea71','核心概念','Idea'],['quotes71','原文精读','Excerpts'],['resources71','阅读指引','Reading'],['workshop','动手自检','Practice']].map(([a,b,c])=>but('guide',a,ta(b,c),'section-link71')).join('')))
 const story=old.querySelector('.s-story')
 const intro=element('section','core71',blockTitle('01','核心概念','Key idea'))
 intro.id='idea71'
 if(t.child){
  const contents=old.querySelectorAll('.s-nextlast>.segment')
  if(contents[0])intro.append(contents[0])
  for(let i=contents.length-1;i>0;i--)practice.prepend(contents[i])
 }else if(story)intro.append(story)
 const tip=element('div','value71')
 intro.append(tip)
 h.append(intro)
 card.append(h)
 const evidence=element('div','evidence71')
 evidence.dataset.key=k
 card.append(evidence)
 if(p.evidence71)showEvidence(p,card)
 else evidence.innerHTML=`<section class="excerpt71" id="quotes71">${blockTitle('02','原文精读','Close reading')}<div class="skeleton71" role="status">${ta('正在定位原文…','Locating excerpts…')}</div></section><section id="resources71"></section>`
 const areas=[...fresh.querySelectorAll('.main>.box')].filter(n=>!n.querySelector('[data-a=siblings]')&&n.compareDocumentPosition(practice)&Node.DOCUMENT_POSITION_PRECEDING)
 if(areas.length){
  const more=element('details','supplement71',`<summary>${icon('book',16)}${ta('本课全部参考资料','All lesson resources')}${icon('chev',15)}</summary>`)
  more.append(...areas);card.append(more)
 }
 if(t.deep?.length){
  const branch=element('section','explore71',`<div class="mini-head71">${icon('codebranch',16)}${ta('相关专题','Explore related topics')}</div>`)
  for(const d of t.deep)branch.insertAdjacentHTML('beforeend',but('inline-route',d.s,`<span>${esc(d.name||T(by[d.s].t))}</span><small>${by[d.s].keys.length} ${ta('节','lessons')}</small>${icon('chev',17)}`,'explore-btn71',exp(false)+attr('aria-controls','expand-'+d.s))+`<div id="expand-${esc(d.s)}" class="inside71" hidden></div>`)
  card.append(branch)
 }
 practice.classList.add('practice71')
 practice.prepend(element('div','practice-lead71',blockTitle('04','动手自检','Test your understanding')+'<div class="checkpoint71"></div>'))
 card.append(practice)
 const end=element('section','further71')
 move(old,'.s-flow',end)
 old.querySelector('.s-nextwrap .s-buttons')?.remove()
 move(old,'.s-nextwrap,.s-readerfoot',end)
 card.append(end)
 old.remove()
 fresh.querySelector('.s-afterwork')?.remove()
 if(p.evidence71)showPrompts(card,p.evidence71)
}
function showPrompts(card,{focus,check}){
 const note=card.querySelector('.checkpoint71')
 if(note)note.innerHTML=check?icon('verify',19)+'<div>'+pairs(check)+'</div>':''
 const tip=card.querySelector('.value71')
 if(tip)tip.innerHTML=focus?`<strong>${ta('交付要点','In the field')}</strong>${pairs(focus)}`:''
}
async function getGuides(){
 if(!guideCache)guideCache=FieldApp.file('static/readings.df0f2b6aca3f.bin').then(r=>r.arrayBuffer()).then(bytes=>A.decode(bytes))
 return guideCache
}
async function quoteData(q,m){
 if(q[0]==='u'){
  const ref=m.gov[q[1]]
  const info=ref.credit?ref:{credit:'GOV.UK Service Manual · © Crown copyright',rights:'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',license:'OGL v3.0',u:ref.u}
  return {kind:'public',k:'u.'+q[1],title:ref.t,values:ref.v,section:ref.sec?[ref.sec,ref.sec]:null,info,b:ref}
 }
 if(typeof q[0]==='number'){
  const b=m.books[q[0]],k=b.k
  const [info,rows]=await V.doc('b.'+k)
  const row=rows[q[1]],section=rows[q[2]]
  if(!row?.[1]||!row[2])throw Error('Excerpt not found')
  return {kind:'book',k,index:q[1],title:N['b.'+k].t,values:row.slice(1,3),section:section?.slice(1,3),info,b,page:q[3]}
 }
 const key=q[1],node=N[key],c=await V.route(node.s)
 return {kind:q[0],k:key,title:cues[key]?node.t.map((t,i)=>t+' · '+cues[key][i]):node.t,values:c.a[key].slice(0,2),route:by[node.s].t}
}
function textJump(q,name,cl=''){
 if(q.kind==='public')return `<a class="${cl}" href="${esc(q.info.u)}" target="_blank" rel="noopener noreferrer">${name}</a>`
 if(q.kind==='book')return `<a class="${cl}" href="#read/${esc(q.k)}/${q.index}" data-u="read" data-k="${esc(q.k+'|'+q.index)}">${name}</a>`
 if(q.kind==='x')return but('learn',q.k,name,cl)
 return go(q.k,name,cl)
}
function quoteFlip(b){
 const fig=b.closest('figure')
 const en=fig.dataset.in!=='en'
 fig.dataset.in=en?'en':'zh'
 b.textContent=en?'中文':'English'
 const lang=fig.querySelector('.source-lang71')
 if(lang)lang.textContent=en?' · English':' · '+L('中译','Chinese translation')
 b.setAttribute('aria-label',en?'切换至中文':'Show English')
}
function from(q){
 return ['book','public'].includes(q.kind)?L('文献','Article'):q.kind==='x'?L('FDE Atlas 实训','FDE Atlas workshop'):L('本站课程','Course excerpt')
}
function citation(q){
 const pd=q.kind==='public',book=q.kind==='book'||pd
 const credits=book?`<span>${esc(q.info.credit)} · ${external(q.info.rights,q.info.license,'license71')}</span>`:`<span>${q.kind==='x'?'FDE Atlas':'FDE'} · enoughnow · ${val(q.route)}</span>`
 const place=!book?'':(q.section?' · '+val(q.section):'')+(pd?'':' · ¶'+String(q.index+1))
 const lang=S.curr().lang
 const source=book?L('原文出处','Original source'):L('打开原课','Open lesson')
 const label=lang==='en'?'中文':'English'
 return `<figure class="extract71" data-book="${book}" data-in="${lang}">
  <div class="fig-top71">${icon('quote',16)}<span>${from(q)}${book?(both()?' · '+ta('中译 / 英文原文','Translation / original'):'<span class="source-lang71">'+(lang==='en'?' · English':' · '+L('中译','Chinese translation'))+'</span>'):''}</span>${!both()?but('extract','',label,'flip71',attr('aria-label',lang==='en'?'切换至中文':'Show English')):''}</div>
  <blockquote><p lang="zh-CN">${esc(q.values[0])}</p><p lang="en">${esc(q.values[1])}</p></blockquote>
  <figcaption>${textJump(q,val(q.title)+icon(pd?'external':'right',14),'quote-src71')}<span>${place.replace(/^ · /,'')}</span>${credits}${pd?ta('中文为本站译文，沿用原许可。','Chinese translation under the source license.'):book?external(q.info.u,source,'original71'):''}</figcaption>
 </figure>`
}
function documentGuide(q){
 if(q.kind==='public')return `<article class="rec71"><div class="rec-name71">${icon('doc',19)}${textJump(q,val(q.title)+icon('external',14),'rec-title71')}</div><div class="rec-meta71">${q.b.credit?esc(q.info.credit):'GOV.UK'} · ${ta('英文原文','English original')}${q.section?' · '+val(q.section):''}</div>${pairs(q.b.g,'rec-purpose71')}</article>`
 const page=q.page&&q.b.paper?external('https://arxiv.org/pdf/'+q.b.paper+'#page='+q.page,L('PDF 第 '+q.page+' 页','PDF p. '+q.page),'page-link71'):''
 const section=q.section?val(q.section)+' · ':''
 const eta=L('约 '+q.b.m[0]+' 分钟','~'+q.b.m[1]+' min')
 return `<article class="rec71"><div class="rec-name71">${icon('doc',19)}${textJump(q,val(q.title),'rec-title71')}</div>
 <div class="rec-meta71">${esc(eta)} · ${q.info.partial?ta('站内节选','Local selection'):ta('站内版','Local text')} · ${section}¶${q.index+1}</div>
 ${pairs(q.b.g,'rec-purpose71')}
 <div class="rec-links71">${textJump(q,ta('定位原段','Read in context')+icon('next',14),'to-article71')}${page}${external(q.info.u,L('原站','Source'),'publisher71')}</div></article>`
}
function pathGuide(item){
 const {source,role,route}=item
 if(!source||!role)return ''
 const url=new URL(source)
 const name=url.hostname.replace(/^www\./,'')
 return `<article class="rec71 pathguide71"><div class="rec-name71">${icon('book',18)}${external(source,name,'rec-title71')}</div>
 <div class="rec-meta71">${val(route)} · ${ta('专题参考','Path reference')}</div>
 ${pairs(role[0],'rec-purpose71')}
 <details class="route-check71"><summary>${ta('带着这个问题读','Question to take with you')}</summary>${pairs(role[1],'rec-purpose71')}</details></article>`
}
function guideBook(p){
 const slot=host.querySelector('.doc-guide71')
 if(!slot||!N[p.p.id]?.bin)return
 const run=g=>{
  if(!slot.isConnected||p!==cur())return
  const b=g.books.find(b=>'b.'+b.k===p.p.id)
  if(!b)return
  slot.innerHTML=`<div class="fig-top71">${icon('book',18)}${ta('阅读指引','Reading guide')} · ${ta('约 '+b.m[0]+' 分钟','~'+b.m[1]+' min')}${b.paper?external('https://arxiv.org/pdf/'+b.paper,'PDF','page-link71'):''}</div>${pairs(b.g,'rec-purpose71')}`
  slot.hidden=false
 }
 getGuides().then(run).catch(()=>{})
}
function showEvidence(p,card){
 const box=card.querySelector('.evidence71')
 const {quotes,pdfs}=p.evidence71
 const used=new Set(),docs=quotes.filter(q=>['book','public'].includes(q.kind)&&!used.has(q.k)&&used.add(q.k))
 const extra=!docs.length&&!pdfs.length?pathGuide(p.evidence71):''
 const heading=p.evidence71.unit?['单元共读','Unit reading']:docs.length?['原文精读','Close reading']:['关联精读','Related excerpts']
 const control=card.querySelector('[data-k=quotes71]')
 if(control)control.textContent=T(heading)
 box.innerHTML=`<section class="excerpt71" id="quotes71">${blockTitle('02',...heading)}
   ${p.evidence71.unit?`<div class="read-question71"><span>${esc(unitName(G[N[p.p.id].g]))}</span>${pairs(p.evidence71.unit)}</div>`:''}
   ${quotes.map(citation).join('')}
  </section><section class="reading71" id="resources71">${blockTitle('03','阅读指引','Reading guide')}
  ${handoutCards(pdfs)}${docs.map(documentGuide).join('')}${extra}
  </section>`
 showPrompts(card,p.evidence71)
}
async function fillCard(p){
 const card=host.querySelector('.knowledge71')
 if(!card)return
 if(p.evidence71){hydrateFiles(card,p);return}
 if(p.loading71)return
 const id=p.p.id
 p.loading71=true
 try{
  const g=await getGuides()
  const r=g.cards[id],x=N[id]
  const pdfs=[id,...x.children||[]].filter(k=>g.pdf[k]).map(k=>({...g.pdf[k],key:k,file:g.files[g.pdf[k].kind]}))
  const unit=r.some(item=>item.at(-1)==='unit')?g.unit[x.g]:null
  const quotes=await Promise.all(r.map(item=>quoteData(item.at(-1)==='unit'?item.slice(0,-1):item,g)))
  p.evidence71={quotes,pdfs,unit,check:g.checks[id],focus:g.focus[id],source:g.sources[x.s],role:g.role[x.s],route:by[x.s].t}
  if(cur()!==p)return
  const current=host.querySelector('.knowledge71')
  if(!current||current.dataset.lesson!==id)return
  showEvidence(p,current)
  hydrateFiles(current,p)
 }catch(err){
  if(cur()!==p)return
  const placeholder=host.querySelector('.evidence71')
  if(!placeholder)return
  placeholder.innerHTML=`<div class="guide-note71">${ta('这节课的引文尚未加载，正文与练习仍可阅读。','Excerpts could not be loaded. The lesson and exercise are available.')} ${but('retry-guides','',ta('重新加载','Retry'),'link-btn71')}</div>`
  console.warn('Reading guide unavailable',err?.message||'')
 }finally{p.loading71=false}
}

// No private PDF text or binary is shipped. Local files stay in memory in the current tab.
// Verify each chunk before asking the optional parser to read selected pages.
const attached71=new Map(),picks71=new Map(),openings71=new Map()
const handoutTitle=kind=>kind==='ai'?L('腾讯云 · 人工智能前沿部署工程师','Tencent Cloud · AI FDE'):L('腾讯云 · ADP 前沿部署工程师','Tencent Cloud · ADP FDE')
const chapterInfo=a=>L('第 '+a.n+' 节 · 第 '+a.p+' 页起','Section '+a.n.replace(' 上',' (1)').replace(' 中',' (2)').replace(' 下',' (3)')+' · p. '+a.p)
function handoutGroup(rows){
 const a=rows[0],title=handoutTitle(a.kind)
 return `<article class="rec71 paper71" data-edition="${a.kind}">
  <div class="rec-name71">${icon('doc',19)}<strong>${esc(title)}</strong><small>PDF · ${a.file.pages} ${ta('页','pp.')}</small></div>
  ${rows.map((x,i)=>`<div class="handout-topic71" data-handout="${x.key}">
   <div class="rec-meta71">${esc(chapterInfo(x))}</div>
   ${rows.length>1?'<strong class="topic-name71">'+val(N[x.key].t)+'</strong>':''}
   ${pairs(x.g,'rec-purpose71')}
   <div class="local-quotes71" aria-live="polite"></div>
  </div>`).join('')}
  <div class="rec-links71 file-links71">${fileControls(a)}</div>
  <div class="file-note71">${ta('选取自己的讲义即可在这里读原句。仅在本机处理。','Choose your copy to reveal passages here. The file stays on this device.')}</div>
 </article>`
}
function handoutCards(rows){
 const kinds=[...new Set(rows.map(x=>x.kind))]
 return kinds.map(kind=>handoutGroup(rows.filter(r=>r.kind===kind))).join('')
}
function fileControls(a){
 const item=attached71.get(a.kind),u=a.file.url
 const busy=picks71.has(a.kind)
 const control=item?`<a href="${esc(item.url+'#page='+a.p)}" target="_blank" rel="noopener" class="to-article71">${ta('打开本机讲义','Open local PDF')}${icon('external',13)}</a>${but('disconnect-pdf',a.kind,ta('断开','Disconnect'),'publisher71')}`:
 but('pdf',a.key,busy?ta('正在核验…','Verifying…'):icon('plus',15)+ta('选取本机讲义','Select local PDF'),'to-article71',busy?' disabled':'')
 return control+external(u,L('课程官网','Course site'),'publisher71')
}
async function digest71(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')}
async function verified71(f,info,feedback){
 if(f.size!==info.size||!info.segments?.length)return false
 for(const [i,sum]of info.segments.entries()){
  const bytes=await f.slice(i*4194304,(i+1)*4194304).arrayBuffer()
  if(await digest71(bytes)!==sum)return false
  feedback(i+1,info.segments.length)
 }
 return true
}
function disconnectPdf(kind){
 const old=attached71.get(kind)
 if(old){
  attached71.delete(kind);URL.revokeObjectURL(old.url)
  old.task?.destroy()?.catch(()=>{})
  old.pages?.clear()
 }
 const p=cur()
 if(lessonLike(p)&&p.evidence71)hydrateFiles(host,p)
}
function openPdf(k,b){
 const a=cur()?.evidence71?.pdfs?.find(c=>c.key===k)
 if(!a||picks71.has(a.kind))return
 const input=element('input','pick-pdf71')
 input.type='file';input.accept='application/pdf,.pdf';input.hidden=true
 const note=b.closest('.paper71').querySelector(':scope > .file-note71')
 input.addEventListener('cancel',()=>input.remove(),{once:true})
 input.addEventListener('change',async()=>{
  const file=input.files?.[0];input.remove()
  if(!file)return
  const kind=a.kind
  if(picks71.has(kind))return
  picks71.set(kind,1)
  b.disabled=true
  let msg=''
  try{
   if(!crypto.subtle)throw Error('CONTEXT')
   const ok=await verified71(file,a.file,(i,n)=>{b.textContent=L('核验 ','Checking ')+i+' / '+n})
   if(!ok){
    msg=L('版本不符。请选取《'+handoutTitle(kind)+'》'+a.file.pages+' 页版。未保留该文件。','Edition mismatch. Select the '+a.file.pages+'-page '+handoutTitle(kind)+' handout. Nothing was retained.')
    return
   }
   disconnectPdf(kind)
   attached71.set(kind,{file,url:URL.createObjectURL(file),pages:new Map()})
  }catch(_){
   msg=L('未能核验文件。请在安全连接中重试，或按页码在阅读器中打开。','Could not verify the file. Use a secure connection, or open the listed page in your reader.')
  }finally{
   picks71.delete(kind)
   const p=cur()
   if(p?.evidence71)hydrateFiles(host,p)
   if(note.isConnected&&msg){note.textContent=msg;note.classList.add('warning71')}
  }
 },{once:true})
 document.body.append(input);input.click()
}
async function handoutDoc(item){
 const pdf=await import(new URL('static/pdf.9a0ae33eea19.js',document.baseURI).href)
 pdf.GlobalWorkerOptions.workerSrc=new URL('static/pdf-worker.b718e07028e1.js',document.baseURI).href
 const file=item.file,windowSize=262144
 class LocalRange extends pdf.PDFDataRangeTransport{
  requestDataRange(start,end){
   file.slice(start,end).arrayBuffer().then(b=>{
    if(!this.stopped)this.onDataRange(start,new Uint8Array(b))
   }).catch(()=>{item.task?.destroy()})
  }
  abort(){this.stopped=true}
 }
 const bytes=new Uint8Array(await file.slice(0,windowSize).arrayBuffer())
 const range=new LocalRange(file.size,bytes)
 if(![...attached71.values()].includes(item))throw Error('Disconnected')
 item.task=pdf.getDocument({range,rangeChunkSize:windowSize,isEvalSupported:false,disableAutoFetch:true,disableStream:true,verbosity:0,useWorkerFetch:false,disableFontFace:true,useSystemFonts:false,stopAtErrors:false,enableXfa:false})
 return item.task.promise
}
async function pageText(item,n){
 item.doc=item.doc||handoutDoc(item)
 const doc=await item.doc
 const page=await doc.getPage(n)
 const {items}=await page.getTextContent()
 const text=items.map(x=>x.str||'').join('').normalize('NFC').replace(/[\u200b\ufeff]/gu,'')
 page.cleanup()
 return text
}
async function excerptOf(item,span){
 const [n,i,j,sum]=span
 if(!item.pages.has(n))item.pages.set(n,pageText(item,n))
 const source=await item.pages.get(n)
 // Use whitespace-free offsets for matching but retain spaces within English text.
 const chars=Array.from(source),pos=[]
 for(let at=0;at<chars.length;at++)if(!/\s/u.test(chars[at]))pos.push(at)
 const phrase=chars.slice(pos[i],pos[j-1]+1).join('').replace(/\s+/gu,' ')
 const value=phrase.replace(/\s/gu,'')
 if((await digest71(new TextEncoder().encode(value))).slice(0,16)!==sum)throw Error('Page mismatch')
 return phrase.replace(/([\p{Script=Han}，。、；：！？（）《》]) | (?=[\p{Script=Han}，。、；：！？（）《》])/gu,(_,v)=>v||'')
}
async function localQuotes(box,item,a){
 box.innerHTML=`<div class="file-note71">${ta('正在本机定位讲义原句…','Locating the passages on this device…')}</div>`
 try{
  const rendered=await Promise.all(a.spans.map(async span=>{
   const phrase=await excerptOf(item,span)
   return `<figure class="local-quote71"><blockquote lang="zh-CN">${esc(phrase)}</blockquote><figcaption><a href="${esc(item.url+'#page='+span[0])}" target="_blank" rel="noopener" class="to-article71">${ta('本机讲义原文 · 第 ','Local handout · p. ')}${span[0]}${ta(' 页','')}${icon('external',12)}</a></figcaption></figure>`
  }))
  if(box.isConnected&&attached71.get(a.kind)===item)box.innerHTML=rendered.join('')
 }catch(_){
  if(box.isConnected&&attached71.get(a.kind)===item)box.textContent=L('此设备无法提取原句。请打开讲义，按上方页码查看。','Text extraction is unavailable. Open the handout at the listed page.')
 }
}
function hydrateFiles(card,p){
 const rows=p.evidence71?.pdfs||[]
 for(const a of rows){
  const tile=card.querySelector('[data-handout="'+a.key+'"]')
  if(!tile)continue
  const item=attached71.get(a.kind)
  const group=tile.closest('.paper71')
  const box=tile.querySelector('.local-quotes71')
  if(item)localQuotes(box,item,a)
  else box.replaceChildren()
  if(group.querySelector('[data-handout]')!==tile)continue
  group.querySelector('.file-links71').innerHTML=fileControls(a)
  const note=group.querySelector(':scope > .file-note71')
  note.textContent=item?L('讲义已在本机打开，关闭标签页后自动断开。','Loaded locally for this tab only.'):L('选取自己的讲义即可在这里读原句。仅在本机处理。','Choose your copy to reveal passages here. The file stays on this device.')
  note.classList.remove('warning71')
 }
}
window.addEventListener('pagehide',e=>{
 if(!e.persisted)for(const item of attached71.values())URL.revokeObjectURL(item.url)
})

// Navigation keeps the URL shareable while keeping the learner's actual trail private.
window.addEventListener('FDEreset71',()=>{
 Object.assign(settings,blank());selected=lastAnchor=rendered=''
 for(const k of Array.from(attached71.keys()))disconnectPdf(k)
 try{localStorage.removeItem(store71)}catch(_){}
})
function resetMenus(){
 if(menu.hidden)return
 menu.hidden=true
 const trigger=header.querySelector('[data-u=more]')
 trigger?.setAttribute('aria-expanded','false')
}
function openMenu(){
 if(!menu.hidden){resetMenus();return}
 const rows=[
 ['paths','map','全部路线与任务','All paths and tasks'],['missions','compass','情境任务','Scenarios'],
 ['audit','verify','检查清单','Checks'],['field','flag','交付实战','Fieldwork'],['tools','tools','实战工具','Toolkit'],
 ['history','clock','学习记录与收藏','Progress & bookmarks'],['settings','settings','备份与设置','Backup & settings'],['credits','doc','来源与许可','Sources & licenses']]
 menu.innerHTML=`<div class="menu-list71">${rows.map(([k,i,z,e])=>but('nav',k,icon(i,17)+ta(z,e),'navmore71')).join('')}
 ${header.querySelector('.link7')&&small()&&mapLike(cur())?but('share','',icon('external',17)+ta('分享当前页面','Share this page'),'navmore71'):''}
 ${but('offline','',icon('layers',17)+ta('安装与离线阅读','Install & read offline'),'navmore71')}<a class="navmore71" href="https://github.com/enoughnow/fde-map" target="_blank" rel="noopener noreferrer">${icon('codebranch',17)}GitHub ${icon('external',14)}</a></div>`
 menu.hidden=false;header.querySelector('[data-u=more]')?.setAttribute('aria-expanded','true')
 menu.querySelector('button')?.focus({preventScroll:true})
}
function prepare(p,url,op){
 if(!p)return
 resetMenus()
 if(mapLike(p)||sheet){p.flowScroll=way.scrollTop;p.space71={...space};p.selected71=selected;p.filter71=catalogFilter}
 if(mapLike(p))lastClose={top:way.scrollTop,key:lastAnchor,area:{...space},nav:p.nav}
}
function anchor(k,side=false){
 if(!k||!way.isConnected||way.hidden)return
 const row=Array.from(way.querySelectorAll('[data-node]')).find(n=>n.dataset.node===k)
 if(!row)return
 const p=way.getBoundingClientRect(),r=(row.querySelector('.leafrow71')||row).getBoundingClientRect(),h=side?114:70
 if(r.top<p.top+h||r.bottom>p.bottom-40||!r.width){
  way.scrollTop+=r.top-p.top-(side?Math.max(126,p.height*.34):Math.max(50,p.height*.3))
 }
}
function jumpTo(el,animated=true,gap=14){
 if(!el)return
 const rect=el.getBoundingClientRect(),parent=way.getBoundingClientRect()
 if(rect.top>=parent.top+gap&&rect.bottom<parent.bottom-35)return
 const y=Math.max(0,way.scrollTop+rect.top-parent.top-gap)
 way.scrollTo({top:y,behavior:animated&&!reduce()?'smooth':'instant'})
}
function phaseSpace(s){
 return {type:'route',s}
}
function revealLesson(k,force=false){
 const raw=N[k]
 if(!raw||!D.learnable(k))return
 const id=activeTopic(k),x=N[id],r=by[x.s],g=G[x.g]
 let scope='main'
 if(x.s===root){
  space={type:'home',s:root};set('open',stageOf[x.g],true)
 }else if(space.type==='catalog'){
  scope='cat-'+r.s
  if(catalogFilter&&force&&!inFilter(r,catalogFilter))catalogFilter=''
  set('catalog',r.c,true);set('topic',r.s,true)
 }else if(space.type==='home'&&settings.activity.split('|')[1]===x.s){
  const seq=settings.activity.split('|')[0]
  scope='branch-'+seq+'-'+r.s
 }else{
  space=phaseSpace(x.s);scope='route'
 }
 activeScope=scope
 set('units',scope+'|'+x.g,true)
 if(x.opt)set('optional',scope+'|'+x.entry,true)
 if(raw.kind==='fusion')set('depth',scope+'|'+id,true)
}
function openLesson(k,source,historyMode){
 const x=N[k]
 if(!x)return
 const p=cur(),trail=p.p.chain||[]
 const origin=source&&D.learnable(source)&&N[source]?.s!==x.s?source:''
 let chain=origin?[...trail,origin].slice(-8):((lessonLike(p)&&N[p.p.id]?.s===x.s)||mapLike(p))?trail:[]
 if(x.s===root&&!origin&&x.kind!=='fusion')chain=[]
 lastAnchor=k
 const replace=historyMode==='replace'||(lessonLike(p)&&historyMode!=='push'&&!origin)
 goto({m:'reader',s:x.s,id:k,q:chain.join(',')},replace)
}
function homeMap(){
 if(sheet&&stack.slice(0,-1).some(mapLike))return closeReader(true,true)
 if(mapLike(cur())&&space.type==='home'){way.scrollTo({top:0,behavior:reduce()?'instant':'smooth'});return}
 goto({m:'map',s:root})
}
function changeSpace(type,s){
 const group=s||root
 if(type==='catalog'){
  if(mapLike(cur())&&space.type==='catalog'){way.scrollTo({top:0});return}
  return goto({m:'map',s:root,id:'browse'})
 }
 if(type==='route'&&by[group])return goto({m:'map',s:group})
 homeMap()
}
function closeReader(all=false,home=false){
 const p=cur()
 if(p.p.editing&&String(p.p.draft||'')!==String(p.data.v?.note||'')&&!confirm(L('笔记尚未保存。离开并放弃草稿？','Leave and discard your unsaved note?')))return
 const prev=stack[stack.length-2]
 if(home&&space.type!=='home')return goto({m:'map',s:root},true)
 if(!all&&prev&&(!sheet||!lessonLike(p)||!lessonLike(prev)))return back()
 if(!all&&prev&&lessonLike(prev)&&lessonLike(p))return back()
 const n=stack.slice(0,-1).map(mapLike).lastIndexOf(true)
 if(n>=0)return wx.navigateBack({delta:stack.length-1-n})
 if(prev&&!all)return back()
 const x=N[selected||p.p.id]
 if(x?.g&&by[x.s]&&G[x.g])return goto({m:'map',s:x.s,g:x.g,at:x.id},true)
 goto({m:'map',s:root},true)
}
function handle(action,k,button){
 const p=cur(),v=p.data.v||{},x=N[p.p.id]
 if(action!=='more')resetMenus()
 const sign=button?.hasAttribute('aria-expanded')?button.getAttribute('aria-expanded')==='true':false
 const scope=space.type==='home'?'main':'route'
 const zone=button?.closest('#root')?'reader':'map'
 const parts=k.split('|'),nodeKey=parts[1],local=parts[0]
 let target,highlight=false,nudge=false
 switch(action){
  case 'home':return homeMap()
  case 'browse':return changeSpace('catalog')
  case 'nav':return tap('nav',k)
  case 'more':return openMenu()
  case 'lang':return tap('lang')
  case 'font':return tap('font')
  case 'share':return header.querySelector('.link7')?.click()
  case 'offline':return FieldApp.open()
  case 'back':return closeReader()
  case 'outline':return closeReader(true)
  case 'save':return tap('fav',k)
  case 'prev':return tap('sPrev',k)
  case 'next':return tap('sNext',k)
  case 'done':return tap('sDone')
  case 'learn':return tap('enter',k)
  case 'along':return tap('sAlong',k)
  case 'return':return tap('sReturn')
  case 'notes':return tap('edit')
  case 'docs':return goto({m:'docs',s:k})
  case 'refs':return goto({m:'refs',s:k})
  case 'list':return goto({m:'map',s:k,id:'full'})
  case 'separate':{
   if(!by[k])return
   const parent=button.dataset.from||''
   settings.origin=D.learnable(parent)?parent:'';save()
   return goto({m:'map',s:k,q:settings.origin})
  }
  case 'open':{
   if(!N[k])return
   if(!D.learnable(k))return tap('enter',k)
   const source=button.dataset.parent||''
   if(button.dataset.resume)revealLesson(k,true)
   if(sheet&&zone==='map'&&p.p.id===k){window.scrollTo({top:0,behavior:reduce()?'instant':'smooth'});return}
   return openLesson(k,source,zone==='reader'?'push':undefined)
  }
  case 'mark':{
   markTick++
   return tap('quick',k)
  }
  case 'phase':{
   const on=fold('open',k)
   if(!on){if(settings.activity.startsWith(k+'|'))settings.activity='';set('branches',k,false)}
   target='.stage71[data-phase="'+k+'"]';nudge=on
   if(mapLike(p))p.p.flowURL=on?'#stage/'+(+k+1):''
   break
  }
  case 'branches':{
   const show=fold('branches',k)
   if(!show&&settings.activity.startsWith(k+'|')){
    settings.activity=''
    if(mapLike(p))p.p.flowURL=is('open',k)?'#stage/'+(+k+1):''
   }
   target='.stage71[data-phase="'+k+'"] .stage-attach71'
   nudge=show;break
  }
  case 'branch':{
   if(!by[nodeKey])return
   settings.activity=settings.activity===k?'':k
   if(mapLike(p))p.p.flowURL=settings.activity?'#branch/'+(+local+1)+'-'+nodeKey:is('open',local)?'#stage/'+(+local+1):''
   if(settings.activity){
    const q=resume(by[nodeKey])
    set('units','branch-'+local+'-'+nodeKey+'|'+N[q].g,true)
    target='[data-attached="branch-'+local+'-'+nodeKey+'"]';nudge=true
   }
   break
  }
  case 'all':{
   const r=activeRoute(),open=!fully(r,scope)
   if(r===main){
    for(const s of stages)set('open',s.id,open)
    if(!open){settings.activity='';settings.branches=[]}
   }
   for(const g of r.groups){
    set('units',scope+'|'+g.id,open)
    for(const part of g.parts)if(part.opt)set('optional',scope+'|'+part.entry,open)
    for(const id of g.keys)if(N[id].children?.length)set('depth',scope+'|'+id,open)
   }
   if(mapLike(p))p.p.flowURL=r===main?'':'#path/'+r.s
   announce(open?L('已展开全部知识点','Expanded every lesson'):L('已收起全部单元','Collapsed every unit'))
   break
  }
  case 'unit':{
   const g=G[nodeKey]
   if(!g)return
   const on=fold('units',k)
   if(mapLike(p)){
    if(local.startsWith('branch-'))p.p.flowURL='#branch/'+(+local.split('-')[1]+1)+'-'+g.s+(on?'/'+g.id:'')
    const prefix=space.type==='catalog'?'#catalog/':'#path/'
    if(local==='main'||local==='route'||local.startsWith('cat-'))p.p.flowURL=on?prefix+g.s+'/'+g.id:space.type==='catalog'?prefix+g.s:(g.s===root?'':prefix+g.s)
   }
   nudge=on;target='[data-unit="'+k+'"]';break
  }
  case 'optional':fold('optional',k);break
  case 'unitall':{
   const list=G[nodeKey]?.parts.filter(pt=>pt.opt)||[],newState=!list.every(pt=>is('optional',local+'|'+pt.entry))
   for(const part of list)set('optional',local+'|'+part.entry,newState)
   break
  }
  case 'deep':fold('depth',k);break
  case 'cat':{
   nudge=fold('catalog',k);target='[data-category="'+k+'"]'
   if(mapLike(p))p.p.flowURL='#browse'
   break
  }
  case 'cats':{
   const open=settings.catalog.length<groupsByCategory.length;settings.catalog=open?groupsByCategory.map(c=>String(c.id)):[]
   if(!open){settings.topic=[];catalogFilter=''}
   if(mapLike(p))p.p.flowURL='#browse'
   break
  }
  case 'catalog-path':{
   nudge=fold('topic',k)
   target='[data-route="'+k+'"]'
   if(mapLike(p))p.p.flowURL=nudge?'#catalog/'+k:'#browse'
   break
  }
  case 'locate':{
   if(!selected)return
   revealLesson(selected,true);highlight=true;break
  }
  case 'read':{
   const [ident,block]=parts
   if(N['b.'+ident]?.bin)return goto({m:'reader',id:'b.'+ident,cite:block})
   break
  }
  case 'guide':{
   const node=document.getElementById(k);if(node)node.scrollIntoView({block:'start',behavior:reduce()?'instant':'smooth'})
   return
  }
  case 'extract':return quoteFlip(button)
  case 'pdf':return openPdf(k,button)
  case 'disconnect-pdf':return disconnectPdf(k)
  case 'retry-guides':guideCache=null;return fillCard(p)
  case 'inline-route':{
   settings.origin=p.p.id
   const id='expand-'+k
   const el=document.getElementById(id)
   if(!el)return
   if(!sign){el.innerHTML=attachBranch(k,'lesson-'+k,p.p.id);el.hidden=false}
   else{el.hidden=true;el.replaceChildren()}
   button.setAttribute('aria-expanded',String(!sign))
   p.embedded71=p.embedded71||new Set()
   if(!sign)p.embedded71.add(k);else p.embedded71.delete(k)
   return
  }
  case 'restore-doc':return back()
  default:return
 }
 save()
 if(zone==='reader'&&button?.closest('[data-attached]')){
  const group=button.closest('[data-attached]'),sl=group.dataset.attached?.slice(7)
  if(by[sl])group.outerHTML=attachBranch(sl,'lesson-'+sl,p.p.id)
  return
 }
 const oldTop=button?.getBoundingClientRect().top
 const oldY=way.scrollTop
 refreshWay(true)
 if(mapLike(p))permalink(p)
 const next=Array.from(way.querySelectorAll('[data-u]')).find(e=>e.dataset.u===action&&e.dataset.k===k&&e.className===button.className)||Array.from(way.querySelectorAll('[data-u]')).find(e=>e.dataset.u===action&&e.dataset.k===k)
 if(next&&button&&oldTop!=null){
  if(!['all','cats','locate'].includes(action)) way.scrollTop+=next.getBoundingClientRect().top-oldTop
  else way.scrollTop=oldY
  if(next.getAttribute('aria-expanded')==='true'){
   const holder=next.closest('.stage71,.unit71,.leaf71,.category71,.route-row71,.optional71')||way
   const visible=holder.querySelector(action==='phase'?'.phase-details71':action==='unit'?'.unit-body71':action==='catalog-path'?'.branch-panel71':action==='deep'?'.nested71':action==='branch'||action==='branches'?'.stage-attach71':'.reveal71')
   visible?.classList.add('anim71')
  }
  next.focus({preventScroll:true})
 }
 if(target&&nudge)requestAnimationFrame(()=>{
  const el=way.querySelector(target)
  if(!el)return
  if(el.getBoundingClientRect().top>way.getBoundingClientRect().bottom-190||['branch','branches'].includes(action))jumpTo(el,true,action==='branch'?Math.min(125,way.clientHeight*.18):action==='branches'?100:16)
 })
 if(highlight)anchor(selected,true)
}
function act(e){
 const t=e.target.closest?.('[data-u]')
 if(!t)return
 if(t.matches('a')&&(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.button!==0))return
 e.preventDefault();e.stopPropagation()
 handle(t.dataset.u,t.dataset.k||'',t)
}
for(const el of [header,way,bar,host,turn,dock,menu])el.addEventListener('click',act)
way.addEventListener('input',e=>{
 if(e.target.id!=='scope71')return
 catalogFilter=e.target.value
 const holder=document.createElement('div')
 holder.innerHTML=catalogue()
 const group=$('groups71')
 group.replaceChildren(...Array.from(holder.querySelector('#groups71').childNodes))
})
document.addEventListener('pointerdown',e=>{
 if(!menu.hidden&&!menu.contains(e.target)&&!e.target.closest('[data-u=more]'))resetMenus()
})
function escape(e){
 if(!menu.hidden){resetMenus();header.querySelector('[data-u=more]')?.focus();return true}
 if(sheet){closeReader();return true}
 return false
}
window.addEventListener('resize',()=>{
 clearTimeout(resizeID)
 resizeID=setTimeout(()=>{if(sheet){way.inert=small();if(!small())anchor(selected,true)}},90)
})

function activeNav(p){
 if(mapLike(p)||sheet)return space.type==='home'?'home':'browse'
 const mode=p.p.m
 if(mode==='paths')return 'browse'
 if(mode==='reader'&&N[p.p.id]?.kind==='doc')return 'docs'
 if(mode==='map')return 'field'
 if(['tools','trial','calc','audit','missions','field'].includes(mode))return 'tools'
 return mode
}
function makeHeader(p){
 const key=activeNav(p),lang=S.curr().lang
 const state=[key,lang,p.p.m,sheet,!!p.data.v?.learn].join('/')
 if(headerState===state)return
 headerState=state
 const navigation=(action,k,z,e,i,here)=>{
  const a=here===key
  return but(action,k,(i?icon(i,19):'')+'<span>'+ta(z,e)+'</span>','tab71'+cls('sel71',a),a?' aria-current="page"':'')
 }
 const name=L('FDE 学习地图','FDE Map')
 header.innerHTML=`<div class="mast71">
  ${but('home','',`<img src="./icons/192.png" alt="" width="35" height="35"><strong>${name}</strong>`,'logo71',attr('aria-label',name))}
  <nav class="nav71" aria-label="${ta('页面导航','Sections')}">
   ${navigation('home','','学习主线','Main path','','home')}
   ${navigation('browse','','专题索引','Topics','','browse')}
   ${navigation('nav','docs','双语文献','Library','','docs')}
   ${navigation('nav','tools','实战工具','Practice','','tools')}
  </nav>
  <div class="head-actions71 capin">
   ${but('nav','search',icon('search',18)+`<span>${ta('搜索','Search')}</span><kbd>${/Mac|iPhone/.test(navigator.platform)?'⌘':'Ctrl '}K</kbd>`,'search-button71',label('全局搜索','Search all content'))}
   ${but('lang','',icon('globe',18)+'<span>'+esc(({zh:'中文',en:'EN',both:'双语'})[lang])+'</span>','lang71',' data-a="lang" aria-label="中文 / English / 双语"')}
   ${but('more','',icon('menu',20),'more-btn71',label('更多功能','More tools')+' aria-controls="more71" aria-expanded="false"')}
  </div></div>`
 FieldApp.decorate(header,p)
 header.hidden=false
 dock.innerHTML=navigation('home','','主线','Path','map','home')+navigation('browse','','专题','Topics','grid','browse')+navigation('nav','search','搜索','Search','search','search')+navigation('nav','docs','文献','Library','book','docs')+navigation('nav','history','我的','Progress','clock','history')
 dock.hidden=sheet
}
function refreshWay(force=false){
 const key=[space.type,space.s,selected,S.curr().lang,sheet,markTick].join(':')
 if(!force&&rendered===key)return
 const top=way.scrollTop
 rendered=key
 way.innerHTML=space.type==='route'?topicMap():space.type==='catalog'?catalogue():mapHome()
 way.scrollTop=top
}
function initialPosition(p){
 const st=p.p,active=resume(main)
 if(!settings.seen){
  if(S.curr().trail[root]||progress(main.keys).count)set('open',stageIndex(active),true)
  settings.seen=true
 }
 if(p.space71){space={...p.space71};catalogFilter=p.filter71||''}
 else if(st.id==='browse'||st.id==='shelf'){
  catalogFilter=''
  space={type:'catalog',s:st.s||root}
  if(st.id==='shelf'&&by[st.s]&&st.s!==root){
   const r=by[st.s]
   set('catalog',r.c,true);set('topic',r.s,true)
   if(st.g)set('units','cat-'+r.s+'|'+st.g,true)
   deepTarget=st.g?'[data-unit="cat-'+st.s+'|'+st.g+'"]':'[data-route="'+st.s+'"]'
  }
 }else if(st.s===root){
  space={type:'home',s:root}
  if(st.g&&G[st.g]){
   set('open',stageOf[st.g],true);set('units','main|'+st.g,true)
   deepTarget='[data-unit="main|'+st.g+'"]'
  }else if(st.q?.startsWith('branch-')){
   const [t,g]=st.q.slice(7).split('~'),i=Number(t[0])-1,s=t.slice(2)
   if(stages[i]?.branches.includes(s)){
    settings.activity=i+'|'+s
    const scope='branch-'+i+'-'+s
    if(stages[i].branches.indexOf(s)>1)set('branches',i,true)
    const next=g&&G[g]?.s===s?g:N[resume(by[s])].g
    set('units',scope+'|'+next,true)
    st.flowURL='#branch/'+t+(g?'/'+next:'')
    deepTarget=g?'[data-unit="'+scope+'|'+next+'"]':'[data-attached="'+scope+'"]'
   }
  }else if(/^stage-[1-5]$/.test(st.q||'')){
   const stage=+st.q.slice(-1)-1
   st.flowURL='#stage/'+(stage+1)
   set('open',stage,true);deepTarget='[data-phase="'+stage+'"]'
  }
 }else{
  space=phaseSpace(st.s)
  settings.origin=st.chain?.length?D.unwrap(st.chain.at(-1)):''
  const g=st.g||N[resume(by[st.s])].g
  if(st.g||!settings.units.some(k=>k.startsWith('route|')&&G[k.split('|')[1]]?.s===st.s))set('units','route|'+g,true)
  if(st.g)deepTarget='[data-unit="route|'+st.g+'"]'
 }
 if(st.here&&N[st.here])revealLesson(st.here,true)
}
function track(p){
 if(mapLike(p)){
  return space.type==='catalog'?L('专题索引','Topic index'):space.type==='route'?T(by[space.s].t):L('FDE 学习地图','FDE Learning Map')
 }
 return ''
}
function contextMode(p){
 if(lessonLike(p))return p.p.id
 if(!['reader','license','refs','trial','calc'].includes(p.p.m))return ''
 const list=stack.slice(0,-1)
 for(const q of list.reverse()){
  if(lessonLike(q))return q.p.id
  if(!['reader','license','refs','trial','calc'].includes(q.p.m))break
 }
 return ''
}
function render(p,legacy){
 const direct=mapLike(p),arriving=p!==previousPage
 const student=lessonLike(p),answer=contextMode(p)
 const old=previousPage
 const had=sheet
 sheet=!!answer
 const needWay=sheet||direct
 selected=answer
 if(arriving){
  if(direct)initialPosition(p)
  if(sheet){
   if(p.space71){space={...p.space71};catalogFilter=p.filter71||''}
   if(student){
    if(!p.space71&&(!old||(!mapLike(old)&&!had))){
     space=N[selected].s===root?{type:'home',s:root}:phaseSpace(N[selected].s)
     settings.origin=''
    }
    if(!p.space71&&had&&N[selected].s===root&&space.type==='catalog')space={type:'home',s:root}
    if(p.p.chain?.length&&N[selected].s!==root)settings.origin=D.unwrap(p.p.chain.at(-1))
    revealLesson(selected,true)
    settings.place={id:selected}
    lastAnchor=selected
   }
   p.space71={...space}
  }
  markTick++
  save()
 }
 const value=sheet?'read':direct?'map':'other'
 html.dataset.flow=value
 html.dataset.layout=needWay?space.type:p.p.m
 way.hidden=!needWay
 way.inert=sheet&&small()
 pane.hidden=direct
 if(needWay){
  const stamp=selected?status(selected):''
  if(p.lastStatus71!==stamp){p.lastStatus71=stamp;markTick++}
  refreshWay()
  if(sheet&&arriving&&!small()){
   if(p.flowScroll!=null)way.scrollTop=p.flowScroll
   anchor(selected,true)
  }
  if(direct&&arriving){
   way.scrollTop=p.flowScroll||0
   const dest=p.p.here||lastAnchor
   if(had&&dest&&D.learnable(dest)){
    const g=G[N[dest].g]
    const vis=way.querySelector('[data-node="'+dest+'"]')
    if(!vis&&g&&N[dest].s===space.s&&p.p.id!=='browse'){
     revealLesson(dest,true);refreshWay(true)
    }
    anchor(dest,false)
   }
   if(deepTarget){
    const seek=deepTarget;deepTarget=''
    requestAnimationFrame(()=>{if(cur()===p)jumpTo(way.querySelector(seek),false,16)})
   }
  }
 }
 makeHeader(p)
 makeBar(p,sheet,student,arriving)
 const fresh=direct?document.createElement('div'):legacy()
 if(!direct){
  FieldApp.decorate(fresh,p)
  for(const redundant of fresh.querySelectorAll('.rail,.cap,.dock'))redundant.remove()
  if(student&&p.data.v?.track)makeCard(p,fresh)
  if(p.data.v?.docView){
   const slot=element('section','doc-guide71')
   slot.hidden=true
   fresh.querySelector('.sourcecard')?.before(slot)
   const fragments=fresh.querySelectorAll('.block')
   p.data.v.parts.forEach((part,j)=>{if(!fragments[j])return
    const el=fragments[j];el.id='text71-'+part.n;el.dataset.paragraph=String(part.n)
    if(part.n===p.p.fragment)el.classList.add('quoted71')
   })
  }
  if(p.p.m==='settings'||p.p.m==='credits')decorateNotes(fresh)
 }
 if(direct&&(p.data.damaged||!p.data.saved)){
  const warning=document.createElement('div')
  warning.className='notice71'
  warning.textContent=L('请到备份与设置中检查本机记录。','Check local records in Settings.')
  if(!way.querySelector('.notice71'))way.prepend(warning)
 }
 if(arriving){
  pane.classList.toggle('arrival71',sheet&&!had)
  if(sheet&&!had)requestAnimationFrame(()=>{if(cur()===p)bar.querySelector('button')?.focus({preventScroll:true})})
  if(direct&&had){
   const returnNode=way.querySelector('[data-node="'+lastAnchor+'"] .lesson71')
   returnNode?.focus({preventScroll:true})
  }
 }
 previousPage=p;shown=direct;readerID=p.p.id||''
 lastMode=value
 return fresh
}
function post(p,mounted){
 if(cur()!==p)return
 if(mounted&&p.data.v?.title)announce(p.data.v.title)
 if(p.data.v?.docView)guideBook(p)
 if(p.data.v?.docView&&p.p.fragment!=null&&p.p.fragment!==p.located71){
  const para=$('text71-'+p.p.fragment)
  if(para){
   p.located71=p.p.fragment
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(cur()===p&&para.isConnected)para.scrollIntoView({block:'center',behavior:'instant'})
   }))
  }
 }
 if(lessonLike(p)&&p.p.ready&&!p.data.failed){
  fillCard(p)
  if(p.embedded71)for(const k of p.embedded71){
   const el=$('expand-'+k),b=document.querySelector('[data-u="inline-route"][data-k="'+k+'"]')
   if(el&&by[k]){
    el.innerHTML=attachBranch(k,'lesson-'+k,p.p.id);el.hidden=false
    b?.setAttribute('aria-expanded','true')
   }
  }
 }
}

return {render,post,escape,prepare,track}
})()
route(entry(),'home')
FieldApp.started()
})()
