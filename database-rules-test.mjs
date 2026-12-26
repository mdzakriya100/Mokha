// Emulator only. Covers the record rules in DATABASE_SCHEMA.md with fictional data.
import {readFileSync} from 'node:fs'
import {initializeTestEnvironment} from '@firebase/rules-unit-testing'
import {doc,setDoc,getDoc,getDocs,updateDoc,deleteDoc,collection,query,where,orderBy,limit,writeBatch,serverTimestamp as now,Bytes,Timestamp,setLogLevel} from 'firebase/firestore'
import {newId,entry,decide,decideJob,begin,end} from './rules-helpers.mjs'
if(process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080')throw Error('Emulator only')
setLogLevel('silent')
const env=await initializeTestEnvironment({projectId:'demo-database',firestore:{host:'127.0.0.1',port:8080,rules:readFileSync('firestore.rules','utf8')}})
const as=uid=>env.authenticatedContext(uid,{email:uid+'@example.test',email_verified:true,auth_time:Math.floor(Date.now()/1000),firebase:{sign_in_provider:'google.com'}}).firestore()
const anon=env.unauthenticatedContext().firestore()
let count=0;const wrong=[]
async function check(want,label,fn){
 count++
 let got='allowed'
 try{await fn()}catch(e){got=e.code==='permission-denied'?'denied':'error '+(e.code||e.message)}
 if(got!==want)wrong.push(label+': expected '+want+', got '+got)
}
const yes=(l,f)=>check('allowed',l,f),no=(l,f)=>check('denied',l,f)
const old=Timestamp.fromMillis(1766700000000)
const prof=(o={})=>({mobile:'9876543210',experience:'Fresher',contact:'Asha',city:'Nellore',college:'',skills:'',bio:'',week:{Mon:[960,1320],Tue:[960,1320]},resumeName:'',created:now(),updated:now(),...o})
const biz=(id,review,o={})=>({company:'Example',area:'Centre',email:id+'@example.test',review,kind:'Company',contact:'Ravi',mobile:'9876543210',city:'Nellore',site:'',submitted:now(),...o})
const job=(o={})=>({title:'Shift',company:'Example',employer:'boss',city:'Nellore',area:'Centre',category:1,min:2,pay:125,start:17,end:22,desc:'Serve',review:'Pending',open:false,created:now(),updated:now(),...o})
const live=o=>job({review:'Approved',open:true,...o})
const pdf={pdf:Bytes.fromUint8Array(new Uint8Array([37,80,68,70,45,49]))}
try{
 await env.clearFirestore()
 await env.withSecurityRulesDisabled(async c=>{
  const d=c.firestore(),put=(p,v)=>setDoc(doc(d,p),v)
  await put('private/admin',{owner:'owner@example.test'})
  await put('employers/boss',biz('boss','Approved'));await put('employers/newbiz',biz('newbiz','Pending'))
  await put('employers/chain',biz('chain','Approved'))
  await put('publishedJobs/5000',live());await put('publishedJobs/5001',job())
  for(let i=0;i<30;i++)await put('publishedJobs/'+(6000+i),live({employer:'chain'}))
  // Records written before this release have no timestamps or audit reference.
  const {submitted,...legacyBiz}=biz('legacy','Pending');await put('employers/legacy',legacyBiz)
  const {created,updated,...legacyProfile}=prof();await put('candidates/older',legacyProfile)
  await put('candidates/victim',prof());await put('candidates/victim/savedJobs/5000',{job:5000,saved:old})
  for(const u of ['rev','bad'])await put('members/'+u,{email:u+'@example.test',name:u})
  for(const u of ['asha','older'])await put('users/'+u,{uid:u,email:u+'@example.test',role:'candidate',status:'active'})
 })
 const a=as('asha'),b=as('boss'),o=as('owner'),x=as('mallory'),rv=as('rev')
 const account=role=>({uid:'mallory',email:'mallory@example.test',role,status:'active',emailVerified:true,createdAt:now(),lastLoginAt:now(),loginCount:1})

 // Identity and private data
 await no('self-assigned admin role',()=>setDoc(doc(x,'users/mallory'),account('super_admin')))
 await yes('ordinary account',()=>setDoc(doc(x,'users/mallory'),account('candidate')))
 await no('duplicate account write',()=>setDoc(doc(x,'users/mallory'),account('employer')))
 await no('own status change',()=>updateDoc(doc(x,'users/mallory'),{status:'active',role:'employer'}))
 await no('read another profile',()=>getDoc(doc(x,'candidates/victim')))
 await no('list candidates',()=>getDocs(collection(x,'candidates')))
 await no('signed-out profile read',()=>getDoc(doc(anon,'candidates/victim')))
 await no('removed roles collection',()=>getDocs(collection(a,'roles')))
 await no('removed shared resume files',()=>setDoc(doc(a,'candidates/asha/resumeFiles/x'),{fileId:'x',public:true}))

 // Candidate records and server timestamps
 await no('profile without timestamps',()=>{const {created,updated,...p}=prof();return setDoc(doc(a,'candidates/asha'),p)})
 await no('profile with client-chosen time',()=>setDoc(doc(a,'candidates/asha'),prof({created:old})))
 await yes('register with resume',()=>{const w=writeBatch(a);w.set(doc(a,'candidates/asha/files/resume'),pdf);w.set(doc(a,'candidates/asha'),prof({resumeName:'cv.pdf'}));return w.commit()})
 await yes('edit keeps creation time',async()=>{const p=(await getDoc(doc(a,'candidates/asha'))).data();await setDoc(doc(a,'candidates/asha'),{...p,bio:'Hi',updated:now()})})
 await no('creation time rewritten',()=>setDoc(doc(a,'candidates/asha'),prof()))
 await yes('older profile gains timestamps',()=>setDoc(doc(as('older'),'candidates/older'),prof()))
 await no('stored birth date',()=>setDoc(doc(a,'candidates/asha'),prof({dob:'2000-01-01'})))
 const alert={term:'',city:'Nellore',pay:0,category:0,shift:'Any shift',maxdays:7}
 await yes('job alert',()=>setDoc(doc(a,'candidates/asha/alerts/search'),{...alert,updated:now()}))
 await yes('job alert with type',()=>setDoc(doc(a,'candidates/asha/alerts/search'),{...alert,tag:'remote',updated:now()}))
 await no('job alert with unknown type',()=>setDoc(doc(a,'candidates/asha/alerts/search'),{...alert,tag:'other',updated:now()}))
 await no('job alert without time',()=>setDoc(doc(a,'candidates/asha/alerts/search'),alert))

 // Saved jobs
 const keep=(db,uid,id,data)=>setDoc(doc(db,'candidates/'+uid+'/savedJobs/'+id),data||{job:id,saved:now()})
 await yes('save a job',()=>keep(a,'asha',5000))
 await no('save the same job twice',()=>keep(a,'asha',5000))
 await no('save a job that does not exist',()=>keep(a,'asha',5999))
 await no('saved record with a different job',()=>keep(a,'asha',5001,{job:5000,saved:now()}))
 await no('saved record with client time',()=>keep(a,'asha',5001,{job:5001,saved:old}))
 await no('save into another account',()=>keep(x,'asha',5001))
 await no("read another person's saved jobs",()=>getDocs(collection(x,'candidates/victim/savedJobs')))
 await yes('list own saved jobs',()=>getDocs(query(collection(a,'candidates/asha/savedJobs'),orderBy('saved','desc'),limit(100))))
 await yes('remove a saved job',()=>deleteDoc(doc(a,'candidates/asha/savedJobs/5000')))

 // Applications
 const S='candidates/asha/submissions/5000',I='employers/boss/inbox/asha_5000'
 const sub={job:5000,practice:false,employer:'boss',title:'Shift',company:'Example',name:'Asha',email:'asha@example.test',days:['Mon','Tue'],letter:'',attached:true,status:'Applied',created:now(),updated:now()}
 const apply=pointer=>{const w=writeBatch(a);w.set(doc(a,S+'/files/resume'),pdf);w.set(doc(a,S),sub);w.set(doc(a,I),pointer);return w.commit()}
 await no('application pointer without time',()=>apply({uid:'asha',job:'5000'}))
 await yes('apply',()=>apply({uid:'asha',job:'5000',created:now()}))
 await no('apply twice',()=>apply({uid:'asha',job:'5000',created:now()}))
 await yes('employer opens application',async()=>{await getDocs(query(collection(b,'employers/boss/inbox'),orderBy('created','desc'),limit(100)));await getDoc(doc(b,S));await getDoc(doc(b,S+'/files/resume'))})
 await no('stranger opens application',()=>getDoc(doc(x,S)))
 await yes('schedule interview',()=>updateDoc(doc(b,S),{status:'Interview',meeting:'2027-01-05 10:00 IST',updated:now()}))
 await yes('withdraw',()=>{const w=writeBatch(a);w.update(doc(a,S),{status:'Withdrawn',updated:now()});w.delete(doc(a,I));w.delete(doc(a,S+'/files/resume'));return w.commit()})

 // Employers and listings
 await yes('register business',()=>setDoc(doc(as('shop'),'employers/shop'),biz('shop','Pending')))
 await no('business supplies its own audit reference',()=>setDoc(doc(as('shop2'),'employers/shop2'),biz('shop2','Pending',{audit:'x'})))
 await no('business self-approval',()=>decide(as('newbiz'),'newbiz','newbiz','Pending','Approved'))
 await yes('post a job',()=>setDoc(doc(b,'publishedJobs/7000'),job()))
 await yes('post a job with types',()=>setDoc(doc(b,'publishedJobs/7002'),job({tags:['weekend','remote']})))
 for(const [label,tags] of [['unknown',['verified']],['repeated',['remote','remote']],['text','remote']])
  await no('post with '+label+' type',()=>setDoc(doc(b,'publishedJobs/7001'),job({tags})))
 await no('employer changes types after posting',()=>updateDoc(doc(b,'publishedJobs/7002'),{tags:['student'],updated:now()}))
 await no('post with client time',()=>setDoc(doc(b,'publishedJobs/7001'),job({created:old})))
 await no('post as already approved',()=>setDoc(doc(b,'publishedJobs/7001'),live()))
 await no('employer publishes own job',()=>decideJob(b,'boss',5001,'Pending','Approved'))
 await yes('visitor lists open jobs',()=>getDocs(query(collection(anon,'publishedJobs'),where('open','==',true),orderBy('created','desc'),limit(100))))
 await no('visitor lists all jobs',()=>getDocs(collection(anon,'publishedJobs')))
 await yes('employer lists own jobs',()=>getDocs(query(collection(b,'publishedJobs'),where('employer','==','boss'),orderBy('created','desc'),limit(100))))
 await yes('employer closes own job',()=>updateDoc(doc(b,'publishedJobs/5000'),{review:'Closed',open:false,updated:now()}))

 // Audit log: nothing happens without an entry, and no entry without the change
 await no('grant admin without entry',()=>setDoc(doc(o,'reviewers/rev'),{email:'rev@example.test',added:now(),audit:'grant1'}))
 await no('make self admin',()=>begin(x,'mallory','reviewers','mallory','grant0'))
 await yes('grant admin',()=>begin(o,'owner','reviewers','rev','grant1'))
 await no('approve without entry',()=>updateDoc(doc(rv,'employers/newbiz'),{review:'Approved',reason:'',audit:newId(rv),checkedBy:'rev',checkedAt:now()}))
 await no('publish without entry',()=>updateDoc(doc(rv,'publishedJobs/5001'),{review:'Approved',open:true,audit:newId(rv),updated:now()}))
 await no('entry without the change',()=>setDoc(doc(rv,'auditLogs/forged'),entry('rev','employer.review','newbiz','Example','Pending','Approved')))
 await no('entry naming someone else',()=>{const w=writeBatch(rv);w.update(doc(rv,'employers/newbiz'),{review:'Approved',reason:'',audit:'forged',checkedBy:'rev',checkedAt:now()});w.set(doc(rv,'auditLogs/forged'),entry('owner','employer.review','newbiz','Example','Pending','Approved'));return w.commit()})
 await no('entry with a wrong previous state',()=>decide(rv,'rev','newbiz','Rejected','Approved'))
 await no('entry with a wrong company name',()=>decide(rv,'rev','newbiz','Pending','Approved',{label:'Other'}))
 await yes('admin approves employer',()=>decide(rv,'rev','newbiz','Pending','Approved'))
 await yes('admin approves older employer record',()=>decide(rv,'rev','legacy','Pending','Approved'))
 await yes('admin publishes job',()=>decideJob(rv,'rev',5001,'Pending','Approved'))
 await no('admin changes pay while reviewing',()=>updateDoc(doc(rv,'publishedJobs/5001'),{pay:1,updated:now()}))
 await no('hide a job of another employer under a suspension',()=>decide(rv,'rev','chain','Approved','Suspended',{reason:'Example pause',extra:(w,audit)=>w.update(doc(rv,'publishedJobs/5001'),{review:'Hidden',open:false,audit,updated:now()})}))
 await yes('suspend employer and hide 30 listings',()=>decide(rv,'rev','chain','Approved','Suspended',{reason:'Example pause',extra:(w,audit)=>{for(let i=0;i<30;i++)w.update(doc(rv,'publishedJobs/'+(6000+i)),{review:'Hidden',open:false,audit,updated:now()})}}))
 await no('suspended employer posts',()=>setDoc(doc(as('chain'),'publishedJobs/7100'),job({employer:'chain'})))
 await yes('suspend account',()=>begin(o,'owner','suspensions','bad','susp1'))
 await no('restore without entry',()=>deleteDoc(doc(o,'suspensions/bad')))
 await yes('restore account',()=>end(o,'owner','suspensions','bad','susp1'))
 await yes('suspend the same account again',()=>begin(o,'owner','suspensions','bad','susp2'))
 await no('admin reads the log',()=>getDocs(collection(rv,'auditLogs')))
 await yes('owner reads the log',async()=>{
  const list=await getDocs(query(collection(o,'auditLogs'),orderBy('at','desc'),limit(100)))
  if(list.size!==8)throw Error('expected 8 entries, found '+list.size)
 })
 await no('owner edits an entry',()=>updateDoc(doc(o,'auditLogs/grant1'),{label:'x'}))
 await no('owner deletes an entry',()=>deleteDoc(doc(o,'auditLogs/grant1')))
 await no('revoke admin without entry',()=>deleteDoc(doc(o,'reviewers/rev')))
 await yes('revoke admin',()=>end(o,'owner','reviewers','rev','grant1'))
 await no('former admin reviews',()=>decide(rv,'rev','shop','Pending','Approved'))
}finally{await env.clearFirestore();await env.cleanup()}
if(wrong.length){console.error(wrong.join('\n'));process.exit(1)}
console.log(count+' database rule checks passed')