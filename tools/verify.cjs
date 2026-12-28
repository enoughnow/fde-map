'use strict'
// A local, read-only integrity check for a 7.0 distribution. No account or network.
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
const unique=new Set()
for(const route of table.r){
 const vals=route.s===table.r[0].s?[moduleBody('main')]:volumes.map(v=>v[route.s]).filter(Boolean)
 assert.equal(vals.length,1,route.s)
 const data=decode(vals[0])
 for(const g of route.g)for(const [id] of g[3]){
  assert(Object.hasOwn(data.a,id),id)
  assert(!unique.has(id),id);unique.add(id);lessons++
 }
}
assert.equal(table.rev,meta.contentRevision)
assert.equal(table.r.length,meta.counts.routes)
assert.equal(lessons,meta.counts.topics+meta.counts.checks)
assert.equal(Object.keys(table.books).length,articles+meta.counts.linksOnly)
console.log('FDE',meta.version,'·',meta.release,'OK')
console.log(table.r.length,'paths /',lessons,'items /',articles,'readings /',blocks,'blocks /',files.length,'offline files')
