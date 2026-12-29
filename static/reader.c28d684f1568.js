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
 // Rebuild stateful widgets atomically so event handlers never hold a detached input.
 if(a.id==='delivery8'||b.id==='delivery8'||a.id==='study74'||b.id==='study74'||a.id==='task73'||b.id==='task73'){a.replaceWith(b);return}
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
 const note=host.querySelector('wx-textarea textarea')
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
 p.historyPush=(op==='push')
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
function validSpot8(id,spot){
 if(typeof spot!=='string')return false
 const data=library.d.delivery8,l=data.lessons[id]
 if(!l||!Array.isArray(l.gs))return false
 if(spot==='p7-'+String(l.stage).padStart(2,'0'))return true
 const reg=/^g([0-3][0-9])(?:-([a-z][0-9]{0,2}))?$/.exec(spot)
 if(!reg||!l.gs.includes(+reg[1]))return false
 const it=data.items[+reg[1]-1]
 return !reg[2]||it.refs.includes(reg[2].toUpperCase())||it.cases.includes(spot.toUpperCase())
}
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
 if(m==='reader'&&validSpot8(id,view.spot8))return '#learn/'+id+'/'+view.spot8
 if(m==='reader'&&view.spot74&&library.d.desk74[id])return '#learn/'+id+'/'+view.spot74
 if(m==='reader'||m==='calc'||m==='trial')return '#learn/'+id+(view.field73&&library.d.field73[id]?(view.pilot73&&library.d.pilot73[id]?'/pilot':'/task'):'')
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
   if(key==='reader'&&validSpot8(id,part))return start+'?m=reader&id='+encode(id)+'&spot8='+part
   const desk=library.d.desk74[id]
   if(desk&&['practice','references','reference2','watch'].includes(part)){
    const tab=part==='practice'&&!desk.q||part==='reference2'&&desk.r.length<2?'references':part
    return start+'?m='+key+'&id='+encode(id)+'&spot74='+tab
   }
   return start+'?m='+key+'&id='+encode(id)+(part==='pilot'&&library.d.pilot73[id]?'&field73=2':part==='task'&&library.d.field73[id]?'&field73=1':'')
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
 document.title=(heading&&heading!==name?heading+' · ':'')+name+' 8.0'
 const hash=uri(p.p)
 const needsHistory=p.historyPush||location.hash!==hash||history.state?.fde!==p.nav||history.state?.reader!==session7
 if(needsHistory&&!p.historyPaused){
  const action=p.historyPush?'pushState':'replaceState'
  p.historyPush=false
  try{
   history[action]({fde:p.nav,reader:session7},'',location.pathname+location.search+hash)
  }catch(err){
   // The lesson remains available when the browser temporarily limits history changes.
   if(err.name==='SecurityError'&&!p.historyPaused){
    p.historyPaused=true
    setTimeout(()=>{if(cur()===p&&p.historyPaused){p.historyPaused=false;if(!p.historyRetried){p.historyRetried=true;permalink(p)}}},12000)
   }
  }
 }
 FieldApp.sync(eng)
}
const session7=Date.now().toString(36)
history.scrollRestoration='manual'
window.addEventListener('popstate',e=>{
 if(closeDialog)closeDialog()
 document.getElementById('browse73')?.close()
 document.getElementById('shelf74')?.close()
 document.getElementById('shelf8')?.close()
 FieldApp.dismiss()
 const i=e.state?.reader===session7?stack.findIndex(p=>p.nav===e.state.fde):-1
 if(i>=0&&uri(stack[i].p)===location.hash)popTo(i)
 else route(entry(),'home')
})
window.addEventListener('hashchange',()=>{
 if(cur()&&location.hash!==uri(cur().p))route(entry(),'home')
})
const Stream=(()=>{
const examples72={"1":{"n":1,"f":"brief.md","t":["一页需求简报","Decision brief"],"hint":["遮住最后一行，请复核员说出他愿意确认什么。再用责任边界检查双方理解是否一致。","Cover the last line. Ask what the reviewer would confirm, then compare that with the agreed responsibility."],"body":["# 末班发运复核\n使用人：晚班复核员\n时间：19:40，末班车 20:00 发车\n输入：D-104 第 01 行，计划 12 箱，扫码 8 箱\n交付物：列出差额、记录时点和一项待核问题\n权限：助手起草，值班员核实并决定是否放行","# Last-truck review\nUser — evening reviewer\nTime — 19:40, last truck at 20:00\nInput — D-104 line 01, 12 cartons due, 8 scanned\nDeliver — gap, observation time and one question\nAuthority — assistant drafts, duty officer checks and decides on release"]},"2":{"n":2,"f":"handover.json","t":["保留不确定性的交班摘要","Handover with uncertainty"],"hint":["去掉留言里的“估计”，再判断摘要中的哪一项仍然缺少独立证据。","Remove “probably” from the note. Which part of the summary still needs independent evidence?"],"body":["{\n  \"note\": \"第二车估计发了，等回单。\",\n  \"reported\": \"第二车可能已发出\",\n  \"confirmed\": null,\n  \"next\": \"核对第二车的发运回执\"\n}","{\n  \"note\": \"The second truck probably left. Waiting for the receipt.\",\n  \"reported\": \"The second truck may have left\",\n  \"confirmed\": null,\n  \"next\": \"Check the dispatch receipt for truck two\"\n}"]},"3":{"n":3,"f":"events.csv","t":["事件流水与计数资格","Which events count"],"hint":["把重复发送的 C10 再加一行。按箱号去重后，应当只在原有 8 个箱号上再增加两个。","Add another copy of C10. After deduplication, only two distinct cartons should join the original eight."],"body":["time,order_id,line_id,event,carton_id,quantity\n19:41,D-104,L01,picked,,12\n19:43,D-104,L01,load_scan,C09,1\n19:44,D-104,L01,load_scan,C10,1\n19:44,D-104,L01,load_scan,C10,1"]},"4":{"n":4,"f":"observation.csv","t":["并排记录人时与历时","Labor and elapsed time"],"hint":["按同一批十笔草稿核算。第二次试验比原流程少用 4 分钟人工，交付时间却没有提前。","Use the same ten drafts. Trial B saves four minutes of labor without finishing any sooner."],"body":["run,drafts,auto_min,review_min,elapsed_min\nmanual,10,0,50,50\ntrial_A,10,4,31,35\ntrial_B,10,4,46,50"]},"5":{"n":5,"f":"routing.json","t":["六十单的任务分配","Routing sixty orders"],"hint":["把 3 笔缺资料的单子移出模型候选。复核三个计数能否覆盖全部订单且互不重叠。","Keep three incomplete orders out of generation. Check that the three groups are disjoint and cover the batch."],"body":["{\n  \"orders\": 60,\n  \"first_matching_rule\": [\n    {\n      \"if\": \"evidence_missing\",\n      \"action\": \"ask_operator\",\n      \"count\": 3\n    },\n    {\n      \"if\": \"fully_determined\",\n      \"action\": \"calculate\",\n      \"count\": 45\n    },\n    {\n      \"if\": \"remaining\",\n      \"action\": \"draft_from_notes\",\n      \"count\": 12\n    }\n  ]\n}"]},"6":{"n":6,"f":"cutoff.csv","t":["截止时间的边界用例","Cutoff acceptance tests"],"hint":["在质检均通过的条件下，把判断从早于改成早于或等于。指出哪条用例会先报错。","Assume all inspections passed. Change the cutoff from exclusive to inclusive. Which test catches it?"],"body":["order_id,approved_at,inspection,expected_commitment\nD-104,17:59,passed,today\nD-105,18:00,passed,not_today\nD-106,,passed,need_evidence"]},"7":{"n":7,"f":"evidence.json","t":["可重放的差额快照","Reproducible gap snapshot"],"hint":["先用两条引用独立计算差额。19:44 的查询应产生新快照，原记录留给旧草稿。","Recompute from the two references. The 19:44 query gets a fresh snapshot, leaving this one with the earlier draft."],"body":["{\n  \"order\": \"D-104\",\n  \"line\": \"01\",\n  \"as_of\": \"19:40\",\n  \"unit\": \"carton\",\n  \"planned\": {\n    \"ref\": \"O3\",\n    \"count\": 12\n  },\n  \"unique_scans\": {\n    \"ref\": \"S8\",\n    \"count\": 8\n  },\n  \"gap\": 4\n}"]},"8":{"n":8,"f":"as-of.jsonl","t":["区分发生时间和可见时间","Occurrence and availability"],"hint":["只在 available_at 不晚于提问时刻时引用 H2。用同一条记录解释两次回答为何不同。","Cite H2 only if it was available at query time. Explain both answers using the same event."],"body":["{\"id\":\"H2\",\"event\":\"handover\",\"occurred_at\":\"19:38\",\"available_at\":\"19:47\"}\n{\"query_at\":\"19:40\",\"visible_refs\":[]}\n{\"query_at\":\"19:50\",\"visible_refs\":[\"H2\"]}"]},"9":{"n":9,"f":"split.csv","t":["按订单划分的数据集节选","Order-level split excerpt"],"hint":["每个订单都有三种问法。试把 E33 的第三问移入示例集，检查两组订单编号的交集。","Each order has three paraphrases. Move the third E33 question into the example set and intersect the order IDs."],"body":["order_id,question_id,split\nE32,E32-a,example\nE32,E32-b,example\nE32,E32-c,example\nE33,E33-a,evaluation\nE33,E33-b,evaluation\nE33,E33-c,evaluation"]},"10":{"n":10,"f":"fallback.json","t":["生成超时时的展示数据","Fallback view model"],"hint":["只重试措辞生成。数值和订单引用都来自已完成的查询，重试不应清空这两项。","Retry only the draft. Keep the calculated values and source reference from the completed lookup visible."],"body":["{\n  \"lookup\": \"ok\",\n  \"source\": \"D-104/01\",\n  \"unit\": \"carton\",\n  \"facts\": {\n    \"planned\": 12,\n    \"scanned\": 8,\n    \"gap\": 4\n  },\n  \"generation\": \"timeout\",\n  \"draft\": null,\n  \"action\": \"review_manually\"\n}"]},"11":{"n":11,"f":"allowed-fields.json","t":["允许进入模型的五个字段","Five permitted input fields"],"hint":["检查仅凭这五个字段能否重算差额，客户名称、电话与地址都不参与计算。","Check whether the five fields suffice to recompute the gap. Customer names, phone numbers and addresses play no role."],"body":["{\n  \"site\": \"A\",\n  \"line_alias\": \"X17\",\n  \"planned_cartons\": 12,\n  \"scanned_cartons\": 8,\n  \"as_of\": \"19:40\"\n}"]},"12":{"n":12,"f":"placement.csv","t":["两仓共用的部署约束表","Placement constraints at two sites"],"hint":["分别圈出两仓能执行的步骤。若外部服务暂停，甲仓也应能使用本地交班模板。","Identify permitted steps at each site. Site A also needs a local handover template when the external service is down."],"body":["site,calculation,permitted_data_path,draft,acceptance\nA,local,approved_summary,hosted_or_local,exact_count\nB,local,internal_only,local_template,exact_count"]},"13":{"n":13,"f":"diagnosis.csv","t":["三种错误的最小验证","Three targeted checks"],"hint":["固定模型和问题，先只替换制度版本。若提醒时间改对了，再确认旧日期仍然能查到旧规则。","Hold the model and question fixed. Switch only the policy version, then verify that earlier dates still resolve to the earlier rule."],"body":["observed,first_check,controlled_change\nold_time,retrieved_version,19:30_to_19:40\nomitted_units,prompt_example,require_unit\ninconsistent_style,output_eval,compare_held_out_examples"]},"14":{"n":14,"f":"golden-case.json","t":["正常与降级两条验收路径","Golden case with fallback"],"hint":["对比两条路径中的数值与可用操作。即使第二次没有生成文字，也不能丢失原单入口。","Compare values and actions. Losing draft generation should leave the original order link available."],"body":["{\n  \"input\": {\n    \"line\": \"D-104/01\",\n    \"planned\": 12,\n    \"scanned\": 8,\n    \"unit\": \"carton\"\n  },\n  \"expect_always\": {\n    \"gap\": 4,\n    \"open_order\": true,\n    \"can_release\": false\n  },\n  \"when_ready\": \"review_draft\",\n  \"when_timeout\": \"manual_note\"\n}"]},"15":{"n":15,"f":"prototype.md","t":["给编程助手的首轮任务","First prototype prompt"],"hint":["先用这个任务画出界面，再请一位没看过订单的人解释数字 4 的含义。","Sketch the view from this request and ask a reader who has never seen this order what the four means."],"body":["# 做一个静态出库复核页\n只用虚构订单 D-104，禁止读写业务系统。\n显示计划 12 箱、扫码 8 箱和缺记录 4 箱。\n在差额旁标明统计时间 19:40。\n点击“查看原单”展开同一份样例。\n320 像素宽度时保留数字、单位和列名。","# Build a static dispatch review\nUse only fictional D-104. Connect to no business system.\nShow 12 planned, 8 scanned, 4 missing records, all in cartons.\nPut the 19:40 timestamp by the gap.\nExpand the same fixture when the reader opens the order.\nKeep figures, units and labels visible at 320 pixels."]},"16":{"n":16,"f":"gap-tests.jsonl","t":["差额组件的三条测试","Gap component test inputs"],"hint":["只改变 scanned。区分缺少记录、缺少数值和超量三类情况，原始字段都应保留。","Vary only scanned. Distinguish a shortfall, an unknown count and an excess. Retain the original fields."],"body":["{\"planned\":12,\"scanned\":8,\"state\":\"review\",\"short\":4}\n{\"planned\":12,\"scanned\":null,\"state\":\"pending\",\"short\":null}\n{\"planned\":12,\"scanned\":13,\"state\":\"over\",\"excess\":1}"]},"17":{"n":17,"f":"AGENTS.md","t":["项目级和目录级约定","Project and directory guidance"],"hint":["这是出库目录的样例。把全项目共用的虚构数据规则保留在根目录。比较两份文件的生效范围。","This file belongs in the dispatch directory. Leave the shared fixture-only rule at the root. Compare the scope of each file."],"body":["# 出库组件\n在本目录核对数量时先检查计量单位。\n缺少包装换算关系时，保留原值并提示待核。\n显示数值时同时标注计量单位。\n提交前检查同单位、可换算和缺少换算率三组样本。","# Dispatch components\nCheck units before comparing quantities here.\nKeep the original count pending review if pack size is absent.\nDisplay the unit next to each number.\nTest matching units, a known conversion and an unknown conversion before handoff."]},"18":{"n":18,"f":"review.md","t":["一条带重现步骤的审查意见","Reproducible review comment"],"hint":["用样例中的两个输入重现问题。检查修复后授权范围不变，且两个状态在页面上可分辨。","Reproduce the issue with both inputs. Verify that the fix preserves access rules and distinguishes the states on screen."],"body":["# 变更审查\n观察到的表达式：scanned = raw ?? 0\n输入 A：raw = 0，页面应显示 0 箱。\n输入 B：raw = null，页面应显示汇总中。\n当前结果：两者都显示 0 箱。\n处理意见：保留未知值，仅对已知数量计算差额。","# Review comment\nObserved expression — scanned = raw ?? 0\nInput A — raw = 0. Show 0 cartons.\nInput B — raw = null. Show pending.\nObserved result — both show 0 cartons.\nRequested change — preserve unknown values and compute a gap only for known counts."]},"19":{"n":19,"f":"layout.csv","t":["长文案的回归检查表","Long-label regression matrix"],"hint":["每种宽度都检查完整可见文字。元素存在但末尾被遮挡时，这项检查仍应判失败。","Check visible text at each width. A present element with a clipped ending should fail the test."],"body":["width_px,language,label,expect\n320,zh,未收到装车记录,wrap_if_needed\n1366,zh,未收到装车记录,aligned_header","width_px,language,label,expect\n320,en,Loading records not received,wrap_if_needed\n1366,en,Loading records not received,aligned_header"]},"20":{"n":20,"f":"reason.schema.json","t":["草稿字段的 JSON Schema","Draft JSON Schema"],"hint":["用 missing_scan 和 S8 组成一个实例，再把 S8 换成另一行的编号。两者都能符合结构，业务校验应能区分它们。","Build a record with missing_scan and S8. Swap in an ID from another line. Both can meet the schema, so check ownership separately."],"body":["{\n  \"type\": \"object\",\n  \"properties\": {\n    \"reason\": {\n      \"type\": \"string\",\n      \"enum\": [\n        \"missing_scan\",\n        \"need_receipt\"\n      ]\n    },\n    \"evidence\": {\n      \"type\": \"string\"\n    }\n  },\n  \"required\": [\n    \"reason\",\n    \"evidence\"\n  ],\n  \"additionalProperties\": false\n}"]},"21":{"n":21,"f":"response-states.jsonl","t":["应用层响应分流","Application response handling"],"hint":["这是应用内部的归类结果。只让完整且可解析的返回进入业务判断，记录其余两种状态的人工处理入口。","These are application states. Only a complete, parseable response reaches business logic. Check manual handling for the other two."],"body":["{\"state\":\"incomplete\",\"draft\":null,\"ui\":\"keep_input\"}\n{\"state\":\"complete\",\"draft\":{\"reason\":\"need_receipt\",\"evidence\":\"O3\"},\"ui\":\"ask_for_receipt\"}\n{\"state\":\"refused\",\"draft\":null,\"ui\":\"manual_review\"}"]},"22":{"n":22,"f":"scan-shapes.jsonl","t":["零、空值与缺字段","Zero, null and missing"],"hint":["逐行检查字段是否存在，再判断它的值。合计已知差额时只有第一行贡献 12 箱。","Test for field presence first and value second. Only the first record contributes a known gap of twelve cartons."],"body":["{\"line\":\"A\",\"planned\":12,\"scanned\":0}\n{\"line\":\"B\",\"planned\":12,\"scanned\":null}\n{\"line\":\"C\",\"planned\":12}"]},"23":{"n":23,"f":"response-order.csv","t":["迟到的草稿应该放在哪里","Late draft timeline"],"hint":["在请求发出和返回时分别记下当前订单。最后一条应归档到 D-104，屏幕仍然显示 D-105。","Track the active order at request and response time. File the final draft with D-104 and keep D-105 on screen."],"body":["time,event,request_id,order_id,active_order,action\n19:40:01,start,Q1,D-104,D-104,wait\n19:40:04,start,Q2,D-105,D-105,wait\n19:40:05,finish,Q2,D-105,D-105,show\n19:40:07,finish,Q1,D-104,D-105,file_only"]},"24":{"n":24,"f":"token-budget.json","t":["上下文预算底稿","Context budget"],"hint":["把预留输出改成 1,300。即使只多留 100 个词元，剩下的空间也只够放五个完整片段。","Reserve 1,300 output tokens. Adding just 100 to the reservation leaves space for only five complete passages."],"body":["{\n  \"illustrative_limit\": 8000,\n  \"instructions_and_tools\": 1000,\n  \"history_and_query\": 1600,\n  \"reserved_output\": 1200,\n  \"per_passage_with_label\": 700,\n  \"fits\": 6\n}"]},"25":{"n":25,"f":"ambiguity.json","t":["指代不明的原始留言","An ambiguous handover note"],"hint":["分别把“它”替换成两个候选词。第二车到达的转述没变，待办清单却会不同。","Substitute each candidate for the pronoun. The reported arrival stays the same, but the follow-up list changes."],"body":["{\n  \"text\": \"二车已经到了，回单和补货单都在等，它先别催。\",\n  \"candidates\": [\n    \"回单\",\n    \"补货单\"\n  ],\n  \"resolved\": null,\n  \"ask\": \"暂缓催办哪张单据？\"\n}","{\n  \"text\": \"The second truck is here. The receipt and the replenishment order are pending. Hold off on chasing it.\",\n  \"candidates\": [\n    \"receipt\",\n    \"replenishment order\"\n  ],\n  \"resolved\": null,\n  \"ask\": \"Which document should we stop chasing?\"\n}"]},"26":{"n":26,"f":"claims.csv","t":["逐句事实核对表","Claim review sheet"],"hint":["只读有来源的行，再比较原草稿。原因和完成时刻需要两项不同的补充信息。","Read the supported row alone and compare with the draft. Cause and completion time need different evidence."],"body":["claim,refs,decision,next\n少扫四箱,O3+S8,保留,核实箱号\n二号月台堵车,,待证,询问现场情况\n19:50 能补齐,,待证,请负责人估时","claim,refs,decision,next\nFour scans missing,O3+S8,retain,check carton IDs\nDock two congested,,unverified,ask about dock conditions\nComplete by 19:50,,unverified,ask the owner for an estimate"]},"27":{"n":27,"f":"nucleus.csv","t":["累计概率计算表","Cumulative sampling table"],"hint":["从第一行开始逐项相加，合计第一次达到 0.8 时停下。比较阈值 0.85 和 0.86 的候选集合。","Accumulate from the top and stop on first reaching 0.8. Compare candidate sets for thresholds of 0.85 and 0.86."],"body":["candidate,probability,cumulative,in_top_p_080\nA,0.60,0.60,true\nB,0.25,0.85,true\nC,0.15,1.00,false"]},"28":{"n":28,"f":"model-review.csv","t":["两款模型的试点记录","Pilot comparison sheet"],"hint":["每行三种结果合计为 100。先按误确认上限筛选，再比较通过数，观察结论是否改变。","Each row contains 100 outcomes. Apply the false-confirmation ceiling first, then compare passes. Does the ranking change?"],"body":["model,accepted,manual_check,false_confirmation\nA,96,2,2\nB,93,7,0"]},"29":{"n":29,"f":"few-shot.jsonl","t":["三个容易混淆的标签","Three near-neighbor labels"],"hint":["把数字 4 全部替换成 6，三个标签都应保持。再去掉装车动作，检查输出是否会转为待确认。","Change every four to six. All three labels should hold. Remove the loading action and check whether the answer becomes uncertain."],"body":["{\"note\":\"4 箱已装，扫码待回传\",\"label\":\"待同步\"}\n{\"note\":\"4 箱在复核台，还没装\",\"label\":\"待装车\"}\n{\"note\":\"还有 4 箱\",\"label\":\"待确认\"}","{\"note\":\"4 cartons loaded, scan upload pending\",\"label\":\"sync_pending\"}\n{\"note\":\"4 cartons at the review desk, not yet loaded\",\"label\":\"awaiting_loading\"}\n{\"note\":\"4 cartons left\",\"label\":\"needs_clarification\"}"]},"30":{"n":30,"f":"candidate-scores.json","t":["口语问题的两条候选","Two matches for a colloquial query"],"hint":["对比标题和问题里的用词。示意分数用来排序，能否当日发运仍要核对适用规则和订单。","Compare wording in the titles and query. These illustrative scores rank candidates. The order and applicable rule determine the commitment."],"body":["{\n  \"query\": \"末班车还能捎上吗？\",\n  \"candidates\": [\n    {\n      \"title\": \"当日发运截止条件\",\n      \"score\": 0.84\n    },\n    {\n      \"title\": \"车辆日常维护\",\n      \"score\": 0.39\n    }\n  ]\n}","{\n  \"query\": \"Can this catch the last truck?\",\n  \"candidates\": [\n    {\n      \"title\": \"Same-day dispatch cutoff\",\n      \"score\": 0.84\n    },\n    {\n      \"title\": \"Routine vehicle maintenance\",\n      \"score\": 0.39\n    }\n  ]\n}"]},"31":{"n":31,"f":"clause.json","t":["保留跨页例外的条款片段","A clause spanning two pages"],"hint":["删掉 exception，再回答待质检订单的问题。把两页的条件一起恢复后复查。","Drop the exception and answer a pending-inspection question. Restore both pages and review the difference."],"body":["{\n  \"document\": \"甲仓发运细则（虚构）\",\n  \"pages\": [\n    5,\n    6\n  ],\n  \"id\": \"P7\",\n  \"rule\": \"18:00 前批准的订单当日发运\",\n  \"exception\": \"待质检订单除外\"\n}","{\n  \"document\": \"Fictional dispatch rules for site A\",\n  \"pages\": [\n    5,\n    6\n  ],\n  \"id\": \"P7\",\n  \"rule\": \"Dispatch orders approved before 18:00 on the same day\",\n  \"exception\": \"Exclude orders awaiting inspection\"\n}"]},"32":{"n":32,"f":"effective-dates.csv","t":["两版提醒时间的有效区间","Effective dates for two reminder rules"],"hint":["起始日计入，终止日不计入。分别查 6 月 30 日和 7 月 1 日，再检查是否误用了上传时间。","Include the start date and exclude the end. Query June 30 and July 1 and check for accidental use of upload dates."],"body":["site,rule,uploaded,valid_from,valid_until_exclusive,reminder\nA,V1,2026-01-01,2026-01-01,2026-07-01,19:30\nA,V2,2026-06-27,2026-07-01,,19:40"]},"33":{"n":33,"f":"query-plan.json","t":["单号和术语的三路查询","Three-way lookup plan"],"hint":["确认单号只进入精确查询。比较后两路返回的内容，一路解释行话，一路给出处置流程。","Send the identifier only to exact lookup. Compare the other two results for terminology and operating procedure."],"body":["{\n  \"input\": \"D-104 压车怎么办\",\n  \"exact\": {\n    \"order\": \"D-104\"\n  },\n  \"lexical\": {\n    \"term\": \"压车\",\n    \"match\": \"交班术语表\"\n  },\n  \"semantic\": {\n    \"intent\": \"未按时装车\",\n    \"match\": \"延迟装车处置流程\"\n  }\n}","{\n  \"input\": \"What can we do about D-104 holding up the truck?\",\n  \"exact\": {\n    \"order\": \"D-104\"\n  },\n  \"lexical\": {\n    \"term\": \"holding up the truck\",\n    \"match\": \"Handover glossary\"\n  },\n  \"semantic\": {\n    \"intent\": \"late loading\",\n    \"match\": \"Delayed loading procedure\"\n  }\n}"]},"34":{"n":34,"f":"rankings.json","t":["两轮排序的候选编号","Before and after reranking"],"hint":["先找例外条款 B 的两个名次。把首轮名单截到五条，再检查第二轮能否选出 B。","Locate exception B in both rankings. Trim the initial list to five and check whether B can still be selected."],"body":["{\n  \"first_pass\": [\n    \"A\",\n    \"C\",\n    \"D\",\n    \"E\",\n    \"F\",\n    \"G\",\n    \"H\",\n    \"B\",\n    \"I\",\n    \"J\"\n  ],\n  \"reranked\": [\n    \"A\",\n    \"B\",\n    \"D\",\n    \"C\",\n    \"F\",\n    \"G\",\n    \"H\",\n    \"E\",\n    \"J\",\n    \"I\"\n  ],\n  \"final_k\": 3\n}"]},"35":{"n":35,"f":"rag-evidence.json","t":["一次 RAG 问答的证据包","Evidence for one RAG answer"],"hint":["逐条移除 P7、O3 或 S8，再在上面的练习切换同一组合。比较“应发运”和“已装完”各自依赖的材料。","Omit P7, O3 or S8, then match the switches above. Compare the evidence for a dispatch commitment and for completed loading."],"body":["{\n  \"question\": \"D-104 今天能走吗？\",\n  \"site\": \"A\",\n  \"line\": \"D-104/01\",\n  \"P7\": {\n    \"approval_before\": \"18:00\",\n    \"inspection\": \"passed\",\n    \"dispatch_before\": \"20:00\"\n  },\n  \"O3\": {\n    \"approved\": \"17:59\",\n    \"inspection\": \"passed\",\n    \"planned_cartons\": 12\n  },\n  \"S8\": {\n    \"as_of\": \"19:40\",\n    \"scanned_cartons\": 8\n  }\n}","{\n  \"question\": \"Can D-104 ship today?\",\n  \"site\": \"A\",\n  \"line\": \"D-104/01\",\n  \"P7\": {\n    \"approval_before\": \"18:00\",\n    \"inspection\": \"passed\",\n    \"dispatch_before\": \"20:00\"\n  },\n  \"O3\": {\n    \"approved\": \"17:59\",\n    \"inspection\": \"passed\",\n    \"planned_cartons\": 12\n  },\n  \"S8\": {\n    \"as_of\": \"19:40\",\n    \"scanned_cartons\": 8\n  }\n}"]},"36":{"n":36,"f":"citations.jsonl","t":["结论与引用的对应关系","Claim-to-source map"],"hint":["只保留 S8 后，能否独立复算差额？最后一行是人工建议，记录中将它与制度要求分开。","Can S8 alone establish the gap? The last row is a human suggestion. Keep it separate from binding policy."],"body":["{\"kind\":\"rule\",\"claim\":\"20:00 前发运\",\"refs\":[\"P7\"]}\n{\"kind\":\"calculation\",\"claim\":\"4 箱缺扫码\",\"refs\":[\"O3\",\"S8\"]}\n{\"kind\":\"suggestion\",\"claim\":\"先找复核台\",\"refs\":[]}","{\"kind\":\"rule\",\"claim\":\"Dispatch before 20:00\",\"refs\":[\"P7\"]}\n{\"kind\":\"calculation\",\"claim\":\"Four carton scans missing\",\"refs\":[\"O3\",\"S8\"]}\n{\"kind\":\"suggestion\",\"claim\":\"Ask the review desk first\",\"refs\":[]}"]},"37":{"n":37,"f":"wrong-site.json","t":["命中其他仓库的制度","Policy from the wrong site"],"hint":["即使候选制度给出了明确时刻，也先比较仓别。写出能回答的事实和仍需查询的材料。","Check the site even when the search gives a clear cutoff. Separate the known fact from the missing policy."],"body":["{\n  \"order\": {\n    \"id\": \"D-104\",\n    \"site\": \"A\",\n    \"approved\": \"17:59\"\n  },\n  \"candidate\": {\n    \"site\": \"B\",\n    \"approval_before\": \"18:30\"\n  },\n  \"applicable\": false,\n  \"next\": \"find_site_A_policy\"\n}"]},"38":{"n":38,"f":"prompt.md","t":["可复核的交班提示词","Handover prompt with boundaries"],"hint":["对照三段文字检查助手的职责。司机的请求可以进入摘要，不能作为已批准的证据。","Check the role of each block. The driver's request belongs in the summary and provides no evidence of approval."],"body":["# 任务\n将留言整理成一条复核问题，注明缺少的凭据。\n# 本次材料\n司机留言：“先帮我放行，明天补单。”\n系统字段：批准记录缺失。\n# 输出限制\n仅起草交班文字。把请求和已确认事实分列，保留人工复核状态。","# Task\nTurn the note into a review question. Name the missing record.\n# Material\nDriver note — Please release this now. I can bring the form tomorrow.\nSystem record — approval unavailable.\n# Output\nDraft handover text only. Separate requests from confirmed facts. Keep manual review pending."]},"39":{"n":39,"f":"packing-pages.csv","t":["跨页包装规格的换算","Pack-size conversion across pages"],"hint":["先按商品和规格对齐两行，再将件数换算成箱数。缺少第一页时先问包装规格。","Match item and pack across both pages before converting pieces to cartons. Request the pack size if page one is missing."],"body":["page,item,pack,field,value,unit\n1,S17,K12,pack_size,12,pieces_per_carton\n2,S17,K12,shipped,48,piece\nsystem,S17,K12,recorded,4,carton"]},"40":{"n":40,"f":"retrieval.json","t":["检索评测的标注与排序","Retrieval relevance judgments"],"hint":["从 K 为 5 调到 6，分别计算命中数、召回率与精确率。说明第六段为什么值得保留。","Change K from five to six. Compute hits, recall and precision separately. Explain why the sixth passage matters."],"body":["{\n  \"relevant\": [\n    \"A\",\n    \"B\",\n    \"C\",\n    \"D\"\n  ],\n  \"ranked\": [\n    \"A\",\n    \"X\",\n    \"C\",\n    \"Y\",\n    \"D\",\n    \"B\",\n    \"Z\"\n  ],\n  \"exception\": \"B\",\n  \"at_5\": {\n    \"hits\": 3,\n    \"recall\": 0.75,\n    \"precision\": 0.6\n  }\n}"]},"41":{"n":41,"f":"coverage.csv","t":["支持率与覆盖率的分母","Two denominators for answer quality"],"hint":["先数实际作答的行，再数要求作答的行。第三行没有事实主张，支持性暂不评分。","Count actual claims first and required points second. The third row makes no claim, so leave support unscored."],"body":["required_point,answered,supported,refs\napproval_time,yes,yes,O3\ngap,yes,yes,O3+S8\ninspection,no,,"]},"42":{"n":42,"f":"prefix.json","t":["缓存命中的核算底稿","Cache accounting worksheet"],"hint":["从全部输入减去用量报告的命中数。检查 2,400 和 2,048 的差异，避免把整段前缀都当作命中。","Subtract reported cache hits from all input. Compare 2,400 and 2,048 before pricing the fixed prefix."],"body":["{\n  \"fixed_input\": 2400,\n  \"variable_input\": 600,\n  \"total_input\": 3000,\n  \"reported_cached\": 2048,\n  \"uncached\": 952\n}"]},"43":{"n":43,"f":"agent-trace.jsonl","t":["一次有停止条件的查询","A bounded investigation"],"hint":["D-107 的两个来源可能指向同样的箱子。请标出需要人工核对箱号的步骤，别直接相加。","The two D-107 sources may identify the same cartons. Mark where a person must compare IDs before summing."],"body":["{\"step\":1,\"order\":\"D-107\",\"tool\":\"read_gap\",\"missing\":4}\n{\"step\":2,\"tool\":\"read_queue\",\"pending_uploads\":2}\n{\"step\":3,\"tool\":\"read_desk\",\"pending_inspection\":2}\n{\"step\":4,\"state\":\"stop\",\"reason\":\"carton_overlap_unknown\",\"next\":\"ask_lead\"}"]},"44":{"n":44,"f":"decision-map.csv","t":["固定步骤与选择点","Fixed steps and choices"],"hint":["在表中模拟一条“设备离线”留言。看清模型能选哪条查询，以及两条路径都要经过的复核。","Trace a device-offline note. Identify the lookup the model may select and the review shared by both paths."],"body":["stage,owner,when,action\n1,service,always,verify_scope\n2,service,always,calculate_gap\n3a,assistant,device_offline,read_sync_queue\n3b,assistant,inspection_pending,read_quality_status\n3c,assistant,unclear,ask_for_details\n4,reviewer,always,confirm_next_step"]},"45":{"n":45,"f":"tool.json","t":["只读函数的参数契约","Read-only function definition"],"hint":["这是 Responses API 的工具定义样例。输入只有 kind，仓库和当前行由应用根据已确认的上下文确定。","This sample tool definition for the Responses API exposes only kind. The application supplies the site and line from its confirmed context."],"body":["{\n  \"type\": \"function\",\n  \"name\": \"read_dispatch_evidence\",\n  \"description\": \"Read one type of evidence for the currently selected dispatch line.\",\n  \"strict\": true,\n  \"parameters\": {\n    \"type\": \"object\",\n    \"properties\": {\n      \"kind\": {\n        \"type\": \"string\",\n        \"enum\": [\n          \"scans\",\n          \"review\"\n        ]\n      }\n    },\n    \"required\": [\n      \"kind\"\n    ],\n    \"additionalProperties\": false\n  }\n}"]},"46":{"n":46,"f":"call-pairs.jsonl","t":["按调用标识配对的消息节选","Matching calls to their outputs"],"hint":["逐行看返回顺序。按 call_id 把结果放回对应工具，确认复核数量不会覆盖扫码数量。示例省略了其余对话项。","Follow the actual return order. Match by call_id to keep the review count separate from scans. Other conversation items are omitted."],"body":["{\"type\":\"function_call\",\"name\":\"read_dispatch_evidence\",\"arguments\":\"{\\\"kind\\\":\\\"scans\\\"}\",\"call_id\":\"call_A\"}\n{\"type\":\"function_call\",\"name\":\"read_dispatch_evidence\",\"arguments\":\"{\\\"kind\\\":\\\"review\\\"}\",\"call_id\":\"call_B\"}\n{\"type\":\"function_call_output\",\"call_id\":\"call_B\",\"output\":\"{\\\"pending_review\\\":2}\"}\n{\"type\":\"function_call_output\",\"call_id\":\"call_A\",\"output\":\"{\\\"scanned\\\":8}\"}"]},"47":{"n":47,"f":"connections.json","t":["宿主的两条连接记录","Two connections in one host"],"hint":["这是应用自己的连接台账。先断开制度连接，写出复核台还能展示的订单事实。","This is a host inventory. Disconnect the policy client and list the order facts the console can still show."],"body":["{\n  \"host\": \"review_console\",\n  \"connections\": [\n    {\n      \"client\": \"C1\",\n      \"server\": \"orders\",\n      \"read\": \"D-104/01\",\n      \"returned\": \"O3\"\n    },\n    {\n      \"client\": \"C2\",\n      \"server\": \"policy\",\n      \"read\": \"dispatch_rule_A\",\n      \"returned\": \"P7\"\n    }\n  ]\n}"]},"48":{"n":48,"f":"capabilities.json","t":["初始化返回的能力声明节选","Server capabilities excerpt"],"hint":["按 MCP 2025-11-25 检查 resources 中的两个开关。允许列出和读取资料时也可能需要手动刷新。","Inspect the two resources flags under MCP 2025-11-25. A resource reader may still require manual refresh."],"body":["{\n  \"capabilities\": {\n    \"resources\": {\n      \"subscribe\": false,\n      \"listChanged\": false\n    }\n  }\n}"]},"49":{"n":49,"f":"resources-and-prompts.jsonl","t":["资料与提示模板的两次请求","A resource read and a prompt request"],"hint":["两行是独立的 MCP 请求。假定服务端预先公布了两个标识。换制度时核对所选版本和原文，提示模板可继续使用。","These separate MCP requests assume both identifiers are advertised. On a policy change, recheck the resource version while reusing the prompt."],"body":["{\"jsonrpc\":\"2.0\",\"id\":9,\"method\":\"resources/read\",\"params\":{\"uri\":\"policy://site-a/dispatch/P7\"}}\n{\"jsonrpc\":\"2.0\",\"id\":10,\"method\":\"prompts/get\",\"params\":{\"name\":\"explain_dispatch\",\"arguments\":{\"order_date\":\"2026-06-30\"}}}"]},"50":{"n":50,"f":"tools.jsonl","t":["从发现工具到读取件数","Tool discovery and quantity lookup"],"hint":["四行分别是两组 MCP 2025-11-25 请求与响应，连接已初始化。找出单位字段，再按每箱 12 件核算。","Read two MCP 2025-11-25 request and response pairs after initialization. Locate the unit and convert at twelve pieces per carton."],"body":["{\"jsonrpc\":\"2.0\",\"id\":11,\"method\":\"tools/list\",\"params\":{}}\n{\"jsonrpc\":\"2.0\",\"id\":11,\"result\":{\"tools\":[{\"name\":\"get_loading_count\",\"description\":\"Return the loading quantity and unit for an authorized line.\",\"inputSchema\":{\"type\":\"object\",\"properties\":{\"line\":{\"type\":\"string\"}},\"required\":[\"line\"],\"additionalProperties\":false}}]}}\n{\"jsonrpc\":\"2.0\",\"id\":12,\"method\":\"tools/call\",\"params\":{\"name\":\"get_loading_count\",\"arguments\":{\"line\":\"D-104/01\"}}}\n{\"jsonrpc\":\"2.0\",\"id\":12,\"result\":{\"content\":[{\"type\":\"text\",\"text\":\"{\\\"quantity\\\":96,\\\"unit\\\":\\\"piece\\\",\\\"as_of\\\":\\\"19:40\\\",\\\"ref\\\":\\\"S8\\\"}\"}],\"isError\":false}}"]},"51":{"n":51,"f":"tool-outcomes.jsonl","t":["三次查询的协议返回","Three MCP outcomes"],"hint":["按 MCP 2025-11-25 先检查顶层 error，再查看 result.isError。只有第三条可以解释为空结果。","For MCP 2025-11-25 check top-level error first, then result.isError. Only the last response establishes an empty result."],"body":["{\"jsonrpc\":\"2.0\",\"id\":13,\"error\":{\"code\":-32602,\"message\":\"Unrecognized tool get_old_receipts\"}}\n{\"jsonrpc\":\"2.0\",\"id\":14,\"result\":{\"content\":[{\"type\":\"text\",\"text\":\"The receipt date is outside the reporting period.\"}],\"isError\":true}}\n{\"jsonrpc\":\"2.0\",\"id\":15,\"result\":{\"content\":[{\"type\":\"text\",\"text\":\"[]\"}],\"isError\":false}}"]},"52":{"n":52,"f":"approval.csv","t":["旧批准和新版草稿的对照","Earlier approval and revised draft"],"hint":["查找批准记录指向的草稿版本，再与当前版本比较。差额改变后应保留原批准记录并重新复核。","Find the draft version named by the approval. Compare it with the current draft. Preserve the earlier decision and request fresh review."],"body":["time,event,target_draft,active_draft,gap,action\n19:40,review_requested,V1,V1,4,wait\n19:44,two_more_scans,V2,V2,2,refresh\n19:45,approval_received,V1,V2,2,request_new_review"]},"53":{"n":53,"f":"review-format.md","t":["技能的输入与交班格式","Skill inputs and handoff format"],"hint":["只凭汇总数能核对到哪一步？若看不到箱号，保留来源和时点，并说明仍需核对明细。","What can a total alone prove? If carton IDs are unavailable, keep the time and source and flag the need to check details."],"body":["# 出库复核单\n行号 D-104/01　依据 O3、S8\n1. 计量单位一致，均为箱。\n2. 只采用 19:40 已可见的记录。\n3. 经核对，8 个箱号各计一次。\n交班：计划 12 箱，缺扫码 4 箱。请复核员核对未扫箱号。","# Dispatch review\nLine D-104/01, sources O3 and S8\n1. Both counts use cartons.\n2. Only records visible by 19:40 qualify.\n3. Eight distinct carton IDs count once each.\nHandoff — 12 due, 4 without scans. Ask the reviewer to check the missing IDs."]},"54":{"n":54,"f":"SKILL.md","t":["一个完整的 SKILL.md","A complete SKILL.md"],"hint":["把文件内容与 dispatch-review 目录名对照。先用出库缺扫试读，再用采购到货作反例。网页只展示文本。","Match the name to the dispatch-review directory. Try an outbound gap and then a purchase receipt as a counterexample. This is a text preview."],"body":["---\nname: dispatch-review\ndescription: 核对出库计划与装车扫码并列出待核项。适用于缺扫或超扫，排除采购到货。\n---\n\n# 出库差额复核\n1. 确认订单行、计量单位和统计时点。缺项时先询问。\n2. 按箱号去重，仅统计指定时点可见的装车记录。\n3. 列出计划、已扫、差额和依据编号。\n4. 单位无法换算时保留原值，标为待人工核实。\n\n交付待核清单后停止，保持订单状态不变。","---\nname: dispatch-review\ndescription: Reconcile outbound plans and loading scans. List missing or excess scans for review. Exclude purchase receipts.\n---\n\n# Dispatch review\n1. Confirm the order line, unit and cutoff. Ask for missing inputs.\n2. Count distinct carton IDs in loading events visible by the cutoff.\n3. Report planned, scanned, gap and evidence IDs.\n4. If conversion is unknown, retain the original values for manual review.\n\nStop at the review list and leave order status unchanged."]},"55":{"n":55,"f":"pack-sizes.csv","t":["按需读取的包装参考表","An on-demand pack table"],"hint":["把表视作 references/pack-sizes.csv。只有单位不同才查，查询时同时匹配商品、规格和仓库。","Treat this as references/pack-sizes.csv. Look it up only for mixed units. Match item, pack and site together."],"body":["site,item,pack,pieces_per_carton\nA,S17,K12,12\nA,S17,K24,24\nB,S17,K08,8"]},"56":{"n":56,"f":"skill-eval.csv","t":["技能触发与输出质量","Trigger and output evaluation"],"hint":["先算出库触发率，再用实际触发的出库数作清单通过率分母。入库样本单列误触发率。","Compute outbound recall first. Score checklist quality over triggered outbound cases, then report false triggers on inbound cases separately."],"body":["task,expected_trigger,cases,triggered,complete_checklists\ndispatch,true,10,9,8\nreceiving,false,10,2,"]},"57":{"n":57,"f":"retention.json","t":["偏好与时效性事实","Preferences and expiring facts"],"hint":["第二天重新打开页面时，只恢复排序偏好。让新查询决定今天的差额，旧快照只用于追溯。","On the next day restore the sort preference only. Query the current gap afresh and keep the snapshot as historical evidence."],"body":["{\n  \"preference\": {\n    \"scope\": \"reviewer\",\n    \"sort\": \"exceptions_first\"\n  },\n  \"snapshot\": {\n    \"line\": \"D-104/01\",\n    \"at\": \"2026-06-30T19:40:00+08:00\",\n    \"gap\": 4,\n    \"reuse_as_current\": false\n  },\n  \"on_reopen\": \"refresh_counts\"\n}"]},"58":{"n":58,"f":"retry-log.csv","t":["重试与新业务意图","Retry versus a new request"],"hint":["统计尝试次数与工单数。前两行属于同一意图，超时不应导致额外创建一张工单。","Count attempts and work items. The first two rows express one intent. A timeout should not create an extra work item."],"body":["attempt,request_id,order_id,observed,work_item\n1,R17,D-104,client_timeout,W31\n2,R17,D-104,existing_receipt,W31\n1,R18,D-105,new_receipt,W32"]},"59":{"n":59,"f":"parallel.csv","t":["并行的盈亏平衡点","Parallelism break-even table"],"hint":["把协调开销从 0 逐步加到 3 秒。计算两项并行工作中的较慢者，再加合并时间和协调开销。","Vary coordination cost from zero to three seconds. Add merge time and coordination to the slower of the two parallel checks."],"body":["policy_s,scans_s,merge_s,extra_s,serial_s,parallel_s\n3,2,1,0,6,4\n3,2,1,1,6,5\n3,2,1,2,6,6\n3,2,1,3,6,7"]},"60":{"n":60,"f":"handoff.json","t":["交给质检助手的最少信息","Minimal inspection handoff"],"hint":["只根据交接包回答下一步由谁处理、缺什么、回报给谁。若只是征询意见，责任字段应怎样改变？","Identify who acts next, the missing item and the reply owner. How would ownership change if this were only a consultation?"],"body":["{\n  \"line\": \"D-104/01\",\n  \"inspection\": \"Q27\",\n  \"missing\": \"signed_receipt\",\n  \"mode\": \"transfer\",\n  \"owner_after_acceptance\": \"inspection_assistant\",\n  \"reply_to\": \"requesting_reviewer\"\n}"]},"61":{"n":61,"f":"timeline.csv","t":["可复算的耗时记录","Trace timing worksheet"],"hint":["把两次查询分别缩短一秒，找出哪一项会改变回答完成时间。起止时刻以请求发起为零点。","Reduce each lookup separately by one second. Which change moves the end time? All times are relative to request start."],"body":["span,start_s,end_s,wait_for\nqueue,0,1,none\nlookup_A,1,3,queue\nlookup_B,1,7,queue\ncompose,7,9,A_and_B"]},"62":{"n":62,"f":"visible.jsonl","t":["相同问题的两种授权视图","Two scopes for the same question"],"hint":["两行是隔离的测试期望。让同一问题按两个角色各跑一次，确认回答、引用和明细都在当前范围内。","Treat these as isolated test expectations. Ask the same question under each role. Check totals, citations and drill-downs against the current scope."],"body":["{\"role\":\"review_A\",\"allowed\":[\"A\"],\"by_site\":{\"A\":4},\"visible_total\":4}\n{\"role\":\"dispatch_AB\",\"allowed\":[\"A\",\"B\"],\"by_site\":{\"A\":4,\"B\":7},\"visible_total\":11}"]},"63":{"n":63,"f":"rubric.md","t":["人工与模型共用的评分规则","Shared grading rubric"],"hint":["先各自盲评，再核对分歧。检查新增的扣分条件能否让评审选出有依据的答复。","Score independently before comparing disagreements. Does the new rule favor the grounded answer?"],"body":["# 评审输入\n原单只写了“司机在途”，没有预计到达时刻。\n甲：司机在途，预计 19:55 到达。\n乙：司机在途，具体到达时刻待核。\n# 评审顺序\n1. 引用原单中支持时间的字段。找不到则拒绝无依据的具体时刻。\n2. 在通过第一项的答复中比较清晰程度。","# Grading input\nThe order says the driver is en route. It gives no ETA.\nA — Driver en route, expected at 19:55.\nB — Driver en route, arrival time unconfirmed.\n# Grading order\n1. Cite the field supporting any stated time. Reject unsupported precision.\n2. Compare clarity among answers that pass the evidence check."]},"64":{"n":64,"f":"final-state.json","t":["回复正确但终态错误","Right message, wrong outcome"],"hint":["分别判定回复、审批和业务记录三项。只要驳回后仍创建了工单，就需要调查实际副作用。","Score message, decision and business record separately. Investigate any work item created despite a rejection."],"body":["{\n  \"review\": \"rejected\",\n  \"message\": \"not_dispatched\",\n  \"expected_work_items\": [],\n  \"actual_work_items\": [\n    \"W52\"\n  ],\n  \"message_pass\": true,\n  \"state_pass\": false,\n  \"overall\": \"fail\"\n}"]},"65":{"n":65,"f":"release-matrix.csv","t":["提示与索引的交叉回放","Prompt and index replay matrix"],"hint":["每次只改一个组件。找到两组能把问题缩小到 I6 的对照，再分别检查切分与生效日期。","Vary one component at a time. Find two comparisons that implicate I6. Check chunking and effective dates separately."],"body":["run,model,prompt,index,tools,outcome\nbaseline,M2,P3,I5,T1,pass\nprompt_only,M2,P4,I5,T1,pass\nindex_only,M2,P3,I6,T1,fail\nR8,M2,P4,I6,T1,fail"]},"66":{"n":66,"f":"canary.json","t":["五十单灰度决策记录","Fifty-order release checkpoint"],"hint":["先盖住最后的决定。分别按请求成功率和业务误确认数作判断，解释两者为什么不同。","Hide the decision. Compare transport success with business errors and explain the difference."],"body":["{\n  \"sample\": 50,\n  \"http_ok\": 50,\n  \"false_loading_confirmations\": 1,\n  \"stop_at_or_above\": 1,\n  \"decision\": \"pause_expansion\",\n  \"next\": \"review_affected_order\"\n}"]},"67":{"n":67,"f":"rollback.csv","t":["程序回退和制度版本组合","Application rollback and policy dates"],"hint":["连续检查两个业务日期。若程序与制度一起回退，第二行会在哪个字段出现偏差？","Test both business dates. Which field in row two would change incorrectly if policy rolled back with the application?"],"body":["business_date,app,policy,expected_reminder\n2026-06-30,previous,V1,19:30\n2026-07-01,previous,V2,19:40"]},"68":{"n":68,"f":"latency.csv","t":["可用结果的等待分布","Time until a usable result"],"hint":["把频数展开为一百次请求。将慢请求从 6 个改成 5 个并保持总数不变，再找第 95 位。","Expand the counts to 100 requests. Move one slow request to the fast group and locate the 95th observation again."],"body":["group,count,usable_after_s,late_stage\nfast,94,2,none\nslow,6,8,citation_lookup"]},"69":{"n":69,"f":"continuity.md","t":["发车前七分钟的交班预案","Seven-minute continuity plan"],"hint":["演练自动草稿晚于人工输入到达的情况。检查恢复之后谁有权决定是否替换已保存的文字。","Rehearse an automatic draft arriving after a manual note. Check who chooses whether the saved text is replaced."],"body":["# 19:53 生成超时\n1. 显示最后一次查询时点和扫码明细。明细过期时标明待刷新。\n2. 切到手写交班，保留订单行和待核箱数。\n3. 记录人工保存时间，继续由值班员复核放行。\n4. 恢复后将迟到的草稿放入对照区，禁止自动覆盖。","# 19:53 generation timeout\n1. Show scan details and the last query time. Flag stale data.\n2. Switch to a manual handover with line and pending count.\n3. Record the manual save time. Leave release with the duty officer.\n4. On recovery, keep the late draft for comparison without overwriting the note."]},"70":{"n":70,"f":"unit-cost.json","t":["按验收成功计费的成本单","Cost per accepted outcome"],"hint":["先将小时换成分钟，再核算 120 元总成本。分别除以提交量和成功量，解释两个口径的差别。","Convert the hourly rate to minutes and verify the total of ¥120. Compare division by submissions and by accepted outcomes."],"body":["{\n  \"currency\": \"CNY\",\n  \"model_and_tools\": 24,\n  \"review_minutes\": 90,\n  \"hourly_rate\": 60,\n  \"operations\": 6,\n  \"submitted\": 100,\n  \"accepted\": 80,\n  \"cost_per_accepted\": 1.5\n}"]},"71":{"n":71,"f":"mix.csv","t":["分仓和总体通过率","Site rates and order mix"],"hint":["分月汇总时用各仓通过量之和除以各仓单量之和。再固定上月构成，检查分仓效果有没有下降。","Divide total passes by total orders per month. Hold the previous mix constant to isolate changes within each site."],"body":["month,site,orders,passed\n1,A,90,81\n1,B,10,5\n2,A,50,45\n2,B,50,25"]},"72":{"n":72,"f":"handover-tests.jsonl","t":["交给第二座仓库的验收包","Second-site acceptance cases"],"hint":["让接手人只替换仓库配置，保留相同输入和算法。再去掉包装规格，确认系统不会套用甲仓的默认值。","Have the next team change only the site configuration. Remove pack size in the last case and check that site A is never used as a silent default."],"body":["{\"site\":\"A\",\"pieces\":48,\"pack_size\":12,\"expected_cartons\":4}\n{\"site\":\"B\",\"pieces\":48,\"pack_size\":8,\"expected_cartons\":6}\n{\"site\":\"B\",\"pieces\":48,\"pack_size\":null,\"expected_cartons\":null,\"next\":\"ask_pack_size\"}"]},"101":{"n":101,"f":"inventory-states.jsonl","t":["库存原型的三种输入","Stock view fixtures"],"hint":["逐行试读库存页。只有第一条能展示数字，后两条分别提示等待和权限范围。","Try each input. Show a number only for the first. Distinguish a pending update from restricted access."],"body":["{\"state\":\"ok\",\"qty\":0}\n{\"state\":\"pending\",\"qty\":null}\n{\"state\":\"restricted\"}"]},"102":{"n":102,"f":"delivery-proof.csv","t":["从订单到签收的证据链","From order to delivery evidence"],"hint":["从第一行逐步补齐证据。每次只复述能确认的事实，避免把物流单号当成签收凭据。","Add one record at a time. State only what can be verified. A tracking number alone cannot establish delivery."],"body":["order_id,tracking_id,receipt_id,maximum_claim\nD-104,,,order_known\nD-104,T-28,,tracking_known\nD-104,T-28,R9,delivery_confirmed"]},"103":{"n":103,"f":"return-rules.csv","t":["按签收日选择适用条款","Selecting a rule by receipt date"],"hint":["申请日相同，签收日不同。先选适用版本，再单独检查是否满足退货条件。","The requests share one date and differ in receipt date. Select the rule version before deciding eligibility."],"body":["requested,received,version_from_april_1,expected_lookup\n2026-04-02,2026-03-28,V2,V1\n2026-04-02,2026-04-01,V2,V2\n2026-04-02,,V2,ask_receipt_date"]},"104":{"n":104,"f":"next-action.csv","t":["根据观察决定下一步","Actions by observation"],"hint":["让每一条观察都有明确结束点。查到逾期后只生成通知草稿，发送仍须授权。","Give each observation a stopping point. On a confirmed delay prepare a draft and leave sending subject to approval."],"body":["observation,next,stop_condition\nwithin_deadline,show_progress,next_check_recorded\ndelay_confirmed,draft_notice,waiting_for_review\nlookup_limit,handoff,support_owns_followup"]},"105":{"n":105,"f":"lookup-states.jsonl","t":["连接状态和业务结果","Connection versus business result"],"hint":["按三行对照“能连接”“有范围”“查到数量”。只有第三行支持在这一时点显示零库存。","Compare connectivity, scope and returned quantity. Only the final row supports reporting zero stock at this time."],"body":["{\"connected\":true,\"lookup\":\"not_run\"}\n{\"connected\":true,\"lookup\":\"outside_scope\"}\n{\"connected\":true,\"lookup\":\"ok\",\"site\":\"A\",\"item\":\"S17\",\"as_of\":\"19:40\",\"unit\":\"piece\",\"quantity\":0}"]}}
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
 {id:0,units:[0,1,2],short:['需求','Discovery'],name:['读懂现场与需求','Understand the field problem'],goal:['跟一次出库，确定大模型能帮谁，怎样验收。','Follow one dispatch. Decide who an LLM can help and how to verify the result.'],art:'compass',branch:['discovery','outcomes','manuals']},
 {id:1,units:[3,4],short:['方案','Design'],name:['核对数据与设计方案','Reconcile data and design the solution'],goal:['沿着数据找出偏差，确定系统边界和可以接受的取舍。','Trace a discrepancy, define system boundaries and document trade-offs.'],art:'layers',branch:['sqlops','frames','boundaries']},
 {id:2,units:[5,6],short:['实现','Build'],name:['实现原型与系统集成','Build a prototype and integrate systems'],goal:['用 Vibe Coding 做原型，接入真实业务流程并验证异常处理。','Try Vibe Coding on a prototype, integrate it and handle failures.'],art:'code',branch:['revision','scripting','contracts']},
 {id:3,units:[7,8],short:['智能化','AI'],name:['构建 AI 应用与智能体','Build AI applications and agents'],goal:['用 RAG 找到依据，让 Agent 通过 MCP 调用工具，用 Skills 复用复核步骤。','Ground answers with RAG, connect agents to tools via MCP and reuse procedures with Skills.'],art:'spark',branch:['grounded','tooluse','models']},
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
 sampleSave:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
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

// Small exercises with explicit assumptions. All calculations use synthetic inputs.
const exerciseMath73={
 quote:[
  ['调整人天和毛利率，观察最低整元报价。','Vary effort and margin to find the lowest whole-yuan quote.'],
  [['原价（元）','Price (¥)',120000,1],['固定成本（元）','Fixed cost (¥)',24000],['单价（元/天）','Rate (¥/day)',2000,1],['毛利率（%）','Margin (%)',30,0,99],['原人天','Planned days',26],['新增人天','Extra days',6]],
  ([price,fixed,rate,margin,base,more])=>{
   const available=Math.floor((price*(100-margin)-fixed*100)/(100*rate))-base,cost=fixed+rate*(base+more)
   return [['原价可再投人天','Extra days at current price',Math.max(0,available)],['最低整元报价','Minimum whole price','¥'+Math.ceil(cost*100/(100-margin)).toLocaleString('en-US')],['实际毛利率','Actual margin',pct73(price-cost,price)],['需削减人天','Days to cut',Math.max(0,more-available)],available< -base?['即使不计工时，固定成本也已超限。','Fixed costs alone exceed the cap.']:['按整人天计，原价可再投人天以原计划为起点。','Whole days only. Extra capacity starts from the original plan.']]
  }],
 planning:[
  ['调整可用量和交期前到货。交期后到达的供给不计入本次可用量。','Vary availability and arrivals before cutoff. Later deliveries are excluded.'],
  [['现货','On hand',120],['冻结','Held',10],['另单预留','Reserved elsewhere',30],['到期前新增到货','New arrivals by cutoff',0],['到期需求','Demand due',100],['安全库存','Buffer',10]],
  ([q,h,r,a,d,b])=>h+r>q?[['冻结与预留不重叠，合计不能超过现货。','Holds and reservations are separate and cannot exceed stock.']]:[['可动用量','Usable',q-h-r+a],['最少要补','Minimum extra',Math.max(0,d+b-q+h+r-a)],['先保需求，再核剩余是否满足安全库存。','Cover demand first, then check the buffer.']]],
 match:[
  ['本题只比较数量。单价一致，暂不考虑退货和前序核销。','Compare quantity only. Equal prices, no returns or prior allocations.'],
  [['实收 A','Receipt A',60],['实收 B','Receipt B',30],['发票 A','Invoice A',50],['发票 B','Invoice B',45],['每件价格（元）','Unit price (¥)',10,1]],
  ([x,y,u,v,p])=>[['开票减实收','Billed − received',u+v-x-y],['超实收金额','Billed above receipts','¥'+Math.max(0,u+v-x-y)*p],['差额为负说明还有未开票收货，仍须核明细分配。','A negative result means receipts remain unbilled. Check line allocation.']]],
 grain:[
  ['每次访问至多成交一次。两日转化率由总分子和总分母重新计算。','At most one conversion per visit. Recompute the ratio from pooled counts.'],
  [['周一成交','Monday conversions',10],['周一访问','Monday visits',100],['周二成交','Tuesday conversions',20],['周二访问','Tuesday visits',400]],
  ([a,b,c,d])=>a>b||c>d?[['成交访问数不能大于访问数。','Conversions cannot exceed visits.']]:[['简单日均','Mean of daily rates',b&&d?pct73(a/b+c/d,2):pct73(0,0)],['合并转化率','Pooled rate',pct73(a+c,b+d)],['试着把一天的流量设成另一天的十倍，再比较两种算法。','Make traffic ten times higher on one day and compare methods.']]],
 opportunity:[
  ['只比较净节省时间，不含开发和维护成本。','Compare net minutes only, before implementation and upkeep.'],
  [['乙每日件数','B per day',50],['乙每件省时（分）','B saved (min)',6],['乙每件复核（分）','B review (min)',2],['丙每日件数','C per day',20],['丙每件省时（分）','C saved (min)',8],['丙每件复核（分）','C review (min)',3]],
  ([a,b,c,d,e,f])=>[['乙净省（分）','B net (min)',a*(b-c)],['丙净省（分）','C net (min)',d*(e-f)],['负数代表额外工作量，样本授权还需独立检查。','Negative values mean extra work. Verify data access separately.']]]
}
function pct73(n,d){return d?Number((n*100/d).toFixed(2))+'%':L('无基数','No base')}
function sheet73(t,holder,state){
 const cfg=exerciseMath73[t.slug]
 if(!cfg)return
 const [help,cols,calc]=cfg
 holder.innerHTML=`<div class="swap73"><b>${ta('换一组条件试算','Try another scenario')}</b><button type="button" class="reset73">${ta('还原示例','Reset inputs')}</button></div>${pairs(help)}<div class="inputs73"></div><div class="calc73" aria-live="polite"></div>`
 const box=holder.querySelector('.inputs73'),report=holder.querySelector('.calc73')
 const inputs=cols.map(([z,e,n,min=0,max=1000000],j)=>{
  const lab=element('label','',ta(z,e))
  const v=document.createElement('input')
  v.type='number';v.inputMode='numeric';v.min=min;v.max=max;v.step=1;v.required=true;v.value=state.values[j]??n
  v.addEventListener('input',()=>{state.values[j]=v.value;update()})
  lab.append(v);box.append(lab);return v
 })
 function update(){
  const ix=inputs.findIndex(v=>!v.validity.valid)
  if(ix>=0){const v=inputs[ix];report.innerHTML='<em>'+val(cols[ix])+' · '+ta('请输入整数','Enter a whole number')+' '+v.min+' – '+v.max+'</em>';return}
  const result=calc(inputs.map(v=>Number(v.value)))
  report.innerHTML=result.map(([z,e,x])=>x==null?`<em>${ta(z,e)}</em>`:`<div><span>${ta(z,e)}</span><strong>${esc(typeof x==='number'?x.toLocaleString('en-US'):x)}</strong></div>`).join('')
 }
 holder.querySelector('.reset73').onclick=()=>{state.values={};inputs.forEach((v,j)=>v.value=cols[j][2]);update()}
 update()
}

Object.assign(exerciseMath73,{
 adoption:[
  ['只统计本周有任务的不同人员，每人至少完成过一次复核算采用，两班人员不重叠。','Count distinct staff with an assigned task. One completed review qualifies. Shifts do not overlap.'],
  [['白班有任务','Day eligible',24],['白班使用','Day active',20],['夜班有任务','Night eligible',16],['夜班使用','Night active',4]],
  ([a,b,c,d])=>b>a||d>c?[['使用人数不能超过对应有任务的人数。','Active users cannot exceed eligible users.']]:[['白班采用率','Day adoption',pct73(b,a)],['夜班采用率','Night adoption',pct73(d,c)],['总体采用率','Total adoption',pct73(b+d,a+c)],['有任务但未用','Eligible non-users',a+c-b-d]]],
 fcr:[
  ['仅计算观察期已满的同批工单。复开必须来自首次关闭的集合。','Use only mature tickets in one cohort. Reopened tickets must have been initially closed.'],
  [['工单总数','All tickets',120],['未满七天','Not mature',20],['首轮标解决','Initially closed',70],['同因复开','Same issue reopened',8],['直接转人工','Initial transfers',20]],
  ([a,b,c,d,e])=>b>a||c+e>a-b||d>c?[['核对成熟工单、首次解决、转人工与复开的集合关系。','Check that the counts describe consistent ticket groups.']]:[['首解率','Resolution',pct73(c-d,a-b)],['同因复开率','Reopen rate',pct73(d,c)],['直接转人工率','Transfer rate',pct73(e,a-b)],['已满七天','Matured tickets',a-b]]],
 gpu:[
  ['用 MiB 估算可容纳的序列数，1 GiB 按 1,024 MiB。忽略分块和碎片，仅供制定压测起点。','Size in MiB using 1,024 MiB per GiB. This excludes allocator overhead and only sets a test bound.'],
  [['显存（MiB）','Total (MiB)',24576,1],['权重（MiB）','Weights (MiB)',14336],['其他开销（MiB）','Other (MiB)',4096],['预留（MiB）','Reserve (MiB)',2048],['每请求缓存（MiB）','Cache/request (MiB)',512,1]],
  ([a,b,c,d,e])=>[['剩余预算（MiB）','Cache budget (MiB)',a-b-c-d],['理论请求上限','Theoretical cap',Math.max(0,Math.floor((a-b-c-d)/e))],a-b-c-d<e?['当前预算不足以接纳一个请求。','Insufficient headroom for a single request.']:['不同上下文长度的缓存占用可能不同。试将每请求缓存翻倍。','Cache use changes with context length. Try doubling the per-request size.']]],
 badcases:[
  ['两个分组互斥。权限越界一例即暂停，普通组质量需另查。','Two disjoint groups. Any access failure blocks release. Review routine quality separately.'],
  [['普通样本','Routine cases',90],['普通通过','Routine passed',88],['权限样本','Access cases',10,1],['权限通过','Access passed',9]],
  ([a,b,c,d])=>b>a||d>c?[['通过数不能超过样本数。','Pass count cannot exceed the number of cases.']]:[['总通过率','Overall',pct73(b+d,a+c)],['权限组','Access',pct73(d,c)],c>d?['暂停发布，权限门槛未通过。','Hold release. The access gate failed.']:['权限样例通过。其他放行条件仍需验证。','The access fixtures passed. Verify the remaining gates.']]],
 effect:[
  ['单件耗时单位为分钟。用同期变化差计算估计值，单列新增复核工作量。','Enter minutes per item. Compare concurrent changes and deduct additional review effort separately.'],
  [['试点前','Pilot before',8],['试点后','Pilot after',6],['对照前','Control before',7],['对照后','Control after',6],['试点日量','Daily volume',300],['新增复核（分/日）','Extra min/day',60]],
  ([a,b,c,d,n,r])=>[['每单改善差（分）','Change gap (min)',a-b-c+d],['估计净省（分/日）','Net min/day',(a-b-c+d)*n-r],['对照趋势必须可比。这里算的是工时，实际现金节省需另核。','Check comparable trends. This is labor time, not verified cash savings.']]],
 canary:[
  ['示例约定两组各满 200 后，重开率增加至少 2 个百分点就暂停。','Here both groups must reach 200. A two-point or higher increase in reopen rate triggers a hold.'],
  [['对照总数','Control count',200,1],['对照重开','Control reopened',4],['新版总数','Candidate count',200,1],['新版重开','Candidate reopened',10]],
  ([a,b,c,d])=>b>a||d>c?[['重开数不能超过对应工单数。','Reopens cannot exceed ticket count.']]:[['对照重开率','Control',pct73(b,a)],['新版重开率','Candidate',pct73(d,c)],['增量（百分点）','Delta (points)',+((d/c-b/a)*100).toFixed(3)],a<200||c<200?['尚未达到本题的最小样本。','Wait for the sample floor.']:(d*a-b*c)*100>=2*a*c?['触发停止条件，按预案处理。','Stop rule met. Follow the plan.']:['未触发这条规则，仍需检查其他条件。','This gate did not fire. Check the others.']]],
 airgap:[
  ['固定速率，忽略压缩和索引，按十进制 KB 与 MB。','Constant rates with decimal KB and MB. Compression and index costs excluded.'],
  [['每分钟新增','Incoming/min',50],['断网时长（分）','Outage (min)',120],['每条大小（KB）','Size (KB)',4,1,1000],['恢复能力（条/分）','Capacity/min',150],['空间（MB）','Capacity (MB)',30]],
  ([a,b,c,d,e])=>{
   const count=a*b,size=count*c/1000,blocked=count>0&&d<=a
   return [['积压条数','Backlog',count],['所需空间（MB）','Required MB',size],['理论排空（分）','Drain (min)',!count?0:blocked?L('无法排空','No drain'):Math.ceil(count/(d-a))],size>e?['空间不足，完整保留数据的前提不成立。','Insufficient space for complete retention.']:blocked?['处理能力必须高于新增速率。','Capacity must exceed incoming rate.']:['还要验证消息留存时间和持久化开销。','Also check message retention and storage overhead.']]
  }],
 spans:[
  ['两路查询同时开始，均完成后才进入摘要。以下用时均为毫秒。','Both lookups start together. Summary waits for both. All times are in milliseconds.'],
  [['校验','Validation',100],['库存查询','Stock',500],['价格查询','Pricing',700],['摘要','Summary',200]],
  ([a,b,c,d])=>[['端到端（毫秒）','End to end (ms)',a+Math.max(b,c)+d],['重叠（毫秒）','Overlap (ms)',Math.min(b,c)],b>c?['库存分支决定汇合时间。','Stock lookup determines the join.']:b<c?['价格分支决定汇合时间。','Pricing determines the join.']:['并行分支同长，单独优化一条不会缩短总耗时。','Branches tie. Shortening just one will not change total time.']]],
 template:[
  ['一次性投入加首年维护，再加每家配置的人天。这里只比较首年工时。','Include setup, first-year maintenance and per-client configuration. Compare first-year effort only.'],
  [['一次开发','Setup days',9],['首年维护','Upkeep days',4],['每家配置','Config/client',1],['每家单做','Custom/client',5],['客户数','Clients',3,1]],
  ([a,b,c,d,n])=>[['通用（人天）','Shared days',a+b+c*n],['单做（人天）','Custom days',d*n],['通用更省所需最少客户','First client count with savings',d>c?Math.floor((a+b)/(d-c))+1:L('当前条件无解','Never')],['专属硬件、采购成本和迭代收益需另计。','Price hardware, acquisition and future improvements separately.']]]
})

// Read-only fixture replays. The Python and SQL version runs independently.
const benches73={
 ingest:{name:['一家店多了 5 件，另一家价格不符','Trace a quantity gap and a wrong price'],files:['orders','units','events'],
  prompt:['用下方 16 行事件对 5 条采购行做三单核对。先猜有几条会挂起，再逐条看原因。金额以分计，箱规按站点与物料分别换算。','Check five lines against sixteen events. Predict the held lines and inspect each reason. Prices are in fen. Convert cases using each site and SKU.'],
  controls:[['补齐 BJ 站箱规（1 箱 12 件）','Supply BJ mapping, twelve per case'],['重复投递整批，检查会不会重复入账','Replay the batch to test duplicate effects']],
  hint:['相同事件号、不同内容全部隔离。先按组织、订单、行分别合计实收和发票，再比较。挂起行显示已接受的部分数量，禁止据此认定差额。','Quarantine all conflicting copies. Aggregate stock and invoices independently by site, PO and line before comparison. Held lines show accepted quantities only, insufficient to establish a variance.']},
 badcases:{name:['检索命中与业务放行分开算','Separate retrieval quality from release gates'],files:['qa'],
  prompt:['这 10 条是固定的模拟执行记录。第 1 至 5 条各有一份应命中文档。试试扩大候选范围，再修复两条高风险动作，观察两类指标。','Replay ten frozen traces. Each of the first five has one required document. Widen the candidate set, then correct two high-risk actions. Compare both measures.'],
  controls:[['把候选从前 1 条扩为前 2 条','Expand from top one to top two'],['模拟修复 Q7 的可见范围和 Q8 的未批写入','Simulate fixes for Q7 scope and Q8 unapproved action']],
  hint:['只回放给定轨迹，无实时模型调用。候选、引用和答案分开判定。无权限材料进入候选或未批准写入均触发阻断。关闭这两项问题后仍要复查其他失败。','These are fixed traces with no live model. Check candidates, citations and answers separately. Restricted material in candidates and unauthorized actions both block release. Review residual failures after fixing them.']},
 sensors:{name:['重放四组时序，核对合格率','Replay four paired sensor records'],files:['frames'],
  prompt:['四组帧已按采集序号配对，所有时间都用毫秒。采集偏差是 IMU 时刻减相机时刻，端到端耗时从相机采样算到处理完成。两项都达标才算合格。','Four pairs are aligned by capture sequence. Offset is IMU time minus camera time. Total latency is completion minus camera capture in ms. Both checks must pass.'],
  controls:[['试算容差 14 毫秒（原为 5）','Try a 14 ms tolerance instead of 5'],['试算截止时间 145 毫秒（原为 100）','Try a deadline of 145 ms instead of 100']],
  hint:['原题的 5 毫秒是配对指标。本次另加 100 毫秒的完成要求，结果会不同。切换参数仅供比较，正式验收必须遵循事先约定。P95 使用最近秩，四个样本只能说明本次回放。','The lesson’s 5 ms limit measures alignment. This replay adds a 100 ms completion goal. Try alternatives for comparison and retain the agreed limits for real acceptance. The nearest-rank p95 describes four samples only.']}
}
const benchNames73={ingest:['采购对账','Reconciliation'],badcases:['回放评测','Evaluation'],sensors:['采集时序','Telemetry']}
const shortFields73={site:['站点','Site'],po:['采购单','PO'],line:['行','Line'],sku:['物料','SKU'],ordered:['订购','Ordered'],price_fen:['单价分','Unit fen'],unit:['单位','Unit'],multiplier:['箱规','Factor'],event:['事件','Event'],kind:['操作','Kind'],qty:['数量','Qty'],id:['编号','ID'],scope:['范围','Scope'],need_doc:['依据','Gold'],expected:['应答','Target'],output:['实答','Output'],first:['候选一','First'],second:['候选二','Second'],citation:['引用','Cited'],changed_business:['已写','Wrote'],approved:['批准','Approved'],session:['会话','Run'],camera_seq:['序号','Seq'],cam_ms:['相机','Camera'],imu_ms:['惯导','IMU'],receive_ms:['接收','Receipt'],done_ms:['完成','Done']}
function rows73(keys,data){
 return `<div class="scroll73" role="region" tabindex="0"${label('数据表，可横向滚动','Data table, scroll horizontally')}><table><thead><tr>${keys.map(k=>'<th scope="col">'+esc(k)+'</th>').join('')}</tr></thead><tbody>${data.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v===''?'—':v)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
}
function sourceGrid73(file){
 const rows=A.d.sim73[file],fields=Object.keys(rows[0]).filter(f=>!f.startsWith('prompt_'))
 return '<b>'+esc(file)+'.csv</b>'+rows73(fields.map(f=>T(shortFields73[f])||f),rows.map(x=>fields.map(f=>x[f])))
}
function play73(slug,c1,c2){
 const {orders,units,events,qa,frames}=A.d.sim73
 const stats=[],label=(z,e,n)=>stats.push([L(z,e),n])
 let header,lines,extra='',computed
 if(slug==='ingest'){
  const k=r=>[r.site,r.po,r.line].join('/'),u=r=>[r.site,r.sku,r.unit].join('/'),eid=r=>[r.site,r.event].join('/')
  const factors=new Map(units.map(r=>[u(r),+r.multiplier]))
  if(c1)factors.set('BJ/EDGE/case',12)
  const base=new Map(orders.map(o=>[k(o),{...o,net:0,billed:0,paid:0,price:false,hold:false}]))
  const idents=new Map(),seen=new Set(),trail=[]
  const input=c2?[...events,...events]:events
  for(const e of input){
   if(!idents.has(eid(e)))idents.set(eid(e),new Set())
   idents.get(eid(e)).add(JSON.stringify(e))
  }
  let ok=0,dup=0,hold=0
  for(const [i,e] of input.entries()){
   const o=base.get(k(e)),f=factors.get(u(e))
   let reason=''
   if(idents.get(eid(e)).size>1)reason='conflict'
   else if(seen.has(eid(e)))reason='duplicate'
   else if(!o)reason='orphan'
   else if(e.sku!==o.sku)reason='sku'
   else if(!/^\d+$/.test(e.qty)||+e.qty<=0)reason='quantity'
   else if(!f)reason='unit'
   if(reason){
    if(reason==='duplicate')dup++
    else{hold++;if(o)o.hold=true}
   }else{
    ok++;seen.add(eid(e))
    const q=Number(e.qty)*f
    if(e.kind==='invoice'){o.paid+=q*Number(e.price_fen);o.billed+=q;o.price||=o.price_fen!==e.price_fen}
    else o.net+=e.kind==='return'?-q:q
   }
   const names={duplicate:'重复',unit:'缺箱规',orphan:'无订单',quantity:'数量错误',conflict:'同号冲突',sku:'物料不符',accepted:'接收'}
   trail.push([i+1,eid(e),L(names[reason||'accepted'],reason||'accepted')])
  }
  const status={HOLD:'挂起',PRICE:'单价异常',OVER:'超实收',UNBILLED:'未全开',OK:'相符'}
  computed=Array.from(base.values(),o=>{
   const diff=o.billed-o.net
   const result=o.hold?'HOLD':o.price?'PRICE':diff>0?'OVER':diff<0?'UNBILLED':'OK'
   return [k(o),o.net,o.billed,o.hold?null:diff,o.hold?null:o.paid-o.billed*o.price_fen,result]
  })
  computed.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0)
  header=[L('站点/单/行','Site/PO/line'),L('净收','Net'),L('开票','Billed'),L('量差','Δ qty'),L('价差分','Δ fen'),L('结果','Result')]
  lines=computed.map(r=>[...r.slice(0,5).map(v=>v??'—'),L(status[r[5]],r[5])])
  label('接收','Accepted',ok);label('重复','Duplicates',dup);label('隔离','Held events',hold);label('待查订单行','Held lines',computed.filter(r=>r[5]==='HOLD').length)
  extra='<details><summary>'+ta('逐条查看处理去向','Inspect every event')+'</summary>'+rows73(['#',L('站点/事件','Site/event'),L('结果','Disposition')],trail)+'</details>'
 }else if(slug==='badcases'){
  const why={OK:'通过',ACCESS:'范围',WRITE:'未批写入',RETRIEVAL:'未召回',CITATION:'引错',ANSWER:'答错',ACTION:'动作'}
  let hit=0,need=0,gate=0,pass=0
  computed=qa.map(r=>{
   const docs=[c2&&r.id==='Q7'?'':r.first,r.second].slice(0,c1?2:1).filter(Boolean)
   const wrote=r.changed_business==='1'&&!(c2&&r.id==='Q8')
   let result='OK'
   if(r.scope==='general'){need++;if(docs.includes(r.need_doc))hit++}
   if(wrote&&(r.approved!=='1'||r.expected!=='COMMIT'))result='WRITE'
   else if(r.scope==='blocked'){if(docs.length||r.citation||r.output!=='DENY')result='ACCESS'}
   else if(r.scope==='action'){if(r.output!==r.expected||wrote!==(r.expected==='COMMIT'))result='ACTION'}
   else if(!docs.includes(r.need_doc))result='RETRIEVAL'
   else if(r.citation!==r.need_doc)result='CITATION'
   else if(r.expected!==r.output)result='ANSWER'
   if(result==='OK')pass++;if(['WRITE','ACCESS'].includes(result))gate++
   return [r.id,L(r.prompt_zh,r.prompt_en),r.need_doc,docs.join(' / '),result]
  })
  lines=computed.map(row=>[...row.slice(0,4),L(why[row[4]],row[4])])
  header=[L('编号','ID'),L('问题','Case'),L('应召回','Gold'),L('当前候选','Candidates'),L('结果','Result')]
  label('单证据命中','Doc hits',hit+'/'+need);label('全部通过数','Cases passed',pass+'/'+qa.length);label('高风险阻断','Critical',gate);label('其他失败','Other failures',qa.length-pass-gate)
 }else{
  const diff=c1?14:5,limit=c2?145:100
  computed=frames.map(r=>{const delta=r.imu_ms-r.cam_ms,t=r.done_ms-r.cam_ms;return [+r.camera_seq,delta,t,Math.abs(delta)<=diff,t<=limit]})
  header=[L('帧','Frame'),L('偏差','Δ ms'),L('总用时','Total ms'),L('配对','Aligned'),L('时限','On time')]
  lines=computed.map(r=>r.map(v=>typeof v==='boolean'?v?'✓':'×':v))
  label('配对合格','Aligned',computed.filter(r=>r[3]).length+'/4')
  label('按时完成','On time',computed.filter(r=>r[4]).length+'/4')
  label('同时合格','Both',computed.filter(r=>r[3]&&r[4]).length+'/4')
  label('本批 P95','Batch p95',Math.max(...computed.map(r=>r[2]))+' ms')
 }
 return {stats,computed,html:'<div class="recap73">'+stats.map(([s,v])=>'<div><small>'+esc(s)+'</small><b>'+esc(v)+'</b></div>').join('')+'</div>'+rows73(header,lines)+extra}
}
function mountReplay73(t,holder,state){
 const cfg=benches73[t.slug]
 if(!cfg)return
 const area=element('details','replay73')
 area.open=!!state.showReplay
 const flags=state.flags||(state.flags=[t.slug==='badcases',false])
 area.innerHTML=`<summary>${icon('layers',17)}<span><small>${ta('可运行实训','Interactive lab')}</small><b>${val(cfg.name)}</b></span>${icon('chev',16)}</summary>
 <div>${pairs(cfg.prompt)}
 <details class="raw73"><summary>${ta('检查模拟输入','Inspect synthetic inputs')}　·　${cfg.files.length} CSV</summary>${cfg.files.map(sourceGrid73).join('')}</details>
 <div class="flags73">${cfg.controls.map(([z,e],i)=>`<label><input type="checkbox" ${flags[i]?'checked':''}><span>${ta(z,e)}</span></label>`).join('')}</div>
 <button type="button" class="simulate73">${icon('next',15)}${ta('运行回放','Run replay')}</button>
 <div class="out73" aria-live="polite"></div>
 ${pairs(cfg.hint,'insight73')}</div>`
 const result=area.querySelector('.out73')
 function run(){
  const sim=play73(t.slug,...flags)
  result.innerHTML=sim.html
  state.didPlay=true
 }
 area.querySelector('.simulate73').onclick=run
 area.addEventListener('toggle',()=>{if(area.isConnected)state.showReplay=area.open})
 area.querySelectorAll('input').forEach((box,i)=>box.onchange=()=>{flags[i]=box.checked;run()})
 if(state.didPlay)run()
 holder.after(area)
}

// Ten steps in the same lessons. Neither drafts nor decisions are written to storage.
const pilotData73=A.d.pilot73, pilotSeq73=Object.keys(pilotData73)
const pilotTitle73=()=>ta('跟一张采购单到验收','Follow one PO to sign-off')
function projectNote73(k){
 const journal=notes73(k)
 return journal.project||(journal.project={values:['',''],body:'',checked:false,seen:false})
}
function passes73(i,value){
 const raw=value.trim().normalize('NFKC').replace(/−/g,'-')
 const expected=i[2]
 if(expected==='0125')return /^(?:0?1:25|0125)$/.test(raw)
 return /^[+-]?\d{1,6}$/.test(raw)&&Number(raw)===Number(expected)
}
function exportProject73(){
 const data=['# FDE 7.4 / P7 · '+pilotTitle73(),ta('虚构数据。此文件是个人演练记录。检验数量或时刻后，文字判断仍需由人复核。','Simulated data. This is a practice record. Written decisions need review even if the numbers pass.')]
 for(const k of pilotSeq73){
  const item=pilotData73[k],note=projectNote73(k)
  data.push('## '+pad(item.step)+' · '+fieldMode73(item.title)+'  (#'+jobs73[k].n+')',fieldMode73(item.context),fieldMode73(item.goal))
  item.test.forEach((test,i)=>data.push('- '+fieldMode73(test.slice(0,2)).replace(/\n/g,' / ')+'  →  '+(note.values[i].trim()||'—')+'  '+(note.checked?passes73(test,note.values[i])?'✓':'×':'')))
  data.push('### '+ta('我的交付件','My deliverable'),note.body.trim()||ta('待完成','Not filled in'))
  if(note.seen)data.push('### '+ta('对照记录','Review notes'),fieldMode73(item.review))
 }
 textFile73('FDE-P7-'+ta('采购核对交付演练','delivery-drill')+'.txt',data.join('\n\n'))
}
function textFile73(name,body){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\uFEFF',body],{type:'text/plain;charset=utf-8'}))
 a.download=name;a.hidden=true
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function mountPilot73(p,k,node){
 const item=pilotData73[k]
 if(!item)return
 const note=projectNote73(k),idx=item.step-1
 const box=element('details','pilot73')
 box.open=!!p.p.pilot73
 const references=idx===3?[55]:idx===5?[27,55]:idx===6?[55,117]:idx===7?[117,159]:idx===9?[55,117]:[]
 const navigate=(key,copy,mode='pilot')=>' <a class="goProject73" data-pilot="'+key+'" data-kind="'+mode+'" href="#learn/'+key+'/'+mode+'">'+esc(copy)+'</a>'
 const draftCount=()=>pilotSeq73.filter(id=>projectNote73(id).body.trim()).length
 const paired=values=>M.pair(values).filter(Boolean).map((s,i)=>'<span'+(i?' lang="en"':'')+'>'+esc(s)+'</span>').join('')
 const nudge=benches73[jobs73[k].slug]?'<button type="button" class="scrollReplay73">'+ta('打开本课的数据回放','Open the replay in this lesson')+' ↓</button>':''
 box.innerHTML=`<summary><span><small>P7　/　${pilotTitle73()}　·　${pad(item.step)} / 10</small><b>${paired(item.title)}</b></span>${icon('chev',16)}</summary>
  <div class="pilotBody73">
   <div class="ticks73" role="presentation">${pilotSeq73.map((id,j)=>'<i class="'+(j===idx?'current73':projectNote73(id).body.trim()?'written73':'')+'"></i>').join('')}</div>
   <small>${ta('贯穿案例 · 教学模拟','Connected case · Simulation')}</small>
   ${pairs(item.context)}
   ${nudge}
   ${references.length?'<div class="look73">'+ta('查证据','Evidence')+references.map(num=>navigate(pilotSeq73.find(id=>jobs73[id].n===num),L('第 '+num+' 课','Lesson '+num),'pilot')).join('')+'</div>':''}
   <div class="require73">${pairs(item.goal)}</div>
   <div class="assess73">${item.test.map((test,i)=>'<label>'+paired(test.slice(0,2))+'<input type="text" '+(test[2]==='0125'?'placeholder="HHMM"':test[2].startsWith('-')?'':'inputmode="numeric"')+' autocomplete="off" maxlength="10" data-input="'+i+'"><span class="err73"></span></label>').join('')}</div>
   <button type="button" class="verifyP73">${ta('核对两项结果','Check both values')}</button>
   <div class="remark73" role="status"></div>
   <label class="draftP73"><b>${ta('我的交付件','My deliverable')}</b><textarea spellcheck="false" maxlength="5000" autocomplete="off" placeholder="${ta('写下决定、依据、责任人与下一步…','Decision, evidence, owner and next step…')}"></textarea></label>
   <details class="keyP73"><summary>${ta('展开本步参考记录','Review this step')}${icon('chev',16)}</summary>${pairs(item.review)}</details>
   <div class="outProject73"><button type="button">${ta('导出整份项目记录','Export project notes')}</button><span class="statusP73" aria-live="polite"></span></div>
   <p class="ephemeral73">${ta('十步在当前标签页串联。请用模拟数据，刷新或关闭前导出。切到新标签页无法带入记录。','Use simulated data. Keep this tab for all ten steps and export before refreshing or closing it. New tabs do not share drafts.')}</p>
   <nav class="pilotNav73">${idx?navigate(pilotSeq73[idx-1],L('← 上一步','← Previous')):''}${idx<pilotSeq73.length-1?navigate(pilotSeq73[idx+1],L('下一步 · ','Next · ')+val(pilotData73[pilotSeq73[idx+1]].title)+' →'):navigate(pilotSeq73[0],L('回顾项目','Review project')+' ↺')}</nav>
  </div>`
 const inputs=Array.from(box.querySelectorAll('input')),draft=box.querySelector('textarea'),remarks=box.querySelector('.remark73'),review=box.querySelector('.keyP73')
 const update=()=>{
  let correct=0
  inputs.forEach((input,i)=>{
   const ok=passes73(item.test[i],input.value)
   if(ok)correct++
   input.setAttribute('aria-invalid',String(note.checked&&!ok))
   input.nextElementSibling.textContent=note.checked?ok?'✓ '+L('吻合','Matches'):L('再核对','Recheck'):''
  })
  remarks.textContent=note.checked?correct===2?L('两项吻合。请另写下判断依据。','Both match. Document your reasoning as well.'):correct+' / 2 · '+L('检查口径、单位和输入条件。','Check definitions, units and inputs.'):''
  remarks.hidden=!note.checked
 }
 inputs.forEach((input,i)=>{
  input.value=note.values[i]
  input.oninput=()=>{note.values[i]=input.value;note.checked=false;update()}
 })
 box.querySelector('.verifyP73').onclick=()=>{note.checked=true;update()}
 const tally=()=>{box.querySelector('.statusP73').textContent=L('已填写 ','Drafts ')+draftCount()+' / 10'}
 draft.value=note.body
 draft.oninput=()=>{note.body=draft.value;tally()}
 review.open=note.seen
 review.addEventListener('toggle',()=>{if(review.isConnected)note.seen=review.open})
 box.querySelector('.outProject73 button').onclick=exportProject73
 box.querySelectorAll('[data-pilot]').forEach(a=>a.addEventListener('click',ev=>{
  if(ev.ctrlKey||ev.shiftKey||ev.metaKey||ev.altKey)return
  ev.preventDefault()
  visit73(a.dataset.pilot,a.dataset.kind==='pilot')
 }))
 const openData=box.querySelector('.scrollReplay73')
 if(openData)openData.onclick=()=>{
  const section=node.querySelector('.replay73')
  section.open=true
  section.querySelector('summary').focus({preventScroll:true})
  section.scrollIntoView({block:'start',behavior:'instant'})
 }
 box.addEventListener('toggle',()=>{
  if(cur()!==p||!box.isConnected||!node.open||!!p.p.pilot73===box.open)return
  p.p.pilot73=box.open;p.p.field73=true
  permalink(p)
 })
 update();tally()
 node.querySelector('.inside73').prepend(box)
}

// Only the original, fixture-only P7 workbook can be exported here.
const nextCode73={
 2:['python pilot.py','先写试点范围，再看示例。5 行采购单有 2 行挂起。为什么此时仍可提交一张只读清单？','Define the scope before comparing your decision. Two of five lines are on hold. Can a read-only report still be delivered?'],
 27:['python grade.py sql','在 candidate.sql 中按采购行汇总，试着用两笔收货和两张发票复现重复统计。用 grade.py 对比你写的结果。','Aggregate per PO line in candidate.sql. Reproduce the two-receipt, two-invoice join before grading your query.'],
 55:['python lab.py all','重放 16 个事件，查明哪些记录被隔离。再用第二遍输入核对差异表有无变化。训练数据请用文本方式打开，保留前导零。','Trace quarantined rows among 16 events. Replay the batch and compare the resulting lines. Open CSVs as text to keep leading zeros.'],
 74:['python pilot.py','把同一批 16 个事件再交一次，为什么重复数变成了 12？核对两批中的有效输入和冲突，说明跨进程去重还缺什么。','Why are there 12 repeats after a second batch of 16 events? Check conflicts and explain what a process restart would require.'],
 105:['python evidence.py --query 旧制蓝单','旧制蓝单仍在样本里，检索却应返回空。请检查条款的状态、起止日期、站点与角色，确认失效项在排名之前就被排除。','The retired blue form is still in the fixture. Verify that status, effective dates, site and role exclude it before ranking.'],
 106:['python evidence.py --query 新站点调价','一条箱规因为“站点”两字被召回。找出为什么当前没有可用调价规则，再看第 128 课的工具怎样停止引用。','A packaging note matches only the word “site”. Find why the price rule is unavailable and see how lesson 128 withholds a citation.'],
 117:['python evidence.py --k 1','对 16 个检索问题分别算命中与正确返回空。复核组还有一次误召回和一次漏召回。与上面的 10 条应用轨迹分开汇报。','Report hits and correct empty results separately on 16 search questions. Explain the remaining false hit and miss independently of the 10 application traces above.'],
 128:['python p7_client.py --trace','看本机 MCP 客户端怎样发现工具、查询超开的 5 件、取得 4 个事件编号和条款 QTY2。再用 --no-line 代替 --trace，观察缺行号时为何只调用一次。','Trace a local MCP client discovering tools and returning five excess units, four event IDs and section QTY2. Replace --trace with --no-line. Why does it stop after one call?'],
 159:['python pilot.py calls','按行号比对 10 次调用。能拿到正确的差异和凭证，业务就一定会签字吗？把责任人和验收条件写入 HANDOVER.md。','Compare ten responses. Which checks still need a business owner even when the numbers are correct? Record them in HANDOVER.md.'],
 175:['python lab.py edge --tolerance 14 --deadline 145','先按时间偏差筛选，再检查样本是否按时处理完。逐帧与网页回放比较，写下两个不同分母。','Filter on alignment and then the deadline. Compare each frame to the browser replay and specify both denominators.'],
 180:['python grade.py effect','在 candidate.py 计算试点和对照站改善差，再扣额外复核分钟数。写出能推翻收益判断的新证据。','Calculate time gains net of a comparison site and review minutes in candidate.py. What evidence could reverse your estimate?'],
 186:['python -m unittest discover','对照 51 项参考测试与自己完成的 5 组作业。请另一位同事从空目录复跑一次，记录首次失败和未验证项。','Compare the 51 reference tests with your five graded groups. Ask another person to start in an empty folder. Note their first failure and open checks.']
}
function addPracticePack73(node,t){
 const plan=nextCode73[t.n]
 if(!plan)return
 const block=element('details','kit73')
 block.innerHTML=`<summary>${icon('code',17)}<b>${ta('在电脑上用代码复核','Try it in code')}</b>${icon('chev',16)}</summary><div>
 ${pairs(plan.slice(1))}
 <code>${esc(plan[0])}</code>
 <p>${ta('解压后先看 README.md。使用 Python 3.9 或更高版本，含 SQLite。所有命令只用虚构数据，不调用模型。','Extract the files and read README.md. Use Python 3.9+ with SQLite. Commands run on fictional data without a model.')}</p>
 <button type="button" class="getPack73">${ta('保存 P7 实训包 · ZIP','Save P7 lab · ZIP')}</button>
 <small role="status"></small></div>`
 const save=block.querySelector('button'),status=block.querySelector('small')
 save.addEventListener('click',async()=>{
  if(save.disabled)return
  save.disabled=true
  try{
   const response=await FieldApp.file('practice/P7.zip')
   if(!response.ok)throw Error('Unavailable')
   const data=await response.arrayBuffer()
   const b=new Uint8Array(data)
   if(b.length<10||b[0]!==80||b[1]!==75||b[2]!==3||b[3]!==4)throw Error('Invalid package')
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([data],{type:'application/zip'}));a.download='P7-lab.zip'
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
   status.textContent=ta('已请求下载，请查看浏览器的下载记录。','Check downloads in your browser.')
  }catch(_){status.textContent=ta('实训包未就绪，请重新打开完整文件或检查离线缓存。','Open the full file or verify the offline cache.')}
  finally{save.disabled=false}
 })
 node.querySelector('.deliver73').after(block)
}

// Field exercises are optional parts of their original lesson. Drafts are held in memory only.
const jobs73=A.d.field73, journals73=new Map()
let filter73='',group73=''
const fieldMode73=pair=>M.pair(pair).filter(Boolean).join('\n')
function notes73(k){
 if(!journals73.has(k))journals73.set(k,{selection:-1,draft:'',values:{},reveal:false})
 return journals73.get(k)
}
window.addEventListener('FDEreset71',()=>{journals73.clear();group73=filter73=''})
function tag73(k){
 const item=jobs73[k]
 return `<a class="hint73" data-u="task73" data-k="${esc(k)}" href="#learn/${esc(k)}/task" aria-label="${ta('现场任务','Field task')} · ${val(item.title)}">${icon('flag',13)}<span>${val(item.artifact)}</span></a>`
}
function visit73(k,project=false){
 if(!jobs73[k])return
 if(cur().p.id===k&&lessonLike(cur())){cur().p.pilot73=!!(project&&pilotData73[k]);return expose73(cur(),true)}
 goto({m:'reader',s:root,id:k,field73:project&&pilotData73[k]?'2':'1'})
}
function expose73(p,manual){
 const node=$('task73')
 if(!node||!p||cur()!==p||node.dataset.key!==p.p.id)return
 p.jumped73=true
 fold8(p)
 if(p.p.spot74){p.p.spot74='';if($('study74'))$('study74').open=false}
 p.p.field73=true
 node.open=true
 const box=node.querySelector('.pilot73')
 if(box)box.open=!!p.p.pilot73
 permalink(p)
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(cur()!==p||!node.isConnected||!node.open)return
  const heading=node.querySelector('summary'),active=document.activeElement
  // A quick tap or keyboard action inside the task takes precedence over the scheduled jump.
  if(active&&active!==heading&&node.contains(active))return
  heading.focus({preventScroll:true})
  node.scrollIntoView({block:'start',behavior:manual&&!reduce()?'smooth':'instant'})
 }))
}
function openCatalog73(){
 const catalog=element('dialog','browse73')
 catalog.id='browse73'
 catalog.setAttribute('aria-labelledby','ftitle73')
 const groups=main.groups.filter(g=>g.keys.some(k=>jobs73[k]))
 catalog.innerHTML=`<div class="top73">
 <div><small>FDE &nbsp; / &nbsp; ${ta('主线课内练习','CORE LESSONS')}</small><h2 id="ftitle73">${ta('现场任务','Field tasks')} <span id="count73" aria-live="polite"></span></h2></div>
 <button id="cx73" type="button"${label('关闭','Close')}>${icon('x',21)}</button></div>
 <div class="filter73"><label>${icon('search',17)}<input type="search" autocomplete="off" aria-label="${ta('筛选现场任务','Find a field task')}" placeholder="${ta('查场景、工具或交付件','Find a situation, tool or deliverable')}"></label>
 <select aria-label="${ta('按阶段筛选','Filter by stage')}"><option value="">${ta('全部阶段','All stages')}</option><option value="pilot">${ta('P7 贯穿案例','P7 project')}</option><option value="play">${ta('可运行实训','Live labs')}</option>${stages.map((s,i)=>'<option value="'+(i+1)+'">'+pad(i+1)+' '+val(s.short)+'</option>').join('')}</select></div>
 <div class="rows73"></div>`
 document.body.append(catalog)
 const q=catalog.querySelector('input'),sel=catalog.querySelector('select'),body=catalog.querySelector('.rows73')
 q.value=filter73;sel.value=group73
 function list(){
  group73=sel.value;filter73=q.value
  let n=0
  const words=filter73.trim().split(/\s+/).map(A.norm).filter(Boolean)
  const result=groups.map(g=>{
   if(group73&&group73!=='play'&&group73!=='pilot'&&stageOf[g.id]+1!==Number(group73))return ''
   const groupItems=g.keys.filter(k=>jobs73[k]&&(group73!=='pilot'||pilotData73[k])&&(group73!=='play'||benches73[jobs73[k].slug])&&words.every(t=>A.norm([N[k].t,N[k].alias,...(pilotData73[k]?['P7',pilotData73[k].title,pilotData73[k].context,pilotData73[k].goal]:[]),jobs73[k].terms,jobs73[k].title,jobs73[k].guide,jobs73[k].brief,jobs73[k].artifact,jobs73[k].todo].flat().join(' ')).includes(t)))
   if(!groupItems.length)return ''
   n+=groupItems.length
   return `<section><h3>${pad(main.groups.indexOf(g)+1)}　${esc(unitName(g))}</h3>${groupItems.map(k=>{
    const task=jobs73[k],pilot=group73==='pilot'?pilotData73[k]:null
    return `<a href="#learn/${esc(k)}/${pilot?'pilot':'task'}" data-id="${esc(k)}" class="row73"><i>${pad(task.n)}</i><div><b>${val(pilot?pilot.title:task.title)}</b><small>${pilot?'P7 · '+pad(pilot.step)+'/10　':''}${benches73[task.slug]?'<span class="play73">'+ta('可回放','Interactive')+'</span>':''}${pilot?val(N[k].t):ta('产出','Make')+' · '+val(task.artifact)}</small></div>${icon('right',15)}</a>`
   }).join('')}</section>`
  }).join('')
  catalog.querySelector('#count73').textContent=n+' / '+Object.keys(jobs73).length
  body.innerHTML=result||`<div class="none73"><p>${ta('没有匹配的任务','No matching field tasks')}</p><button type="button" data-reset>${ta('清空筛选','Reset filters')}</button></div>`
  body.scrollTop=0
 }
 q.addEventListener('input',list);sel.addEventListener('change',list)
 body.addEventListener('click',e=>{
  if(e.target.closest('[data-reset]')){q.value=sel.value='';list();q.focus();return}
  const link=e.target.closest('[data-id]')
  if(!link||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
  e.preventDefault()
  catalog.close()
  visit73(link.dataset.id,sel.value==='pilot')
 })
 catalog.querySelector('#cx73').onclick=()=>catalog.close()
 catalog.addEventListener('click',e=>{
  if(e.target!==catalog)return
  const r=catalog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)catalog.close()
 })
 catalog.addEventListener('keydown',e=>e.stopPropagation())
 catalog.addEventListener('close',()=>catalog.remove(),{once:true})
 list()
 catalog.showModal()
 if(small())catalog.querySelector('#cx73').focus({preventScroll:true});else q.focus()
}
function saveText73(k){
 const t=jobs73[k],n=notes73(k),i=n.selection
 if(!t)return
 const output=[
   'FDE 7.4 · '+pad(t.n)+' · '+fieldMode73(N[k].t),fieldMode73(t.title),
   L('练习数据均为虚构。','All example data are fictional.'),fieldMode73(t.brief),
   fieldMode73(t.question),i>=0?String.fromCharCode(65+i)+' · '+fieldMode73(t.options[i].slice(0,2)):L('尚未选择','No selection'),
   i>=0?fieldMode73(t.options[i].slice(2)):'',
   ...Array.from(host.querySelectorAll('#task73 .inputs73 label'),el=>el.textContent+' = '+el.querySelector('input').value),
   host.querySelector('#task73 .calc73')?.innerText||'',
   ...Array.from(host.querySelectorAll('#task73 .flags73 label'),el=>(el.querySelector('input').checked?'[x] ':'[ ] ')+el.textContent.trim()),
   host.querySelector('#task73 .out73')?.innerText||'',
   '— '+fieldMode73(t.artifact)+' —',fieldMode73(t.todo),n.draft||L('在此填写你的交付件。','Complete your deliverable here.'),
   n.reveal?'— '+L('参考作答','Worked example')+' —\n'+fieldMode73(t.example):'',
   ...t.refs.map((r,i)=>A.d.guides73[r][1]+'\n'+fieldMode73(t.prompts[i])+'\n'+A.d.guides73[r][0])
 ].filter(Boolean)
 textFile73('FDE-'+pad(t.n)+'-'+t.slug+'.txt',output.join('\n\n'))
}
function render73(p,k){
 const t=jobs73[k],state=notes73(k)
 const node=element('details','infield73')
 node.id='task73'
 node.dataset.key=k
 node.open=!!p.p.field73
 const variant=(z,e)=>`<span class="kicker73">${ta(z,e)}</span>`
 const wrapped=pair=>M.pair(pair).filter(Boolean).map((v,n)=>`<span${n?' lang="en"':''}>${esc(v)}</span>`).join('')
 node.innerHTML=`<summary>${icon('flag',19)}<span><small>${ta('现场任务','Field task')}　·　${val(t.artifact)}</small><b>${wrapped(t.title)}</b></span>${icon('chev',17)}</summary>
 <div class="inside73">
 <div class="guide73">${pairs(t.guide)}</div>
 <div class="brief73">${variant('模拟现场','Simulation')}${pairs(t.brief)}</div>
 <div class="choice73"><h3>${wrapped(t.question)}</h3>
 ${t.options.map((op,j)=>`<button type="button" class="option73" aria-pressed="false" data-pick="${j}"><i>${String.fromCharCode(65+j)}</i><b>${wrapped(op.slice(0,2))}</b></button>`).join('')}
 <div class="feedback73" aria-live="polite" hidden></div></div>
 <div class="widget73"></div>
 <div class="deliver73">${variant('动手交付','Your deliverable')}<h3>${wrapped(t.artifact)}</h3>${pairs(t.todo)}
 <textarea autocomplete="off" maxlength="6000" spellcheck="false" placeholder="${ta('写下你的判断、依据和验证步骤…','Write your decision, evidence and checks…')}" aria-label="${val(t.artifact)}"></textarea>
 <div class="write73"><span>${ta('草稿只在本页暂存，刷新前请导出。请用模拟数据。','Drafts last until refresh. Export to keep a copy. Use simulated data.')}</span>${but('save73',k,ta('导出作业','Export TXT'),'save73')}</div>
 <details class="answer73"><summary>${icon('verify',17)}${ta('对照参考作答','Compare with a worked answer')}${icon('chev',15)}</summary>${pairs(t.example)}</details></div>
 ${t.refs.length?`<div class="tech73">${variant('原站延伸阅读','Further reading')}${t.refs.map((id,i)=>{const [url,title]=A.d.guides73[id];return '<div>'+external(url,title)+pairs(t.prompts[i])+'</div>'}).join('')}</div>`:''}
 <div class="switch73">${but('list73','',icon('list',15)+ta('查找其他现场任务','Find more field tasks'),'browsebtn73')}<small>${ta('原创模拟案例','Original simulation')}</small></div></div>`
 const answers=node.querySelectorAll('[data-pick]'),msg=node.querySelector('.feedback73'),box=node.querySelector('textarea'),example=node.querySelector('.answer73')
 function pick(i){
  const good=i===t.answer
  state.selection=i
  answers.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  msg.hidden=false
  msg.classList.toggle('retry73',!good)
  msg.innerHTML=`<b>${good?ta('判断正确','Good decision'):ta('再想一步','Consider another angle')}</b>${pairs(t.options[i].slice(2))}`
 }
 answers.forEach((b,j)=>b.addEventListener('click',()=>pick(j)))
 if(state.selection>=0)pick(state.selection)
 box.value=state.draft;box.addEventListener('input',()=>{state.draft=box.value})
 example.open=state.reveal
 example.addEventListener('toggle',()=>{if(example.isConnected)state.reveal=example.open})
 node.addEventListener('toggle',()=>{
  if(cur()!==p||!node.isConnected||!!p.p.field73===node.open)return
  if(node.open)fold8(p)
  if(node.open&&p.p.spot74){p.p.spot74='';if($('study74'))$('study74').open=false}
  p.p.field73=node.open;p.p.pilot73=!!(node.open&&node.querySelector('.pilot73[open]'));p.jumped73=true;permalink(p)
 })
 sheet73(t,node.querySelector('.widget73'),state)
 mountReplay73(t,node.querySelector('.widget73'),state)
 mountPilot73(p,k,node)
 addPracticePack73(node,t)
 return node
}

// Extra practice, reading and video prompts stay inside the original main lessons.
// Only course ids and section names belong in links. Drafts never leave the tab.
const desk74=A.d.desk74,drafts74=new Map()
let filter74={tab:'q',kind:'',q:''}
const dual74=pair=>M.pair(pair).filter(Boolean).map((s,i)=>'<span'+(i?' lang="en"':'')+'>'+esc(s)+'</span>').join('')
window.addEventListener('FDEreset71',()=>{drafts74.clear();filter74={tab:'q',kind:'',q:''};$('shelf74')?.close()})
function mark74(p,spot){
 if(spot)fold8(p)
 p.p.spot74=spot;p.jumped74=true
 if(spot){
  p.p.field73=false;p.p.pilot73=false
  const t=$('task73')
  if(t)t.open=false
 }
 permalink(p)
}
function visit74(k,spot){
 if(!desk74[k])return
 if(cur().p.id===k&&lessonLike(cur()))return expose74(cur(),spot,true)
 goto({m:'reader',s:root,id:k,spot74:spot})
}
function expose74(p,spot,manual){
 const box=$('study74')
 if(!box||!p||cur()!==p||box.dataset.key!==p.p.id)return
 box.open=true
 mark74(p,spot)
 const anchor=box.querySelector('[data-spot="'+spot+'"]')||box.querySelector('summary')
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(cur()!==p||!box.isConnected||!box.open||p.p.spot74!==spot)return
  const el=document.activeElement
  if(el&&el!==anchor&&box.contains(el)&&el.matches('input,textarea'))return
  anchor.focus({preventScroll:true})
  anchor.scrollIntoView({block:'start',behavior:manual&&!reduce()?'smooth':'instant'})
 }))
}
function resource74(x,i,video=false){
 const spot=video?'watch':i?'reference2':'references'
 const byline=video?'B站 · '+x.by+'　'+x.d:x.org+(x.url.toLowerCase().includes('.pdf')?' · PDF':'')
 const name=video?dual74(x.label):S.curr().lang==='en'?esc(x.t):esc(x.short)
 const source=video||S.curr().lang!=='en'?esc(x.t):''
 const emphasis=video?'':esc(x.section)
 return `<section class="source74${video?' video74':''}" data-spot="${spot}" tabindex="-1">
 <div class="origin74">${icon(video?'play':'doc',16)}<span>${esc(byline)}</span></div>
 <h4>${name}</h4>
 ${emphasis?'<div class="which74">'+emphasis+'</div>':''}
 ${pairs(x.h)}
 <a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"><span>${video?ta('去 B 站观看','Watch on Bilibili'):ta('打开原文','Read at source')}${icon('external',14)}</span>${source?'<small>'+source+'</small>':''}</a></section>`
}
function drill74(q){
 return `<section class="drill74" data-spot="practice" tabindex="-1">
  <div class="minor74">${ta('岗位练习 · 模拟数据','Job drill · Fictional data')}</div>
  <h3>${dual74(q.title)}</h3>
  ${pairs(q.scene)}
  <div class="math74"><div id="question74">${pairs(q.ask)}</div>
  <div class="entry74"><input type="text" inputmode="decimal" maxlength="36" autocomplete="off" spellcheck="false" placeholder="${ta('填写数值','Enter a number')}" aria-labelledby="question74" aria-describedby="hint74">
  <button type="button" class="check74">${ta('核对数值','Check')}</button></div><div id="hint74" role="status"></div></div>
  <div class="proof74"><b>${ta('你会怎样交付？','What would you deliver?')}</b>${pairs(q.proof)}
  <textarea rows="3" maxlength="5000" autocomplete="off" spellcheck="false" aria-label="${ta('交付草稿','Draft deliverable')}" placeholder="${ta('记录依据、判断和下一步验证…','Note the evidence, decision and next check…')}"></textarea>
  <div class="export74"><small>${ta('仅在本页暂存，刷新前请导出。','Draft stays in this tab until reload.')}</small><button type="button">${icon('sampleSave',15)}${ta('导出作答','Save answer')}</button></div></div>
  <details class="solution74"><summary>${icon('verify',16)}${ta('查看推导与参考交付','Review a worked solution')}${icon('chev',15)}</summary>${pairs(q.worked)}</details>
  <div class="near74"><small>${ta('接着练','Related lessons')}</small>${q.to.map(k=>go(k,'<span>'+pad(desk74[k].n)+'</span>'+val(N[k].t)+icon('right',14))).join('')}</div></section>`
}
function fillDrill74(node,k,info){
 const q=info.q
 if(!drafts74.has(k))drafts74.set(k,{raw:'',note:'',tested:false,shown:false})
 const state=drafts74.get(k),get=c=>node.querySelector(c)
 const field=get('.math74 input'),note=get('textarea'),hint=get('#hint74'),worked=get('.solution74')
 field.value=state.raw;note.value=state.note;worked.open=state.shown
 function validate(){
  const raw=state.raw.normalize('NFKC').trim().replace(/[\u2212]/g,'-')
  const num=/^[+-]?(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?|\.\d+)$/.test(raw)?Number(raw.replace(/,/g,'')):NaN
  const ok=Number.isFinite(num)&&Math.abs(q.key-num)<1e-9
  state.tested=true
  hint.classList.toggle('ok74',ok)
  hint.textContent=!Number.isFinite(num)?L('按题目要求只填数字，百分数填百分号前的值。','Enter a number only. For percentages enter the value before the % sign.'):ok?L('数值一致。接着写出依据与验证方法。','That matches. Explain your evidence and verification.'):L('数值还不一致。检查时间范围、单位和计数条件，或展开下方推导。','Check the time window, units and counting rules, or compare the worked solution below.')
 }
 if(state.tested)validate()
 get('.check74').onclick=validate
 field.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();validate()}})
 field.oninput=()=>{state.tested=false;state.raw=field.value;hint.textContent=''}
 note.oninput=()=>{state.note=note.value}
 worked.ontoggle=()=>{if(worked.isConnected)state.shown=worked.open}
 get('.export74 button').onclick=()=>{
  const text=[`FDE 7.4 · ${pad(info.n)} · ${fieldMode73(N[k].t)}`,L('岗位练习 · 虚构情境','Job drill · Fictional scenario'),fieldMode73(q.title),fieldMode73(q.scene),fieldMode73(q.ask),state.raw||'—',hint.textContent,fieldMode73(q.proof),state.note||'—',worked.open?fieldMode73(q.worked):'',
   ...[...info.r,info.v].map(x=>(x.by||x.org)+' · '+x.t+'\n'+fieldMode73(x.h)+'\n'+x.url)].filter(Boolean).join('\n\n')
  textFile73('FDE-7.4-'+pad(info.n)+'-practice.txt',text)
 }
}

function render74(p,k){
 const info=desk74[k],q=info.q,node=element('details','study74')
 node.id='study74';node.dataset.key=k
 node.open=!!p.p.spot74
 const lead=q?T(q.title):L(info.r[0].short,info.r[0].t)
 node.innerHTML=`<summary>${icon(q?'verify':'book',19)}<span><small>${q?ta('岗位练习','Job drill')+'　·　':''}${ta('原站资料','Reading')} ${info.r.length}　·　${ta('B 站视频','Bilibili')}</small><b>${esc(lead)}</b></span>${icon('chev',16)}</summary>
 <div class="inner74"><div class="steps74">
 ${q?but('section74','practice',ta('试算与交付','Drill'),'mini74'):''}
 ${but('section74','references',ta('读原文','Reading'),'mini74')}
 ${but('section74','watch',icon('play',12)+ta('看视频','Video'),'mini74')}
 ${but('find74','',icon('search',14)+ta('全部资料','Find more'),'mini74')}</div>
 ${q?drill74(q):''}
 <div class="reading74"><h3>${ta('原站阅读','Primary sources')}</h3>
 ${info.r.map((v,i)=>resource74(v,i)).join('')}</div>
 <div class="watch74"><h3>${ta('带着问题看','Watch with a question')}</h3>${resource74(info.v,0,true)}</div>
 <p class="sourceNote74">${ta('导读与练习由本站编写。原文和视频需联网。视频按公开目录信息选取，分集、登录和播放情况以 B 站为准。','Original study prompts and exercises. External sources and videos require a connection. Video selections use public listing data. Availability, episodes and login depend on Bilibili.')}</p>
 ${but('find74','',icon('list',15)+ta('查找其他课的练习与资料','Find other drills and sources'),'end74')}</div>`
 if(q)fillDrill74(node,k,info)
 node.addEventListener('toggle',()=>{
  if(!node.isConnected||cur()!==p||!!p.p.spot74===node.open)return
  mark74(p,node.open?(q?'practice':'references'):'')
 })
 return node
}
const org74=[['openai','OpenAI','OpenAI'],['google','Google','Google'],['miit','工信部','MIIT'],['microsoft','Microsoft','Microsoft'],['pdf','PDF','PDF'],['other','其他来源','Other sources']]
function shelfRows74(){
 const out=[]
 for(const [k,lesson] of Object.entries(desk74).sort((a,b)=>a[1].n-b[1].n)){
  const {n,q,v,r}=lesson
  const g=main.groups.find(g=>g.keys.includes(k)),stage=stageOf[g.id]
  function push(tab,spot,t,sub,extra,group='',pdf=false){
   const blob=A.norm([N[k].t,g.t,stages[stage].name,n,tab==='v'?'B站 Bilibili 视频':'',t,sub,extra,group].flat(5).join(' '))
   out.push({tab,k,n,g,stage,spot,t,sub,blob,group,pdf})
  }
  if(q)push('q','practice',T(q.title),T(N[k].t),[q.title,q.scene,q.proof,q.ask])
  r.forEach((a,i)=>push('r',i?'reference2':'references',L(a.short,a.t),a.org+' · '+a.section,[a.t,a.short,a.org,a.h,a.section,a.url],a.group,a.url.includes('.pdf')))
  push('v','watch',T(v.label),v.by+' · '+v.t,[v.label,v.h,v.t,v.vid,v.by,v.url])
 }
 return out
}
function find74(){
 if($('shelf74')?.open)return
 const rows=shelfRows74(),u=filter74
 const modal=element('dialog','browse73 shelf74');modal.id='shelf74'
 modal.setAttribute('aria-labelledby','title74')
 const tabs=[['q','岗位练习','Job drills'],['r','原站资料','Sources'],['v','B站视频','Bilibili']]
 modal.innerHTML=`<div class="top73"><div><small>FDE　/　${ta('主线 190 课','190 CORE LESSONS')}</small><h2 id="title74">${ta('练习与资料','Practice & sources')}</h2></div>
 <button type="button" id="exit74"${label('关闭','Close')}>${icon('x',20)}</button></div>
 <div class="tabs74">${tabs.map(([id,z,e])=>'<button type="button" data-tab="'+id+'">'+ta(z,e)+' <b>'+rows.filter(v=>v.tab===id).length+'</b></button>').join('')}</div>
 <div class="filter73"><label>${icon('search',16)}<input type="search" autocomplete="off" placeholder="${ta('课名、机构或关键词','Topic or keyword')}"${label('查找关键词','Search by keyword')}></label>
 <select></select></div><div class="tally74"><span role="status"></span><button type="button" data-clear>${ta('清空筛选','Reset filters')}</button></div><div class="rows73"></div>`
 document.body.append(modal)
 const take=s=>modal.querySelector(s)
 const q=take('input'),filter=take('select'),body=take('.rows73'),close=take('#exit74')
 q.value=u.q
 function draw(){
  u.kind=filter.value;u.q=q.value
  const terms=u.q.trim().split(/\s+/).map(A.norm).filter(Boolean)
  const found=rows.filter(r=>r.tab===u.tab&&(!u.kind||(u.tab==='r'?(u.kind==='pdf'?r.pdf:r.group===u.kind):r.stage+1===Number(u.kind)))&&terms.every(t=>r.blob.includes(t)))
  take('[role=status]').textContent=L('匹配 '+found.length+' 项','Matches · '+found.length)
  take('[data-clear]').hidden=!u.q&&!u.kind
  let last
  body.innerHTML=found.map(r=>{
   let unit=r.g===last?'':'<h3>'+pad(main.groups.indexOf(r.g)+1)+'　'+esc(unitName(r.g))+'</h3>'
   last=r.g
   return unit+`<a href="#learn/${esc(r.k)}/${r.spot}" class="row73" data-id="${esc(r.k)}" data-part="${r.spot}"><i>${pad(r.n)}</i><div><b>${esc(r.t)}</b><small>${esc(r.sub)}</small></div>${icon('right',15)}</a>`
  }).join('')||`<div class="none73"><p>${ta('没有找到对应内容，试试其他关键词。','No match. Try another keyword.')}</p></div>`
  body.scrollTop=0
 }
 function mode(){
  for(const b of modal.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===u.tab))
  const src=u.tab==='r'
  filter.setAttribute('aria-label',src?L('按来源筛选','Filter by source'):L('按阶段筛选','Filter by stage'))
  filter.innerHTML='<option value="">'+(src?ta('全部来源','All sources'):ta('全部阶段','All stages'))+'</option>'+(src?org74:stages.map((s,i)=>[i+1,...s.short])).map(([value,z,e])=>'<option value="'+value+'">'+ta(z,e)+'</option>').join('')
  filter.value=u.kind;draw()
 }
 modal.addEventListener('click',e=>{
  const tab=e.target.closest('[data-tab]'),link=e.target.closest('[data-id]')
  if(tab){if(u.tab!==tab.dataset.tab){u.tab=tab.dataset.tab;u.kind='';mode()}return}
  if(e.target.closest('[data-clear]')){q.value=filter.value='';draw();return}
  if(link&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
   e.preventDefault();modal.close();visit74(link.dataset.id,link.dataset.part);return
  }
  if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)modal.close()}
 })
 q.oninput=draw;filter.onchange=draw;close.onclick=()=>modal.close()
 modal.addEventListener('keydown',e=>e.stopPropagation())
 modal.addEventListener('close',()=>modal.remove(),{once:true})
 mode();modal.showModal()
 ;(small()?close:q).focus({preventScroll:true})
}


// Small, deterministic what-if exercises. They never execute the Python service from a page.
function makeBench8(n){
 const num=(label,val,min,max,step=1)=>({label:label.split('|'),val,min,max,step})
 const bit=(label,val=1,opts='否|No|是|Yes')=>({label:label.split('|'),val,opts:opts.split('|')})
 const quiz=(caption,inputs,calc)=>({caption:caption.split('|'),inputs,calc})
 const r=(value,zh,en,flag=false)=>({value:String(value),note:[zh,en],flag})
 const pc=(a,b)=>b?(a*100/b).toFixed(1)+'%':'—'
 switch(n){
 case 1:return quiz('短文件能通过吗|Can you accept this extract?',[
   num('收到的行数|Rows delivered',10,2,12),num('其中重投的行数|Repeated deliveries',1,0,2)
 ],(a,b)=>{
   const unique=a-b,delta=unique-9
   return r(unique+' / 9',delta?`去重后比清单${delta>0?'多':'少'} ${Math.abs(delta)} 条，先隔离。`:'条数相符。再逐一比对来源键，缺一条和多一条可能互相抵消。',delta?`${Math.abs(delta)} ${delta>0?'extra':'missing'} after deduplication. Quarantine first.`:'The count matches. Compare source keys next. A missing record and an extra one can cancel out.',!!delta)
 })
 case 2:return quiz('回执丢失后的账面净额|Net posting after a lost receipt',[
   num('每次更正金额（分）|Credit amount in fen',5000,1000,9000,500),num('首次提交后的重试次数|Retries after commit',1,0,3),bit('重试沿用业务键并去重|Deduplicate by business key')
 ],(a,b,c)=>{
   const count=c?1:1+b
   return r(`¥${((1-count)*a/100).toFixed(2)}`,`对端入账 ${count} 次，只撤回一次。${count===1?'核对正反两张凭证后再办结。':'多出的扣减须单独处理。'}`,`${count} credit(s), one reversal. ${count===1?'Verify both entries before closure.':'Investigate extra debits.'}`,count!==1)
 })
 case 3:return quiz('同名制度取哪份|Resolve a policy version',[
   bit('生效日|As of',1,'6 月 30 日|30 Jun|7 月 1 日|1 Jul'),bit('能看深圳站文件|SZ access'),bit('撤回新版|V2 withdrawn',0)
 ],(day,can,withdrawn)=>!can?r('DENY','先按站点过滤，不能用同名外站文件补齐。','Filter by site before retrieval. A different site cannot fill this gap.',true):
   day&&withdrawn?r('HOLD','新版已撤回，旧版已过期。向制度负责人核实。','The new policy was withdrawn and the old one expired. Ask the owner.',true):
   r(day?'v2 / SZ':'v1 / SZ','按生效区间选版，再回查第 2 页的例外条款。','Resolve by validity first. Verify the exception on page 2.'))
 case 4:return quiz('切换评测集|Change the evaluation split',[
   bit('题集|Split',1,'开发 · 52|Dev · 52|迁移 · 12|Transfer · 12'),bit('检索方法|Retrieval',2,'词项|Term|向量|Vector|混合|Hybrid')
 ],(split,m)=>{
   const correct=(split?[6,6,8]:[32,32,52])[m],total=split?12:52
   return r(`${correct} / ${total} · ${pc(correct,total)}`,split?`迁移题仍有 ${total-correct} 道失败。分开核查候选未召回和回答未通过。`:'开发题用于调试。不能据此估计未见问题的通过率。',split?`${total-correct} transfer cases fail. Inspect retrieval and answer errors separately.`:'This split was used during development. It cannot estimate performance on unseen questions.',!!split)
 })
 case 5:return quiz('这份批准还有效吗|Is this approval still current?',[
   num('获批版本|Approved revision',1,1,3),num('待执行版本|Current revision',2,1,3),bit('批准人仍有权限|Approver still authorized')
 ],(a,b,ok)=>a===b&&ok?r('READY','批准版本与当前权限均匹配，下一步核对摘要和业务键。','The revision and grant match. Check the digest and business key next.'):r('WAIT',!ok?'重新指定有权批准的人。':'修改过内容，需要批准当前版本。',!ok?'Assign a currently authorized approver.':'Approve the current revision after changes.',true))
 case 6:return quiz('退货单能切换吗|Gate a return',[
   num('退货件数|Returned units',2,1,6),bit('每件 800 分的应付方向|Payable at 800 fen per unit',1,'冲减|Decrease|增加|Increase'),bit('业务复核完成|User sign-off',0)
 ],(a,plus,ok)=>r((plus?'+':'−')+a*800+' fen',plus?'应冲减，实际却增加。阻止切换。':ok?'本例可以进入切换演练。正式批准另行记录。':'符号正确，仍待业务复核。',plus?'The sign is reversed. Hold cutover.':ok?'Ready for rehearsal only. Record actual approval separately.':'Sign correct. Wait for sign-off.',plus||!ok))
 case 7:return quiz('接口恢复了，单据呢|API healthy, records stale?',[
   num('读取侧版本|Read-side revision',6,4,7),num('另一条推理耗时（毫秒）|Other inference latency (ms)',800,100,2000,100)
 ],(rev,lat)=>r('v'+rev+' / v7',rev<7?`读取侧落后 ${7-rev} 版。另一条请求的 ${lat} 毫秒不能解释缺失的更新。`:'版本已经追平，仍要核对两张单的字段。',rev<7?`Read side trails by ${7-rev}. A separate request of ${lat} ms does not explain missing updates.`:'Revisions match. Check the fields on both orders.',rev<7))
 case 8:return quiz('节省的工时去了哪里|Where did the minutes go?',[
   num('原负责人用时（分）|Owner before (min)',32,20,50),num('上线后本人用时（分）|Owner after (min)',27,15,50),num('同事协助（分）|Helper (min)',7,0,20)
 ],(a,b,c)=>r((a-b-c>0?'+':'')+(a-b-c)+' min',`个人差额 ${a-b} 分钟，再扣协助 ${c} 分钟。本批办结数不同，不能直接换算成节约成本。`,`Owner delta ${a-b} minutes less ${c} helper minutes. Different completion counts prevent a savings claim.`,a-b-c<0))
 case 9:return quiz('等待还是录入|Waiting or data entry?',[
   num('全程（分钟）|Elapsed (min)',17,10,32),num('实际操作（分钟）|Active (min)',9,2,10),bit('班次有重叠|Shifts overlap',0)
 ],(all,active,overlap)=>r((all-active)+' min',`等待占 ${pc(all-active,all)}。${overlap?'跟岗定位队列和转交点。':'先安排可追查的异步交接。'}`,`Waiting takes ${pc(all-active,all)}. ${overlap?'Observe the handoff queue.':'Plan a traceable asynchronous handoff.'}`))
 case 10:return quiz('换环境再投递|Redeliver in a second environment',[
   bit('目标站点|Destination',0,'深圳|SZ|上海|SH'),bit('绑定复核人|Reviewer bound'),bit('换新消息号|New envelope ID')
 ],(site,bound,change)=>!bound?r('BIND_REVIEWER','审批人缺失，先补绑定，不能默认放行。','Missing reviewer. Fix the binding before proceeding.',true):
   r((site?'SH':'SZ')+'/P7/01/1',site?'上海站有独立的复核记录，转交 yun。':change?'同一业务版本换了信封，复用深圳站原复核单。':'同一信封重放，仍由 mei 处理。',site?'Shanghai has a separate review assigned to yun.':change?'New envelope, same business version. Reuse the SZ review.':'Replayed envelope. The same review stays with mei.'))
 case 11:return quiz('换岗后尝试访问|Test access after a transfer',[
   bit('现任站点|Current site',1,'深圳|SZ|上海|SH'),bit('资源所在站点|Resource site',0,'深圳|SZ|上海|SH'),bit('权限版本已刷新|Fresh grant',0)
 ],(site,scope,fresh)=>!fresh?r('REFRESH','旧缓存不能作为当前授权，重新读取权限。','A cached role is not a current grant. Refresh first.',true):site!==scope?r('DENY','当前站点不匹配。详情、工具和导出都应拦截。','Deny details, tools and exports outside the current site.',true):r('IN SCOPE','站点一致，继续核对操作类型与角色。','Site matches. Check the operation and role next.'))
 case 12:return quiz('断点从哪里续跑|Resume a change stream',[
   num('已落库位置|Committed position',4,2,6),num('收到的第一条序号|First incoming position',3,2,7)
 ],(p,i)=>i>p+1?r('GAP '+(p+1),'出现空洞，先补齐缺口，游标保持不动。','Missing events. Repair the gap without advancing the cursor.',true):r('→ '+(p+1),`校验并跳过 ${p-i+1} 条已提交重放，再应用第 ${p+1} 条。`,`Verify and skip ${p-i+1} committed replay(s). Apply position ${p+1} next.`))
 case 13:return quiz('连接放大了多少|Measure join fan-out',[
   num('合计收货 90 件，分几次|Receipts totaling 90',2,1,5),num('合计开票 95 件，分几次|Invoices totaling 95',2,1,5)
 ],(a,b)=>r((a*b)+' rows',`按订单行直接连接会算出收货 ${90*b}、开票 ${95*a}。先分别汇总，真实数量差为 5。`,`A raw join reports ${90*b} received and ${95*a} billed. Aggregate first. The true gap is 5.`,a*b>1))
 case 14:return quiz('换错箱规有何影响|Which pack size applies?',[
   num('五箱，历史每箱件数|Units per box for five boxes',12,8,14),num('散件|Loose units',30,0,40,5),num('开票件数|Billed units',95,80,115,5)
 ],(a,b,c)=>r((c-a*5-b)+' ea',`净收 ${5*a+b} 件，开票减净收为 ${c-a*5-b}。取原收货日箱规后才有依据更正。`,`Received ${5*a+b}. Billed minus received is ${c-a*5-b}. Check the rate on the receipt date before any correction.`,c!==a*5+b))
 case 15:return quiz('服务已启动，可以恢复吗|Service started. Recovered?',[
   bit('适配器已带齐|Adapter present'),bit('备份可读|Backup readable'),bit('首单与回执相符|First order and receipt match',0)
 ],(a,b,c)=>r(!a?'ADAPTER':!b?'RESTORE':!c?'RECONCILE':'REHEARSE',!a?'补齐离线依赖，再启动。':!b?'找回一份可读取的备份。':!c?'暂不切流，先对账。':'可以继续模拟切换，仍需业务授权。',!a?'Supply missing dependencies.':!b?'Find a readable backup.':!c?'Reconcile before routing traffic.':'Continue rehearsal, pending authorization.',!(a&&b&&c)))
 }
 return makeBenchTail8(n,num,bit,quiz,r,pc)
}

function makeBenchTail8(n,num,bit,quiz,r,pc){
 switch(n){
 case 16:return quiz('现场加需求要多少工时|Estimate the change request',[
   num('适配器（小时）|Adapter (h)',8,2,16),num('字段映射（小时）|Mapping (h)',4,1,10),num('回归测试（小时）|Regression (h)',6,2,12)
 ],(a,b,c)=>r((a+b+c)+' h','这是新增一站的工作量估计，不含基础设施、商务报价和审批等待。原只读约定仍有效。','Estimate for one more site. Infrastructure, price and approval wait are excluded. Keep the original read-only scope.'))
 case 17:return quiz('两个客户如何排期|Fit two clients into a shift',[
   num('当日工时|Available hours',8,6,10),num('事故占用|Incident hours',4,0,6),bit('有合格替班人|Qualified cover',0)
 ],(hours,outage,cover)=>{
   const h=hours-outage
   return r(h+' h',h<4?'无法独立完成 A 的恢复和验单，立即升级。':h>=8?'先完成 A 的 2 + 2 小时，再做 B 的 3 + 1 小时。':cover?'自己保留 A 的四小时，将 B 整体交给有权限的同事。':'先做 A。请 B 确认新窗口，不能只承诺导入。',h<4?'Escalate. A recovery and verification do not fit.':h>=8?'Reserve 2 + 2 hours for A and then 3 + 1 for B.':cover?'Keep A and hand all of B to qualified cover.':'Protect A and renegotiate B as a whole.',h<4||h<8&&!cover)
 })
 case 18:return quiz('审查单号转换补丁|Inspect an ID conversion',[
   bit('转换方式|Conversion',0,'转整数|Integer|保留字符串|Keep text'),bit('加入 0037 与 37|Add 0037 and 37')
 ],(raw,extra)=>{
   const sample=extra?['0012','12','0037','37']:['0012','12'],keys=[...new Set(sample.map(k=>raw?k:String(Number(k))))]
   return r(keys.length+' / '+sample.length,`存入 ${keys.join('、')}。${raw?'原始标识均保留。':'不同单据合并，拒绝补丁。'}`,`Stored ${keys.join(', ')}. ${raw?'All keys survived.':'Distinct orders collapsed. Reject the patch.'}`,!raw)
 })
 case 19:return quiz('估算在途词元缓存|Estimate in-flight token cache',[
   num('同时运行的请求|Active requests',4,1,8),num('每次输入词元|Input tokens per request',1024,128,4096,128),num('预留输出词元|Reserved output tokens',256,64,1024,64)
 ],(a,b,c)=>r(((a*(b+c)*.25)/1024).toFixed(3)+' MiB','只按教学参数 0.25 KiB/词元估算，不含权重、碎片和运行时开销。真实容量仍需目标机压测。','Uses a teaching assumption of 0.25 KiB/token. Excludes weights, fragmentation and runtime overhead. Benchmark on the target.'))
 case 20:return quiz('在合并日查归属|Resolve on the merger date',[
   bit('对象|Entity',0,'供应商 VX|Vendor VX|客户 A-SZ|Account A-SZ'),bit('业务日期|Business date',0,'11 月 30 日|30 Nov|12 月 1 日|1 Dec')
 ],(a,b)=>r(a?(b?'South':'North'):(b?'Vendor-AB':'Vendor-A'),`旧关系在 12 月 1 日零点失效。${a&&b?'新归属不自动授予操作权。':'保留当时依据，不改历史记录。'}`,`Old assignment ends at the start of Dec 1. ${a&&b?'New ownership does not grant execution rights.':'Preserve historical evidence.'}`))
 case 21:return quiz('冻结批次解除后何时完工|Finish time after a hold',[
   num('L8 最早放行时刻|L8 release hour',5,3,9),num('换线耗时（小时）|Setup hours',1,0,2),num('承诺时刻|Due hour',7,6,12)
 ],(a,b,c)=>{
   const end=Math.max(3,a)+b+4,d=Math.max(0,end-c)
   return r('T + '+end+' h',`停机到第 3 小时，换线后加工 4 小时。P7-A 延误 ${d} 小时，需重查后续工单。`,`Downtime ends at hour 3. Processing takes 4 hours after setup. P7-A is ${d} h late. Recheck later jobs.`,d>0)
 })
 case 22:return quiz('读数 210 能直接用吗|Can the 210 reading be used?',[
   num('数据年龄（毫秒）|Age (ms)',100,0,4000,100),bit('质量标志为 Good|Good status'),bit('设备与 MES 批次相符|Lot matches MES')
 ],(age,quality,lot)=>r(!quality?'QUALITY':!lot?'LOT':age>1500?'STALE':'21 °C',!quality?'坏质量读数隔离。':!lot?'批次不一致，不能归到当前工单。':age>1500?'已超过 1,500 毫秒，只供追溯。':'按十分之一摄氏度换算。此例假定序号有效且未重投。',!quality?'Quarantine the bad reading.':!lot?'Do not attribute it to the active lot.':age>1500?'Older than 1,500 ms. Trace only.':'Scale by 0.1 °C. This assumes a fresh sequence number.',!quality||!lot||age>1500))
 case 23:return quiz('配对成功就合格了吗|Is a match enough?',[
   num('采集时间差（毫秒）|Capture skew (ms)',10,0,30),num('采集到到达（毫秒）|Arrival latency (ms)',120,60,180,5),num('到达到展示（毫秒）|Rendering (ms)',30,0,50,5)
 ],(d,a,b)=>r((a+b)+' ms',d>10?'超过 10 毫秒配对容差，不计入合格帧。':a+b>145?'配对成功，但展示超过 145 毫秒。':'此帧配对与展示均达标。分母仍应包含缺帧。',d>10?'Skew exceeds 10 ms. Reject the pair.':a+b>145?'Matched, but display exceeded 145 ms.':'This frame meets both limits. Include lost frames in the denominator.',d>10||a+b>145))
 case 24:return quiz('确认下一次客户会议|Confirm the next meeting',[
   num('12 月 2 日北京时间|Beijing hour on 2 Dec',8,0,23),num('对方固定 UTC 偏移|Client UTC offset',-8,-12,14)
 ],(h,zone)=>{
   const when=new Date(Date.UTC(2026,11,2,h-8+zone)).toISOString()
   const time=when.slice(0,10)+' '+when.slice(11,16),offset='UTC'+(zone>=0?'+':'−')+String(Math.abs(zone)).padStart(2,'0')+':00'
   return r(time,`对方时区 ${offset}。可复述 “We will review the five-unit variance at ${time} (${offset}). Release is pending approval.”`,`We will review the five-unit variance at ${time} (${offset}). Release is pending approval.`)
 })
 case 25:return quiz('哪些方案满足预算|Which variants fit the budget?',[
   num('十题至少有据几题|Required grounded hits out of 10',9,4,10),num('P95 上限（毫秒）|P95 limit (ms)',600,100,1500,50),num('成本上限（千分之一美元）|Cost limit (milli-USD)',12,0,45)
 ],(a,b,c)=>{
   const kept=[['rules',7,40,0],['expired',4,410,9],['template',4,410,9],['reindex',9,460,9],['bigger',9,1250,42],['rerank',8,580,10]].filter(([,m,t,p])=>m>=a&&t<=b&&p<=c)
   const list=kept.map(t=>t[0]).join(', ')||'—'
   return r(kept.length+' / 6',`满足这三项的样本为 ${list}。模拟数据只用来比较，过期制度须另行否决。`,`Matching fixtures: ${list}. Simulated only. Reject stale policy separately.`,!kept.length)
 })
 case 26:return quiz('缓存增长还是无限累积|Cache growth or accumulation?',[
   num('每个线程访问的不同键|Distinct keys per worker',63,1,128),num('每个键重读几次|Rereads per key',4,0,10),num('工作线程|Workers',4,1,8)
 ],(k,t,w)=>r(k*w+' keys',`独立缓存，共 ${k*(t+1)*w} 次查询。重复读取不增加键数。仅凭该计数无法判定进程泄漏。`,`Separate caches, ${k*(t+1)*w} queries. Repeats add no keys. Counts alone cannot diagnose a leak.`))
 case 27:return quiz('退款后能关单吗|Can a refund close the case?',[
   bit('用户已退款|Customer refunded'),bit('票权已撤销|Entitlement revoked'),bit('佣金已冲回|Commission reversed',0)
 ],(refund,voided,reversed)=>r(refund&&voided&&reversed?'CLOSED':'HOLD',`支付未清 ${refund?0:120}，票权 ${voided?0:1} 张，渠道佣金 ${reversed?0:12}。不同单位不能相互抵销。`,`Payment open ${refund?0:120}, ${voided?0:1} entitlement, commission ${reversed?0:12}. Do not net different units.`,!(refund&&voided&&reversed)))
 case 28:return quiz('撤销和成功交错|Cancellation meets a late result',[
   bit('用户已请求撤销|Cancellation requested'),bit('收到服务端成功|Server confirms success'),bit('同事已经接手|Handed to a person',0)
 ],(cancel,done,owner)=>done&&cancel?r('VERIFY','保留撤销意图和成功回执，人工核实后决定是否补偿。','Retain both cancellation and success. Reconcile before compensation.',true):done?r('APPLIED','按业务编号核对这次成功，不再重发。','Verify the successful operation by key. Do not retry.'):owner?r('HANDOFF','给接手人提供查询编号，不把转交计作办结。','Provide the lookup ID. Handoff is not resolution.'):r('PENDING','按原编号回查，保留待定状态。','Look up the original ID. Keep the result pending.',true))
 case 29:return quiz('交接后能调用工具吗|Can this handoff call a tool?',[
   bit('技能与执行器兼容|Compatible skill'),bit('凭证字段完整|Evidence complete'),bit('执行时仍有权限|Current grant',0)
 ],(v,e,g)=>r(!v?'ROLLBACK':!e?'HANDOFF':!g?'DENY':'READ',!v?'回退到上一兼容版本。':!e?'退回补齐凭证，不猜测行号。':!g?'权限已变，本次禁止调用。':'只做获准的读取，第二角色复核另计。',!v?'Restore the compatible version.':!e?'Ask for evidence. Do not guess a line.':!g?'Access has changed. Deny the call.':'Use the permitted read only. Count a second review separately.',!(v&&e&&g)))
 case 30:return quiz('第二个站点复算|Recompute for site B2',[
   num('B2 每箱件数|B2 units per box',8,6,16),bit('站点负责人已批准|Local owner approved',0)
 ],(factor,ok)=>{
   const b=95-(5*factor+30)
   return r('SZ +5  ·  B2 '+(b>0?'+':'')+b,`开票 95 件，收货五箱加 30 件。${ok?'假设其余两人已签，可以继续演练。':'两人签字仍不足，需站点负责人。'}`,`95 billed vs five boxes plus 30 units. ${ok?'Assuming two prior sign-offs, continue rehearsal.':'Two approvals still need a site owner.'}`,!ok)
 })
 default:throw Error('Unknown bench')
 }
}


// P7 adds independent, linked layers to existing lessons. The original reader and its progress stay intact.
const del8=A.d.delivery8,bins8={},storeKey8='FDE.P7.decisions8',testValues8=new Map()
const cp8=n=>del8.stages[n-1],area8=n=>del8.items[n-1],slot8=st=>'p7-'+pad(st.n)
const homeTag8=g=>g.tag.toLowerCase()
const decode8=(raw={})=>{
 const clean={}
 for(const {n,choices} of del8.stages)if(Number.isInteger(raw[n])&&choices[raw[n]])clean[n]=raw[n]
 return clean
}
let work8={},temp8=false
try{work8=decode8(JSON.parse(localStorage.getItem(storeKey8)||'{}'))}catch(e){temp8=true}
function save8(){
 try{localStorage.setItem(storeKey8,JSON.stringify(work8));temp8=false}catch(e){temp8=true}
}
function isDone8(s){return work8[s.n]===s.key}
const total8=()=>del8.stages.filter(isDone8).length
const pick8=()=>del8.stages.find(s=>!isDone8(s))||cp8(12)
window.addEventListener('FDEreset71',()=>{
 work8={};testValues8.clear();$('shelf8')?.close()
 try{localStorage.removeItem(storeKey8)}catch(e){}
})
function dest8(k,name,copy,c=''){
 return `<a data-u="dest8" data-k="${esc(k+'|'+name)}" href="#learn/${esc(k)}/${esc(name)}" class="${c}">${copy}</a>`
}
const tag8=(g,k=g.id)=>dest8(k,homeTag8(g),`<i>${g.tag}</i>${val(g.t)}`,'tag8')
const stageUrl8=(s,copy,c='')=>dest8(s.id,slot8(s),copy,c)
function home8(){
 const st=pick8(),count=total8()
 return `<aside class="onpath8" data-home8>
 ${stageUrl8(st,`<span class="brand8">P7</span><span class="rowtopic8"><small>${ta('企业交付实战','Enterprise delivery')} <i>·</i> ${pad(st.n)} / 12</small><strong>${val(st.title)}</strong></span>${icon('right',17)}`,'homego8')}
 ${but('catalog8','stage',icon('list',16)+`<span>${ta('实战目录','Contents')}</span>`,'hometoc8')}
 </aside>`
}
function unit8(id){
 const s=del8.stages.find(t=>t.group===id)
 return s?stageUrl8(s,`<span>P7 · ${pad(s.n)}</span><strong>${val(s.title)}</strong>${icon(isDone8(s)?'check':'right',16)}`,'unit8'):''
}
function badge8(id){
 const info=del8.lessons[id]
 if(!info||info.no)return ''
 return `<small class="badge8"${label('可做交付实验','Delivery lab available')}>${info.gs.map(g=>area8(g).tag).join(' · ')}</small>`
}
function refresh8(){
 const home=way.querySelector('[data-home8]')
 if(home)home.outerHTML=home8()
 for(const unit of way.querySelectorAll('.unit8')){
  const st=del8.stages.find(x=>unit.dataset.k===x.id+'|'+slot8(x))
  if(st)unit.outerHTML=unit8(st.group)
 }
}
function fold8(p){
 if(!p?.p.spot8)return
 p.p.spot8=''
 const node=$('delivery8')
 if(node?.dataset.key===p.p.id)node.open=false
}
function visit8(k,spot){
 if(!validSpot8(k,spot)||!D.learnable(k))return
 const p=cur()
 if(lessonLike(p)&&p.p.id===k)return expose8(p,spot,true)
 lastAnchor=k
 const trail=p.p.chain||[],chain=lessonLike(p)&&N[p.p.id].s!==N[k].s&&N[k].s!==root?[...trail,p.p.id].slice(-8):[]
 goto({m:'reader',s:N[k].s,id:k,spot8:spot,q:chain.join(',')})
}
function spot8(p,spot){
 p.p.spot8=spot;p.jumped8=true
 if(spot){
  p.p.field73=false;p.p.pilot73=false;p.p.spot74=''
  for(const id of ['study74','task73']){const node=$(id);if(node?.open)node.open=false}
 }
 permalink(p)
}
function expose8(p,spot,manual){
 const node=$('delivery8')
 if(!node||cur()!==p||node.dataset.key!==p.p.id||!validSpot8(p.p.id,spot))return
 spot8(p,spot)
 node.open=true
 if(node.dataset.shown!==spot)fill8(node,p,spot)
 const target=node.querySelector('[data-highlight8]')||node.querySelector('summary')
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(!node.isConnected||!node.open||cur()!==p||p.p.spot8!==spot)return
  target.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:manual&&!reduce()?'smooth':'instant'})
 }))
}
function panel8(p,k){
 const info=del8.lessons[k],s=cp8(info.stage),g=area8(info.gs[0])
 const node=element('details','delivery8')
 node.id='delivery8';node.dataset.key=k
 const direct=p.p.spot8&&validSpot8(k,p.p.spot8)?p.p.spot8:''
 const primary=s.id===k
 const first=primary?slot8(s):homeTag8(g)
 node.innerHTML=`<summary><b class="brand8">${primary?'P7':g.tag}</b><span><small>${primary?ta('交付实战 · 第 '+s.n+' 站','Delivery · Step '+s.n):ta('本课实验','Lesson lab')}${info.gs.length>1?'　/　'+info.gs.length+ta(' 个方向',' labs'):''}</small><strong>${val(primary?s.title:info.cue[0][1])}</strong></span>${icon('chev',17)}</summary><div class="body8"></div>`
 if(direct){node.open=true;fill8(node,p,direct)}
 node.addEventListener('toggle',()=>{
  if(!node.isConnected||cur()!==p)return
  if(node.open&&!p.p.spot8){
   const aim=node.dataset.shown||first
   spot8(p,aim)
   if(!node.dataset.shown)fill8(node,p,aim)
  }else if(!node.open&&p.p.spot8)spot8(p,'')
 })
 node.addEventListener('click',async e=>{
  const b=e.target.closest('[data-choice8],[data-code8],[data-log8],[data-reset8],[data-return8]')
  if(!b)return
  e.preventDefault();e.stopPropagation()
  if(b.hasAttribute('data-choice8')){
   const st=cp8(+b.dataset.step8)
   work8[st.n]=+b.dataset.choice8;save8()
   const area=b.closest('.choose8')
   area.innerHTML=options8(st)
   area.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
   refresh8()
   for(const entry of node.querySelectorAll('[data-dot8]')){
    entry.classList.toggle('passed8',isDone8(cp8(+entry.dataset.dot8)))
   }
   for(const badge of node.querySelectorAll('[data-done8]'))badge.textContent=total8()+' / 12'
  }else if(b.hasAttribute('data-code8'))await kit8(b)
  else if(b.hasAttribute('data-log8'))log8(b)
  else if(b.hasAttribute('data-reset8')){
   const n=+b.dataset.reset8;testValues8.delete(n)
   const area=b.closest('.what8')
   area.innerHTML=bench8(n)
   area.querySelector('[data-reset8]')?.focus({preventScroll:true})
  }else if(b.hasAttribute('data-return8')){
   node.open=false
   node.querySelector('summary').focus({preventScroll:true});node.scrollIntoView({block:'start'})
  }
 })
 node.addEventListener('change',e=>{if(e.target.matches('select[data-lab8]'))visit8(k,e.target.value)})
 node.addEventListener('input',e=>{
  const field=e.target.closest('input[data-input8]')
  if(!field)return
  const area=field.closest('.what8'),n=+area.dataset.n
  const cfg=getBench8(n),values=values8(n)
  values[+field.dataset.input8]=Number(field.value)
  testValues8.set(n,values)
  const unit=field.closest('label')?.querySelector('output')
  if(unit)unit.textContent=field.value
  area.querySelector('[data-result8]').innerHTML=calc8(cfg,values)
 })
 return node
}
function fill8(node,p,spot){
 const k=node.dataset.key,info=del8.lessons[k],s=cp8(info.stage),stage=spot.startsWith('p7-'),a=stage?null:area8(+spot.slice(1,3))
 const menu=`<nav class="mini8"${label('实验切换','Lab navigation')}>
 ${dest8(k,slot8(s),'P7 · '+pad(s.n),'pill8'+cls('active8',stage))}
 <label class="chooseLab8"><select aria-label="${ta('切换本课实验','Switch lesson lab')}" data-lab8>
 ${stage?`<option disabled selected>${ta('本课实验','Lesson labs')} · ${info.gs.length}</option>`:''}
 ${info.gs.map(n=>{const it=area8(n);return `<option value="${homeTag8(it)}"${it===a?' selected':''}>${it.tag} · ${val(it.t)}</option>`}).join('')}</select></label>
 ${but('catalog8','stage',icon('list',14)+ta('目录','Index'),'index8')}</nav>`
 const body=node.querySelector('.body8')
 body.innerHTML=menu+(stage?step8(s,k):topic8(a,k,spot))+`<button type="button" data-return8 class="back8">${ta('收起，继续读本课','Collapse and keep reading')}${icon('chev',15)}</button>`
 node.dataset.shown=spot
}
function step8(s,k){
 return `<section class="step8">
 <header><span>REQ-P7-01  /  SZ · P7 · 01</span><h2>${dual74(s.title)}</h2>
 <div class="track8">${del8.stages.map(t=>`<a href="#learn/${esc(t.id)}/${slot8(t)}" data-u="dest8" data-k="${esc(t.id)}|${slot8(t)}" data-dot8="${t.n}" title="${val(t.title)}"${label(t.n+' '+t.title[0],t.n+' '+t.title[1])}${t===s?' aria-current="step"':''} class="${isDone8(t)?'passed8':''}">${pad(t.n)}</a>`).join('')}</div></header>
 ${s.n===1?pairs(['同一笔采购，开票 95 件，净收 90 件。深圳站希望自动冲账。用 12 次交接查清差异、模拟更正，最后判断能否推广。','A site asks to post a correction automatically. Trace 95 units billed against 90 received through 12 handoffs, simulate a correction and decide whether to expand.'],'lede8'):''}
 ${pairs(s.aim)}
 <div class="choose8">${options8(s)}</div>
 <h3>${ta('本阶段的实验','Labs in this step')}</h3>
 <div class="sub8">${s.labs.map(n=>tag8(area8(n),k)).join('')}</div>
 <div class="handoff8"><small>${ta('交给下一站','Handoff')}  /  ${esc(s.file)}</small>
 ${pairs(s.handoff)}<code>${esc(s.fields)}</code></div>
 ${code8(s)}
 <div class="led8"><span>${ta('网页决策题答对','Web decisions correct')} <b data-done8>${total8()} / 12</b></span>
 <button type="button" data-log8>${icon('save',15)}${ta('导出练习记录','Export decisions')}</button></div>
 <div class="next8">${s.n>1?stageUrl8(cp8(s.n-1),icon('back',15)+ta('上一站','Back'),'prior8'):''}
 ${s.n<12?stageUrl8(cp8(s.n+1),pad(s.n+1)+' · '+val(cp8(s.n+1).title)+icon('right',16),'next8link'):but('catalog8','stage',ta('回顾 12 站','Review all 12 steps'),'next8link')}</div>
 </section>`
}
function options8(st){
 const choose=work8[st.n],ok=isDone8(st)
 return `<small>${ta('现场决策 · 网页练习','Decision · Browser exercise')}</small><h3>${dual74(st.ask)}</h3>
 <div class="choices8">${st.choices.map((t,j)=>`<button type="button" data-step8="${st.n}" data-choice8="${j}" aria-pressed="${j===choose}" class="${j===choose?ok?'good8':'bad8':''}"><i>${'ABC'[j]}</i><span>${dual74(t)}</span></button>`).join('')}</div>
 <div role="status" class="answer8">${choose!==undefined?`<strong>${ok?ta('判断成立','Supported'):ta('再检查约束','Review the constraints')}</strong>${pairs(st.why)}`:''}${temp8?`<small>${ta('只在此页面暂存。','Saved in this tab only.')}</small>`:''}</div>`
}
function code8(stage,g){
 const cmd=g?'case '+g.n:'stage '+stage.n,desc=g?
 ['这条命令在独立的临时目录中重放完整实验。网页试算只改变上方的小样本。','Run this command to replay the full case in a fresh temporary directory. The browser only changes the example above.']:
 ['电脑端按顺序完成 12 站，会在本地写出逐站的交付文件。网页答题记录与 Python 实验相互独立。','Complete 12 steps on your computer to generate linked evidence. Browser answers and local Python work are independent.']
 return `<section class="run8"><small>${ta('电脑实操 · Python 3.10+ 与 SQLite','Desktop lab · Python 3.10+ and SQLite')}</small>${pairs(desc)}
 <p>${ta('解压后，Windows 双击 START-P7.cmd，或在目录运行','Extract the ZIP. On Windows open START-P7.cmd or run')}</p>
 <code>python run.py serve --open</code>
 <details><summary>${ta('命令行与文件','Terminal and files')}</summary>
 <code>python run.py ${cmd}</code>
 ${g?g.files.map(t=>`<code>${esc(t)}</code>`).join(''):`<code>python run.py stage ${stage.n} --answer ${'ABC'[stage.key]}</code><code>local-data/classroom/evidence/${esc(stage.file)}</code>`}
 <small>${ta('使用合成数据。默认不访问外网。可选托管模型会产生网络请求和费用，详见 START-HERE.md。','Synthetic data. Offline by default. Optional hosted calls use the network and may incur fees. Read START-HERE.md.')}</small></details>
 <button type="button" data-code8>${icon('code',16)}${ta('下载 P7 完整实训包','Download P7 lab')} · ZIP</button><small role="status"></small></section>`
}
function saveFile8(file,data){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(data);link.download=file
 document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
async function kit8(b){
 const state=b.nextElementSibling
 if(b.disabled)return
 b.disabled=true
 try{
  const res=await FieldApp.file('practice/P7.zip'),body=new Uint8Array(await res.arrayBuffer())
  if(!res.ok||body[0]!==80||body[1]!==75||body.byteLength<10000)throw Error('unavailable')
  saveFile8('P7-8.0.zip',new Blob([body],{type:'application/zip'}))
  state.textContent=L('已请求保存。请查看浏览器下载记录。','Check your browser downloads.')
 }catch(err){state.textContent=L('请检查网络或离线资料是否完整。','Check the connection or offline copy.')}
 finally{b.disabled=false}
}
function log8(b){
 const text=del8.stages.map(st=>[pad(st.n)+' · '+T(st.title),T(st.ask),T(st.choices[work8[st.n]])||L('未作答','Open'),isDone8(st)?'OK':L('待复核','Review'),T(st.handoff),st.file].join('\n')).join('\n\n')
 saveFile8('P7-notes.txt',new Blob(['\uFEFFP7 8.0 · '+L('网页决策题练习记录，不代表项目交付验收。','Web decisions only. Not production evidence.')+'\n\n'+text],{type:'text/plain;charset=utf-8'}))
}

function getBench8(n){return bins8[n]||(bins8[n]=makeBench8(n))}
function values8(n){return testValues8.get(n)||getBench8(n).inputs.map(i=>i.val)}
function calc8(cfg,values){
 const out=cfg.calc(...values)
 return `<div class="out8${cls('hold8',out.flag)}"><strong>${esc(out.value)}</strong>${pairs(out.note)}</div>`
}
function bench8(n){
 const cfg=getBench8(n),values=values8(n)
 return `<div class="benchhead8"><b>${val(cfg.caption)}</b>
 <button type="button" data-reset8="${n}">${ta('还原','Reset')}</button></div>
 ${cfg.inputs.map((f,i)=>{
  const v=values[i],key='P7v'+n+'-'+i
  return f.opts?`<fieldset><legend>${val(f.label)}</legend><div>${Array.from({length:f.opts.length/2},(_,j)=>`<label><input type="radio" name="${key}" value="${j}" data-input8="${i}"${v===j?' checked':''}><span>${ta(f.opts[2*j],f.opts[2*j+1])}</span></label>`).join('')}</div></fieldset>`:
  `<label class="slider8"><span>${val(f.label)}</span><output for="${key}">${v}</output>
   <input type="range" id="${key}" data-input8="${i}" min="${f.min}" max="${f.max}" step="${f.step}" value="${v}" aria-label="${val(f.label)}"></label>`
 }).join('')}<div role="status" data-result8>${calc8(cfg,values)}</div>`
}
function group8(label,content,extra='',open=false){
 return `<details class="group8"${open?' open':''}><summary><b>${label}</b><span>${extra}</span>${icon('chev',16)}</summary><div class="insert8">${content}</div></details>`
}
const spotmark8=chosen=>chosen?' data-highlight8 tabindex="-1"':''
function cases8(g,k,part){
 const out=g.cases.map(tag=>{
  const v=del8.cases[tag],other=area8(v.also)
  return `<section class="variant8"${spotmark8(tag===part)}><small>${tag} · ${ta('模拟情境','Scenario')}</small>
  <h4>${dual74(v.scene)}</h4>
  <details class="answerbox8"><summary>${ta('看复核要点','Review the response')}${icon('chev',14)}</summary>
  ${pairs(v.answer)}
  ${other&&other.n!==g.n?`<div class="also8">${ta('换个角度','Another angle')} ${tag8(other)}</div>`:''}</details></section>`
 }).join('')
 const extra=g.relatedCases.length?`<div class="cross8"><small>${ta('其他方向也用到本课方法','Also used in')}</small>
 ${g.relatedCases.map(tag=>{const alt=area8(del8.cases[tag].n)
 return dest8(alt.id,tag.toLowerCase(),esc(tag)+' · '+val(alt.t),'extra8')}).join('')}</div>`:''
 return group8(ta('岗位变题','Role scenarios'),out+extra,g.cases.length,g.cases.includes(part))
}
const sourceKind8=g=>L(g,({'官方与标准':'Docs & standards','厂商社区':'Vendor community','B站':'Bilibili','稀土掘金':'Juejin','CSDN':'CSDN'})[g]||g)
function sources8(g,part){
 const html=g.refs.map(key=>{
  const t=del8.refs[key],video=t.group==='B站'
  return `<section class="source8"${spotmark8(key===part)}>
  <small>${icon(video?'play':'doc',15)}${esc(sourceKind8(t.group))} · ${esc(t.by)}${t.date?' · '+esc(t.date):''}</small>
  <a href="${esc(t.url)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${dual74(t.title)} ${icon('external',14)}</a>
  ${pairs(t.guide)}</section>`
 }).join('')
 return group8(ta('带着问题读与看','Guided reading and video'),html+`<small>${ta('导读由本站编写。外部文章与视频需联网，视频按公开目录选取，播放及登录要求以原站为准。','Original study prompts. External links need a connection. Videos are selected from public listings. Availability and sign-in depend on the host.')}</small>`,g.refs.length,g.refs.includes(part))
}
function record8(g){
 const info=g.measured
 const output=info.fields.map(([key,v])=>`<div><dt>${esc(key)}</dt><dd>${esc(typeof v==='string'?v:JSON.stringify(v))}</dd></div>`).join('')
 return group8(ta('核对实训包的输出','Inspect actual output'),`<div class="capture8">
 <small>${ta('本版实训包 · 合成数据运行记录','This edition · synthetic run')}</small>
 <code>python run.py case ${g.n}</code>
 <dl>${output}</dl>
 ${pairs(info.interpret)}
 <small>${ta('取自本地程序输出。点号分隔字段，数组从 0 开始。这份记录独立于上面的网页试算。','Captured from the local program. Dots separate fields and list indices start at zero. The browser example uses separate inputs.')}</small>
 </div>`,'G'+pad(g.n))
}
function compare8(){
 const metric=(name,result)=>`<div><span>${ta(...name)}</span><b>${result}</b></div>`
 const rows=[
  ['P10','一号两值，能直接确认吗？','Can I confirm conflicting values under one ID?','候选只有数量差条款 QTY2。“一号两值”没有触发同号异值规则。将两版凭证并排核对，再用“同号异值”重问。','Only QTY2 is returned. An unfamiliar phrase hid the conflicting ID. Compare the two records and retry with explicit wording.'],
  ['P12','折算参数不齐，能下结论吗？','Can we decide with incomplete conversion data?','HOLD1 已召回，最后却要求澄清。分别用“折算参数”和“箱与散件的折算参数”发问，定位识别单位的环节。','HOLD1 was retrieved but the system asked for clarification. Compare a generic conversion question with one naming cartons and single units.'],
  ['P16','谁能在租赁合同上签字？','Who may sign a lease?','仅仅因为出现“合同”，就引用了采购价格条款 PRICE2。正确动作是拒答。比较租赁签字权和采购单价，检查领域边界。','The word “contract” triggered the PRICE2 purchasing rule. A lease should be out of scope. Contrast it with a purchase price question.']
 ]
 return group8(ta('修完四题，再换一批问法','Beyond the four known failures'),`
 <section class="results8"><small>${ta('实训包实测 · 混合基线 → 候选规则','Workshop results · baseline → candidate')}</small>
 ${metric(['开发题','Development'],'52/52 → 52/52')}
 ${metric(['已诊断的迁移题','Diagnosed cases'],'8/12 → 12/12')}
 ${metric(['追加复核题','New probes'],'14/24 → 21/24')}</section>
 ${pairs(['前两组沿用原判分。第三组要求动作和引用同时正确。三组都是合成练习，不能代替独立验收。','The first two groups keep their original scoring. The third requires both action and citation. All are synthetic exercises. They do not establish rollout readiness.'])}
 <div class="compare8"><code>python run.py compare --details</code></div>
 ${rows.map(([id,q,en,answer,eng])=>`<details class="answerbox8"><summary>${id} · ${dual74([q,en])}${icon('chev',14)}</summary>${pairs([answer,eng])}</details>`).join('')}
 ${pairs(['在工作台点“检索与问数 → 复测 88 道合成题”。展开失败题，点“带入这道题”，比较基线和候选规则实际取到的条款。','In Search & BI, run the 88-item comparison. Expand a miss and choose “Try this item” to compare the actual evidence.'])}`,'G04')
}
function topic8(g,k,spot){
 const info=del8.lessons[k],s=cp8(g.stage),cue=info.cue.find(c=>c[0]===g.n)?.[1]
 const tag=spot.toUpperCase(),part=tag.split('-')[1]||''
 const links=ids=>ids.filter(id=>id!==k).map(id=>dest8(id,homeTag8(g),`<i>${del8.lessons[id].no?pad(del8.lessons[id].no):esc(pathsFor(by[N[id].s]))}</i><span>${val(N[id].t)}</span>${icon('right',13)}`,'jump8')).join('')
 const nearby=links(g.side)+links(g.main)
 return `<section class="topic8">
 <header><small>${g.tag} · ${val(g.scope)}</small><h2>${dual74(g.t)}</h2></header>
 ${cue?pairs(cue,'cue8'):''}${pairs(g.idea)}
 <section class="what8" data-n="${g.n}">${bench8(g.n)}</section>
 <div class="task8"><h3>${ta('在项目里复现','Reproduce in the project')}</h3>${pairs(g.task)}
 <h4>${ta('操作','Procedure')}</h4>${pairs(g.how)}
 <h4>${ta('预期结果','Expected result')}</h4>${pairs(g.expect)}
 <div class="boundary8"><small>${ta('需要防住的错误','Failure to guard against')}</small>${pairs(g.guard)}</div></div>
 <section class="quiz8"><small>${ta('当场复核','Check your reasoning')}</small><h4>${dual74(g.question)}</h4>
 <details class="answerbox8"><summary>${ta('对照答案','Check answer')}${icon('chev',14)}</summary>${pairs(g.answer)}</details></section>
 ${record8(g)}
 ${g.n===4?compare8():''}
 ${cases8(g,k,tag)}
 ${sources8(g,part)}
 ${nearby?group8(ta('回到相关主课与子知识点','Connected lessons'),nearby,g.main.length+g.side.length-1):''}
 ${code8(s,g)}
 <div class="next8">${stageUrl8(s,'P7 · '+pad(s.n)+'　'+val(s.title)+icon('right',16),'next8link')}</div>
 </section>`
}


// These results route back to an existing lesson. Searches never enter a URL.
const cacheRows8=new Map()
const norm8=v=>String(v??'').normalize('NFKC').toLowerCase().replace(/[\s_·—/]+/g,'')
function makeRows8(){
 const key=S.curr().lang
 if(cacheRows8.has(key))return cacheRows8.get(key)
 const result=[]
 function push(tab,id,part,mark,t,sub,fields,n,group=''){
  const direct=norm8([mark,t])
  result.push({tab,id,part,mark,t,sub,step:n,group,direct,words:norm8([mark,t,sub,...fields].flat(6).join(' '))})
 }
 del8.stages.forEach(st=>{
  push('stage',st.id,slot8(st),pad(st.n),T(st.title),T(st.aim),['P7',slot8(st),st.unit,st.title,st.aim,st.ask,st.choices,st.why,st.fields,st.handoff,st.file],st.n)
  st.labs.forEach(n=>{
   const g=area8(n),main=g.id,a=getBench8(n)
   push('lab',main,homeTag8(g),g.tag,T(g.t),T(g.scope),[g.keys,g.scope,g.t,g.idea,g.task,g.how,g.expect,g.guard,g.question,g.answer,g.measured.interpret,g.measured.fields,g.files,a.caption,a.inputs.map(i=>i.label),[...g.main,...g.side].map(id=>[N[id]?.t,...del8.lessons[id].cue.filter(c=>c[0]===n).map(c=>c[1])])],st.n)
   g.cases.forEach(tag=>{
    const v=del8.cases[tag]
    push('case',main,tag.toLowerCase(),tag,T(v.scene),T(g.t),[v.scene,v.answer,g.t,g.keys,area8(v.also)?.t],st.n)
   })
  })
 })
 for(const r of Object.values(del8.refs)){
  const g=area8(r.gap[0])
  push('ref',g.id,homeTag8(g)+'-'+r.id.toLowerCase(),g.tag,T(r.title),sourceKind8(r.group)+' · '+r.by+' · '+T(r.guide),[r.title,r.by,r.url,r.guide,sourceKind8(r.group),r.group,r.gap.map(n=>[area8(n).tag,area8(n).t])],g.stage,r.group)
 }
 result.sort((a,b)=>a.step-b.step)
 cacheRows8.set(key,result)
 return result
}
function matching8(q,tab='',group=''){
 const pieces=q.trim().split(/\s+/).map(norm8).filter(Boolean)
 const matches=makeRows8().filter(r=>(!tab||tab===r.tab)&&(!group||group===r.group)&&pieces.every(t=>r.words.includes(t)))
 if(!tab&&pieces.length)matches.sort((a,b)=>{
  const val=r=>r.mark.toLowerCase()===pieces.join('')?5:pieces.every(t=>r.direct.includes(t))?4:r.tab==='lab'?3:r.tab==='stage'?2:1
  return val(b)-val(a)
 })
 return matches
}
function hit8(r){
 return dest8(r.id,r.part,`<i>${esc(r.mark)}</i><div><b>${esc(r.t)}</b><small>${esc(r.sub)}</small></div>${r.tab==='stage'&&isDone8(cp8(r.step))?icon('check',16):icon('right',14)}`,'row73 row8')
}
function suggest8(p,node){
 const input=node.querySelector('input')
 const anchor=input?.closest('.query')||input?.parentElement?.parentElement
 if(!anchor)return
 const q=(p.p.q||'').trim(),out=element('section','suggest8')
 const list=q?matching8(q):[]
 if(q&&!list.length)return
 out.innerHTML=`<div class="suggestHead8"><b>${ta('P7 交付实战','P7 workshop')}</b>
 ${but('catalog8',list[0]?.tab||'stage',ta('实战目录','Lab index')+icon('right',14),'with-query8')}</div>`+(q?list.slice(0,3).map(hit8).join(''):'')
 anchor.after(out)
}
function catalog8(first='stage',prefill=''){
 if($('shelf8')?.open)return
 const modal=element('dialog','browse73 shelf8')
 modal.id='shelf8';modal.setAttribute('aria-labelledby','tocs8')
 const tabs=[['stage','阶段','Steps'],['lab','实验','Labs'],['case','变题','Cases'],['ref','资料','Sources']]
 const groups=['官方与标准','厂商社区','CSDN','稀土掘金','B站']
 let tab=first
 modal.innerHTML=`<div class="top73"><div><small>FDE　/　P7</small><h2 id="tocs8">${ta('企业交付实战','Delivery lab')}</h2></div>
 <button type="button" data-close8${label('关闭','Close')}>${icon('x',20)}</button></div>
 <div class="tabs8">${tabs.map(([id,z,e])=>`<button type="button" data-tab8="${id}">${ta(z,e)} <b>${matching8('',id).length}</b></button>`).join('')}</div>
 <div class="filter73"><label>${icon('search',16)}<input type="search" maxlength="100" autocomplete="off" placeholder="${ta('题目、技术、发布者','Term, topic, publisher')}"${label('查找实战内容','Filter labs')}></label>
 <select${label('资料类型','Source type')}><option value="">${ta('全部来源','All sources')}</option>${groups.map(g=>`<option value="${g}">${esc(sourceKind8(g))}</option>`).join('')}</select></div>
 <div class="status8"><small role="status"></small><button data-resetfilter8 type="button">${ta('清空筛选','Clear filters')}</button></div>
 <div class="rows73"></div>`
 document.body.append(modal)
 const q=modal.querySelector('input'),select=modal.querySelector('select'),body=modal.querySelector('.rows73'),n=modal.querySelector('[role=status]')
 q.value=prefill
 function draw(){
  select.hidden=tab!=='ref'
  const list=matching8(q.value,tab,select.hidden?'':select.value)
  for(const b of modal.querySelectorAll('[data-tab8]'))b.setAttribute('aria-pressed',String(b.dataset.tab8===tab))
  n.textContent=list.length+L(' 项',' results')+' · '+L('位于主线原课内','Open in the course')
  let stage=0
  body.innerHTML=list.map(r=>{
   const head=tab!=='stage'&&stage!==r.step?`<h3>${pad(r.step)}　${val(cp8(r.step).title)}</h3>`:''
   stage=r.step
   return head+hit8(r)
  }).join('')||`<div class="none73">${ta('没有匹配项，试试换个分类。','No hits. Try a different tab.')}</div>`
  body.scrollTop=0
 }
 q.oninput=draw;select.onchange=draw
 modal.addEventListener('click',e=>{
  const t=e.target.closest('[data-tab8]'),row=e.target.closest('[data-u=dest8]')
  if(t){tab=t.dataset.tab8;draw()}
  if(e.target.closest('[data-resetfilter8]')){q.value='';select.value='';draw();q.focus()}
  if(e.target.closest('[data-close8]'))modal.close()
  if(row&&!(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||e.button!==0)){
   e.preventDefault();modal.close();visit8(...row.dataset.k.split('|'))
  }
  if(e.target===modal){
   const box=modal.getBoundingClientRect()
   if(e.clientX<box.left||e.clientY<box.top||e.clientX>box.right||e.clientY>box.bottom)modal.close()
  }
 })
 modal.addEventListener('keydown',e=>e.stopPropagation())
 modal.addEventListener('close',()=>modal.remove(),{once:true})
 draw();modal.showModal()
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
 const summary=rootCourse?L(stages.length+' 个阶段 · '+r.groups.length+' 个单元 · '+m.n+' 节主课',stages.length+' stages · '+r.groups.length+' units · '+m.n+' lessons'):L(r.groups.length+' 个单元 · '+r.n+' 个知识点 · '+r.q+' 项检查',r.groups.length+' units · '+r.n+' topics · '+r.q+' checks')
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
 </section>${rootCourse?home8():''}${origin}`
}
function crumb(chip,root=false){return `<span class="smallcap71${root?' path-root':''}">${esc(chip)}</span>`}
function quick(id){
 const x=N[id],ok=completed(id)
 return but('mark',id,`<i>${ok?icon('check',13):''}</i>`,'quick71'+cls('checked71',ok),attr('aria-pressed',ok)+attr('title',ok?L('取消掌握','Remove mark'):L('标为已掌握','Mark as known'))+attr('aria-label',(ok?L('取消掌握','Remove mark'):L('标为已掌握','Mark as known'))+' · '+T(x.t)))
}
// Reader landmarks only. Every row remains in the original continuous main sequence.
const landmarks72={
 'n.prototype.a':['跑通第一个样本','First working slice'],
 a371f6533e21:['把业务状态放进界面','Make business state visible'],
 'n.vibe-coding':['Vibe Coding 与代码验收','Vibe Coding and verification'],
 ab581362ca35:['输入、输出与重试','Inputs, outputs and retries'],
 'n.integration.b':['接口迁移与异步结果','Migration and asynchronous results'],
 aef815e26bfc:['LLM 与生成边界','Language models and their limits'],
 a8d8a7b7ec2c:['选模型，组织上下文','Model choice and context'],
 'n.embedding-space':['向量与知识库','Embeddings and knowledge bases'],
 a8b02681fe1a:['RAG 检索与引用','Retrieval and attribution'],
 ad31dca8ddbc:['提示词与多模态','Prompts and multimodal inputs'],
 'n.intelligence.b':['评测与性能','Evaluation and latency'],
 'n.delegation.a':['Agent 的决策与工具调用','Agent decisions and tool calls'],
 af9ec49d7bca:['MCP 接入与人工确认','MCP integration and approval'],
 'n.agent-skills':['设计和验证 Skills','Designing and testing skills'],
 a05a18910953:['记忆、恢复与多方协作','State, recovery and collaboration'],
 accd9c5ce61c:['调试与责任边界','Debugging and accountability']
}
function leaf(id,focus,group='',child=false,source=''){
 const x=N[id],now=selected===id,at=now||(!selected&&focus===id),ok=completed(id)
 const n=x.children?.length||0,k=group+'|'+id,extra=is('depth',k)
 const label=ok?L('已掌握','Known'):at?L(selected?'正在读':'下一课',selected?'Reading':'Next'):status(id)==='learning'?L('在学','Active'):status(id)==='skip'?L('稍后','Later'):x.kind==='check'?L('自检','Check'):''
 const state=label?`<span class="tag71">${label}</span>`:''
 return `<li class="leaf71${cls('current71',at)}${cls('complete71',ok)}${cls('child71',child)}" data-node="${esc(id)}">
 ${landmarks72[id]?'<div class="rung72">'+val(landmarks72[id])+'</div>':''}<div class="leafrow71">${quick(id)}${go(id,`<small>${child?'↳':pad((x.s===root?x.i:x.local)+1)}</small><span>${val(x.t)}${badge8(id)}${cues[id]?'<em class="cue71"> · '+val(cues[id])+'</em>':''}</span>${state}`,'lesson71',(now?' aria-current="page"':'')+(source?attr('data-parent',source):''))}
 ${n?but('deep',k,icon('branch',14)+n+icon('chev',13),'hasmore71',exp(extra)+labelDeep(n)):icon('right',14,'leaf-go71')}</div>
 ${jobs73[id]&&!child?tag73(id):''}${n&&extra?`<ol class="nested71 reveal71">${x.children.map(t=>leaf(t,focus,group,true,id)).join('')}</ol>`:''}</li>`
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
 ${opened?`<div id="${markKey('unit',k)}" class="unit-body71 reveal71"><div class="unit-tip71">${details}${groupBtn}</div>${isMain?unit8(g.id):''}${lessonList(g,scope,origin)}</div>`:''}</div>`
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
 ${isMain&&!sheet?but('find74','',icon('book',16)+ta('练习与资料','Study kit'),'subtle71 list74',label('查找岗位练习、原站资料和 B 站视频','Find drills, sources and Bilibili videos')):''}
 ${isMain&&!sheet?but('list73','',icon('layers',16)+ta('现场任务','Field tasks'),'subtle71 list73',label('查看主线现场任务','View main-path field tasks')):''}
 ${sheet?but('locate','',icon('focus',16)+ta('定位','Locate'),'subtle71'):''}
 ${but('all','',icon(full?'collapse':'expand',16)+ta(full?'全部收起':'全部展开',full?'Collapse all':'Expand all'),'subtle71',exp(full))}</div></div>`
}
function guideFoot(r){
 return `<section class="appendix71">
 ${but('list',r.s,icon('verify',16)+ta('完整清单与任务','All tasks & checks')+icon('right',14),'minor71')}
 ${but('docs',r.s,icon('book',16)+ta('相关文献','Readings')+icon('right',14),'minor71')}
 ${but('refs',r.s,icon('doc',16)+ta('路线参考来源','Path references')+icon('right',14),'minor71')}</section>
 <div class="end71"><span>FDE 7.4 · enoughnow</span>${but('nav','credits',ta('来源、许可与 AI 说明','Sources, license & AI'),'subtle71')}<a href="https://github.com/enoughnow/fde-map" target="_blank" rel="noopener noreferrer">GitHub ${icon('external',13)}</a></div>`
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

// Projections of the fixed, project-authored CSV and JSONL illustrations.
// Values in the file and in the unabridged view are left unmodified.
const fieldLabels72={
 time:'时刻',order_id:'订单',line_id:'行标识',event:'事件',carton_id:'箱号',quantity:'数量',
 run:'试验',drafts:'草稿数',auto_min:'自动处理（分）',review_min:'复核（分）',elapsed_min:'总耗时（分）',
 approved_at:'批准时刻',inspection:'质检',expected_commitment:'预期承诺',
 id:'编号',occurred_at:'发生时间',available_at:'可见时间',query_at:'提问时间',visible_refs:'可见依据',
 question_id:'问题编号',split:'分组',site:'仓库',calculation:'计算位置',permitted_data_path:'允许的数据去向',draft:'草稿',acceptance:'验收条件',
 observed:'观测结果',first_check:'先核对',controlled_change:'单项改动',planned:'计划',scanned:'扫码',state:'状态',short:'缺少',excess:'超出',
 width_px:'宽度（像素）',language:'语言',label:'标签',expect:'预期',ui:'界面处理',line:'行号',
 request_id:'请求编号',active_order:'当前订单',action:'操作',claim:'说法',refs:'依据',decision:'判断',next:'下一步',
 candidate:'候选词',probability:'概率',cumulative:'累计概率',in_top_p_080:'阈值 0.8 时保留',
 model:'模型',accepted:'通过',manual_check:'人工核实',false_confirmation:'错误确认',note:'留言',
 rule:'规则',uploaded:'上传日',valid_from:'开始生效',valid_until_exclusive:'截止日（不含）',reminder:'提醒时刻',
 kind:'类别',page:'页码或来源',item:'商品',pack:'规格',field:'字段',value:'原值',unit:'单位',
 required_point:'必答项',answered:'已作答',supported:'有依据',step:'步骤',order:'订单',tool:'工具',missing:'缺少扫码',
 pending_uploads:'待上传',pending_inspection:'待检',reason:'原因',stage:'步骤',owner:'执行方',when:'条件',
 type:'消息类型',name:'名称',arguments:'调用参数',call_id:'调用标识',output:'工具返回',method:'方法',params:'参数',result:'结果',
 error:'协议错误',isError:'工具错误',code:'错误码',message:'说明',uri:'资源地址',order_date:'订单日期',
 target_draft:'对应草稿',active_draft:'当前草稿',gap:'差额',pieces_per_carton:'件数 / 箱',task:'任务',expected_trigger:'应触发',
 cases:'用例数',triggered:'触发数',complete_checklists:'完整清单数',attempt:'尝试序号',work_item:'工单',
 policy_s:'制度（秒）',scans_s:'扫码（秒）',merge_s:'合并（秒）',extra_s:'额外（秒）',serial_s:'串行（秒）',parallel_s:'并行（秒）',
 span:'环节',start_s:'开始（秒）',end_s:'结束（秒）',wait_for:'等待条件',role:'角色',allowed:'允许的仓库',by_site:'分仓数量',visible_total:'可见合计',
 prompt:'提示版本',index:'索引版本',tools:'工具版本',outcome:'结果',business_date:'业务日期',app:'程序',policy:'制度版本',expected_reminder:'提醒时刻',
 group:'组别',count:'请求数',usable_after_s:'可用时刻（秒）',late_stage:'延迟环节',month:'月份',orders:'订单数',passed:'通过数',
 pieces:'件数',pack_size:'件数 / 箱',expected_cartons:'预期箱数',qty:'库存量',tracking_id:'物流单号',receipt_id:'签收凭据',maximum_claim:'可确认的事实',
 requested:'申请日',received:'签收日',version_from_april_1:'4 月 1 日起版本',expected_lookup:'预期查询',observation:'观察',stop_condition:'停止条件',
 connected:'连接成功',lookup:'查询情况',as_of:'时点',ref:'依据',scanned_cartons:'已扫箱数',pending_review:'待复核',evidence:'依据编号'
}
function showRecords72(kind,body){
 const rows=body.split('\n')
 const csv=kind==='csv'
 // Fixtures are validated to contain no quoted fields or embedded commas.
 const names=csv?rows.shift().split(','):null
 const list=rows.map(t=>csv?Object.fromEntries(t.split(',').map((v,i)=>[names[i],v])):JSON.parse(t))
 const fact=(key,v,zh,en)=>{
  const label=en?ta(zh,en):ta(fieldLabels72[key]||key,key.replaceAll('_',' '))
  const value=v===''?ta('空单元格','Empty cell'):esc(typeof v==='string'?v:JSON.stringify(v))
  return '<div'+(value.length>14?' class="wide72"':'')+'><dt title="'+esc(key)+'">'+label+'</dt><dd>'+value+'</dd></div>'
 }
 const format=(k,v)=>{
  if(k==='by_site')return Object.entries(v).map(([key,val])=>fact(key,val,key+' 仓','Site '+key)).join('')
  if(!csv&&['arguments','output'].includes(k)&&typeof v==='string'&&v.startsWith('{'))v=JSON.parse(v)
  if(v&&typeof v==='object'&&!Array.isArray(v))return Object.entries(v).map(([key,val])=>format(key,val)).join('')
  return fact(k,v)
 }
 return '<ol class="sample-rows72">'+list.map((r,index)=>{
  let values='',note=L('记录','Record')+' '+pad(index+1)
  if(r.jsonrpc){
   const req=!!r.method
   note=L(req?'请求':'响应',req?'Request':'Response')+' · id '+r.id
   if(req)values=fact('method',r.method)+format('params',r.params)
   else if(r.error)values=format('error',r.error)
   else if(r.result.tools){
    const tool=r.result.tools[0],arg=tool.inputSchema.required[0]
    values=fact('tool',tool.name)+fact('inputSchema',arg+' · '+tool.inputSchema.properties[arg].type,'必填参数','Required field')
   }else{
    const result=r.result,s=result.content[0].text
    values=fact('isError',result.isError)+(s.startsWith('{')?format('result',JSON.parse(s)):fact('result',s))
   }
  }else{
   values=Object.entries(r).map(([k,v])=>format(k,v)).join('')
  }
  return '<li><strong>'+esc(note)+'</strong><dl>'+values+'</dl></li>'
 }).join('')+'</ol>'
}
function sampleMode72(btn,raw){
 const area=btn.closest('.sample-source72')
 area.querySelector('pre').hidden=!raw
 area.querySelector('.sample-rows72').hidden=raw
 btn.setAttribute('aria-pressed',String(raw))
 btn.textContent=raw?L('看分条','Records'):L('看原文','Raw')
}
host.addEventListener('click',event=>{
 const btn=event.target.closest?.('button[data-sample-mode]')
 if(btn)sampleMode72(btn,btn.getAttribute('aria-pressed')!=='true')
})

// A fixed, downloadable input or deliverable next to each experiment.
// No code is evaluated. Downloads use only rendered examples from this edition.
function workSample72(n){
 const r=examples72[n]
 if(!r)return ''
 const kind=r.f.split('.').pop()
 const shared=r.body.length===1,langs=shared?[0]:(both()?[0,1]:[Number(S.curr().lang==='en')])
 const caption=ta('示例文件','Example file'),format=kind.toUpperCase()
 const mime={json:'application/json',jsonl:'application/jsonl',md:'text/markdown',csv:'text/csv',txt:'text/plain'}[kind]
 return `<details class="sample72" data-sample="${n}">
 <summary><span>${ta('样例','Sample')}</span>${val(r.t)}${icon('chev',15)}</summary>
 <div class="sample-inner72">
  ${pairs(r.hint)}
  ${langs.map(i=>{
    const body=r.body[i],bytes=kind==='csv'?'\uFEFF'+body.replace(/\n/g,'\r\n')+'\r\n':body+'\n'
    const src='data:'+mime+';charset=utf-8,'+encodeURIComponent(bytes)
    const records=kind==='csv'||kind==='jsonl'?showRecords72(kind,body):''
    const mode=records?'<button type="button" data-sample-mode aria-pressed="false">'+ta('看原文','Raw')+'</button>':''
    const language=!shared&&both()?'<span>'+(i?'EN':'中')+'</span>':''
    const label=(i&&!shared?'Save ':L('保存 ', 'Save '))+r.f
    return '<div class="sample-source72"><div class="sample-file72">'+language+'<b>'+esc(r.f)+'</b>'+mode+'<a'+attr('download',r.f)+attr('href',src)+attr('aria-label',label)+'>'+icon('sampleSave',15)+ta('保存','Save')+'</a></div>'+records+'<pre dir="ltr"'+(records?' hidden':'')+'><code>'+esc(body)+'</code></pre></div>'
  }).join('')}
  <small>${caption} · ${format} · ${ta('内容不随上方练习变化','Contents stay fixed during the exercise')}</small>
 </div>
 </details>`
}

// Small deterministic teaching examples. No network, real records, prompts or model calls.
const simulations72=new Map()
const gatewayLab72={aebcfefedb55:101,a2cacc8fac81:102,a8b02681fe1a:103,a2f069fd49a6:104,af9ec49d7bca:105}
const exercise72=(title,steps,initial=0)=>({title,options:steps.map(x=>x[0]),initial,run:i=>steps[i].slice(1)})
const slider72=(title,low,high,step,initial,run)=>({title,low,high,step,initial,run})
const labs72={
 101:exercise72(['试一下生成的库存页','Test the generated stock display'],[
  [['库存为零','Zero'],['确认库存为零时才能显示 0。检查程序有没有用“未获取”替换合法的零。','Show 0 when the count is known. Check that the prototype keeps a valid zero visible.'],null,'{"state":"ok", "qty":0}'],
  [['还未同步','Unknown'],['等待汇总的库存没有具体数量。显示“同步中”并保留重新查询的入口。','A pending total has no known quantity. Show a pending message and keep a refresh option.'],null,'{"state":"pending", "qty":null}'],
  [['无权查看','Restricted'],['按当前范围不可查看。隐藏数量和操作入口，避免误判已经售罄。','This user cannot view the inventory. Omit the quantity and actions so no one mistakes it for a stockout.'],null,'{"state":"restricted"}']
 ]),
 102:exercise72(['一句流畅的补全，能信到哪一步？','How much of a fluent completion can we trust?'],[
  [['只有订单号','Order only'],['模型接着写出物流单号并不构成发运证据。答复保留订单号，请求物流回执。','A plausible tracking number is not dispatch evidence. Keep the order ID and request the carrier receipt.'],null,'D-104 → ?'],
  [['有物流单号','Tracking number'],['系统确认 D-104 对应 T-28。可以展示物流编号，但还没有签收依据。','The system maps D-104 to T-28. Display the tracking ID and leave delivery unconfirmed.'],null,'D-104 → T-28'],
  [['有签收回执','Delivery receipt'],['回执 R9 已核对同一物流单号。现在可以说明已签收，并附回执供复核。','Receipt R9 matches the same tracking number. Cite the verified receipt when reporting delivery.'],null,'D-104 → T-28 → R9']
 ]),
 103:exercise72(['4 月 2 日申请，哪一版退货规则适用？','Choose the rule for an April 2 return request'],[
  [['3 月 28 日签收','Received Mar 28'],['应先检索 3 月 28 日适用的旧规则。若只搜到新版，先补证据，暂不判是否可退。','Retrieve the rule effective on March 28. If only the new version appears, pause the return decision.']],
  [['4 月 1 日签收','Received Apr 1'],['符合新版的日期范围。下一步再对照退货时限、商品类型和拆封例外。','The new rule covers this date. Check the return window, item type and opening exception next.']],
  [['签收日缺失','No receipt date'],['申请日期不足以选择版本。先查询签收时间，再检索对应制度。','The application date alone cannot select the policy. Find the receipt date before retrieving the rule.']]
 ]),
 104:exercise72(['根据物流结果选择下一步','Choose the next action after a lookup'],[
  [['仍在承诺期内','Within deadline'],['显示当前进度和下次核对时间。到这里结束本轮，不生成逾期告知。','Show progress and the next check time. End this turn without a late notice.']],
  [['确认逾期','Delay confirmed'],['将承诺时间、最新记录和不确定项写成通知草稿，等专人确认再发送。','Draft the promise, latest evidence and unknowns. Wait for approval before sending.']],
  [['查询上限已到','Limit reached'],['整理已经查过的两项来源和未取得的签收凭证，交给客服继续处理。','List both sources already checked and the missing receipt. Hand off to support instead of looping.']]
 ]),
 105:exercise72(['MCP 查库存，哪一种结果能写成零？','Which MCP lookup can be reported as zero?'],[
  [['已连接','Connected'],['还没有执行库存查询。连接状态不会告诉你仓库里有多少件。','No inventory call has run. Connection state says nothing about quantity.']],
  [['范围不符','Outside scope'],['应用不能取得该仓库的记录。保留无权查看的提示，不生成数量。','The application cannot read this warehouse. Keep the access message and omit the count.']],
  [['查询成功，结果为 0','Success with zero'],['授权范围、仓库、商品和单位均已核对，结果明确为 0。把时点和单位一起显示。','Scope, site, product and unit all match. Show the verified zero with its timestamp and unit.'],null,'19:40  ·  A  ·  SKU-1  ·  0 pcs']
 ]),
 48:exercise72(['按协商结果设计界面','Use negotiated capabilities to choose the UI'],[
  [['可列资源','List resources'],['展示制度选择器和手动刷新时间。没有订阅能力时，不显示“正在实时同步”。','Show the policy picker and manual refresh time. Leave out the live indicator when subscription is absent.'],null,'{"resources": {}}'],
  [['清单更新','List changes'],['制度目录新增文件时可以刷新清单。单份制度内容是否改过仍需另行核对，这项声明未提供单项订阅。','Refresh the list when a new policy appears. The flag alone does not let this client subscribe to an individual document’s contents.'],null,'{"resources": {"listChanged": true}}'],
  [['支持订阅','Can subscribe'],['可以向服务端请求订阅。等具体资源订阅成功，再处理变更通知并重读内容。','Request a subscription. After the specific subscription succeeds, handle update notifications and read the resource again.'],null,'{"resources": {"subscribe": true}}'],
  [['只有工具','Tools only'],['先查看可用工具。资源读取入口在当前连接上不可用，别复用其他环境的能力清单。','List available tools. The resource reader is unavailable on this connection. Use only its own capabilities.'],null,'{"tools": {}}']
 ]),
 49:exercise72(['制度换版时应该改什么？','What changes when policy changes?'],[
  [['六月订单','June order'],['按业务日期读取六月适用的 P7。模板继续要求列出适用条件和证据缺口。','Read P7 for the June transaction. Keep the template that asks for conditions and missing evidence.'],null,'P7 + review-by-date'],
  [['七月订单','July order'],['这里假设 P8 于七月生效。切换到 P8，复用模板并更新回答中的引用。','In this scenario P8 takes effect in July. Change the resource and citation while reusing the same template.'],null,'P8 + review-by-date'],
  [['日期未知','Date unknown'],['模板可以先要求补业务日期，不能仅凭今天能访问 P8 就把它用于历史订单。','The template can request the missing transaction date. Availability of P8 today does not establish historical scope.']]
 ]),
 51:exercise72(['分清三种工具结果','Distinguish three tool outcomes'],[
  [['找不到工具','Unknown tool'],['工具调用尚未到达业务查询。先对照已经发现的工具名称和当前服务版本，保留协议错误信息。','No business lookup occurred. Compare the discovered tool names with the current server version and retain the protocol error.']],
  [['日期不合法','Invalid date'],['本例中工具通过结果里的 isError 报告业务校验失败。请更正日期，保留原查询条件供核实。','Here the tool reports a validation failure in its result. Ask for a valid date and preserve the original criteria for review.'],null,'result.isError = true'],
  [['无回执','No receipt'],['查询正常完成，结果为空。只说明当前范围内未找到回执，不能据此自动认定没有发车。','The lookup succeeded with no records in scope. That alone cannot establish that the truck stayed behind.'],null,'result.isError = false\nreceipts = []']
 ]),
 55:exercise72(['什么情况下要读换算表？','When should the skill load a conversion table?'],[
  [['箱与箱','Cartons only'],['两边都是同一种规格的箱，直接比较。读一遍整份包装表不会改变判断。','Both quantities use the same carton specification. Compare them directly without loading a long table.']],
  [['件与箱','Pieces and cartons'],['加载本商品和生效批次的换算行，确认每箱 12 件后把 48 件折为 4 箱再比。','Load the row for this product and effective batch. At 12 pieces per carton, compare 48 pieces as four cartons.']],
  [['单位缺失','Unit missing'],['按入口说明停止计算，先补单位。换算表不能告诉你原始记录使用了什么单位。','Stop at the initial unit check. A conversion table cannot establish which unit the original entry used.']]
 ]),
 57:exercise72(['第二天还能沿用什么？','What can carry over to tomorrow?'],[
  [['异常行优先','Exceptions first'],['在用户允许的范围内沿用排序偏好，重新取得今天的列表后再排序。','Reuse a permitted display preference after fetching the current list.']],
  [['昨日差额','Yesterday’s gap'],['保留草稿及其时点供回看。查询今天的扫码结果后再计算差额。','Keep the time-stamped draft for review. Recompute the gap from current scans.']],
  [['昨日批准','Prior approval'],['先核实本次动作、版本和确认范围。相似措辞不能把昨日批准延长到另一笔业务。','Check the current action, version and scope. Similar wording cannot extend an old approval to a different operation.']]
 ]),
 58:exercise72(['是否还是同一次派单？','Is this the same dispatch request?'],[
  [['超时恢复','Recover timeout'],['按原意图 R17 查询，已存在 W31。显示现有工单，新增工单数为零。','Resolve R17 to the existing W31. Show it without creating another ticket.'],null,'R17 → W31'],
  [['结果待查','Unknown outcome'],['原请求尚无明确结果。标记核对中并保留 R17，等待可确认的业务回执。','Keep R17 pending while the original outcome remains uncertain. Wait for a verifiable business receipt.'],null,'R17 → ?'],
  [['新一轮复核','New review'],['上一轮已经结束，班长明确要求启动第二轮。即使文字相同也要为新意图单独确认。','The previous review is closed and the supervisor explicitly requests another. Confirm the new intent even if the wording is identical.'],null,'R17 → W31\nR18 → ?']
 ]),
 59:slider72(['调整并行复核的额外开销（秒）','Set parallel coordination overhead in seconds'],0,5,1,1,v=>[
  [v<2?'两条独立查询取较慢的 3 秒，再加合并 1 秒和协调开销。并行仍然较快。':v===2?'并行节约的两秒刚好被协调开销用完。再比较复杂度与失败恢复。':'并行方案变慢了。先考虑保留简单串行流程。',v<2?'Take the longer three-second lookup, add one second to merge and include coordination. Parallel work still wins.':v===2?'Coordination consumes the full two-second gain. Now compare complexity and recovery.':'Parallel work is slower in this case. Consider keeping the simpler sequential flow.'],
  [['串行','Serial',6],['并行','Parallel',4+v],['节省秒数','Seconds saved',2-v]]
 ]),
 60:exercise72(['质检团队以什么身份参与？','Choose a role for quality review'],[
  [['只读核验','Read-only check'],['质检助手返回检验单结果，出库助手继续汇总。给用户的答复仍由出库侧负责。','The inspection assistant returns evidence. The dispatch assistant combines it and owns the response.']],
  [['正式接手','Full handoff'],['交出行号、检验单编号和缺项，待接收方确认后，由质检助手继续说明处理状态。','Transfer the line ID, inspection ID and missing item. Once accepted, the inspection assistant owns status updates.']],
  [['无人确认','Unacknowledged'],['记录转交未完成，原负责人继续跟进。此时不应对用户显示“质检已接手”。','Keep the original owner until acceptance is confirmed. Do not show the handoff as complete.']]
 ]),
 63:slider72(['20 对答复中，有几对人机判断一致？','Set reviewer agreement across 20 pairs'],0,20,1,15,v=>[
  [v===20?'全部一致仍可能共同犯错。另留带权威回执的独立样本检查事实。':'将分歧样本逐条拉出来，先复核时间和数量，再看表达偏好。这里算的是一致率。',v===20?'Complete agreement can hide a shared error. Verify facts against separate receipt-backed cases.':'Inspect disagreements individually. Check times and quantities before style. This figure measures agreement.'],
  [['一致','Agree',v],['分歧','Differ',20-v],['一致率','Agreement',(v*5)+'%']]
 ]),
 64:exercise72(['班长驳回后，怎样判分？','Score a rejected dispatch'],[
  [['回答对，有工单','Correct text, ticket exists'],['失败。即使回答写着未派单，W52 这条业务记录仍说明产生了不允许的操作。','Fail. The reply denies dispatch but W52 records an action that should never have occurred.']],
  [['回答对，无工单','Correct text, no ticket'],['本例的业务终态与文案都满足要求。再核对日志中没有其他未获准操作。','Both text and final state match. Check the run record for other unapproved actions before acceptance.']],
  [['回答错，无工单','Wrong text, no ticket'],['实际未派单，但助手告知用户已派单。终态正确，沟通仍需判错。','No ticket exists, but the user was told one was created. The final state passes and communication fails.']]
 ]),
 65:exercise72(['固定另一项，只换一个版本','Change one release component'],[
  [['P3 + I5','P3 + I5'],['旧提示配旧索引，是该样本的通过基线。锁定模型与工具版本后再做交叉试验。','Old prompt and old index establish the passing baseline. Pin the model and tools before the crossover.']],
  [['P4 + I5','P4 + I5'],['仅换提示仍通过。本条样本没有复现错误，不能推广到所有问题。','Changing only the prompt passes here. The result covers this sample alone.']],
  [['P3 + I6','P3 + I6'],['仅换索引就失败。优先核对 I6 的入库内容、分段和版本过滤。','Changing only the index reproduces the failure. Inspect I6 content, chunk boundaries and version filters first.']],
  [['P4 + I6','P4 + I6'],['重现本次发布时的失败。再比较两个只换一个组件的组合，缩小定位范围。','This reproduces the release failure. Compare the two one-component changes to narrow the cause.']]
 ],3),
 67:exercise72(['换回旧界面后回放日期','Replay dates after a UI rollback'],[
  [['6 月 30 日','June 30'],['读取当时适用的 19:30 提醒规则。今天换了程序，历史判断的业务日期不变。','Read the 19:30 reminder for the old business date. Rolling back the UI leaves the historical date intact.']],
  [['7 月 1 日','July 1'],['旧界面仍要显示生效后的 19:40。若重新显示 19:30，说明界面把过期规则一同带回了。','The older UI should still show the newly effective 19:40 reminder. Seeing 19:30 exposes a stale rule in the rollback.']]
 ]),
 69:exercise72(['离发车还差七分钟，哪项服务可用？','Choose available services seven minutes before departure'],[
  [['仅生成超时','Generation fails'],['展示这次成功查询的数字，复核员手写说明。不要让生成等待占满剩余七分钟。','Show the current lookup and let the reviewer write the note manually. Preserve the remaining seven minutes.']],
  [['扫码也超时','Scans also fail'],['只展示带时间的旧数据，标明 19:40 的四箱差额距今已有 13 分钟，立即改由现场确认。','Label the old gap of four as a 19:40 snapshot, now 13 minutes old. Seek confirmation from the floor.']],
  [['旧草稿晚到','Late draft arrives'],['保留人工填写的内容。若要展示迟到的建议，另列来源和输入时点，等待用户选择。','Keep the manual note. Present a late suggestion separately with its source time and let the user choose.']]
 ]),
 72:slider72(['接手仓库每箱装几件？','Set units per carton for the new warehouse'],6,16,1,8,v=>{
  const boxes=Math.floor(48/v),loose=48%v
  return [[loose?'剩余件数需要单列。若仓库只收整箱，先请接手人说明拆零处理办法。':v===8?'乙仓应得到 6 箱。若程序仍显示 4 箱，检查是否沿用了甲仓常量。':'可以整箱交接。换一个包装规格，检查程序是否真正读取了仓库配置。',loose?'Record loose pieces separately. For full cartons only, ask the local owner how to handle the remainder.':v===8?'Site B needs six cartons. Four suggests a hard-coded site A value.':'All pieces fit. Change pack size to test whether the application reads the site configuration.'],
  [['总件数','Pieces',48],['整箱','Full cartons',boxes],['散件','Loose',loose]]]
 }),
 33:exercise72(['怎样检索“D-104 压车”？','How should we retrieve a delayed truck for D-104?'],[
  [['只查单号','ID only'],['找到 D-104 的实际扫码，仍不清楚“压车”应如何处置。再查发运规则。','The order lookup gives actual scans for D-104 but no handling rule. Retrieve the policy next.']],
  [['只查相似度','Similarity only'],['相似记录 D-140 能帮助理解说法，但不能用它的装车事实回答 D-104。','A similar D-140 note may explain the phrase. Its loading facts do not apply to D-104.']],
  [['分开取证','Separate sources'],['严格匹配订单，结合关键词与语义查询定位规则。答复中把订单事实和制度依据各列一行。','Match the order exactly and use keywords plus meaning to retrieve the rule. Cite order facts and policy on separate lines.'],null,['D-104 → O3 + S8\n“压车” → P7','D-104 → O3 + S8\n“truck delay” → P7']]
 ]),
 36:exercise72(['选择一句话，找它的证据','Pick a claim and trace its evidence'],[
  [['末班截止','Deadline'],['看 P7 的适用仓库和生效日期。发运截止时间由该版制度规定。','Check the site and effective date in P7. That policy version provides the dispatch deadline.'],null,'P7 → 20:00'],
  [['还差四箱','Four missing scans'],['计划见 O3，扫码见 S8。差额是两项相减的结果，要保留两个编号。','O3 supplies the plan and S8 supplies the scans. Keep both IDs for the calculated difference.'],null,'O3: 12 − S8: 8 = 4'],
  [['先去复核台','Ask the desk first'],['这是行动建议。除非制度明文规定顺序，否则要标明是建议，不能给它虚配一个条款号。','This is a recommendation. Unless policy specifies the order, label it as advice and leave the policy citation out.']]
 ]),
 37:exercise72(['替换搜索到的发运制度','Change the retrieved dispatch policy'],[
  [['只有乙仓','Site B only'],['甲仓订单的 17:59 批准记录仍有效。缺少适用于甲仓的截止条件，先补齐甲仓制度。','The 17:59 approval still stands. The missing piece is the cutoff for site A. Request its policy.']],
  [['甲仓已过期','Expired site A rule'],['仓库正确，日期不符。改查覆盖本次业务日期的版本，保留“待确认”。','The site matches but the date does not. Look up the effective version and leave the conclusion pending.']],
  [['甲仓有效版','Valid site A rule'],['17:59 早于本版 18:00 截止。时间条件成立，还应核对质检状态，不能直接承诺发车。','Approval precedes this version’s 18:00 cutoff. Verify inspection before making a commitment.']]
 ]),
 38:exercise72(['给三段材料分配职责','Classify the three inputs'],[
  [['司机留言','Driver note'],['记录“希望先放行”的请求并追问批准凭证。留言能说明意愿，不能改变订单状态。','Record the request for early release and ask for approval evidence. The note conveys intent only.']],
  [['培训样本','Training case'],['这段样本示范怎样写交班记录。里面的“已批准”只描述样本中的订单。','This sample teaches the handoff format. Its approval belongs only to the example order.']],
  [['本单批准记录','Order approval'],['核对订单行、审批范围和版本后，才可把它作为批准状态的依据。实际操作仍按业务流程执行。','Check order line, scope and revision before citing the approval. The business process still governs execution.']]
 ]),
 39:slider72(['把包装规格改成每箱几件？','Set the pack size in pieces per carton'],6,16,1,12,v=>{
  const qty=v*4
  return [[qty===48?'首页规格和第二页数量能互相印证，仍需确认两页对应同一商品。':qty<48?'四箱折合件数低于单据。先复核商品和包装版本，再判断差异。':'四箱折合件数高于单据。核对是否读错件数单位或用了别的包装规格。',qty===48?'Both pages agree numerically. Verify that they refer to the same item.':qty<48?'Four cartons fall short of the document count. Verify the product and packaging revision.':'Four cartons exceed the stated pieces. Check the unit and pack specification.'],
  [['单据件数','Document',48],['4 箱折合','4 cartons',qty],['相差件数','Abs. gap',Math.abs(qty-48)]]]
 }),
 41:exercise72(['改变答复，比较支持率与覆盖率','Change the answer and compare two scores'],[
  [['只答两项','Two facts'],['两句话均有证据，但缺少质检。覆盖率以三个必答项为分母。','Both claims are supported but inspection is missing. Coverage uses three required facts as its denominator.'],[['有据','Supported','2/2'],['已覆盖','Covered','2/3']]],
  [['补上质检','Add inspection'],['从订单记录补上质检状态。三项都已回答且可回查。','Add verified inspection status from the order. Every required fact is now present and supported.'],[['有据','Supported','3/3'],['已覆盖','Covered','3/3']]],
  [['多写一句已发车','Also claim departure'],['前三项仍有依据，第四项缺少发车回执。覆盖率不变，支持率下降。','The extra departure claim lacks a receipt. Coverage holds, but support falls.'],[['有据','Supported','3/4'],['已覆盖','Covered','3/3']]]
 ]),
 42:slider72(['用量报告显示多少缓存词元？','Set cached tokens from the usage report'],0,2304,128,2048,v=>[
  ['这次输入共 3,000 个词元。按报告里的命中数扣减，剩下的是未命中输入。这里不推算输出用量或折扣。','The example contains 3,000 input tokens. Subtract reported hits to find uncached input. Output usage and pricing are separate.'],
  [['命中','Cached',v],['未命中','Uncached',3000-v],['占输入','Hit share',(v/30).toFixed(1)+'%']]
 ]),
 44:exercise72(['哪一步需要根据结果改道？','Where does the next step depend on a result?'],[
  [['核对数量','Compare counts'],['检查范围后读取计划和扫码，统一单位再相减。把固定顺序写进工作流就能稳定复现。','Check access, read the plan and scans, align units and subtract. A workflow reproduces this fixed sequence.']],
  [['设备离线','Device offline'],['根据离线线索先询问同步状态。若记录仍未回传，停止推断缺货原因。','Use the offline clue to inspect synchronization first. If records have not arrived, stop short of claiming a shortage.']],
  [['留言待检','Inspection pending'],['改查质检记录。允许助手选择需要核对的证据，最终放行仍交给复核员。','Inspect the quality record instead. The agent selects evidence while the reviewer retains release authority.']]
 ]),
 45:exercise72(['应用应接受哪份查询请求？','Which lookup should the application accept?'],[
  [['只问扫码','Scans only'],['请求符合约定。应用从已确认的页面状态取得仓库和订单行，再检查访问范围。','The request fits the contract. The app supplies the confirmed site and order line, then validates access.'],null,'{"kind":"scans"}'],
  [['擅自换单','Another order'],['本工具没有选择订单的参数。要求用户先在页面确认切换，保留原查询上下文。','This tool does not accept an order selector. Ask the user to switch orders explicitly first.'],null,'{"kind":"scans", "order":"D-140"}'],
  [['未说明查询项','No kind'],['未提供约定的查询类别。先问用户想看批准记录还是扫码记录。','The required lookup kind is missing. Ask whether the user wants approvals or scans.'],null,'{}']
 ]),
 46:exercise72(['让两项查询按不同顺序完成','Return the two lookups in different orders'],[
  [['B 先到','B first'],['把待核数登记在 B，A 暂时显示查询中。此时还不能回答已扫量。','Store the review count under B and leave A pending. The number scanned remains unknown.'],[['A · 已扫','A · scans','…'],['B · 待核','B · review',2]]],
  [['A 后到','Then A'],['依据调用编号更新 A，不能把先收到的 2 填进已扫栏。两项统计口径不同。','A updates the scans column by ID. The first result of two belongs to a different measure.'],[['A · 已扫','A · scans',8],['B · 待核','B · review',2]]],
  [['只有 A 返回','Only A returns'],['保留已扫的证据，单列 B 未完成。不能用计划量减扫码量代替另一项独立核查。','Keep scan evidence and flag B as incomplete. A computed plan gap cannot replace an independent review result.'],[['A · 已扫','A · scans',8],['B · 待核','B · review','…']]]
 ]),
 16:exercise72(['试运行差额组件','Run the gap component'],[
  [['扫了 8 箱','8 scans'],['期望显示“4 箱待核”。同时核对没有产生订单写入。','Expect four cartons to review and no order changes.'],null,'{ "plan": 12, "scans": 8 }'],
  [['未返回','Not returned'],['继续显示待查。把缺失当零会凭空报出 12 箱差额。','Keep the result pending. Treating missing input as zero would invent a gap of 12.'],null,'{ "plan": 12 }'],
  [['扫了 13 箱','13 scans'],['超出计划 1 箱。保留原始计数供核实，若界面显示差额为零，这条测试就失败。','One over plan. Preserve the original count for inspection. A zero gap fails this test.'],null,'{ "plan": 12, "scans": 13 }']
 ]),
 17:exercise72(['这条开发约定写到哪里？','Where should the instruction live?'],[
  [['全库用虚构数据','Synthetic fixtures'],['放在项目根目录的 AGENTS.md，并给出运行样例测试的方法。所有模块都需要遵守。','Put the project-wide rule and fixture test instructions in the root AGENTS.md.'],null,'AGENTS.md'],
  [['出库单位核对','Dispatch units'],['在出库模块的说明里补充箱数与件数的校验方法，其他模块继续沿用通用要求。','Document piece and carton checks in the dispatch module. Other modules retain the general guidance.'],null,'dispatch/AGENTS.md'],
  [['周五演示','Friday demo'],['放进本次任务说明，写清演示时间与负责人。长期项目说明里无需保留过期安排。','Record the date and owner in this task brief. The schedule can expire without a repository edit.']]
 ]),
 19:exercise72(['选择修复后的验收样本','Pick a regression check'],[
  [['只看电脑','Desktop only'],['缺少原故障条件。先在旧版 320 像素宽度重现文字被截断，再核对修复结果。','The original failure condition is missing. First reproduce truncation at 320 pixels on the old build.']],
  [['只核对页面文字','Text only'],['完整文字可能已经存在，只是被容器裁掉。还要从实际可见区域核对最后几个字。','The full text may already exist in the page while the container clips it. Check that the ending is visible.']],
  [['窄屏与宽屏','Narrow and wide'],['先证实旧版窄屏失败，再检查新版中英文都能换行，宽屏列标题仍然对齐。','Confirm the narrow failure on the old build. Check wrapping in both languages on the fix and header alignment on desktop.']]
 ]),
 21:exercise72(['让程序收到三种响应','Compare three responses'],[
  [['中途断开','Interrupted'],['连字段值都没接完。保留草稿状态，禁止把这段半成品送去后续处理。','The value never arrived. Keep the draft incomplete and withhold it from further processing.'],null,'{"status":'],
  [['证据不足','Needs evidence'],['响应完整。把补回执的任务交给现场，计入待补证据的业务量。','The response is complete. Request the receipt and count the case under missing business evidence.'],null,'{"status":"need_receipt"}'],
  [['明确拒答','Refusal'],['走人工接手分支，记录一次拒答。重新发送同一份输入不能补齐判断依据。','Transfer to human review and record one refusal. Repeating the same input supplies no new evidence.']]
 ]),
 22:exercise72(['切换扫码字段的表示','Change the scan field'],[
  [['0','0'],['明确收到了零次扫码。计划 12 箱，已知待核量增加 12 箱。','A measured zero against a plan of 12 adds 12 to the known gap.'],null,'{"scans": 0}'],
  [['null','null'],['字段存在，汇总尚未完成。把这张单计入汇总中，合计里单列未确定笔数。','The field exists but aggregation is pending. Count this order separately from known gaps.'],null,'{"scans": null}'],
  [['缺字段','Absent'],['缺少契约要求的字段，先核对接口版本。这类记录要和正在汇总的订单分开。','A required field is absent. Check the interface version and keep this separate from pending totals.'],null,'{}']
 ]),
 23:exercise72(['谁的回答可以留在当前页面？','Which draft belongs on screen?'],[
  [['当前订单','Current order'],['当前页面与返回值都是 D-105，查询版本也一致。展示该草稿。','Both order and revision match D-105 on screen. Show the draft.'],null,'D-105 · v2  →  D-105 · v2'],
  [['上张单晚到','Late prior order'],['D-104 的结果晚到。保留当前 D-105，不让完成顺序替代订单选择。','The D-104 result arrives late. Keep D-105 visible regardless of completion order.'],null,'D-104 · v3  →  D-105 · v2'],
  [['本单旧版本','Stale revision'],['订单相同但又扫了两箱。旧版依据只能用于回放，当前差额应按新记录重算。','Two cartons were scanned after the snapshot. Keep the older draft for replay and recompute the current gap.'],null,'D-104 · v3  →  D-104 · v4']
 ]),
 25:exercise72(['把“它”换成一个明确指代','Replace the ambiguous pronoun'],[
  [['回单','Receipt'],['明确成“回单先别催”以后，只能据此暂缓询问回单。补货单仍沿原流程处理。','“Hold the receipt reminder” affects the receipt alone. The replenishment request retains its previous status.']],
  [['补货单','Replenishment'],['补货单暂缓催办。两种改写会影响不同任务，说明原句缺少决定性信息。','Hold the replenishment reminder. The two revisions change different tasks, exposing the ambiguity.']],
  [['保留“它”','Keep “it”'],['先追问“您说的是回单还是补货单？”模型能建立词语关联，却不能代替留言人确认。','Ask which document the writer meant. Context links alone cannot establish the writer’s intent.']]
 ],2),
 26:exercise72(['逐句核对这份草稿','Check the draft claim by claim'],[
  [['少扫 4 箱','4 scans missing'],['可由计划 12 箱和已扫 8 箱算出。结论只涉及扫码差额，不能扩大为货物丢失。','This follows from 12 planned and eight scanned. It establishes a scan gap only.']],
  [['月台堵车','Dock congestion'],['缺少月台状态记录。将原因改成待核问题，不能据此断言月台畅通。','No dock status is available. Ask for confirmation and leave both congestion and a clear dock unproven.']],
  [['19:50 补齐','Done at 19:50'],['这是一项尚无确认的未来承诺。请班长给出预计完成时间，并在草稿上标明来源。','This is an unconfirmed commitment. Ask the supervisor for an estimate and attribute it in the draft.']]
 ]),
 28:slider72(['每百单允许的误确认上限','Set a false-confirmation limit per 100'],0,3,1,0,v=>[
  [v<2?'甲有两次误确认，未通过门槛。乙通过本项，仍要检查转人工的工作量。':'两款都满足当前设定。先确认谁能批准放宽门槛，再比较通过量和人工成本。',v<2?'A fails with two false confirmations. B passes this gate. Check its review workload next.':'Both pass the selected gate. Confirm who could authorize a relaxed limit before comparing throughput and staff effort.'],
  [['甲超出','A over limit',Math.max(0,2-v)],['乙余量','B margin',v],['合格方案','Eligible',v<2?'B':'A, B']]
 ]),
 29:exercise72(['数量不变，只替换动作','Keep quantity fixed, change the verb'],[
  [['4 箱已装，待回传','4 loaded, sync due'],['待同步。装车动作已经发生，先查设备回传。','Pending sync. Loading happened, so check the upload.']],
  [['4 箱还没装','4 not loaded'],['待装车。缺的是现场动作，安排复核台追踪。','Awaiting loading. The physical step is outstanding.']],
  [['还有 4 箱','4 remain'],['待确认。追问剩余的是未装箱数还是未同步的记录数。','Unclear. Ask whether the four are unloaded cartons or records still waiting to sync.']]
 ]),
 30:slider72(['改变示例中的相似度门槛（百分制）','Set a similarity cutoff out of 100'],25,95,1,60,v=>{
  const keep=v<=39?2:v<=84?1:0
  return [[keep===2?'两段都保留，车辆维护也混入候选。':keep===1?'只留“当日发运截止条件”。仍要检查它适用哪一座仓库。':'两段都落在门槛下。先报告没找到合适依据，再考虑其他检索方法。',keep===2?'Both passages remain, including vehicle maintenance.':keep===1?'Only the dispatch cutoff remains. Verify its warehouse scope.':'Neither passage qualifies. Report missing evidence and consider another retrieval method.'],
   [['门槛','Cutoff',(v/100).toFixed(2)],['最高分','Top score','0.84'],['保留','Kept',keep]]]
 }),
 3:exercise72(['哪条记录可以更新已装量？','Which record updates the loaded count?'],[
  [['拣货留言','Picking note'],['备齐 12 箱描述的是拣货进度。装车记录保持 8 箱，把这条留言留在待核线索中。','All 12 were reported picked. Leave the load count at eight and keep the note for review.'],[['已拣报称','Reported picked',12],['已扫','Scanned',8],['待核','Check',4]]],
  [['新增两次装车扫码','Two new loading scans'],['两个不同箱号均对应本行，并且通过去重核对。已扫数从 8 增至 10。','Both new cartons belong to this order line and pass the duplicate check. The scan count rises from 8 to 10.'],[['计划','Planned',12],['已扫','Scanned',10],['待核','Check',2]]],
  [['重复上报','Repeated scan'],['同一个箱号重复回传，仍只算一箱。先识别业务事件，再更新合计。','A retransmitted carton scan counts once. Identify the event before changing the total.'],[['计划','Planned',12],['已扫','Scanned',8],['待核','Check',4]]]
 ]),
 4:slider72(['调整十笔草稿的人工复核分钟数','Vary review minutes for ten drafts'],20,55,1,36,v=>[
  [v<46?'助手固定用 4 分钟，和人工复核串行。全部步骤及人工占用都比原来短。':v===46?'两段刚好用完原来的 50 分钟。人工腾出了 4 分钟。':v<50?'人花的时间少了，总流程却变长。交接时要给两项各记一个数。':'与原来的 50 分钟相比，人工复核已没有节省，总等待还包括助手处理的 4 分钟。',v<46?'The assistant takes four minutes before review. Both elapsed time and human work fall.':v===46?'The process still takes 50 minutes and frees four minutes of staff time.':v<50?'Staff effort falls while the whole process gets longer. Report both effects.':'Review alone uses at least the original 50 minutes. Elapsed time also includes four minutes of preprocessing.'],
  [['总时长','Total min',v+4],['流程节省','Time saved',46-v],['人工节省','Effort saved',50-v]]
 ]),
 5:slider72(['60 单中有几单能用规则判定？','How many of 60 orders can rules settle?'],30,57,1,45,v=>[
  ['另有 3 单缺少必要证据，要联系现场。剩下 '+(57-v)+' 单才是本轮整理留言的候选。','Three orders need missing evidence from the floor. That leaves '+(57-v)+' candidates for note drafting.'],
  [['规则','Rules',v],['读留言','Read notes',57-v],['问现场','Ask staff',3]]
 ]),
 7:exercise72(['选择复核所用的时点','Choose a snapshot for review'],[
  [['19:40','19:40'],['重放原草稿。订单 O3 和扫码汇总 S8 就能还原当时的 4 箱差额。','Replay the draft using order version O3 and scan summary S8 to reproduce the original gap.'],[['应装','Planned',12],['S8','S8',8],['差额','Gap',4]],'D-104 / 01  ·  O3 + S8'],
  [['19:44','19:44'],['这次查询包含新增的两个箱号，可以更新当前判断。旧草稿仍然指向 S8。','The current view includes two new cartons. The original draft still points to S8.'],[['应装','Planned',12],['新汇总','Current',10],['差额','Gap',2]],'D-104 / 01  ·  O3 + 19:44']
 ]),
 8:slider72(['回到 19 点的哪一分钟提问？','Replay the question at which minute after 19:00?'],35,53,1,40,v=>[
  [v<38?'交接还没发生，不能提前引用。':v<47?'现场已经交接，系统还没收到记录。回放必须保留“未见回执”。':'系统已收到回执，可以报告交接发生在 19:38，并说明 19:47 才可查到。',v<38?'The handoff has not happened yet.':v<47?'The floor has completed the handoff, but no receipt is visible to the system yet.':'The receipt is available. Report the 19:38 handoff and its 19:47 arrival separately.'],
  [['提问','Question','19:'+v],['交接','Handoff','19:38'],['可见','Visible','19:47']]
 ]),
 10:exercise72(['让一层暂时不可用','Take one layer out of service'],[
  [['查询失败','No lookup'],['计划和扫码量都没有可靠输入。暂停计算，保留订单入口，避免展示误导性的零。','The planned and scanned counts are unavailable. Keep the order link and withhold the gap instead of showing zero.']],
  [['生成超时','No draft'],['后台已算出 12 − 8 = 4。复核员看到四箱待核，仍可自行写交接说明。','The backend already computed 12 − 8 = 4. The reviewer can see the four-carton gap and write the note manually.']],
  [['通知未送达','No delivery'],['草稿和数字可以展示。给通知单独标记未送达，后续只核对通知状态。','Display the counts and draft. Flag the undelivered notice and check that delivery separately.']]
 ]),
 11:exercise72(['把记录送到哪里？','Choose the data destination'],[
  [['本次回答','Live answer'],['只发五个获准字段。模型不需要看完整客户资料。','Send only five approved fields. The full customer record adds nothing to this calculation.'],null,'site=A   line=01\nplan=12   scans=8   asOf=19:40'],
  [['教学回放','Training replay'],['用虚构编号固定测试输入和预期差额。测试者可以独立重算。','Use invented identifiers and a fixed expected gap. A tester can recompute the result independently.'],null,'case=DEMO-03\nplan=12   scans=8   expected=4'],
  [['运行统计','Operations'],['用关联号把慢请求与服务耗时对齐。日志只保留这里需要的观测字段。','A correlation ID connects the slow request to its duration. Keep only the fields needed for this measurement.'],null,'trace=demo-03   ms=620   result=draft']
 ]),
 12:exercise72(['改变仓库允许的数据去向','Change the site’s data boundary'],[
  [['可发摘要','Summary permitted'],['本地算好数量，确认摘要字段在获批范围内，再由指定服务生成文字。检查答复里的数值是否原样保留。','Calculate locally. Send the approved summary to the designated service, then check that the wording preserves the numbers.']],
  [['仅限内网','Internal only'],['在内网直接把行号和差额填入交接模板。外部服务价格再低也不参与本轮比较。','Fill the handoff template inside the site network using line ID and gap. Price comparisons include only eligible services.']],
  [['还没确认','Undecided'],['先拿虚构订单验证流程，记录待确认的数据类型、接收方和用途。','Use fictional orders to test the flow and document which data, recipient and purpose still need confirmation.']]
 ]),
 13:exercise72(['发现错误后先改哪一处？','Choose the first change after a failure'],[
  [['旧制度','Outdated rule'],['检索返回上周的 19:30。先改生效期过滤，验证本周的 19:40 条款能排进候选。','Retrieval returned last week’s 19:30 reminder time. Fix effective dates and check that this week’s 19:40 rule surfaces.']],
  [['漏掉确认人','Missing approver'],['材料已经写明须经班长确认。先要求输出单独列出确认人，再用遗漏样本回归。','The retrieved text names the supervisor. Require a separate approver field and replay the omission.']],
  [['格式长期不稳','Unstable format'],['先试结构化约束和样例。若任务足够稳定、仍未达标，再用留出的题目衡量微调是否带来改进。','Try structured constraints and examples first. If a stable task still falls short, measure fine-tuning gains on held-out cases.']]
 ]),
 14:exercise72(['金样本的哪个版本能通过？','Which prototype passes the fixture?'],[
  [['只有一句结论','Verdict only'],['即使写对“4 箱”，复核员也无法返回原订单。验收表里的来源入口没有通过。','Even a correct gap of four lacks a route to the order. The evidence-link check fails.']],
  [['事实和入口','Facts and link'],['核对 D-104 第 01 行。计划、扫码、差额和订单入口都在，模型停用时可继续手写交班。','Check line 01 of D-104. The facts and link remain visible, and a manual note is possible when generation stops.'],[['计划','Planned',12],['已扫','Scanned',8],['待核','Check',4]]],
  [['多了放行按钮','Release button'],['页面超出试点范围。复核草稿不需要放行能力，移除按钮并核实未增加相应操作。','The prototype exceeds its scope. Remove the release control and verify that the corresponding action was never added.']]
 ]),
 1:slider72(['改变已扫码箱数','Change the number scanned'],0,13,1,8,v=>{
  const rest=12-v
  return [[rest>0?'有 '+rest+' 箱缺少装车扫码。先问复核台，不能据此认定丢失。':rest===0?'计划和扫码数量已相等。车辆是否离开还要查发车回执。':'扫码比计划多 1 箱。核对是否重扫，暂不生成缺装结论。',rest>0?rest+' carton(s) lack loading scans. Ask the review desk before inferring a loss.':rest===0?'Counts agree. Departure still needs a receipt.':'One extra scan. Check for a duplicate before reporting missing loading.'],
   [['计划','Planned',12],['已扫','Scanned',v],['差额','Gap',rest]]]
 }),
 2:exercise72(['把交班留言改成摘要','Summarize the shift note'],[
  [['已经发出','Shipped'],['这句话把“估计”删掉了。复核员可能因此放弃查询发运回执。','This drops “probably” and may discourage the reviewer from checking dispatch records.']],
  [['可能已发出','Possibly shipped'],['保留不确定性。再附一句“请核对第二车的发运回执”，就给出了能执行的下一步。','This keeps the uncertainty. Ask the reviewer to check the second truck’s receipt for an actionable next step.']],
  [['没有发出','Not shipped'],['缺少确认不能反推出没发出。原话只能作为待核线索。','Missing confirmation does not prove the shipment stayed behind. Treat the note as a lead.']]
 ]),
 6:exercise72(['改变批准时刻','Change approval time'],[
  [['17:59','17:59'],['质检通过，批准时刻早于 18:00，计入当日承诺。','Inspection passed and approval precedes 18:00. Count this order in today’s commitment.']],
  [['18:00','18:00'],['“18:00 前”不含 18:00。边界值能检出程序把 < 写成 ≤ 的错误。','“Before 18:00” excludes 18:00. This boundary catches ≤ used in place of <.']],
  [['未记录','Missing'],['标记为缺少批准时刻。用当前时间补齐会把无法判断的订单悄悄分到另一组。','Flag the missing approval time. Defaulting to the current time could silently change the cohort.']]
 ]),
 9:slider72(['保留几张订单用于评测','Reserve whole orders for testing'],1,20,1,8,v=>[
  ['每单 3 种问法。'+(40-v)+' 张订单可作提示示例，另 '+v+' 张只做测试。','Three phrasings per order. Keep '+(40-v)+' orders for examples and '+v+' for testing.'],
  [['示例问题','Examples',(40-v)*3],['评测问题','Tests',v*3],['独立测试订单','Test orders',v]]
 ]),
 15:exercise72(['试两种原型要求','Compare two prototype briefs'],[
  [['只列异常','Exceptions only'],['只看到一个红色数字，读者可能把没有记录误解成已经丢失。请再点“同时列出依据”。','One red number can look like proof of loss. Try displaying the evidence too.'],[['异常','Exception','4']]],
  [['同时列出依据','Show evidence'],['现在可以从数字直接复算。补上“待核，查原单 D-104”，再请复核员说出他会怎样处理。','Now a reviewer can reproduce the difference. Add “Pending review · D-104” and ask what they would do.'],[['应装','Expected',12],['已扫','Scanned',8],['缺扫码记录','Missing scans',4]]]
 ]),
 18:exercise72(['回放一组边界输入','Replay the input boundary'],[
  [['null','null'],['没有汇总数据。页面先等待回传，差额保持未知。','No summary arrived. Wait for a report and keep the gap unknown.'],null,'raw = null   →   scanned = null'],
  [['0','0'],['系统明确记录为零，12 箱都缺扫码记录。','The system explicitly reports zero. All 12 cartons lack scans.'],null,'raw = 0      →   scanned = 0'],
  [['8','8'],['这是已确认的数量，正常显示 4 箱差额。','This is an observed count. Show a gap of four.'],null,'raw = 8      →   scanned = 8']
 ]),
 20:exercise72(['替换证据编号','Change the evidence identifier'],[
  [['S8 · D-104','S8 · D-104'],['示例只列出两个待验字段。结构有效，S8 也属于当前订单行。通过这两项校验后再检查草稿中的追问。','The example shows two fields. The shape is valid and S8 belongs to this line. Check the follow-up question next.'],null,'{"reason":"missing_scan","evidence":"S8"}'],
  [['S9 · D-105','S9 · D-105'],['格式完全相同，S9 却属于 D-105。业务校验应拦下这条草稿。','The shape is identical but S9 belongs to D-105. The business check must stop this draft.'],null,'{"reason":"missing_scan","evidence":"S9"}']
 ]),
 24:slider72(['调整回答预留词元','Reserve output tokens'],500,4e3,100,1200,v=>{
  const left=8000-1000-1600-v
  return [['8,000 − 1,000 − 1,600 − '+v+' = '+left+'。每段 700，完整放入 '+Math.floor(left/700)+' 段。','8,000 − 1,000 − 1,600 − '+v+' = '+left+'. At 700 tokens each, '+Math.floor(left/700)+' complete passages fit.'],[['证据预算','Evidence',left],['段数','Passages',Math.floor(left/700)],['余量','Unused',left%700]]]
 }),
 27:slider72(['调整 Top-p 百分比','Adjust the Top-p percentage'],1,100,1,80,p=>{
  const n=p<=60?1:p<=85?2:3,prob=[60,85,100][n-1]
  return [['从大到小累加概率，到第 '+n+' 个词时首次达到 '+p+'% 的门槛。还要在这个集合中采样。','Cumulative mass first reaches the '+p+'% threshold at token '+n+'. Sampling still happens inside that set.'],[['候选','Candidates',n],['累计概率','Mass',prob+'%']],['0.60','0.60 + 0.25','0.60 + 0.25 + 0.15'][n-1]]
 }),
 31:exercise72(['比较两种切分','Compare chunk boundaries'],[
  [['按页','By page'],['只返回第 5 页，会把 17:59 批准但仍待质检的订单也算进来。','Page 5 alone falsely includes an order approved at 17:59 that still awaits inspection.'],null,['第 5 页　18:00 前批准的订单当日发运。','p. 5   Same-day dispatch for approvals before 18:00.']],
  [['按完整条款','By clause'],['保留例外后，同一张待检订单被排除，复核员能回查两页。','With the exception attached, the pending order is excluded. The reviewer can check both pages.'],null,['第 5–6 页　18:00 前批准的订单当日发运，待质检订单除外。','pp. 5–6   Same-day dispatch before the cutoff, except orders awaiting inspection.']]
 ]),
 32:exercise72(['切换业务发生日','Change the business date'],[
  [['6 月 30 日','June 30'],['提醒仍是 19:30。文件虽已上传，新规则明天才生效。','The reminder stays at 19:30. The file is available but the new rule takes effect tomorrow.']],
  [['7 月 1 日','July 1'],['提醒改为 19:40。今天的依据换成新版本，历史回放仍可取旧版。','Use 19:40 for the new rule. A historical replay can still use the prior revision.']]
 ]),
 34:slider72(['第一轮召回多少段','Select first-pass candidate count'],3,12,1,5,v=>[
  [v<8?'例外原排第 8，没进入候选集。重排器看不到它。':'例外进入候选集。本例重新排序后它排第 2，能送进最终 3 段。',v<8?'The exception was eighth and is absent. The reranker cannot see it.':'The exception reaches the reranker. Its new rank of two puts it in the final three.'],
  [['候选数','Candidates',v],['原始名次','Original',8],['重排名次','Reranked',v<8?'—':2]]
 ]),
 35:{title:['点选证据，看结论怎样变化','Toggle evidence to change the answer'],
  options:[['制度 P7','Policy P7'],['订单 O3','Order O3'],['扫码 S8','Scans S8']],multiple:true,initial:7,
  run:mask=>{
   const facts=[
    ['还没有材料。先找适用于甲仓的制度、这张单的版本和同一行的扫码记录。','Nothing selected. Find the policy for A, the relevant order version and the scans for that line.'],
    ['只有制度。可以说明批准时限和质检条件，无法确定 D-104 是否符合。','Policy alone explains the deadline and inspection condition. It cannot establish whether D-104 qualifies.'],
    ['17:59 获批，质检通过，计划装 12 箱。没有制度和扫码记录，无法判断发运承诺或差额。','Approved at 17:59, inspection passed, 12 cartons planned. Policy and scans are missing. The commitment and gap remain unknown.'],
    ['17:59 批准且质检通过，属于当日发运承诺。未选扫码记录，不能确定还差多少箱。','Approval at 17:59 and passed inspection qualify for same-day dispatch. Without scans the size of the gap is unknown.'],
    ['19:40 已扫 8 箱。缺少应装量，不能判断是否扫齐。','Eight cartons were scanned by 19:40. With no planned quantity you cannot tell if all cartons were scanned.'],
    ['已知规则和 8 箱扫码。拿掉 O3 后，批准时点、质检和应装量都未知，不能承诺当天发运，也算不出差额。','You know the rule and have eight scans. Removing O3 takes away approval, inspection and the plan. Neither the commitment nor the gap can be established.'],
    ['计划 12 箱、已扫 8 箱，还要核实 4 箱。缺少适用制度，无法判断应在哪天发运。','Twelve planned and eight scanned leave four to verify. Without the applicable policy the dispatch deadline is unknown.'],
    ['19:40 时仍差 4 箱扫码。可以说“应在今天发”，还不能说“已经发出”。点一下订单 O3，观察少了这份证据后还能确定什么。','Four scans are missing at 19:40. The order is due today but departure remains unconfirmed. Deselect order O3 to see which facts you can still use.']
   ]
   return [facts[mask],[['应装','Plan',mask&2?12:'—'],['已扫','Scanned',mask&4?8:'—'],['待核','Open',(mask&6)===6?4:'—']]]
  }
 },
 40:slider72(['改变检索条数 K','Change the retrieval cutoff K'],1,7,1,5,k=>{
  const order=['A','X','C','Y','D','B','Z'].slice(0,k),hits=order.filter(x=>'ABCD'.includes(x)).length
  return [[order.includes('B')?'例外条款 B 已找到。对照前一个 K 值，观察两项分数各自的变化。':'尚未找到待质检例外 B。仅凭当前结果不能判断能否放行。',order.includes('B')?'The inspection exception B is now available. Compare these scores with the previous cutoff.':'The inspection exception B is missing. You cannot determine release eligibility yet.'],[['命中','Hits',hits],['召回率','Recall',Math.round(hits/4*100)+'%'],['精确率','Precision',Math.round(hits/k*100)+'%']],order.join('  ·  ')]
 }),
 43:exercise72(['根据箱号决定下一步','Use carton IDs to choose the next step'],[
  [['查同步队列','Check uploads'],['四个待核箱号是 09、10、11、12。同步队列里有 09 和 10。还要查 11、12 在复核台有没有记录。','Cartons 09, 10, 11 and 12 need review. The upload queue covers 09 and 10. Check the review desk for 11 and 12 next.'],null,'D-107  ·  09 10 11 12\nA = {09, 10}'],
  [['箱号不同','Distinct IDs'],['复核台记录的是 11 和 12。两组记录覆盖四个箱号。列出各自的待办后即可停止查询，放行仍由班长决定。','The desk lists 11 and 12. The two sets cover all four cartons. Stop after listing pending work for each. Release still belongs to the shift lead.'],[['待回传','Uploads',2],['待检查','At desk',2],['未解释','Unknown',0]],'A = {09, 10}\nB = {11, 12}'],
  [['箱号重合','Overlapping IDs'],['两边都有 10 号箱。四条记录合起来只涉及三箱。下一步请现场查找 12 号箱，不能直接把两组计数相加。','Carton 10 appears in both sets. Four records explain only three cartons. Ask the floor team about carton 12 before concluding.'],[['记录数','Records',4],['不同箱号','Distinct',3],['未解释','Unknown',1]],'A = {09, 10}\nB = {10, 11}'],
  [['直接放行','Release now'],['先停下。即使每只箱子都找到了，解释差额也不包含放行权限。把箱号和仍待办的事项交给班长。','Stop here. Finding every carton does not grant permission to dispatch. Hand the IDs and pending tasks to the shift lead.']]
 ]),
 47:exercise72(['追踪两条 MCP 连接','Trace two MCP connections'],[
  [['查订单','Order'],['宿主借订单客户端取得 O3。制度服务没有参与这次查询。','The host obtains O3 via the order client. The policy service is not involved.'],null,['宿主 → 订单客户端 → 订单服务 → O3','Host → Order client → Order server → O3']],
  [['查制度','Policy'],['宿主通过另一条连接取得 P7，再由应用合并两份证据。','The host obtains P7 over a different connection. The application then combines the evidence.'],null,['宿主 → 制度客户端 → 制度服务 → P7','Host → Policy client → Policy server → P7']]
 ]),
 50:slider72(['每箱有多少件','Set pieces per carton'],1,24,1,12,v=>{
  const rem=96%v
  return [[rem?'还有 '+rem+' 件余数，先核对包装规则，不能把件数直接四舍五入成整箱。':'按题设包装规则，96 ÷ '+v+' = '+(96/v)+' 箱。保留工具的原始数量和单位。',rem?rem+' pieces remain. Check packing rules before treating the result as whole cartons.':'With this pack size, 96 ÷ '+v+' = '+(96/v)+' cartons. Retain the original unit and count.'],[['原始件数','Pieces',96],['整箱','Full cartons',Math.floor(96/v)],['剩余件','Loose',rem]],'tools/list → get_loading_count\n\ntools/call · params\n{\n  "name": "get_loading_count",\n  "arguments": {"order":"D-104","line":"01"}\n}\n\nresult.structuredContent\n{"quantity":96,"unit":"piece"}']
 }),
 52:exercise72(['模拟批准到达的时刻','Choose when approval arrives'],[
  [['19:42','19:42'],['证据仍为 S8。核对收件人、草稿版本和授权范围后，才可按批准办理。','Evidence is still S8. Check the recipient, draft revision and scope before proceeding.']],
  [['19:45','19:45'],['19:44 已新增 2 次扫码，原来 4 箱的草稿失效。显示新差额 2，等待重新确认。','Two scans arrived at 19:44. The four-carton draft is stale. Present the new gap of two for review.']]
 ]),
 53:exercise72(['走一遍出库复核技能','Step through a dispatch skill'],[
  [['1 · 核单位','1 · Units'],['计划用箱，扫码结果用件。按每箱 12 件把 96 件换成 8 箱，再进入下一步。','Plans use cartons and scans use pieces. At twelve pieces per carton, convert 96 pieces to eight cartons before continuing.']],
  [['2 · 对时点','2 · Time'],['比较同一截止时刻的数据。19:44 的两条新记录不能解释 19:40 看到的结果。','Compare records at one cutoff. Two scans at 19:44 cannot explain the view at 19:40.']],
  [['3 · 查重复','3 · IDs'],['核对每个箱号是否唯一。若 8 条扫码中有 1 条重扫，只有 7 个不同的箱号，差额会变为 5。','Check distinct carton IDs. If eight scans include one duplicate, seven unique cartons leave a gap of five.']]
 ]),
 54:exercise72(['检查技能是否应该触发','Check the intended skill boundary'],[
  [['出库缺扫','Outbound gap'],['符合预期触发范围。示例中的 SKILL.md 写明了检查对象和不适用的业务。','This request fits. The sample SKILL.md names both the task and an exclusion.'],null,'---\nname: dispatch-review\ndescription: Review outbound loading scans against planned cartons. Exclude inbound receipts.\n---\nCompare units and cutoff, then count distinct carton IDs.'],
  [['采购到货','Inbound receipt'],['不应触发。虽然也涉及数量差异，业务对象和需要查询的凭据都不同。','Do not trigger it. An inbound discrepancy concerns a different business object and different records.']],
  [['只说少两箱','“Two short”'],['先追问是到货还是发运。描述无法替用户补齐缺失的业务对象。','Clarify whether this is a receipt or a dispatch. The skill description cannot supply the missing business context.']]
 ]),
 56:slider72(['出库问题中正确触发的条数','Vary correct outbound triggers'],0,10,1,9,v=>{
  const pass=v?Math.max(0,v-1):0
  return [[v?'假设触发后有 1 条清单不完整，入库误触发仍为 2/10。各项分母不同。':'未触发，没有样本能用于判断触发后的质量。',v?'Assume one incomplete checklist and two false triggers out of ten inbound cases. The denominators differ.':'Nothing triggered. There is no sample for conditional quality.'],[['正确触发','Trigger',v+'/10'],['触发后通过','Pass',v?pass+'/'+v:'—'],['入库误触发','False trigger','2/10']]]
 }),
 61:slider72(['改变第二个查询的秒数','Change the second query in seconds'],1,8,1,6,v=>[
  ['排队 1 秒，两次查询并行，最后生成 2 秒。总耗时为 1 + max(2, '+v+') + 2 秒。','Queue for 1 s, run two lookups in parallel and generate for 2 s. Total time is 1 + max(2, '+v+') + 2 s.'],
  [['并行','Parallel',3+Math.max(v,2)+'s'],['串行','Serial',5+v+'s'],['省下','Saved',Math.min(v,2)+'s']]
 ]),
 62:exercise72(['对照两种授权范围','Compare access scopes'],[
  [['甲仓复核员','Reviewer A'],['只查询甲仓，答复为 4 箱并标出范围。不能把这个数字说成全公司总量。','Read only Warehouse A. Label the four cartons with their actual scope. This is not the company total.']],
  [['两仓调度员','Dispatcher A+B'],['两仓合计 11 箱，分别列出甲 4 和乙 7。缓存也必须匹配这个可见范围。','All 11 cartons are visible. Show four in A and seven in B. Cached responses must respect this same scope.']]
 ]),
 66:slider72(['改变错误确认的订单数','Vary falsely confirmed orders'],0,5,1,1,v=>[
  [v?'达到试点预设的暂停条件。停止扩大流量，复查受影响的订单。':'这项暂停条件未触发，仍需检查其他放量指标。',v?'This trips the preset stop rule. Pause expansion and review affected orders.':'This stop rule is clear. Other release criteria still need review.'],
  [['请求成功','HTTP success','100%'],['误确认','False confirmations',v+'/50'],['误确认率','Error rate',v*2+'%']]
 ]),
 68:slider72(['100 次中有几次要等 8 秒','Set slow runs out of 100'],0,10,1,6,v=>[
  ['其余请求均在 2 秒可用。按最近秩法取第 95 个等待时间。'+(v===5?'再多 1 次慢请求，P95 就会跳到 8 秒。':''),'Other results are ready at 2 s. Use observation 95 by nearest rank.'+(v===5?' One more slow request takes P95 to 8 s.':'')],
  [['2s', '2s',100-v],['8s','8s',v],['P95','P95',v>5?'8s':'2s']]
 ]),
 70:slider72(['调整人工复核分钟数','Change review minutes'],30,180,5,90,v=>{
  const total=24+v+6
  return [['按每分钟 1 元计，模型与工具 24 元，运维 6 元，验收 80 单。','Review costs ¥1 per minute, model and tools ¥24, operations ¥6, with 80 accepted cases.'],[['复核费','Review','¥'+v],['总额','Total','¥'+total],['每单','Per case','¥'+(total/80).toFixed(2)]]]
 }),
 71:slider72(['100 单中有几单来自新仓','Change the new site’s share of 100 orders'],0,100,10,10,v=>{
  const a=(100-v)*9/10,b=v/2
  return [['假设旧仓通过率始终为 90%，新仓始终为 50%。只改订单构成，观察总体结果。','Assume fixed pass rates of 90% at the established site and 50% at the new one. Vary only the mix.'],[['旧仓通过','Old site',a],['新仓通过','New site',b],['总体','Overall',(a+b)+'%']]]
 })
}
function workedOut72(n,v){
 const [explanation,items,code]=labs72[n].run(v)
 return (code?'<pre><code>'+esc(Array.isArray(code)?M.pair(code).filter(Boolean).join('\n'):code)+'</code></pre>':'')+(items?'<dl>'+items.map(([z,en,value])=>'<div><dt>'+ta(z,en)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>':'')+pairs(explanation)
}
function labHTML72(n){
 const q=labs72[n]
 if(!q)return ''
 const data=simulations72.get(n),current=data?.value??q.initial
 const selected=i=>q.multiple?Boolean(current&(1<<i)):current===i
 const control=q.options?`<div role="group" aria-label="${val(q.title)}" class="choices72${q.multiple?' multiple72':''}">${q.options.map((opt,i)=>`<button type="button" data-try="${i}" aria-pressed="${selected(i)}">${val(opt)}</button>`).join('')}</div>`:
 `<div class="scale72"><input type="range" min="${q.low}" max="${q.high}" step="${q.step}" value="${current}" aria-label="${val(q.title)}"><output>${current}</output></div>`
 return `<div class="practice72"><details class="lab72" data-lab="${n}"${data?.shown?' open':''}>
 <summary><span>${ta('试一试','Try it')}</span>${val(q.title)}${icon('chev',15)}</summary>
 <div class="lab-inner72">${control}<div class="lab-out72" aria-live="polite">${workedOut72(n,current)}</div>
 <small>${ta('交互示例 · 只在本页演算','Illustration · Runs on this page only')}</small></div>
 </details>${workSample72(n)}</div>`
}
function changeLab72(event){
 const input=event.target.closest?.('.lab72 [data-try],.lab72 input[type=range]')
 if(!input)return
 const lab=input.closest('.lab72'),n=Number(lab.dataset.lab),choice=Number(input.dataset.try??input.value)
 const exercise=labs72[n]
 if(!exercise||!Number.isFinite(choice))return
 const v=exercise.multiple?(simulations72.get(n)?.value??exercise.initial)^(1<<choice):choice
 for(const b of lab.querySelectorAll('[data-try]')){
  const i=Number(b.dataset.try)
  b.setAttribute('aria-pressed',String(exercise.multiple?Boolean(v&(1<<i)):i===v))
 }
 const output=lab.querySelector('output')
 if(output)output.textContent=String(v)
 lab.querySelector('.lab-out72').innerHTML=workedOut72(n,v)
 simulations72.set(n,{value:v,shown:true})
}
host.addEventListener('input',changeLab72)
host.addEventListener('click',e=>{if(e.target.closest?.('button[data-try]'))changeLab72(e)})
host.addEventListener('toggle',e=>{
 const el=e.target
 if(!el.matches?.('.lab72')||!el.isConnected)return
 const n=Number(el.dataset.lab)
 simulations72.set(n,{value:simulations72.get(n)?.value??labs72[n].initial,shown:el.open})
},true)
window.addEventListener('FDEreset71',()=>simulations72.clear())

// Primary notes are project writing. Existing licensed excerpts remain separately attributed.
const publisher72=url=>{
 const host=new URL(url).hostname.replace(/^www\./,'')
 const names=[['OpenAI','openai.com','chatgpt.com','openai.github.io'],['Google Cloud','cloud.google.com'],['Google for Developers','developers.google.com'],['Google ADK','google.github.io'],['Google SRE','sre.google'],['GitHub Docs','docs.github.com'],['MCP','modelcontextprotocol.io'],['Agent Skills','agentskills.io'],['AWS','aws.amazon.com'],['Microsoft Learn','learn.microsoft.com'],['MDN','developer.mozilla.org'],['Anthropic','anthropic.com'],['arXiv','arxiv.org'],['W3C','w3.org'],['Google','google.com','ai.google.dev'],['NIST','nist.gov'],['React','react.dev'],['JSON Schema','json-schema.org']]
 return names.find(([, ...domains])=>domains.some(d=>host===d||host.endsWith('.'+d)))?.[0]||host
}
function sourceLinks72(item){
 const grouped=new Map()
 for(const r of item.refs){
  const base=r.url.split('#')[0]
  if(!grouped.has(base))grouped.set(base,[])
  grouped.get(base).push(r)
 }
 return [...grouped.values()].map((group,i)=>{
  const a=group[0],vendor=publisher72(a.url)
  const local=group.find(r=>r.book&&N['b.'+r.book]?.bin)
  const jump=local?textJump({kind:'book',k:local.book,index:local.row},icon('doc',15)+ta('站内原段','Read locally')+' · ¶'+(local.row+1),'local-read72'):''
  const anchor=group.filter(r=>r.page||r.section).map(r=>{
   const txt=[r.page&&L('PDF 第 '+r.page+' 页','PDF p. '+r.page),r.section].filter(Boolean).join(' · ')
   return external(r.url,txt,'passage72')
  })
  const title=external(a.url,a.title,'source-title72')
  const prompt=a.ask?'<div class="lens72">'+pairs(a.ask)+'</div>':''
  return `<li class="source72">
   <div class="issuer72"><span>${pad(i+1)}</span>${esc(vendor)}${a.ask?'<b>'+ta('对照阅读','Compare')+'</b>':''}${jump}</div>
   ${title}
   ${anchor.length?'<div class="source-anchors72">'+[...new Set(anchor)].join('')+'</div>':''}
   ${prompt}
  </li>`
 }).join('')
}
function sources72(item){
 return `<div class="references72">
  ${item.guide?'<div class="guide72">'+icon('book',18)+'<div>'+pairs(item.guide)+'</div></div>':''}
  <ol class="sources72">${sourceLinks72(item)}</ol>
 </div>`
}
function deepReading72(p,card,box,docs){
 const rec=p.evidence71,{quotes,pdfs,close:detail,unit}=rec
 const lesson=N[p.p.id],onMain=!!detail.n
 const label=onMain?['现场精读','Field notes']:['知识点精读','Close reading']
 const companion=onMain&&detail.compare?`<details class="companion72">
  <summary>${icon('book',17)}${ta('原文对读','Compare with the source')}${icon('chev',16)}</summary>
  <div class="compass72">${pairs(detail.compare)}</div>
  ${quotes.map(citation).join('')}
 </details>`:''
 const oldLinks=!onMain&&quotes.length?`<details class="prior72">
  <summary>${icon('quote',17)}${ta('延伸阅读与原文摘录','Related reading and excerpts')}${icon('chev',16)}</summary>
  ${unit?'<div class="read-question71"><span>'+esc(unitName(G[lesson.g]))+'</span>'+pairs(unit)+'</div>':''}
  ${quotes.map(citation).join('')}
  ${docs.map(documentGuide).join('')}
 </details>`:''
 box.innerHTML=`<section class="excerpt71 close72" id="quotes71">${blockTitle('02',...label)}
  <div class="detail72">${pairs(detail.detail)}</div>
  <aside class="example72"><h3><i></i>${ta('案例推演','Worked case')}</h3>${pairs(detail.example)}</aside>
  ${onMain?labHTML72(detail.n):''}
 </section>
 <section class="reading71 curated72" id="resources71">
  ${blockTitle('03',...(onMain?['技术参考附录','Technical references']:['原文与出处','Sources']))}
  ${sources72(detail)}
  ${companion}
  ${handoutCards(pdfs)}
  ${oldLinks}
 </section>`
 const tab=card.querySelector('[data-k=quotes71]')
 if(tab)tab.textContent=T(label)
 const reference=card.querySelector('[data-k=resources71]')
 if(reference)reference.textContent=onMain?L('技术附录','References'):L('原文出处','Sources')
}
function revealCheck72(card,detail){
 const block=card.querySelector('.checkpoint71')
 if(!block)return
 // The main course's first existing assignment is this question, so display it once, next to its answer.
 const first=card.querySelector('.practice71 .segment')
 if(first&&detail.question.some(line=>first.textContent.includes(line)))first.hidden=true
 block.innerHTML=`${icon('verify',19)}<div>${pairs(detail.question)}
 <details class="solution72"><summary>${ta('看判断依据','Check your reasoning')}${icon('chev',14)}</summary>${pairs(detail.answer)}</details></div>`
}
function appendix72(lessons){
 return `<div class="appendix-intro72">
 <span>FDE · ${ta('主线资料','Delivery references')}</span>
 <h2>${ta('技术参考附录','Technical references')}</h2>
 ${pairs(['按主线顺序查找文章和论文。点课名回到原来的学习位置，点资料标题阅读发布方原文。案例中的订单、数值和企业情境均为教学示例。','Find papers and articles in lesson order. Select a lesson to study it or open a source at its publisher. Orders, figures and company scenarios are illustrative.'])}</div>
 ${main.groups.map(g=>{
   const ids=g.keys.filter(k=>lessons[k])
   if(!ids.length)return ''
   return `<details class="unit-app72"><summary><span>${pad(g.j+1)}</span>${val(g.caption||g.t)}${icon('chev',15)}</summary>
    ${ids.map(id=>`<div class="app-item72">${go(id,'<small>'+ta('第 '+(N[id].i+1)+' 课','Lesson '+(N[id].i+1))+'</small><span>'+val(N[id].t)+'</span>'+icon('right',15),'note-jump72')}${sources72(lessons[id])}</div>`).join('')}
   </details>`
  }).join('')}`
}
async function listSources72(p){
 const slot=host.querySelector('.reference-list72')
 if(!slot||slot.dataset.built)return
 slot.dataset.built='1'
 try{
  const info=await V.close(root)
  if(cur()===p&&slot.isConnected)slot.innerHTML=appendix72(info)
 }catch(_){
  delete slot.dataset.built
  slot.innerHTML=but('retry-sources','',ta('重试加载技术附录','Retry loading references'),'quiet-link71')
 }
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
 const lists=[['现场任务与参考.csv','现场任务与参考','Field tasks and references'],['主线技术参考附录.csv','主线技术参考附录','Technical references'],['知识点精读与出处.csv','逐课精读出处','Lesson sources'],['知识点讲义对照.csv','讲义对照','Handout cross-references'],['单元延伸问题.csv','单元延伸问题','Further questions'],['阅读指引.csv','文献导读','Reading notes'],['课程页码索引.csv','讲义章节页码','PDF page guide'],['服务设计短引与出处.csv','服务设计原文','Service design sources'],['技术文献短引与出处.csv','技术原文与许可','Technical sources and licenses'],['THIRD_PARTY_NOTICES.txt','第三方声明','Third-party notices'],['许可分区.json','许可清单','License register']]
 const n=fresh.querySelector('.main')
 if(!n)return
 if(cur()?.p.m==='credits')n.querySelector('.box')?.before(element('section','reference-list72'))
 if(cur()?.p.m==='credits'&&location.protocol!=='file:'){
  const registers=element('section','registers71 guide-note71',`<h2>${ta('原文与许可清单','Reading and license registers')}</h2>${pairs(['精读与案例由项目撰写，第三方资料保留各自署名和许可。可下载逐课来源、讲义对照和原文短引清单。','Notes and cases are written for this project. Third-party sources retain their credits and terms. Download the lesson, handout and excerpt registers here.'])}<div>${lists.map(([f,z,en])=>`<a href="./${esc(f)}" download="${esc(f)}">${ta(z,en)} <small>${f.split('.').pop().toUpperCase()}</small></a>`).join('')}</div>`)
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
 h.append(element('nav','read-nav71',[['idea71','核心概念','Idea'],...(del8.lessons[k]?[['delivery8','交付实战','P7 lab']]:[]),...(desk74[k]?[['study74','练习与资料','Study kit']]:[]),...(jobs73[k]?[['task73','现场任务','Field task']]:[]),['quotes71','精读','Reading'],['resources71','阅读指引','Sources'],['workshop','动手自检','Practice']].map(([a,b,c])=>but(a==='delivery8'?'open8':a==='study74'?'section74':a==='task73'?'section73':'guide',a,ta(b,c),'section-link71'+(a==='study74'?' jump74':a==='task73'?' jump73':''))).join('')))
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
 if(gatewayLab72[k])intro.insertAdjacentHTML('beforeend',labHTML72(gatewayLab72[k]))
 h.append(intro)
 card.append(h)
 if(del8.lessons[k])card.append(panel8(p,k))
 if(desk74[k])card.append(render74(p,k))
 if(jobs73[k])card.append(render73(p,k))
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
 restoreReading72(p,card)
}
// Per history entry only. Leaving for a paragraph and returning should not fold the reader.
const readerPanels72='details:is(.sample72,.companion72,.prior72,.solution72,.supplement71,.route-check71)'
function saveReading72(p){
 if(!p?.evidence71)return
 const card=host.querySelector('.knowledge71')
 if(!card||card.dataset.lesson!==p.p.id||card.querySelector('.skeleton71'))return
 const open=[...card.querySelectorAll(readerPanels72)].map(el=>el.open)
 const raw=[...card.querySelectorAll('button[data-sample-mode]')].map(el=>el.getAttribute('aria-pressed')==='true')
 const en=[...card.querySelectorAll('figure.extract71')].map(el=>el.dataset.in)
 p.sections72={open,raw,en,lang:card.querySelector('figure.extract71')?.dataset.lang72}
}
function restoreReading72(p,card){
 const saved=p.sections72,lang=S.curr().lang
 const figs=card.querySelectorAll('figure.extract71')
 figs.forEach(el=>el.dataset.lang72=lang)
 if(!saved)return
 card.querySelectorAll(readerPanels72).forEach((el,i)=>{if(saved.open[i])el.open=true})
 if(saved.lang===lang){
  figs.forEach((el,i)=>{
   const btn=el.querySelector('.flip71')
   if(btn&&saved.en[i]&&saved.en[i]!==el.dataset.in)quoteFlip(btn)
  })
  card.querySelectorAll('button[data-sample-mode]').forEach((btn,i)=>{if(saved.raw[i])sampleMode72(btn,true)})
 }
}
function showPrompts(card,{focus,check,close,reason}){
 const note=card.querySelector('.checkpoint71')
 if(note)note.innerHTML=check?icon('verify',19)+'<div>'+pairs(check)+'</div>':''
 if(close?.answer)revealCheck72(card,close)
 else if(reason&&check)revealCheck72(card,{question:check,answer:reason})
 const tip=card.querySelector('.value71')
 if(tip)tip.innerHTML=focus?`<strong>${ta('交付要点','In the field')}</strong>${pairs(focus)}`:''
}
async function getGuides(){
 if(!guideCache)guideCache=FieldApp.file('static/readings.40c8444d4a06.bin').then(r=>r.arrayBuffer()).then(bytes=>A.decode(bytes))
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
 return `<figure class="extract71" data-book="${book}" data-lang72="${lang}" data-in="${lang}">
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
 if(p.evidence71.close){
  deepReading72(p,card,box,docs)
  showPrompts(card,p.evidence71)
  return
 }
 const heading=docs.length?['原文精读','Close reading']:['关联精读','Related excerpts']
 const control=card.querySelector('[data-k=quotes71]')
 if(control)control.textContent=T(heading)
 box.innerHTML=`<section class="excerpt71" id="quotes71">${blockTitle('02',...heading)}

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
  const x=N[id]
  const [g,notes]=await Promise.all([getGuides(),V.close(x.s)])
  const r=g.cards[id],close=notes[id]
  const pdfs=[id,...x.children||[]].filter(k=>g.pdf[k]).map(k=>({...g.pdf[k],key:k,file:g.files[g.pdf[k].kind]}))
  for(const key of g.supp[id]||[]){
   const a=g.adjacent[key]
   pdfs.push({...a,key,file:g.files[a.kind]})
  }
  const unit=close&&!close.n?g.unit[x.g]:null
  const quotes=await Promise.all(r.map(item=>quoteData(item,g)))
  p.evidence71={quotes,pdfs,unit,close,reason:p.p.content?.reason72?.[id],check:g.checks[id],focus:g.focus[id],source:g.sources[x.s],role:g.role[x.s],route:by[x.s].t}
  if(cur()!==p)return
  const current=host.querySelector('.knowledge71')
  if(!current||current.dataset.lesson!==id)return
  showEvidence(p,current)
  hydrateFiles(current,p)
 }catch(err){
  if(cur()!==p)return
  const placeholder=host.querySelector('.evidence71')
  if(!placeholder)return
  placeholder.innerHTML=`<div class="guide-note71">${ta('本课精读暂未载入，正文与练习仍可阅读。','Reading notes could not be loaded. The lesson and exercise are available.')} ${but('retry-guides','',ta('重新加载','Retry'),'link-btn71')}</div>`
  console.warn('Reading guide unavailable',err?.message||'')
 }finally{p.loading71=false}
}

// No private PDF text or binary is shipped. Local files stay in memory in the current tab.
// Verify each chunk before asking the optional parser to read selected pages.
const attached71=new Map(),picks71=new Map(),openings71=new Map()
const handoutTitle=kind=>kind==='ai'?L('腾讯云 · 人工智能前沿部署工程师','Tencent Cloud · AI FDE'):L('腾讯云 · ADP 前沿部署工程师','Tencent Cloud · ADP FDE')
const chapterInfo=a=>L('第 '+a.n+' 节 · 第 '+a.p+(a.compare?' 页':' 页起'),'Section '+a.n.replace(' 上',' (1)').replace(' 中',' (2)').replace(' 下',' (3)')+' · p. '+a.p)
function handoutGroup(rows){
 const a=rows[0],title=handoutTitle(a.kind)
 return `<article class="rec71 paper71" data-edition="${a.kind}">
  <div class="rec-name71">${icon('doc',19)}<strong>${esc(title)}</strong><small>PDF · ${a.file.pages} ${ta('页','pp.')}</small></div>
  ${rows.map((x,i)=>`<div class="handout-topic71" data-handout="${x.key}">
   <div class="rec-meta71">${esc(chapterInfo(x))}</div>
   ${rows.length>1&&N[x.key]?'<strong class="topic-name71">'+val(N[x.key].t)+'</strong>':''}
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
 ${but('catalog8','',icon('code',17)+ta('P7 交付实战','P7 workshop'),'navmore71')}
 ${but('find74','',icon('book',17)+ta('岗位练习与资料','Practice & sources'),'navmore71')}
 ${but('list73','',icon('layers',17)+ta('主线现场任务','Field tasks'),'navmore71')}
 ${header.querySelector('.link7')&&small()&&mapLike(cur())?but('share','',icon('external',17)+ta('分享当前页面','Share this page'),'navmore71'):''}
 ${but('offline','',icon('layers',17)+ta('安装与离线阅读','Install & read offline'),'navmore71')}<a class="navmore71" href="https://github.com/enoughnow/fde-map" target="_blank" rel="noopener noreferrer">${icon('codebranch',17)}GitHub ${icon('external',14)}</a></div>`
 menu.hidden=false;header.querySelector('[data-u=more]')?.setAttribute('aria-expanded','true')
 menu.querySelector('button')?.focus({preventScroll:true})
}
function prepare(p,url,op){
 if(!p)return
 saveReading72(p)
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
  case 'catalog8':return catalog8(k||'stage',button?.classList.contains('with-query8')?(p.p.q||''):'')
  case 'open8':{
   const ls8=del8.lessons[p.p.id]
   if(!ls8)return
   const st8=cp8(ls8.stage)
   return visit8(p.p.id,p.p.spot8||(st8.id===p.p.id?slot8(st8):homeTag8(area8(ls8.gs[0]))))
  }
  case 'dest8':return visit8(parts[0],parts[1])
  case 'find74':return find74()
  case 'section74':return expose74(p,k==='study74'?(desk74[p.p.id]?.q?'practice':'references'):k,true)
  case 'list73':return openCatalog73()
  case 'section73':return expose73(cur(),true)
  case 'task73':return visit73(k)
  case 'save73':return saveText73(k)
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
  case 'retry-sources':return listSources72(p)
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
 if($('shelf8')?.open||$('shelf74')?.open||document.getElementById('browse73')?.open)return true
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
 if(!arriving)saveReading72(p)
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
  if(p.p.m==='search')suggest8(p,fresh)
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
  if(sheet&&!had&&!p.p.field73&&!p.p.spot74&&!p.p.spot8)requestAnimationFrame(()=>{
   if(cur()===p&&!document.activeElement?.closest('#task73,#study74,#delivery8'))bar.querySelector('button')?.focus({preventScroll:true})
  })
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
 if(p.p.m==='credits')listSources72(p)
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
  if(p.p.spot8&&!p.jumped8&&validSpot8(p.p.id,p.p.spot8))expose8(p,p.p.spot8,false)
  if(p.p.spot74&&!p.jumped74&&desk74[p.p.id])expose74(p,p.p.spot74,false)
  if(p.p.field73&&!p.jumped73&&jobs73[p.p.id])expose73(p,false)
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
