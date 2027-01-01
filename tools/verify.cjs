'use strict'
// A local, read-only integrity check for an 11.0 distribution. No account or network.
const assert=require('node:assert/strict')
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),z=require('node:zlib')
const root=path.resolve(__dirname,'..')
const get=file=>fs.readFileSync(path.join(root,file))
const read=file=>JSON.parse(get(file))
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
const v9Roster=new Map()
const meta=read('version.json'),rights=read('许可分区.json'),library=read('tools/library.json')
const papers=read('本地正文许可索引.json').readings
const files=meta.offline.sha256
let bytes=0,articles=0,blocks=0,lessons=0
assert.equal(new Set(files.map(row=>row[0])).size,meta.offline.files)
for(const [k,n,h]of files){
 const b=get(k);assert.equal(b.length,n,k)
 assert.equal(hash(b),h,k);bytes+=n
}
assert.equal(bytes,meta.offline.bytes)
assert(get('sw.js').includes(Buffer.from(meta.release)))
for(const [k,h]of Object.entries(rights.licenses))assert.equal(hash(get(k)),h,k)
for(const pack of rights.software)assert.equal(hash(get(pack.artifact)),pack.artifactSHA256,pack.name)
const groups={}
for(const [id,m] of Object.entries(library.bins)){
 const raw=get(library.arch.sig+'/'+id+'.bin')
 assert.equal(hash(raw),m[6],id)
 groups[id]=JSON.parse(z.inflateSync(raw))
}
for(const [id,info] of Object.entries(papers)){
 const record=library.books[id]
 const [header,sections]=groups[record[4]][id]
 assert.deepEqual(info,header,id)
 assert.equal(hash(Buffer.from(JSON.stringify(sections))),info.textSha,id)
 for(const policy of info.files){
  const notice=groups[library.li[policy]]['!'+policy]
  assert.equal(notice.trimEnd(),get('licenses/'+policy+'.txt').toString().trimEnd(),policy)
 }
 articles++
 blocks+=sections.length
}
assert.equal(articles,meta.counts.localReferences)
assert.equal(blocks,22402)
const js=get(files.map(r=>r[0]).find(n=>/^static\/course\..+\.js$/.test(n))).toString('utf8')
function moduleBody(id){
 const parts=js.split('"data/'+id+'":function(module,exports,require){\n')
 assert.equal(parts.length,2)
 return JSON.parse(parts[1].split('\n}')[0].trim().replace(/^module\.exports=/,'').replace(/;$/,''))
}
const decode=v=>JSON.parse(z.inflateSync(Buffer.from(v,'base64')))
const table=decode(moduleBody('index'))
const volumes=files.filter(r=>/^static\/routes-/.test(r[0])).map(([k])=>read(k))
const oldReasons=decode(moduleBody('main')).reason72
const unique=new Set(),content=new Map(),units=new Map()
for(const route of table.r){
 const vals=route.s===table.r[0].s?[moduleBody('main')]:volumes.map(v=>v[route.s]).filter(Boolean)
 assert.equal(vals.length,1,route.s)
 const data=decode(vals[0])
 for(const [id,part] of Object.entries(data.a)){
  if(content.has(id))assert.deepEqual(content.get(id),part,id+' appears twice')
  content.set(id,part)
 }
 for(const g of route.g)for(const [id] of g[3]){
  assert(Object.hasOwn(data.a,id),id)
  units.set(id,g[0]);assert(!unique.has(id),id);unique.add(id);lessons++
 }
}
assert.equal(table.rev,meta.contentRevision)
assert.equal(table.r.length,meta.counts.routes)
assert.equal(lessons,meta.counts.topics+meta.counts.checks)
assert.equal(Object.keys(table.books).length,articles+meta.counts.linksOnly)
const evidence=JSON.parse(z.inflateSync(get(files.map(r=>r[0]).find(n=>/^static\/readings\..+\.bin$/.test(n)))))
const {unit,gov,books,pdf,cards,checks,focus}=evidence
for(const [k,v]of Object.entries(evidence.stats))assert.deepEqual(meta.guide[k],v,k)
const pair=val=>Array.isArray(val)&&val.slice(0,2).length===2&&val.slice(0,2).every(s=>typeof s==='string'&&s.trim().length>0)
assert.equal(books.length,articles)
assert.equal(new Set(books.map(r=>r.k)).size,articles)
assert.equal(Object.keys(unit).length,meta.counts.units-meta.counts.stages)
assert.equal(Object.keys(pdf).length,meta.counts.embedded)
assert.equal(Object.keys(gov).length,meta.guide.serviceManual+meta.guide.technicalSources)
for(const row of books){
 assert(papers[row.k]&&pair(row.g)&&row.m.every(t=>t>=1))
}
for(const row of Object.values(gov)){
 assert(/^https:\/\//.test(row.u)&&pair(row.v)&&pair(row.t)&&pair(row.g))
 if(row.credit)assert(row.license&&/^https:\/\//.test(row.rights))
}
let spans=0,shared=0,refs=0
const usedAdjacent=new Set(),attached=Object.entries(evidence.supp)
assert.equal(attached.length,meta.guide.handoutLessons)
let totalAttached=0
for(const [id,refs] of attached){
 assert(unique.has(id)&&new Set(refs).size===refs.length,id)
 for(const k of refs){assert(evidence.adjacent[k]);usedAdjacent.add(k);totalAttached++}
}
assert.equal(totalAttached,meta.guide.additionalHandoutLinks)
assert.equal(usedAdjacent.size,Object.keys(evidence.adjacent).length)
for(const [id,v]of Object.entries({...pdf,...evidence.adjacent})){
 const src=evidence.files[v.kind]
 assert(src&&(content.has(id)||usedAdjacent.has(id))&&!unique.has(id)&&pair(v.g))
 assert(v.p>0&&v.p<=src.pages&&v.spans.length)
 for(const span of v.spans){
  const [page,start,end,signature]=span
  assert(span.length===4&&/^[0-9a-f]{16}$/.test(signature))
  assert(page>=1&&page<=src.pages&&start>=0&&end>start)
  spans++
 }
 if(!usedAdjacent.has(id))unique.add(id)
}
assert.equal(spans,meta.guide.privatePassages)
assert.equal(spans,meta.guide.localPassages+meta.guide.newHandoutPassages)
const main=table.r[0].g.flatMap(g=>g[3].map(x=>x[0]))
assert.equal(main.length,meta.guide.main)
const authored=new Map(),newMain=[],routes=new Map(table.r.map(r=>[r.s,new Set(r.g.flatMap(g=>g[3].map(row=>row[0])))]))
const identifiers=[new Set(),new Set(),new Set(),new Set()]
const sources=new Set(),comparisonPrompts=new Set()
const mainDocUrls=new Set()
let linked=0,crossChecks=0,primaryPDF=0,primaryBook=0,primaryMain=0
for(const [key] of files.filter(([k])=>/^static\/lessons-\d+\..+\.bin$/.test(k))){
 const bundle=JSON.parse(z.inflateSync(get(key)))
 for(const [s,body] of Object.entries(bundle)){
  assert(routes.has(s),s)
  for(const [id,note] of Object.entries(body)){
   assert(!authored.has(id)&&routes.get(s).has(id),id)
   authored.set(id,note)
   assert(pair(note.detail)&&pair(note.example)&&note.refs.length>0,id)
   for(const [i,t] of [...note.detail,...note.example].entries()){
    const v=t.normalize('NFKC').toLowerCase().replace(/[\p{P}\s]/gu,'')
    assert(v.length>=8&&!identifiers[i].has(v),id+' duplicated field '+i)
    identifiers[i].add(v)
   }
   if(s==='delivery'){
    newMain.push(id)
    assert(pair(note.guide)&&pair(note.answer)&&pair(note.question)&&pair(note.compare),id)
    assert.deepEqual(note.question,checks[id],id)
    primaryMain+=note.refs.length
   }else assert(!note.n&&pair(unit[units.get(id)])&&note.refs.length>=1&&note.refs.length<=2,id)
   for(const v of note.refs){
    assert(Object.keys(v).every(t=>['title','url','section','page','book','row','ask'].includes(t)),id)
    if(v.ask){
     assert(s!=='delivery'&&v===note.refs[1]&&pair(v.ask),id)
     for(const t of v.ask){
      const normalized=t.normalize('NFKC').replace(/[\p{P}\s]/gu,'').toLowerCase()
      assert(normalized.length>5&&!comparisonPrompts.has(normalized),id)
      comparisonPrompts.add(normalized)
     }
     crossChecks++
    }
    if(s!=='delivery'&&v===note.refs[1])assert(v.ask&&note.refs[0].url.split('#')[0]!==v.url.split('#')[0])
    const u=new URL(v.url)
    assert(u.protocol==='https:'&&!u.username&&!u.password&&v.title.trim(),id)
    for(const key of u.searchParams.keys())assert(!/^(utm_|_gl$|gclid$|fbclid$|srsltid$|wt\.mc_id$)/i.test(key),id)
    assert(!/(?:^|\.)(?:roadmap\.sh|localhost|local)$/i.test(u.hostname),id)
    sources.add(v.url.split('#')[0])
    if(s==='delivery')mainDocUrls.add(v.url.split('#')[0])
    if(v.page){assert(Number.isInteger(v.page)&&v.page>0,id);primaryPDF++}
    if(v.book){
     assert(papers[v.book]&&Number.isInteger(v.row)&&v.row>=0,id)
     const paragraphs=groups[library.books[v.book][4]][v.book][1]
     assert(v.row<paragraphs.length,id)
     primaryBook++
    }
    linked++
   }
  }
  routes.delete(s)
 }
}
assert(!routes.size)
assert.equal(authored.size,meta.guide.closeReadings)
assert.equal(crossChecks,meta.guide.crossChecks)
assert.equal(linked,meta.guide.referenceEntries)
assert.equal(linked,meta.guide.topicReadings+meta.guide.mainReferences+crossChecks)
assert.equal(primaryPDF,meta.guide.primaryPdfPointers)
assert.equal(primaryBook,meta.guide.primaryLibraryPointers)
assert.equal(primaryMain,meta.guide.mainReferences)
assert.equal(mainDocUrls.size,meta.guide.mainDocuments)
assert.equal(comparisonPrompts.size,crossChecks*2)
assert.equal(sources.size,meta.guide.uniqueWebSources)
assert.equal(newMain.length,meta.guide.newMain)
assert.equal(newMain.length,meta.guide.companionPassages)
assert.equal(new Set(newMain.map(k=>JSON.stringify(cards[k]))).size,newMain.length)
for(let lang=0;lang<=1;lang++)assert.equal(new Set(newMain.map(k=>authored.get(k).compare[lang])).size,newMain.length)
assert.equal(authored.size-newMain.length,meta.guide.topicReadings)
assert.deepEqual(main.filter(k=>authored.has(k)).map(k=>authored.get(k).n),Array.from({length:newMain.length},(_,i)=>i+1))
for(const id of main)assert(pair(checks[id])&&(authored.has(id)||pair(focus[id])),id)
assert.equal(Object.keys(oldReasons).length,meta.guide.originalSteps)
const keysOfAnswers=new Set()
for(const k of main){
 const values=authored.get(k)?.answer||oldReasons[k]
 assert(pair(values))
 for(const v of values){assert(!keysOfAnswers.has(v),k);keysOfAnswers.add(v)}
}
assert.equal(keysOfAnswers.size,2*meta.guide.workedAnswers)
const reader=get(files.find(([k])=>k.startsWith('static/reader.'))[0]).toString('utf8')
const gateway=reader.match(/const gatewayLab72=\{([^}]+)\}/)[1].split(',').map(s=>s.split(':'))
const labs=reader.split('const labs72={')[1].split('function workedOut72(')[0]
const demos=Array.from(labs.matchAll(/^ +(\d+):(?:exercise72\(|slider72\(|\{title:)/gm),m=>Number(m[1])).sort((a,b)=>a-b)
assert.deepEqual(demos,[...main.filter(k=>authored.has(k)).map(k=>authored.get(k).n),...gateway.map(([id,n])=>{assert(main.includes(id)&&!newMain.includes(id));return Number(n)})])
assert.equal(demos.length,meta.guide.simulations)
const samples=JSON.parse(reader.split('const examples72=')[1].split('\n')[0])
assert.deepEqual(Object.keys(samples).map(Number),demos)
assert.equal(demos.length,meta.guide.workSamples)
assert.equal(new Set(Object.values(samples).map(r=>r.f)).size,demos.length)
for(const n of demos){
 const r=samples[n]
 assert.equal(n,r.n)
 assert(pair(r.t)&&pair(r.hint)&&/^[a-z0-9_.-]+\.(json|jsonl|md|csv|txt)$/i.test(r.f))
 assert(r.body.length===1||r.body.length===2)
 for(const t of r.body){
  assert(t.trim().length>=40&&!t.includes('\ufffd'))
  if(r.f.endsWith('.json'))JSON.parse(t)
  if(r.f.endsWith('.jsonl'))t.split('\n').forEach(v=>JSON.parse(v))
  if(r.f.endsWith('.csv'))assert.equal(new Set(t.split('\n').map(v=>v.split(',').length)).size,1)
 }
}
assert.equal(new Set(demos).size,demos.length)
for(const id of Object.values(table.leads72))assert(main.includes(id),id)
console.log('Verified',authored.size,'bilingual notes and cases /',linked,'reference locations /',demos.length,'interactive lessons /',newMain.length,'new steps within',main.length,'main lessons')
assert.equal(Object.keys(cards).length,unique.size)
assert.equal(unique.size,meta.guide.cards)
const bookUses=new Set(),extraUses=new Set()
for(const key of unique){
 const card=cards[key],zh=new Set(),en=new Set()
 const fresh=newMain.includes(key)
 assert(card&&card.length===(fresh?1:2),key)
 if(fresh)assert(card[0][0]==='u'||Number.isInteger(card[0][0]),key)
 let external=false
 for(const q of card){
  const [type,id,pos,page]=q
  let quote
  if(q.at(-1)==='unit'){assert(pair(unit[units.get(key)]),key);shared++}
  if(type==='u'){
   quote=gov[id].v
   extraUses.add(id);external=true
  }else if(Number.isInteger(type)){
   const b=books[type].k,raw=groups[library.books[b][4]][b][1]
   assert.equal(raw[id][0],'p')
   assert(pos===-1||pos<id&&/^h[234]$/.test(raw[pos][0]))
   assert(!Number.isInteger(page)||(books[type].paper&&page>0))
   quote=raw[id].slice(1,3)
   bookUses.add(b);external=true
  }else{
   assert(type==='c'||type==='x')
   assert(id!==key&&(type==='c'?unique.has(id):!unique.has(id)),key+' '+id)
   quote=content.get(id)
  }
  assert(pair(quote),key)
  zh.add(quote[0].replace(/\s/g,''));en.add(quote[1].replace(/\s/g,''));refs++
 }
 assert(external&&zh.size===card.length&&en.size===card.length,key)
}
assert.equal(bookUses.size,articles)
assert.equal(extraUses.size,Object.keys(gov).length)
assert.equal(refs,meta.guide.excerpts)
assert.equal(shared,meta.guide.sharedExcerpts)
console.log('Verified',unique.size,'cards /',refs,'references /',bookUses.size,'reading sources /',extraUses.size,'excerpt sources /',spans,'PDF locators')
// Supplemental work stays inside the existing main path.
const {field73:field,guides73:guides,sim73:fixtures,pilot73:project,practiceRev}=table
assert.equal(practiceRev,meta.guide.practiceRevision)
assert(/^[0-9a-f]{16}$/.test(practiceRev))
assert.equal(Object.keys(field).length,meta.guide.fieldExercises)
assert.equal(Object.keys(field).length,90)
assert.equal(Object.keys(guides).length,meta.guide.fieldReadingLinks)
assert.equal(Object.keys(guides).length,96)
const p7=get('practice/P7.zip')
assert.equal(hash(p7),meta.guide.fieldCodeSha256)
assert(files.some(([k])=>k==='practice/P7.zip'))
assert.equal(p7.readUInt32LE(0),0x04034b50)
const toolLessons=Array.from(reader.split('const nextCode73={')[1].split('function addPracticePack73')[0].matchAll(/^ (\d+):\[/gm),m=>Number(m[1]))
assert.equal(toolLessons.length,meta.guide.fieldCodeLinks)
assert.deepEqual(toolLessons,[2,27,55,74,105,106,117,128,159,175,180,186])
assert(toolLessons.every(n=>field[main[n-1]]))
const slugs=new Set(),timelines=[],practiceRefs=new Set(),itemsSeen=new Set(),exerciseLabels=new Set()
const usedUnits=new Set(),fieldZH=new Set(),fieldEN=new Set()
for(const [id,t] of Object.entries(field)){
 assert(main[t.n-1]===id&&itemsSeen.has(t.n)===false,id)
 assert(!slugs.has(t.slug)&&/^[a-z][a-z0-9-]+$/.test(t.slug))
 assert.equal(Object.hasOwn(t,'evidence'),false)
 itemsSeen.add(t.n);slugs.add(t.slug);usedUnits.add(units.get(id))
 for(const p of ['title','guide','brief','question','artifact','todo','example']){
  const column=t[p]
  assert(pair(column)&&column.length===2&&column.every(x=>!x.includes('\ufffd')),id+' '+p)
  for(const x of column){
   const key=p+' '+x.trim().toLowerCase()
   assert(!exerciseLabels.has(key),key)
   exerciseLabels.add(key)
  }
 }
 assert(Number.isInteger(t.answer)&&t.answer>=0&&t.answer<3,id)
 assert(t.options.length===3&&t.options.every(op=>op.length===4&&pair(op)&&pair(op.slice(2))),t.slug)
 assert(new Set(t.options.map(a=>a[0])).size===3&&new Set(t.options.map(a=>a[1])).size===3)
 assert(t.refs.length>0&&t.refs.length===t.prompts.length,id)
 for(const text of t.prompts){
  assert(pair(text)&&text.length===2&&!fieldZH.has(text[0])&&!fieldEN.has(text[1]),id)
  fieldZH.add(text[0]);fieldEN.add(text[1])
 }
 for(const ref of t.refs){assert(Object.hasOwn(guides,ref),ref);practiceRefs.add(ref)}
 assert(table.aliases72[id].includes(t.title[0])&&table.aliases72[id].includes(t.title[1]))
 if(project[id]){
  const q=project[id];timelines.push(t.n)
  assert.equal(q.step,timelines.length)
  for(const p of ['title','context','goal','review'])assert(pair(q[p]),p)
  assert(q.test.length===2&&q.test.every(v=>pair(v)&&/^-?\d+$/.test(v[2])))
 }
}
assert.equal(usedUnits.size,12)
assert.equal(fieldZH.size,meta.guide.fieldPrompts)
assert.equal(fieldEN.size,123)
assert.deepEqual(timelines,[2,27,55,74,117,128,159,164,180,186])
assert.equal(timelines.length,Object.keys(project).length)
assert.equal(timelines.length,meta.guide.projectSteps)
assert.deepEqual(practiceRefs,new Set(Object.keys(guides)))
for(const r of Object.values(guides)){
 const u=new URL(r[0])
 assert(pair(r)&&r.length===2&&u.protocol==='https:'&&!u.username&&!u.password)
 assert(!/(?:^|\.)(?:zhipin\.com|roadmap\.sh|local|localhost)$/i.test(u.hostname))
}
assert.deepEqual(Object.fromEntries(Object.entries(fixtures).map(([key,rows])=>[key,rows.length])),{orders:5,events:16,units:6,qa:10,frames:4})
assert.deepEqual(fixtures.qa.map(a=>a.id),Array.from({length:10},(_,n)=>'Q'+(n+1)))
assert.equal(new Set(fixtures.orders.map(a=>[a.site,a.po,a.line].join('/'))).size,5)
const sheets=Array.from(reader.split('const exerciseMath73={')[1].split('function pct73')[0].matchAll(/^ ([a-z]+):\[/gm),m=>m[1])
const more=Array.from(reader.split('Object.assign(exerciseMath73,{')[1].split('\n})')[0].matchAll(/^ ([a-z]+):\[/gm),m=>m[1])
const simulations=Array.from(reader.split('const benches73={')[1].split('const benchNames73=')[0].matchAll(/^ ([a-z]+):\{/gm),m=>m[1])
assert.equal(new Set([...sheets,...more]).size,meta.guide.fieldWorksheets)
assert.equal(simulations.length,meta.guide.fieldReplays)
assert([...sheets,...more,...simulations].every(s=>slugs.has(s)))
const fieldList=get('现场任务与参考.csv').toString('utf8')
assert(!fieldList.includes('zhipin.com'))
assert(Object.keys(field).every(id=>fieldList.includes('#learn/'+id+'/task')))
assert(Object.values(guides).every(row=>fieldList.includes(row[0])))
console.log('Verified',slugs.size,'field tasks /',practiceRefs.size,'reading links /',fieldZH.size,'custom reading prompts /',sheets.length+more.length,'worksheets /',simulations.length,'replays /',timelines.length,'connected P7 steps')


// Verify the shipped material independently of the build-time inputs.
{
 const rows=table.desk74,info=meta.guide
 const files74=['主线原站资料与视频.csv','岗位练习与交付.csv']
 const [refs,practice]=files74.map(f=>get(f).toString('utf8'))
 assert(files74.every(f=>files.some(row=>row[0]===f)))
 assert.deepEqual(Object.keys(rows).sort(),main.slice().sort())
 assert.equal(Object.keys(rows).length,info.lessonDesks)
 assert.equal(table.deskRev,info.deskRevision)
 assert.equal(hash(Buffer.from(JSON.stringify(rows))).slice(0,16),table.deskRev)
 assert.equal(/zhipin\.com|job_detail|securityId=|geekId=/.test(JSON.stringify(rows)+refs+practice),false)
 const sets={titles:new Set(),videos:new Set(),urls:new Set(),zh:new Set(),en:new Set()}
 const org={},append=(p)=>{assert(pair(p));sets.zh.add(p[0]);sets.en.add(p[1])}
 let pdf=0
 for(const [i,k] of main.entries()){
  const x=rows[k]
  assert.equal(x.n,i+1)
  assert(x.r.length>=1&&x.r.length<=2)
  const uri='#learn/'+k+'/'
  assert(refs.includes(uri+'references')&&refs.includes(uri+'watch'))
  for(const ref of x.r){
   assert(ref.section&&ref.t&&ref.short&&ref.org&&ref.group)
   const u=new URL(ref.url)
   assert(u.protocol==='https:'&&!u.username&&!u.password)
   org[ref.group]=(org[ref.group]||0)+1
   if(u.pathname.toLowerCase().endsWith('.pdf')){pdf++;assert(/^#page=\d+$/.test(u.hash))}
   sets.urls.add(u.hostname+u.pathname.replace(/\/$/,''))
   assert(refs.includes(ref.url))
   append(ref.h)
  }
  const v=x.v
  assert(v.by&&v.t&&pair(v.label)&&/^\d{4}-\d\d-\d\d$/.test(v.d))
  assert(/^https:\/\/www\.bilibili\.com\/video\/(?:BV[a-z0-9]{10}|av\d+)\/(?:\?p=\d+)?$/i.test(v.url))
  assert(refs.includes(v.url)&&v.url.includes('/'+v.vid+'/'))
  sets.videos.add(v.vid);append(v.h)
  if(x.q){
   const q=x.q
   assert.equal(x.r.length,2)
   assert.deepEqual(Object.keys(q).sort(),['ask','key','proof','scene','title','to','worked'])
   for(const a of ['title','scene','ask','proof','worked'])assert(pair(q[a]))
   assert(Number.isFinite(q.key)&&q.to.length===2&&new Set([...q.to,k]).size===3&&q.to.every(dest=>main.includes(dest)))
   assert(practice.includes(uri+'practice')&&table.aliases72[k].includes(q.title[0]))
   sets.titles.add(q.title[0])
  }
 }
 const totals=[sets.titles.size,sets.urls.size,sets.videos.size,pdf,sets.zh.size,sets.en.size]
 assert.deepEqual(totals,[60,252,190,10,442,442])
 assert.deepEqual(totals.slice(0,4),[info.drills74,info.sourceGuides74,info.videoGuides74,info.pdfGuides74])
 assert.deepEqual(org,info.origins74)
 assert.deepEqual([org.openai,org.google,org.miit,org.microsoft],[55,63,24,28])
 console.log('Verified 190 lesson kits / 60 calculations / 252 primary links / 190 Bilibili entries / 442 bilingual guides')
}
// Check that all 7.4 knowledge is still present, including the original 10 P7 steps.
{
 const {delivery8:d,deliveryRev:rev,...base}=table
 const fp=obj=>hash(Buffer.from(JSON.stringify(obj)))
 assert.equal(fp(base),'f6c0e42577ce94eb7df0d1acdd2abddba076bb81f3c3c0fa26d37a5d35122b47')
 assert.equal(fp(decode(moduleBody('main'))),'d50b60706f598da2590a2d226119b92f9d87bfd9ea5e7bba8e4a4fc25ebc2140')
 assert.equal(fp(decode(moduleBody('sequence'))),'7e1935242f39c9cc9e4f102adfef3936f64fc1b233062f3ab8999ed65eac79e2')
 assert.equal(rev,meta.guide.deliveryRevision)
 assert.deepEqual(d.stats,meta.guide.delivery8)
 assert.deepEqual(d.stats,{stages:12,areas:30,situations:113,main:190,side:76,sideLinks:82,mainLinks:286,references:96,
   types:{'官方与标准':51,'厂商社区':1,CSDN:8,'稀土掘金':6,'B站':30}})
 const stageSet=new Set(),sceneSet=new Set(),refs8=new Set(),sides=new Set(),keys=new Set()
 const public8=['交付实验与课程.csv','岗位变题与复核.csv','交付实验资料与视频.csv'].map(n=>{
   assert(files.some(r=>r[0]===n));return get(n).toString('utf8')
 })
 const validate=(v)=>assert(pair(v)&&v.length===2&&v.every(t=>t.trim().length&&!t.includes('\ufffd')))
 for(const [j,s] of d.stages.entries()){
   assert.equal(s.n,j+1);assert.equal(main[s.lesson-1],s.id)
   assert.equal(table.r[0].g[j][0],s.group)
   assert.equal(d.lessons[s.id].stage,s.n)
   assert(s.choices[s.key]&&s.choices.length===3)
   for(const v of [s.aim,s.title,s.ask,s.why,s.handoff,...s.choices])validate(v)
   for(const n of s.labs){
    assert(!stageSet.has(n));stageSet.add(n)
    const it=d.items[n-1]
    assert.equal(it.stage,s.n);assert.equal(it.id,s.id)
    assert.equal(it.n,n);assert.equal(it.tag,'G'+String(n).padStart(2,'0'))
    for(const k of ['t','scope','idea','task','how','expect','guard','question','answer'])validate(it[k])
    validate(it.measured.interpret)
    assert(it.measured.fields.length>=3&&it.measured.fields.length<=5)
    for(const [path,datum] of it.measured.fields){
     assert(path.length&&public8[0].includes(path))
     assert(JSON.stringify(datum).length<170)
    }
    assert(it.main.includes(s.id)&&it.side.length>0&&it.cases.length)
    assert(public8[0].includes('#learn/'+s.id+'/'+it.tag.toLowerCase()))
    for(const id of [...it.main,...it.side]){
     assert(unique.has(id)&&d.lessons[id].gs.includes(n),id)
     if(!main.includes(id))sides.add(id)
    }
    for(const tag of it.cases){
     const v=d.cases[tag]
     validate(v.answer);validate(v.scene);assert(!sceneSet.has(tag));sceneSet.add(tag)
     assert.equal(v.n,n);assert.equal(v.code,tag);assert(d.items[v.also-1])
     assert(public8[1].includes('#learn/'+s.id+'/'+tag.toLowerCase()))
    }
    for(const key of it.refs){
     refs8.add(key)
     const r=d.refs[key],url=new URL(r.url)
     assert(url.protocol==='https:'&&!url.username&&!url.password)
     assert(r.by&&r.gap.includes(n)&&public8[2].includes(r.url))
     validate(r.title);validate(r.guide)
    }
    assert.equal(it.refs.filter(key=>d.refs[key].group==='B站').length,1)
    assert(it.refs.some(key=>d.refs[key].group==='官方与标准'))
   }
 }
 assert.deepEqual([stageSet.size,sides.size,sceneSet.size,refs8.size],[30,76,113,96])
 assert.equal(Object.keys(d.lessons).length,266)
 const prompts=new Set()
 for(const [id,ls] of Object.entries(d.lessons)){
  assert.equal(ls.no,main.indexOf(id)+1)
  assert(unique.has(id)&&ls.gs.length>0)
  for(const [n,note] of ls.cue){
   assert(ls.gs.includes(n));validate(note)
   assert(!prompts.has(note[0]),id);prompts.add(note[0])
  }
  for(const n of ls.gs)assert(d.items[n-1][ls.no?'main':'side'].includes(id))
 }
 assert.equal(prompts.size,272)
 const refs=Object.values(d.refs)
 assert.equal(new Set(refs.map(x=>x.url)).size,96)
 const before=new Set(Object.values(table.desk74).map(x=>x.v.vid))
 for(const v of refs.filter(r=>r.group==='B站')){
  const m=/^https:\/\/www\.bilibili\.com\/video\/(BV[a-z0-9]{10})\/?(?:\?p=[1-9]\d*)?$/i.exec(v.url)
  assert(m&&!before.has(m[1]),v.url)
 }
 assert(!/zhipin\.com|job_detail|securityId=|geekId=|[a-z]:\\Users\\/i.test(JSON.stringify(d)+public8.join('')))
 console.log('Verified unchanged 7.4 index, main and order / 12 linked P7 steps / 30 labs / 113 scenarios / 190 + 76 lessons / 96 external guides')
}
console.log('FDE',meta.version,'·',meta.release,'OK')
console.log(table.r.length,'paths /',lessons,'items /',articles,'readings /',blocks,'blocks /',files.length,'offline files')

{
 const key=files.find(([k])=>/^static\/library81\.[0-9a-f]{12}\.bin$/.test(k))[0]
 const collection=JSON.parse(z.inflateSync(get(key)))
 const {items,m}=collection
 assert.deepEqual(m,meta.library81)
 assert.equal(meta.companion.version,'9.0.0')
 assert.equal(Object.keys(meta.retained80).length,3)
 for(const [file,digest]of Object.entries(meta.retained80)){
   assert(!files.some(([k])=>k===file))
   assert.equal(hash(get(file)),digest)
   assert(!get('materials.html').toString('utf8').includes(file))
 }
 assert.equal(m.unique,items.length)
 assert.equal(m.docs,9445+878-1+m.additional)
 assert.equal(m.unique,m.docs+m.video)
 const add=items.filter(r=>r.more)
 assert.equal(m.additional,add.length)
 assert.equal(add.reduce((n,z)=>n+z.h.length,0),m.additionalGuides)
 assert(add.every(r=>!r.video&&!r.old&&!r.base&&r.by&&r.t[0]&&r.t[1]&&['ok','redirect'].includes(r.st)&&r.h.every(h=>h[1]==='concept')))
 assert(items.every(r=>r.more||r.base||r.old||r.video))
 const guide81=items.flatMap(z=>z.h.filter(h=>h[1]==='concept'))
 assert.equal(guide81.length,m.contextGuides)
 assert.equal(guide81.length,new Set(guide81.map(h=>h[0])).size)
 assert(guide81.every(h=>h[3]&&h[4]))
 assert.equal(m.edges,31498+guide81.length)
 if(!process.argv.includes('--stage'))assert.equal(m.contextGuides,2102)
 assert.equal(new Set(items.map(i=>i.id)).size,items.length)
 assert.equal(new Set(items.map(i=>i.u)).size,items.length)
 const seen81=new Map(),book81=new Set()
 let links81=0
 for(const rec of items){
  assert(/^r[a-f0-9]{14}$/.test(rec.id)&&rec.h.length&&rec.t.length===2)
  for(const u of [rec.u,rec.alt].filter(Boolean)){const l=new URL(u);assert(l.protocol==='https:'&&!l.username&&!l.password&&!l.searchParams.has('_gl'))}
  for(const d of rec.d||[]){assert(table.books[d[0]]);book81.add(d[0])}
  for(const h of rec.h){
   assert(unique.has(h[0])||Object.hasOwn(table.p,h[0]),h[0])
   if(!seen81.has(h[0]))seen81.set(h[0],new Set())
   seen81.get(h[0]).add(rec.id);links81++
   if(h[7])assert(table.books[h[7].split('/')[0]]?.[4])
  }
 }
 assert.deepEqual([items.filter(r=>r.base).length,items.filter(r=>r.old).length,items.filter(r=>r.old&&r.base).length,items.filter(r=>r.video).length],[9445,878,1,242])
 const direct=new Set(items.flatMap(t=>t.h.filter(h=>!['unit','unitSource','book','related'].includes(h[1])).map(h=>h[0])))
 if(!process.argv.includes('--stage'))assert.equal(direct.size,11725)
 assert.equal(book81.size,334);assert.equal(seen81.size,11725)
 assert.equal([...seen81.values()].reduce((n,v)=>n+v.size,0),m.pairs);assert.equal(links81,m.edges)
 assert.equal(meta.orderSha256.length,64)
 assert(hash(get('文献中心与原站.csv'))===meta.libraryCsvSHA256)
 console.log('8.1 source library',m.docs,'reading URLs,',m.video,'video links,',m.pairs,'lesson pairs,',m.topics,'learning items.')
}

{
 const reader81=get(files.find(([k])=>/^static\/reader\.[a-f\d]{12}\.js$/.test(k))[0]).toString('utf8')
 const course81=decode(reader81.split('const Academy81=(()=>{')[1].split("const packed='")[1].split("'")[0])
 const {c,u,specific,primer,review,parent,bridge}=course81
 const ids=Object.keys
 const stats=meta.concepts
 assert.deepEqual([stats.core+stats.embedded,stats.units,stats.topicGuides,stats.introductions],[c,u,specific,primer].map(x=>ids(x).length))
 assert.equal(ids(parent).length,95);assert.equal(ids(bridge).length,407)
 assert.equal(new Set(review).size,9)
 assert(review.every(k=>Object.hasOwn(table.p,k)))
 for(const [k,z] of Object.entries(parent))assert.equal(z,table.p[k][0])
 const keys81=[...ids(c),...ids(specific),...ids(primer)]
 assert.equal(new Set(keys81).size,keys81.length)
 for(const key of keys81)assert(content.has(key)||Object.hasOwn(table.p,key),key)
 for(const kt of [...ids(specific),...ids(primer)])assert(units.has(kt),kt)
 for(const g of ids(u))assert.equal(units.get(bridge[g]),g)
 const unique81=new Set()
 let pars=0
 for(const [key,d] of [...Object.entries(c),...Object.entries(u),...Object.entries(specific),...Object.entries(primer)]){
   assert(pair(d[0])&&d.slice(1).every(p=>pair(p.slice(1))&&['','!','>','='].includes(p[0])),key)
   if(c[key]||u[key]){
    const body=d.slice(1).filter(t=>t[0]!=='=')
    assert(body.length>=4&&body[0][0]==='',key)
    for(const [,p] of body)unique81.add(p)
    pars+=body.length
   }else assert.equal(d.length,primer[key]?2:3)
 }
 const charts81=course81.figs,topicsFig81=new Map([...Object.values(c),...Object.values(u)].map(t=>[t[0][0],t]))
 assert.equal(ids(charts81).length,stats.illustrations)
 let frames81=0
 for(const [title,[pos,head,slides]] of Object.entries(charts81)){
   assert(pos>1&&topicsFig81.get(title)?.[pos]&&pair(head)&&slides.length>=1&&slides.length<=4,title)
   for(const [mode,name,grid,insight]of slides){
     assert(['split','grid','bars','flow'].includes(mode)&&pair(name)&&pair(insight),title)
     assert(grid.length>=2&&grid.length<=8&&grid[0].length>=2&&grid[0].length<=3&&grid.every(row=>row.length===grid[0].length&&row.every(z=>pair(z))),title)
     if(mode==='bars') assert(grid.every(row=>+row[1][0]>=0&&row[1][0]===row[1][1]))
     frames81++
   }
 }
 assert.equal(frames81,stats.panels)
 assert.equal(course81.terms.length,stats.terms)
 assert.equal(stats.terms,200)
 assert.equal(course81.termGroups.length,11)
 assert(course81.termGroups.every(([title,n],j,list)=>pair(title)&&(j?n>list[j-1][1]:n===0)&&n<stats.terms))
 assert.equal(new Set(course81.terms.map(v=>v[0])).size,stats.termLinks)
 assert.equal(new Set(course81.terms.map(v=>v[1][0])).size,stats.terms)
 for(const [k,title,aliases,d,eg] of course81.terms){
   assert(units.has(k)&&pair(title)&&pair(d)&&pair(eg)&&aliases.length>0&&aliases.every(t=>t.length>1))
 }
 assert.equal(pars,stats.paragraphs)
 assert.equal(unique81.size,pars)
 if(!process.argv.includes('--stage')){
  assert.deepEqual([stats.count,stats.core,stats.embedded,stats.units,stats.topicGuides,stats.introductions],[680,190,95,395,2617,8823])
  assert.equal(keys81.length,11725)
  assert.equal(stats.illustrations,680)
  assert.equal(stats.illustrations,topicsFig81.size)
  assert(ids(charts81).every(t=>charts81[t][2].length>=2))
  assert.equal(new Set(Object.values(charts81).map(z=>z[1][0])).size,680)
  for(const k of [...ids(specific),...ids(primer)])assert(u[units.get(k)],k)
  assert(ids(parent).every(k=>c[k]))
 }
 console.log('8.1 bilingual concepts',stats.count,'chapters,',keys81.length,'items with individual explanations.')
}

{
 const map=JSON.parse(js.split('const chapterFiles9=')[1].split('\n')[0])
 const assets=new Set(files.map(v=>v[0]))
 const records=new Map(),sources=new Map(),ids=new Set()
 const catalog=JSON.parse(z.inflateSync(get([...assets].find(k=>k.startsWith('static/library81.')))))
 const script=get(files.find(([k])=>k.startsWith('static/reader.'))[0]).toString('utf8')
 const extra=JSON.parse(script.split('const extraReadings9=')[1].split('\n')[0])
 const tags9=JSON.parse(js.split('const cueTable9=')[1].split('\n')[0])
 assert.equal(Object.keys(tags9).length,meta.disambiguated)
 assert.deepEqual(extra.meta,meta.library)
 const urls=new Set(catalog.items.map(z=>z.u))
 for(const x of catalog.items)if(extra.old[x.id])x.h.push(...extra.old[x.id])
 for(const x of extra.add){
  assert(!urls.has(x.u));urls.add(x.u)
  assert(x.id==='r'+hash(Buffer.from(x.u)).slice(0,14))
  const l=new URL(x.u);assert(l.protocol==='https:'&&!l.username&&!l.password&&!l.searchParams.has('_gl'))
  catalog.items.push(x)
 }
 assert.equal(extra.add.length,meta.study.addedUrls)
 assert.equal(catalog.items.length,meta.study.publicUrls+catalog.m.video)
 for(const x of catalog.items)sources.set(x.id,new Set(x.h.map(y=>y[0])))
 for(const [id,[zh,en,to,zhLabel,enLabel]]of Object.entries(extra.notice)){
  assert(zh&&en&&zhLabel&&enLabel)
  assert(sources.has(id)&&sources.has(to))
  assert([...sources.get(id)].some(k=>sources.get(to).has(k)),id)
 }
 assert.equal(meta.library.docs,meta.study.publicUrls)
 assert.equal(meta.library.unique,catalog.items.length)
 assert.equal(meta.library.edges,catalog.items.reduce((n,z)=>n+z.h.length,0))
 assert.equal(meta.library.pairs,[...sources.values()].reduce((n,x)=>n+x.size,0))
 assert.equal(sources.size,catalog.items.length)
 assert.equal(Object.keys(map).length,table.r.length)
 assert.equal(hash(get('逐课详解与出处.csv')),meta.studyCsvSHA256)
 for(const [key,digest]of Object.entries(meta.retained81)){
  assert.equal(hash(get(key)),digest)
  assert(!assets.has(key))
 }
 let pointers=0,origin9=new Set(),uses=0,checks9=0,par=0,count=0,core=0,special=0,attached=0
 const allKeys=new Set()
 for(const s of sources.values())for(const k of s)allKeys.add(k)
 assert.equal(allKeys.size,11725)
 for(const route of table.r){
  const f=map[route.s];assert(assets.has(f),route.s)
  if(!records.has(f))records.set(f,JSON.parse(z.inflateSync(get(f))))
  const group=records.get(f)[route.s]
  for(const [id,[links,body,self]]of Object.entries(group)){
    assert(allKeys.has(id)&&!ids.has(id),id)
    v9Roster.set(id,route.s)
    assert(body.length>=2&&body.length<=8,id)
    if(meta.stage==='release')assert(links.length&&self,id)
    if(self){
      assert.equal(self.length,2)
      for(const q of self)assert(q.length===2&&q.every(t=>typeof t==='string'&&t.trim()!==''),id)
      checks9++
    }
    for(const [ref,zh,en,,tipZh,tipEn]of links){
     assert(sources.get(ref)?.has(id)&&zh&&en,id+' '+ref)
     if(tipZh||tipEn){assert(tipZh&&tipEn);pointers++}
     origin9.add(ref)
     uses++
    }
    for(const [cn,en]of body){
      assert(cn.length&&en.length,id)
      if(meta.stage==='release')assert.equal(cn.startsWith('>'),en.startsWith('>'),id)
      par++
    }
    ids.add(id)
    if(route.s==='delivery'){if(!Object.hasOwn(table.p,id))core++
     else attached++
    }else special++
    count++
  }
 }
 const figs=[...script.matchAll(/^[ \t]*demo\("([^"]+)",/gm)].map(r=>r[1])
 assert.equal(figs.length,meta.study.diagrams)
 assert.equal(new Set(figs).size,figs.length)
 for(const key of figs)assert(ids.has(key))
 assert.equal(par,meta.study.paragraphsZh)
 assert.equal(par,meta.study.paragraphsEn)
 assert.equal(count,meta.study.count)
 assert.equal(checks9,meta.study.checks||0)
 assert.equal(uses,meta.study.uses)
 assert.equal(pointers,meta.study.readingPointers)
 assert.equal(origin9.size,meta.study.bySource)
 for(const z of extra.add)origin9.delete(z.id)
 assert.equal(origin9.size,meta.study.originalSources)
 assert.equal(special,meta.study.topics)
 assert.equal(attached,meta.study.embedded)
 assert.equal(core,meta.study.main)
 if(meta.stage==='release'){
  assert.equal(count,11725)
  assert.equal(checks9,count)
  assert.equal(meta.study.reviewed,count)
  assert.deepEqual([special,core,attached],[11440,190,95])
  assert.deepEqual(ids,allKeys)
 }
 console.log('9.0',meta.stage,count,'independent lessons,',par,'paragraph pairs,',checks9,'understanding checks,',uses,'references.')
}


// Reader integrity, including every entry from the companion's lesson roster.
{
 const html=get('index.html').toString('utf8')
 const book=meta.book, annex=book.essays
 assert.equal(meta.version,'11.0.0')
 assert.equal(meta.companion.entry,'materials.html')
 assert.equal(book.chapters,30)
 assert.equal(book.sections,168)
 assert.equal(book.illustrations,65)
 const chapters=html.split(/<article id="c\d+" class="chapter">/).slice(1)
 assert.equal(chapters.length,book.chapters)
 assert.equal((html.match(/<section id="s\d+-\d+">/g)||[]).length,book.sections)
 assert.equal((html.match(/<figure id="/g)||[]).length,book.illustrations)
 for(const code of ['vz','ve'])assert.equal(html.split('<svg class="'+code+'"').length-1,book.illustrations)
 assert.equal((html.match(/<table id="/g)||[]).length,book.tables)
 assert.equal((html.match(/<p id="p\d+-/g)||[]).length,book.paragraphs)
 const slots=[]
 for(let i=0;i<chapters.length;i++){
  const p=chapters[i].split('</article>')[0].split('<footer class="endnotes"')
  assert.equal(p.length,2)
  assert(!/<a (?!class="unlock noprint")/.test(p[0]))
  const sources=(p[1].match(/<a href="https?:\/\//g)||[]).length
  assert(sources>=1&&sources<=3)
  assert(html.includes('href="#c'+(i+1)+'"'))
  const chunks=p[0].split('<section id="s').slice(1)
  for(let j=0;j<chunks.length;j++){
   const a=chunks[j],x=(i+1)+'-'+(j+1)
   assert(a.startsWith(x+'"')&&a.includes('id="d-'+x+'"')&&a.includes('id="list-d-'+x+'"'))
   slots.push(x.replace('-','.'))
  }
 }
 for(const lang of ['zh','en'])for(const form of ['principles-'+lang+'.pdf','principles-'+lang+'.epub','complete-'+lang+'.epub']){
  const file='book/'+form
  assert(html.includes('href="./'+file+'"'))
  const bytes=get(file)
  assert(bytes.length>200000)
  assert(bytes.subarray(0,2).equals(Buffer.from(form.endsWith('pdf')?'%P':'PK')))
  assert(files.some(row=>row[0]===file))
 }
 const credit=rights.software.find(x=>x.name==='pako'&&x.artifact==='index.html')
 assert(credit)
 const blob=html.split('<script id="inflate">')[1].split('</script>')[0]
 const where=blob.indexOf('/*! pako '+credit.version)
 assert(where>0&&hash(Buffer.from(blob.slice(where)))===credit.upstreamSHA256)
 for(const notice of credit.notices)assert(blob.includes(get(notice).toString('utf8').trim().replaceAll('\r\n','\n')))
 assert.equal(get('book/references.csv').toString('utf8').trim().split(/\r?\n/).length,book.notes+1)
 assert(get('materials.html').includes(Buffer.from('class="mast71"'))||get('materials.html').includes(Buffer.from('id="head71"')))
 const index=html.match(/id="shelves">([A-Za-z0-9+/=]+)<\/script>/)
 assert(index)
 const {index:list,subjects,hosts,areas,chunks,paths}=decode(index[1])
 assert.equal(list.length,11725)
 assert.deepEqual(Object.keys(hosts),slots)
 assert.deepEqual(Object.keys(paths),slots)
 const mapping=new Map(list.map(r=>[r[0],r[3]]))
 const begin=new Set()
 for(const [sec,[leads,question]]of Object.entries(paths)){
  assert(leads.length>0&&leads.length<=6&&question.length===2&&question.every(t=>t.trim()))
  for(const key of leads){
   assert(mapping.get(key)===sec&&!begin.has(key))
   begin.add(key)
  }
 }
 assert.equal(begin.size,annex.leads)
 for(let l=0;l<2;l++)assert.equal(new Set(Object.values(paths).map(r=>r[1][l])).size,slots.length)
 assert.deepEqual([areas.length,Object.keys(chunks).length],[16,74])
 assert.deepEqual(areas.flatMap(x=>x[2]).sort(),Object.keys(chunks).sort())
 assert.deepEqual(Object.keys(chunks),Object.keys(subjects))
 for(const lang of [0,1]){
  const guides=Object.values(subjects).map(q=>q.opening[lang])
  assert(guides.every(x=>typeof x==='string'&&x.trim().length))
  assert.equal(new Set(guides).size,74)
 }
 const ids=new Map(), links=new Set(),linked=new Set(),fileset=new Set(files.map(a=>a[0]))
 const byUnit=new Set(),zh=new Set(),en=new Set()
 let special=0,core=0,embedded=0,para=0,sourceCount=0,nbytes=0
 for(const [k,s,g,sec,cn,name,alias]of list){
  assert(/^[a-z0-9.-]+$/.test(k)&&!ids.has(k)&&v9Roster.get(k)===s,k)
  ids.set(k,s)
  assert(subjects[s].units[g]&&hosts[sec]&&cn.trim()&&name.trim()&&Array.isArray(alias))
  linked.add(sec);byUnit.add(g)
  if(s!=='delivery')special++
  else if(Object.hasOwn(table.p,k))embedded++
  else core++
 }
 assert.deepEqual([special,core,embedded],[11440,190,95])
 assert.equal(ids.size,v9Roster.size)
 assert.equal(linked.size,168)
 assert.equal(byUnit.size,annex.units)
 const primers=[new Set(),new Set()]
 for(const subject of Object.values(subjects)){
  assert.deepEqual(Object.keys(subject.units),Object.keys(subject.entry))
  for(const [g,paragraph]of Object.entries(subject.entry)){
   assert(byUnit.has(g))
   for(let l=0;l<2;l++){
    assert(paragraph[l].trim()&&!primers[l].has(paragraph[l]))
    primers[l].add(paragraph[l])
   }
  }
 }
 for(const set of primers)assert.equal(set.size,byUnit.size)
 const finished=new Set()
 let figures=0,rowsets=0,illustrated=0
 for(const [s,[file,size,sig]]of Object.entries(chunks)){
  assert.equal(file,'book/notes/'+s+'.'+sig.slice(0,12)+'.bin')
  assert(fileset.has(file))
  const raw=get(file)
  assert.equal(raw.length,size)
  assert.equal(hash(raw),sig)
  nbytes+=size
  for(const [k,[pars,urls,art=[]]]of Object.entries(JSON.parse(z.inflateSync(raw)))){
   assert(ids.get(k)===s&&!finished.has(k),k)
   finished.add(k)
   assert(pars.length>=4&&urls.length>0&&urls.length<=3&&new Set(urls).size===urls.length)
   if(art.length)illustrated++
   let before=0
   for(const [after,kind,caption,bits] of art){
    assert(after>before&&after<=pars.length&&caption.length===2&&caption.every(Boolean))
    before=after
    if(kind==='fig'){
     figures++
     assert(bits.length===2)
     for(const [width,height,shapes]of bits){
      assert(width>0&&height>0&&shapes.length>0)
      for(const [name,opt]of shapes){
       assert(['rect','path','circle','text'].includes(name))
       assert(Object.keys(opt).every(key=>!/^on|href|^style|^id|^class/i.test(key)))
      }
     }
    }else{
     assert.equal(kind,'tab');rowsets++
     assert(bits.length>=2&&bits[0].length>=2&&bits.every(row=>row.length===bits[0].length&&row.every(cell=>cell.length===2&&cell.every(Boolean))))
    }
   }
   for(const [cn,eng]of pars){
    assert(cn.trim().length&&eng.trim().length&&!/[\u4e00-\u9fff]/.test(eng),k)
    assert(!/[\r\n]/.test(cn+eng))
    para++
   }
   const t=pars.map(p=>p[0]).join(''),u=pars.map(p=>p[1]).join('')
   assert(!zh.has(t)&&!en.has(u),k)
   zh.add(t);en.add(u)
   for(const url of urls){
    const item=new URL(url)
    assert(item.protocol==='https:'&&!item.username&&!item.password)
    links.add(url);sourceCount++
   }
  }
 }
 assert.equal(finished.size,ids.size)
 assert.deepEqual([figures,rowsets,illustrated],[annex.diagrams,annex.tables,annex.illustrated])
 assert.deepEqual([ids.size,para,links.size,sourceCount,nbytes],[annex.articles,annex.paragraphPairs,annex.urls,annex.references,annex.bytes])
 const csv=get('book/index.csv')
 assert.equal(hash(csv),book.indexSHA256)
 const rows=csv.toString('utf8').trimEnd().split(/\r?\n/).slice(1)
 assert.equal(rows.length,list.length)
 for(const [i,r]of rows.entries())assert(r.startsWith(list[i][0]+',')&&r.includes('/#k-'+list[i][0]+','))
 console.log('11.0 Foundations ·',book.chapters,'chapters ·',book.sections,'sections ·',book.illustrations,'diagrams ·',ids.size,'linked essays ·',para,'bilingual paragraph pairs ·',sourceCount,'source notes · 2 PDF + 4 EPUB')
}
