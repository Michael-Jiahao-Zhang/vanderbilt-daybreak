import fs from 'node:fs'
import assert from 'node:assert/strict'
import {join} from 'node:path'
const dir='web'
const read=p=>fs.readFileSync(join(dir,p),'utf8')
for(const name of ['index.html','gallery.html','campus.html']){
  const s=read(name)
  assert.equal(s.split('https://github.com/Michael-Jiahao-Zhang/vanderbilt-daybreak').length,2,name)
  for(const [,ref] of s.matchAll(/(?:src|href)="([^"]+)"/g)){
    if(!/^(?:https?:|data:|#)/.test(ref))assert.ok(fs.existsSync(join(dir,ref.split(/[?#]/)[0])),ref)
  }
  for(const [,code] of s.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(code)
}
assert.equal(/terrain-|campus\.js|texture-/.test(read('index.html')),false)
for(const item of read('daybreak-mobile.m3u8').split('\n').filter(x=>x&&!x.startsWith('#')))
  assert.ok(fs.statSync(join(dir,item)).size>0,item)
for(let i=0;i<8;i++)assert.ok(fs.statSync(join(dir,'terrain-'+i+'.bin')).size>0)
for(const file of Object.values(JSON.parse(fs.readFileSync('src/textures.json','utf8'))))assert.ok(read('campus.html').includes(file))
console.log('Verified links, player, mobile playlist and 3D assets.')
