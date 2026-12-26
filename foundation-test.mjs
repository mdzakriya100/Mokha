import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {runInNewContext} from 'node:vm'
import {environment} from './environment.mjs'

const read=file=>readFileSync(file,'utf8')
assert.throws(()=>environment('stage'))
assert.throws(()=>environment('staging','mokha-b4646'))
assert.throws(()=>environment('production','mokha-staging-b4646'))
const outputs=new Set()
for(const name of ['production','staging','development']){
 const target=environment(name,'')
 const file={production:'firebase.json',staging:'firebase.staging.json',development:'firebase.local.json'}[name]
 const config=JSON.parse(read(file))
 assert.equal(config.hosting.public,target.output)
 if(name==='staging')assert.equal(config.hosting.site,target.project)
 assert.equal(config.hosting.rewrites.find(row=>row.source==='/admin').destination,'/index.html')
 outputs.add(target.output)
 execFileSync(process.execPath,['firebase-preview.mjs',name],{env:{...process.env,GCLOUD_PROJECT:target.project}})
 const html=read(target.output+'/index.html')
 assert(html.includes('const sampleJobs=[]')&&html.includes(target.appId))
 assert(!html.includes('Coastal Bites')&&!html.includes('Riverfront Inn'))
 assert(html.includes('prefers-reduced-motion')&&html.includes('focus-visible'))
 if(!target.outbound){
  assert(!html.includes('560076967747')&&!html.includes('mokha-b4646'))
  assert.match(html,/Test accounts only/)
 }
 for(const [route,expected] of [['/',/Nellore/],['/#register',/Create your Mokha profile/],['/#employer',/Employer login/],['/admin',/Administrator sign in/]]){
  const elements={},el=id=>elements[id]??={innerHTML:'',setAttribute(){},querySelectorAll(){return []},close(){},showModal(){}}
  const url=new URL(route,'http://localhost')
  const context={URL,navigator:{userAgent:'test'},document:{getElementById:el,querySelector:el,addEventListener(){}},
   window:{location:url,history:{replaceState(a,b,path){url.href=new URL(path,url).href}},addEventListener(){},scrollTo(){}},
   setTimeout(){},clearTimeout(){},sessionStorage:{getItem(){return null}}}
  const code=html.split('<script>')[1].split('</script>')[0].replace('startAuth().catch(()=>{})','authReady=Promise.resolve()')
  runInNewContext(code,context)
  await context.refresh()
  assert.match(el('main').innerHTML,expected,route)
  if(!target.outbound){
   context.mailPreview({},'Test','Preview only',true)
   assert.match(el('modal').innerHTML,/Delivery disabled/)
   assert.doesNotMatch(el('modal').innerHTML,/sendInvitation/)
  }
 }
 console.log(name+' build and four simulated entry routes passed')
}
assert.equal(outputs.size,3)
