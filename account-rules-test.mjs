// Use firebase emulators:exec --only firestore --project demo-mokha "node account-rules-test.mjs"
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing'
import {doc,getDocFromServer,setDoc,updateDoc,serverTimestamp} from 'firebase/firestore'
import {readFileSync} from 'node:fs'
if(process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080')throw Error('Emulator only')
const env=await initializeTestEnvironment({projectId:'demo-mokha',firestore:{host:'127.0.0.1',port:8080,rules:readFileSync('firestore.rules','utf8')}})
const actor=uid=>env.authenticatedContext(uid,{email:uid+'@example.test',email_verified:true,firebase:{sign_in_provider:'google.com'}}).firestore()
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
 for(const role of ['admin','super_admin']){
  const id='test'+role
  await assertFails(setDoc(doc(actor(id),'users/'+id),profile(id,role)))
 }
 await assertSucceeds(setDoc(ref,profile('alex','candidate')))
 await assertSucceeds(setDoc(doc(actor('business'),'users/business'),profile('business','employer')))
 await assertSucceeds(updateDoc(ref,{lastLoginAt:serverTimestamp(),loginCount:2}))
 await assertFails(updateDoc(ref,{role:'admin'}))
 await assertFails(updateDoc(doc(actor('other'),'users/other'),{status:'active'}))
 await assertFails(getDocFromServer(doc(actor('legacy'),'users/other')))
 await assertFails(getDocFromServer(doc(a,'users/other')))
 await assertSucceeds(getDocFromServer(doc(root,'users/other')))
 await assertSucceeds(updateDoc(doc(root,'users/other'),{status:'active'}))
 await assertFails(setDoc(doc(a,'mobileVerification/alex'),{uid:'alex',mobileNumber:'9000000000',verified:true,otpExpires:serverTimestamp(),attemptCount:0,createdAt:serverTimestamp()}))
 const candidateRef=doc(a,'candidates/alex')
 const candidateProfile={userId:'alex',email:'alex@example.test',mobileNumber:'',mobileVerified:false,status:'incomplete',createdAt:serverTimestamp(),updatedAt:serverTimestamp()}
 await assertFails(setDoc(candidateRef,{...candidateProfile,mobileVerified:true}))
 await assertSucceeds(setDoc(candidateRef,candidateProfile))
 await assertFails(updateDoc(candidateRef,{mobileVerified:true,updatedAt:serverTimestamp()}))

 const legacyActor=actor('legacycandidate')
 await assertSucceeds(setDoc(doc(legacyActor,'users/legacycandidate'),profile('legacycandidate','candidate')))
 await assertSucceeds(setDoc(doc(legacyActor,'candidates/legacycandidate'),{
  mobile:'',experience:'Fresher',contact:'Test Candidate',dob:'2004-01-01',city:'Nellore',
  college:'',skills:'',bio:'',week:{Mon:[960,1320],Tue:[960,1320]},resumeName:''
 }))
 const aged=years=>({mobile:'',experience:'Experienced',contact:'Age check',dob:(new Date().getUTCFullYear()-years)+'-01-01',city:'Nellore',
  college:'',skills:'',bio:'',week:{Mon:[960,1320],Tue:[960,1320]},resumeName:''})
 await assertSucceeds(setDoc(doc(legacyActor,'candidates/legacycandidate'),aged(45)))
 await assertFails(setDoc(doc(legacyActor,'candidates/legacycandidate'),aged(17)))
 console.log('19 account, legacy candidate, age and phone-verification checks passed')
} finally {await env.cleanup()}
