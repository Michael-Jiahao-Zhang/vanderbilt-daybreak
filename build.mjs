import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const textures=JSON.parse(readFileSync('src/textures.json','utf8'))
const bundle=await build({
  entryPoints:['src/app.js'],
  bundle:true, minify:true, write:false, target:'es2022', charset:'utf8', legalComments:'inline',
  plugins:[{
    name:'published-textures',
    setup(b){
      b.onResolve({filter:/\.(hdr|jpg)$/},ctx=>{
        const key=path.relative('src',path.resolve(ctx.resolveDir,ctx.path)).split(path.sep).join('/')
        assert.ok(textures[key],key)
        return {path:textures[key],namespace:'static-image'}
      })
      b.onLoad({filter:/.*/,namespace:'static-image'},ctx=>({
        contents:'export default window.campusAssets['+JSON.stringify(ctx.path)+']',loader:'js'
      }))
    }
  }]
})
const code=bundle.outputFiles[0].text.replaceAll('</script>','<\\/script>')
if(process.argv.includes('--check')){
  if(!Buffer.from(code).equals(readFileSync('web/campus.js')))throw Error('Run npm run build to refresh web/campus.js')
  console.log('Browser bundle matches the source.')
}else writeFileSync('web/campus.js',code)
