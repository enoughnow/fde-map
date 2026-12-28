'use strict'
// A local, read-only integrity check for a 7.2 distribution. No account or network.
const assert=require('node:assert/strict')
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),z=require('node:zlib')
const root=path.resolve(__dirname,'..')
const get=file=>fs.readFileSync(path.join(root,file))
const read=file=>JSON.parse(get(file))
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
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
console.log('FDE',meta.version,'·',meta.release,'OK')
console.log(table.r.length,'paths /',lessons,'items /',articles,'readings /',blocks,'blocks /',files.length,'offline files')
