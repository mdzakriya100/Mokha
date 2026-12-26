// Use firebase emulators:exec --only firestore --project demo-mokha "node account-rules-test.mjs"
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing'
import {doc,getDocFromServer,setDoc,updateDoc,serverTimestamp} from 'firebase/firestore'
import {readFileSync} from 'node:fs'
if(process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080')throw Error('Emulator only')
const env=await initializeTestEnvironment({projectId:'demo-mokha',firestore:{host:'127.0.0.1',port:8080,rules:readFileSync('firestore.rules','utf8')}})
const actor=(uid,days=0)=>env.authenticatedContext(uid,{email:uid+'@example.test',email_verified:true,auth_time:Math.floor(Date.now()/1000)-days*86400,firebase:{sign_in_provider:'google.com'}}).firestore()
const profile=(uid,role)=>({uid,email:uid+'@example.test',role,status:'active',emailVerified:true,createdAt:serverTimestamp(),lastLoginAt:serverTimestamp(),loginCount:1})
try {
 await env.clearFirestore()
 await env.withSecurityRulesDisabled(async c=>{
  const db=c.firestore()
  await setDoc(doc(db,'private/admin'),{owner:'owner@example.test'})
  await setDoc(doc(db,'users/legacy'),profile('legacy','admin'))
  await setDoc(doc(db,'users/other'),{...profile('other','candidate'),status:'suspended'})
 })
 const a=actor('alex'),ref=doc(a,'users/alex'),root=actor('owner')
 for(const role of ['admin','ADMIN','super_admin','guest','owner']){
  const id='test'+role
  await assertFails(setDoc(doc(actor(id),'users/'+id),profile(id,role)))
 }
 const photo='https://lh3.googleusercontent.com/a/example'
 for(const bad of [{photoUrl:'https://example.test/x.png'},{photoUrl:'https://googleusercontent.com.example.test/x'},{displayName:'x'.repeat(161)},{googleId:'1'},{email:'other@example.test'},{uid:'other'},{status:'suspended'}])
  await assertFails(setDoc(ref,{...profile('alex','candidate'),...bad}))
 await assertSucceeds(setDoc(ref,{...profile('alex','candidate'),displayName:'Alex',photoUrl:photo}))
 // A sign-in lasts 30 days, or 7 days for staff access.
 const mine=days=>getDocFromServer(doc(actor('alex',days),'users/alex')),staff=days=>getDocFromServer(doc(actor('owner',days),'private/admin'))
 await assertSucceeds(mine(29));await assertFails(mine(31));await assertSucceeds(staff(6));await assertFails(staff(8))
 await assertSucceeds(setDoc(doc(actor('business'),'users/business'),profile('business','employer')))
 await assertFails(updateDoc(ref,{lastLoginAt:serverTimestamp(),loginCount:2}))
 await assertFails(updateDoc(ref,{role:'admin'}))
 await assertFails(updateDoc(doc(actor('other'),'users/other'),{status:'active'}))
 await assertFails(getDocFromServer(doc(actor('legacy'),'users/other')))
 await assertFails(getDocFromServer(doc(a,'users/other')))
 await assertSucceeds(getDocFromServer(doc(root,'users/other')))
 await assertFails(updateDoc(doc(root,'users/other'),{status:'active'}))
 await assertFails(setDoc(doc(a,'mobileVerification/alex'),{uid:'alex',mobileNumber:'9000000000',verified:true,otpExpires:serverTimestamp(),attemptCount:0,createdAt:serverTimestamp()}))
 const candidateRef=doc(a,'candidates/alex')
 const candidateProfile={userId:'alex',email:'alex@example.test',mobileNumber:'',mobileVerified:false,status:'incomplete',createdAt:serverTimestamp(),updatedAt:serverTimestamp()}
 await assertFails(setDoc(candidateRef,{...candidateProfile,mobileVerified:true}))
 await assertFails(setDoc(candidateRef,candidateProfile))

 const legacyActor=actor('legacycandidate')
 await assertSucceeds(setDoc(doc(legacyActor,'users/legacycandidate'),profile('legacycandidate','candidate')))
 await assertSucceeds(setDoc(doc(legacyActor,'candidates/legacycandidate'),{
  mobile:'',experience:'Fresher',contact:'Test Candidate',city:'Nellore',
  college:'',skills:'',bio:'',week:{Mon:[960,1320],Tue:[960,1320]},resumeName:'',terms:'2026-12-26',accepted:serverTimestamp(),created:serverTimestamp(),updated:serverTimestamp()
 }))
 await assertFails(setDoc(doc(legacyActor,'candidates/legacycandidate'),{
  mobile:'',experience:'Fresher',contact:'Test Candidate',dob:'2004-01-01',city:'Nellore',
  college:'',skills:'',bio:'',week:{Mon:[960,1320],Tue:[960,1320]},resumeName:'',terms:'2026-12-26',accepted:serverTimestamp(),created:serverTimestamp(),updated:serverTimestamp()
 }))
 console.log('Account, candidate profile, birth-date and phone-verification checks passed')
} finally {await env.cleanup()}
