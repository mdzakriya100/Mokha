// Only run against the disposable Firestore emulator. No service credentials.
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing'
import {doc,getDocFromServer,setDoc,deleteDoc,serverTimestamp,Timestamp} from 'firebase/firestore'
import {readFileSync} from 'node:fs'
import {begin,decide,decideJob,end} from './rules-helpers.mjs'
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
  await write(db,'members/reviewer',{email:'reviewer@example.test'})
  await write(db,'candidates/other/submissions/1234',{employer:'business',practice:false,status:'Applied'})
  await write(db,'candidates/other/submissions/1235',{employer:'second',practice:false,status:'Applied'})
  await write(db,'private/admin',{owner:'owner@example.test'})
  await write(db,'members/alex',{email:'alex@example.test'})
  await write(db,'candidates/alex',{contact:'Alex'})
 })
 const owner=account('owner'),alex=account('alex'),other=account('other')
 const stale=account('owner',{auth_time:now-600})
 await assertFails(read(env.unauthenticatedContext().firestore(),'candidates/alex'))
 await assertFails(read(other,'candidates/alex'))
 await assertFails(read(account('alex',{email_verified:false}),'candidates/alex'))
 const byPassword=uid=>account(uid,{firebase:{sign_in_provider:'password'}})
 await assertSucceeds(read(byPassword('alex'),'candidates/alex'))
 await assertFails(read(byPassword('other'),'candidates/alex'))
 await assertFails(read(account('alex',{email_verified:false,firebase:{sign_in_provider:'password'}}),'candidates/alex'))
 for(const sign_in_provider of ['anonymous','phone','custom'])await assertFails(read(account('alex',{firebase:{sign_in_provider}}),'candidates/alex'))
 // The owner's email with a password is an ordinary account.
 await assertSucceeds(read(owner,'private/admin'))
 await assertFails(read(byPassword('owner'),'private/admin'))
 await assertFails(read(byPassword('owner'),'candidates/alex'))
 await assertSucceeds(read(alex,'candidates/alex'))
 await assertFails(begin(alex,'alex','reviewers','alex','g1'))
 await assertFails(begin(stale,'owner','reviewers','alex','g1'))
 await assertSucceeds(begin(owner,'owner','reviewers','alex','g1'))
 await assertFails(read(alex,'private/admin'))
 await assertFails(read(byPassword('alex'),'reviewers/alex'))
 await assertFails(read(byPassword('alex'),'employers/other'))
 await assertFails(read(alex,'members/alex'))
 await assertSucceeds(read(alex,'employers/other'))
 await assertFails(begin(alex,'alex','suspensions','other','s1'))
 await assertFails(begin(stale,'owner','suspensions','alex','s1'))
 await assertFails(begin(owner,'owner','suspensions','owner','s1'))
 await assertSucceeds(begin(owner,'owner','suspensions','alex','s1'))
 await assertSucceeds(read(alex,'suspensions/alex'))
 await assertFails(read(alex,'candidates/alex'))
 await assertFails(read(alex,'employers/other'))
 await assertFails(end(alex,'alex','suspensions','alex','s1'))
 await assertSucceeds(end(owner,'owner','suspensions','alex','s1'))
 await assertSucceeds(read(alex,'candidates/alex'))
 await assertSucceeds(end(owner,'owner','reviewers','alex','g1'))
 await assertFails(read(alex,'employers/other'))
 const request={requested:serverTimestamp()}
 await assertFails(write(other,'deletionRequests/alex',request))
 await assertFails(write(account('alex',{auth_time:now-600}),'deletionRequests/alex',request))
 await assertSucceeds(write(alex,'deletionRequests/alex',request))
 await assertFails(write(alex,'deletionRequests/alex',request))
 await assertFails(read(other,'deletionRequests/alex'))
 await assertSucceeds(read(owner,'deletionRequests/alex'))
 console.log('Firestore identity and role boundaries passed')
 // Organization membership does not grant access to private candidate profiles.
 const org=account('business'),reviewer=account('reviewer')
 const orgPath='employers/business'
 const profile={company:'Example',area:'Branch',city:'Nellore',email:'business@example.test',
  review:'Pending',kind:'Company',contact:'Test Owner',mobile:'9000000000',address:'Example address',registration:'SHOP-1',designation:'Owner',relation:'Owner or director',terms:'2026-12-26',accepted:serverTimestamp(),submitted:serverTimestamp()}
 await assertSucceeds(write(org,orgPath,profile))
 await assertFails(decide(org,'business','business','Pending','Approved'))
 await assertSucceeds(begin(owner,'owner','reviewers','reviewer','g2'))
 await assertSucceeds(decide(reviewer,'reviewer','business','Pending','Under review'))
 await assertFails(decide(reviewer,'reviewer','business','Under review','Rejected'))
 await assertSucceeds(decide(reviewer,'reviewer','business','Under review','Rejected',{reason:'Confirm address'}))
 await assertSucceeds(write(org,orgPath,profile))
 const grant=orgPath+'/recruiters/alex@example.test'
 const data={company:'Example',added:serverTimestamp()}
 await assertFails(write(org,grant,data))
 await assertSucceeds(decide(reviewer,'reviewer','business','Pending','Approved'))
 await assertFails(write(alex,grant,data))
 await assertSucceeds(write(org,grant,data))
 const branch=orgPath+'/branches/east'
 await assertSucceeds(write(org,branch,{label:'East',city:'Nellore',area:'East Road',updated:serverTimestamp()}))
 await assertFails(read(alex,branch))
 await assertFails(read(other,grant))
 const candidate='candidates/other/submissions/1234'
 await assertSucceeds(read(alex,grant))
 await assertSucceeds(read(alex,orgPath+'/inbox/test'))
 await assertFails(read(other,orgPath+'/inbox/test'))
 await assertFails(read(alex,'employers/second/inbox/test'))
 await assertSucceeds(read(alex,candidate))
 await assertFails(read(alex,'candidates/other'))
 await assertFails(read(alex,'candidates/other/submissions/1235'))
 await assertSucceeds(decide(reviewer,'reviewer','business','Approved','Suspended',{reason:'Owner requested a pause'}))
 await assertFails(read(alex,candidate))
 await assertFails(read(org,candidate))
 await assertSucceeds(decide(reviewer,'reviewer','business','Suspended','Approved'))
 await assertSucceeds(deleteDoc(doc(org,grant)))
 await assertFails(read(alex,candidate))
 console.log('Employer verification, isolation, membership, suspension and removal passed')
 // The primary owner may approve their own business and listing. Added administrators may not.
 const listing=(uid,company)=>({title:'Shift',company,employer:uid,city:'Nellore',area:'Branch',category:1,min:2,pay:100,start:9,end:14,desc:'Duties',deadline:Timestamp.fromMillis(Date.now()+864e6),vacancies:1,days:['Mon','Tue'],experience:'None',education:'None',review:'Pending',open:false,created:serverTimestamp(),updated:serverTimestamp()})
 for(const [uid,db,allowed] of [['owner',owner,true],['reviewer',reviewer,false]]){
  const path='employers/'+uid,job='publishedJobs/'+(allowed?7001:7002),check=allowed?assertSucceeds:assertFails
  await assertSucceeds(write(db,path,{...profile,company:'Own '+uid,email:uid+'@example.test'}))
  await check(decide(db,uid,uid,'Pending','Approved',{label:'Own '+uid}))
  if(!allowed)await assertSucceeds(decide(owner,'owner',uid,'Pending','Approved',{label:'Own '+uid}))
  await assertSucceeds(write(db,job,listing(uid,'Own '+uid)))
  await check(decideJob(db,uid,job.split('/')[1],'Pending','Approved'))
 }
 console.log('Owner self-review allowed, administrator self-review refused')
}finally{await env.clearFirestore();await env.cleanup()}
