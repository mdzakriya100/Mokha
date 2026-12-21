// Only run against the disposable Firestore emulator. No service credentials.
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing'
import {doc,getDocFromServer,setDoc,deleteDoc,serverTimestamp} from 'firebase/firestore'
import {readFileSync} from 'node:fs'
if(process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080')throw Error('Local emulator required')
const env=await initializeTestEnvironment({projectId:'demo-mokha',firestore:{
 host:'127.0.0.1',port:8080,rules:readFileSync('firestore.rules','utf8')}})
const now=Math.floor(Date.now()/1000)
const account=(uid,overrides={})=>env.authenticatedContext(uid,{
 email:uid+'@example.test',email_verified:true,auth_time:now,
 firebase:{sign_in_provider:'google.com'},...overrides}).firestore()
const read=(db,path)=>getDocFromServer(doc(db,path))
const write=(db,path,data)=>setDoc(doc(db,path),data)
try{
 await env.clearFirestore()
 await env.withSecurityRulesDisabled(async c=>{
  const db=c.firestore()
  await write(db,'private/admin',{owner:'owner@example.test'})
  await write(db,'members/alex',{email:'alex@example.test'})
  await write(db,'candidates/alex',{contact:'Alex'})
 })
 const owner=account('owner'),alex=account('alex'),other=account('other')
 const stale=account('owner',{auth_time:now-600})
 const review={email:'alex@example.test',added:serverTimestamp()}
 await assertFails(read(env.unauthenticatedContext().firestore(),'candidates/alex'))
 await assertFails(read(other,'candidates/alex'))
 await assertFails(read(account('alex',{email_verified:false}),'candidates/alex'))
 await assertFails(read(account('alex',{firebase:{sign_in_provider:'password'}}),'candidates/alex'))
 await assertSucceeds(read(alex,'candidates/alex'))
 await assertFails(write(alex,'reviewers/alex',review))
 await assertFails(write(stale,'reviewers/alex',review))
 await assertSucceeds(write(owner,'reviewers/alex',review))
 await assertFails(read(alex,'private/admin'))
 await assertFails(read(alex,'members/alex'))
 await assertSucceeds(read(alex,'employers/other'))
 await assertFails(write(alex,'suspensions/other',{at:serverTimestamp()}))
 await assertFails(write(stale,'suspensions/alex',{at:serverTimestamp()}))
 await assertFails(write(owner,'suspensions/owner',{at:serverTimestamp()}))
 await assertSucceeds(write(owner,'suspensions/alex',{at:serverTimestamp()}))
 await assertSucceeds(read(alex,'suspensions/alex'))
 await assertFails(read(alex,'candidates/alex'))
 await assertFails(read(alex,'employers/other'))
 await assertFails(deleteDoc(doc(alex,'suspensions/alex')))
 await assertSucceeds(deleteDoc(doc(owner,'suspensions/alex')))
 await assertSucceeds(read(alex,'candidates/alex'))
 await assertSucceeds(deleteDoc(doc(owner,'reviewers/alex')))
 await assertFails(read(alex,'employers/other'))
 const request={requested:serverTimestamp()}
 await assertFails(write(other,'deletionRequests/alex',request))
 await assertFails(write(account('alex',{auth_time:now-600}),'deletionRequests/alex',request))
 await assertSucceeds(write(alex,'deletionRequests/alex',request))
 await assertFails(write(alex,'deletionRequests/alex',request))
 await assertFails(read(other,'deletionRequests/alex'))
 await assertSucceeds(read(owner,'deletionRequests/alex'))
 console.log('Firestore identity and role boundaries passed')
}finally{await env.cleanup()}
