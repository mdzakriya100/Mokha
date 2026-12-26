import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {environment} from './environment.mjs'
const {project,output}=environment('staging')
const url='https://'+project+'.web.app'
const html=readFileSync(output+'/index.html','utf8')
const get=path=>fetch(path,{redirect:'error',signal:AbortSignal.timeout(30000)})
const config=await get(url+'/__/firebase/init.json')
assert.equal(config.status,200)
assert.equal((await config.json()).projectId,project)
for(const path of ['/','/admin']){
 const r=await get(url+path)
 assert.equal(r.status,200)
 assert.equal(r.headers.get('x-robots-tag'),'noindex, nofollow')
 assert.equal((await r.text())===html,true,'Build mismatch on '+path)
 console.log('Matched staging artifact',path)
}
const base='https://firestore.googleapis.com/v1/projects/'+project+'/databases/(default)/documents'
for(const path of ['private/admin','members','reviewers','candidates','employers','candidates/check/submissions']){
 const r=await get(base+'/'+path)
 await r.body.cancel()
 assert.equal(r.status,403,path)
 console.log('Anonymous read denied',path)
}
const result=await fetch(base+':runQuery',{method:'POST',signal:AbortSignal.timeout(30000),
 headers:{'Content-Type':'application/json'},body:JSON.stringify({structuredQuery:{
 from:[{collectionId:'publishedJobs'}],where:{fieldFilter:{field:{fieldPath:'open'},op:'EQUAL',value:{booleanValue:true}}},limit:1}})})
assert.equal(result.status,200)
console.log('Public openings query succeeded')
