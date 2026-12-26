// Only run against the disposable Firestore emulator. No service credentials.
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing'
import {doc,getDocFromServer,setDoc,updateDoc,deleteDoc,serverTimestamp} from 'firebase/firestore'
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
  await write(db,'members/reviewer',{email:'reviewer@example.test'})
  await write(db,'candidates/other/submissions/1234',{employer:'business',practice:false,status:'Applied'})
  await write(db,'candidates/other/submissions/1235',{employer:'second',practice:false,status:'Applied'})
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
 // Organization membership does not grant access to private candidate profiles.
 const org=account('business'),reviewer=account('reviewer')
 const orgPath='employers/business'
 const profile={company:'Example',area:'Branch',city:'Nellore',email:'business@example.test',
  review:'Pending',kind:'Company',contact:'Test Owner',mobile:'9000000000',address:'Example address',registration:''}
 const decision=(review,reason='')=>({review,reason,checkedBy:'reviewer',checkedAt:serverTimestamp()})
 await assertSucceeds(write(org,orgPath,profile))
 await assertFails(updateDoc(doc(org,orgPath),decision('Approved')))
 await assertSucceeds(write(owner,'reviewers/reviewer',{email:'reviewer@example.test',added:serverTimestamp()}))
 await assertSucceeds(updateDoc(doc(reviewer,orgPath),decision('Under review')))
 await assertFails(updateDoc(doc(reviewer,orgPath),decision('Rejected')))
 await assertSucceeds(updateDoc(doc(reviewer,orgPath),decision('Rejected','Confirm address')))
 await assertSucceeds(write(org,orgPath,profile))
 const grant=orgPath+'/recruiters/alex@example.test'
 const data={company:'Example',added:serverTimestamp()}
 await assertFails(write(org,grant,data))
 await assertSucceeds(updateDoc(doc(reviewer,orgPath),decision('Approved')))
 await assertFails(write(alex,grant,data))
 await assertSucceeds(write(org,grant,data))
 const branch=orgPath+'/branches/east'
 await assertSucceeds(write(org,branch,{label:'East',city:'Nellore',area:'East Road'}))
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
 await assertSucceeds(updateDoc(doc(reviewer,orgPath),decision('Suspended','Owner requested a pause')))
 await assertFails(read(alex,candidate))
 await assertFails(read(org,candidate))
 await assertSucceeds(updateDoc(doc(reviewer,orgPath),decision('Approved')))
 await assertSucceeds(deleteDoc(doc(org,grant)))
 await assertFails(read(alex,candidate))
 console.log('Employer verification, isolation, membership, suspension and removal passed')
 // The primary owner may approve their own business and listing. Added administrators may not.
 const listing=(uid,company)=>({title:'Shift',company,employer:uid,city:'Nellore',area:'Branch',category:1,min:2,pay:100,start:9,end:14,desc:'Duties',review:'Pending',open:false})
 for(const [uid,db,allowed] of [['owner',owner,true],['reviewer',reviewer,false]]){
  const path='employers/'+uid,job='publishedJobs/'+(allowed?7001:7002),check=allowed?assertSucceeds:assertFails
  await assertSucceeds(write(db,path,{...profile,company:'Own '+uid,email:uid+'@example.test'}))
  await check(updateDoc(doc(db,path),{review:'Approved',reason:'',checkedBy:uid,checkedAt:serverTimestamp()}))
  if(!allowed)await assertSucceeds(updateDoc(doc(owner,path),{review:'Approved',reason:'',checkedBy:'owner',checkedAt:serverTimestamp()}))
  await assertSucceeds(write(db,job,listing(uid,'Own '+uid)))
  await check(updateDoc(doc(db,job),{review:'Approved',open:true}))
 }
 console.log('Owner self-review allowed, administrator self-review refused')
}finally{await env.clearFirestore();await env.cleanup()}
