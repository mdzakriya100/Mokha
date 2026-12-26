// Emulator only: backs up sample data, erases it, restores it and compares every document.
import {initializeTestEnvironment} from '@firebase/rules-unit-testing'
import {doc,setDoc,getDoc,Bytes,Timestamp} from 'firebase/firestore'
import assert from 'node:assert/strict'
import {backup,restore,emulator} from './firestore-backup.mjs'
const project='demo-backup'
const env=await initializeTestEnvironment({projectId:project,firestore:{host:'127.0.0.1',port:8080}})
const samples={
 'employers/shop':{company:'Example',review:'Approved',checkedAt:Timestamp.fromMillis(1766700000123)},
 'employers/shop/recruiters/a+b@example.test':{company:'Example',added:Timestamp.now()},
 'candidates/asha':{contact:'Asha',week:{Mon:[960,1320]},empty:'',flag:false},
 'candidates/asha/files/resume':{pdf:Bytes.fromUint8Array(new Uint8Array([37,80,68,70,45,49]))},
 'candidates/no-profile/savedJobs/5000':{job:5000}
}
for(let i=0;i<105;i++)samples['members/m'+i]={name:'Member '+i}
const open=fn=>env.withSecurityRulesDisabled(c=>fn(c.firestore()))
try{
 await env.clearFirestore()
 await open(db=>Promise.all(Object.entries(samples).map(([p,d])=>setDoc(doc(db,p),d))))
 const file=JSON.parse(JSON.stringify(await backup(emulator(project))))
 assert.deepEqual(file.documents.map(d=>d.path).sort(),Object.keys(samples).sort())
 await env.clearFirestore()
 await open(async db=>assert.equal((await getDoc(doc(db,'candidates/asha'))).exists(),false))
 await restore(file,project)
 const again=await backup(emulator(project))
 const sorted=x=>[...x.documents].sort((a,b)=>a.path<b.path?-1:1)
 assert.deepEqual(sorted(again),sorted(file))
 await assert.rejects(restore({...file,count:1},project),/incomplete/)
 const host=process.env.FIRESTORE_EMULATOR_HOST
 process.env.FIRESTORE_EMULATOR_HOST='firestore.googleapis.com:443'
 await assert.rejects(restore(file,project),/local Firestore emulator/)
 process.env.FIRESTORE_EMULATOR_HOST=host
 console.log('Backup and restore of '+file.count+' documents passed. Restore to production is refused')
}finally{await env.clearFirestore();await env.cleanup()}