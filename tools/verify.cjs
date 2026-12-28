'use strict'
// A local, read-only integrity check for a 7.1 distribution. No account or network.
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
for(const [id,v]of Object.entries(pdf)){
 const src=evidence.files[v.kind]
 assert(src&&content.has(id)&&!unique.has(id)&&pair(v.g))
 assert(v.p>0&&v.p<=src.pages&&v.spans.length)
 for(const span of v.spans){
  const [page,start,end,signature]=span
  assert(span.length===4&&/^[0-9a-f]{16}$/.test(signature))
  assert(page>=1&&page<=src.pages&&start>=0&&end>start)
  spans++
 }
 unique.add(id)
}
assert.equal(spans,meta.guide.localPassages)
for(const g of table.r[0].g)for(const [id]of g[3])assert(pair(checks[id])&&pair(focus[id]),id)
assert.equal(Object.keys(cards).length,unique.size)
assert.equal(unique.size,meta.guide.cards)
const bookUses=new Set(),extraUses=new Set()
for(const key of unique){
 const card=cards[key],zh=new Set(),en=new Set()
 assert(card&&card.length>=2&&card.length<=4,key)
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
