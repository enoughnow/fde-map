'use strict'
// Read only the requested article and its notices. The output never contains learner records.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto')
const root=path.dirname(__dirname),dir=root
const read=f=>JSON.parse(fs.readFileSync(f,'utf8')),sha=b=>crypto.createHash('sha256').update(b).digest('hex')
const validate=(ok,message)=>{if(!ok)throw Error(message)}
function run(){
 const [id,where]=process.argv.slice(2)
 const index=read(path.join(dir,'本地正文许可索引.json')).readings
 if(id==='--list'){
  console.log('ID\tText terms\tTitle')
  for(const [k,m]of Object.entries(index))console.log([k,m.licenseDisplay||m.license,m.title].join('\t'))
  return
 }
 validate(/^[\da-f]{16}$/.test(id)&&index[id]&&where,'用法　node tools/export-reading.cjs --list　或　node tools/export-reading.cjs <资料键> <新目录>')
 const target=path.resolve(where)
 validate(!fs.existsSync(target),'目录已经存在。请改用新的目录。')
 const i=read(path.join(__dirname,'library.json'))
 const [zh,title,site,,bin]=i.books[id],row=i.bins[bin]
 const raw=fs.readFileSync(path.join(root,i.arch.sig,bin+'.bin'))
 validate(sha(raw)===row[6],'文献卷摘要有误。')
 const [info,blocks]=JSON.parse(z.inflateSync(raw))[id]
 validate(JSON.stringify(info)===JSON.stringify(index[id])&&sha(Buffer.from(JSON.stringify(blocks)))===info.textSha,'条目校验失败。')
 const texts=info.files.map(name=>{
  validate(/^[A-Za-z0-9_.-]+$/.test(name),'许可文件名有误。')
  const bytes=fs.readFileSync(path.join(dir,'licenses',name+'.txt'))
  const part=i.bins[i.li[name]],data=fs.readFileSync(path.join(root,i.arch.sig,i.li[name]+'.bin'))
  validate(sha(data)===part[6]&&JSON.parse(z.inflateSync(data))['!'+name].trim()===bytes.toString('utf8').trim(),'许可文件校验失败。')
  return[name,bytes]
 })
 const credit=[title,zh,info.credit,info.src,info.u,info.version,info.sourceFile,
  'Text and translation / 正文及译文　'+(info.licenseDisplay||info.license),info.rights,info.policy,
  info.code?'Example code / 示例代码　'+info.code:'',info.codeLink,
  info.translator,info.translatorEn,info.changes,info.changesEn,info.note,
  'Checked / 核对　'+info.checked,'ID　'+id,
  'Licenses / 随文许可　'+info.files.map(s=>s+'.txt').join(' · '),
  'Each item in blocks gives the type, Chinese text, English text, anchor and optional source links. Tables contain arrays of cells.',
  '正文块依次记录类型、中文、英文、定位标识和可选的来源链接。表格按行与单元格记录。',
  'These materials keep the listed terms. The application’s original-work restrictions do not apply to this article or its translation.',
  '请按本篇及示例的适用许可复用，保留署名、许可、链接和变更说明。项目原创部分的原样复用限制不延伸至这些材料。'
 ].filter(Boolean).join('\n')
 fs.mkdirSync(target)
 const save=(filename,content)=>fs.writeFileSync(path.join(target,filename),content,{flag:'wx'})
 save('CREDITS.txt',credit+'\n')
 save(id+'.json',JSON.stringify({id,title,zh,site,source:info,blocks},null,2)+'\n')
 for(const [name,bytes]of texts)save(name+'.txt',bytes)
 console.log('Verified reading',id,'and',texts.length,'notice files')
}
try{run()}catch(e){console.error(e.message);process.exitCode=1}
