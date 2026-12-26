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
const agreed=()=>({terms:'2026-12-26',accepted:now()})
const biz=(id,review,o={})=>({designation:'Owner',relation:'Owner or director',proof:'Shop open for four years',...agreed(),company:'Example',area:'Centre',email:id+'@example.test',review,kind:'Company',contact:'Ravi',mobile:'9876543210',city:'Nellore',site:'',submitted:now(),...o})
const inDays=n=>Timestamp.fromMillis(Date.now()+n*864e5)
const week=['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const details={deadline:inDays(30),vacancies:2,days:week,experience:'None',education:'None'}
const oldJob=(o={})=>({title:'Shift',company:'Example',employer:'boss',city:'Nellore',area:'Centre',category:1,min:2,pay:125,start:17,end:22,desc:'Serve',review:'Pending',open:false,created:now(),updated:now(),...o})
const job=o=>oldJob({...details,...o})
const live=o=>job({review:'Approved',open:true,...o})
const pdf={pdf:Bytes.fromUint8Array(new Uint8Array([37,80,68,70,45,49]))}
try{
 await env.clearFirestore()
 await env.withSecurityRulesDisabled(async c=>{
  const d=c.firestore(),put=(p,v)=>setDoc(doc(d,p),v)
  await put('private/admin',{owner:'owner@example.test'})
  await put('employers/boss',biz('boss','Approved'));await put('employers/newbiz',biz('newbiz','Pending'))
  await put('employers/chain',biz('chain','Approved'))
  await put('publishedJobs/5000',live());await put('publishedJobs/5100',oldJob({review:'Approved',open:true}))
  await put('publishedJobs/5101',live({deadline:inDays(-1)}));await put('publishedJobs/5102',job({deadline:inDays(-1)}));await put('publishedJobs/5103',live({days:['Tue','Sat','Sun']}));await put('publishedJobs/5104',live({employer:'owner'}));await put('publishedJobs/5105',live({employer:'rev'}));await put('publishedJobs/5001',job())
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
 await no('profile with client-chosen time',()=>setDoc(doc(a,'candidates/asha'),prof({created:old,...agreed()})))
 await no('register without accepting the rules',()=>setDoc(doc(a,'candidates/asha'),prof()))
 await no('register with a chosen acceptance time',()=>setDoc(doc(a,'candidates/asha'),prof({...agreed(),accepted:old})))
 await yes('register with resume',()=>{const w=writeBatch(a);w.set(doc(a,'candidates/asha/files/resume'),pdf);w.set(doc(a,'candidates/asha'),prof({resumeName:'cv.pdf',...agreed()}));return w.commit()})
 await yes('edit keeps creation time',async()=>{const p=(await getDoc(doc(a,'candidates/asha'))).data();await setDoc(doc(a,'candidates/asha'),{...p,bio:'Hi',updated:now()})})
 const mine=async o=>{const p=(await getDoc(doc(a,'candidates/asha'))).data();await setDoc(doc(a,'candidates/asha'),{...p,...o,updated:now()})}
 await yes('every optional profile detail',()=>mine({level:'Degree',student:true,course:'B.Com',specialization:'Accounts',gradYear:2027,categories:[1,2,3,4,5],places:['Nellore','Pune'],payMin:120,minDays:2,maxHours:30,shifts:['Morning','Evening'],joining:'Immediately',languages:['Telugu','English'],certifications:'Tally',history:'Shop helper'}))
 for(const [label,o] of [['an unknown level',{level:'PhD'}],['a text year',{gradYear:'2027'}],['zero pay',{payMin:0}],['too many hours',{maxHours:80}],['six cities',{places:['Nellore','Pune','Delhi','Kochi','Noida','Jaipur']}],['an unknown city',{places:['Paris']}],['a repeated category',{categories:[1,1]}],['an unknown language',{languages:['X']}],['a long history',{history:'x'.repeat(601)}],['a changed acceptance',{terms:'2027-01-01'}],['an unknown field',{phoneVerified:true}]])
  await no('profile with '+label,()=>mine(o))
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
 for(const [label,o] of [['no accepted rules',{accepted:old}],['no way to check it',{proof:''}],['no job title',{designation:''}],['an unknown role',{relation:'Friend'}],['a wrong GSTIN',{gstin:'123'}],['a wrong CIN',{cin:'ABC'}],['an unknown industry',{industry:'x'}],['too many openings',{openings:1001}],['long proof',{proof:'x'.repeat(301)}],['an unknown field',{verified:true}],['an approved state',{review:'Approved'}]])
  await no('register business with '+label,()=>setDoc(doc(as('shop3'),'employers/shop3'),biz('shop3','Pending',o)))
 const send=(uid,o={},file=pdf)=>{const db=as(uid),w=writeBatch(db);if(file)w.set(doc(db,'employers/'+uid+'/files/proof'),file);w.set(doc(db,'employers/'+uid),biz(uid,'Pending',o));return w.commit()}
 await yes('register with every detail and a document',()=>send('shop3',{proof:'',document:'licence.pdf',gstin:'29ABCDE1234F1Z5',cin:'U12345KA2020PTC123456',industry:'Retail',size:'1 to 10',about:'Shop',headquarters:'Nellore',places:['Nellore'],categories:[4],openings:3,frequency:'Every month',workforce:'Students'}))
 await no('document without a new submission',()=>setDoc(doc(as('shop3'),'employers/shop3/files/proof'),pdf))
 await no('document that is not named in the form',()=>send('shop4'))
 await no('oversized document',()=>send('shop4',{document:'big.pdf'},{pdf:Bytes.fromUint8Array(new Uint8Array(655361))}))
 await yes('employer opens own document',()=>getDoc(doc(as('shop3'),'employers/shop3/files/proof')))
 await no('stranger opens a document',()=>getDoc(doc(x,'employers/shop3/files/proof')))
 await no('signed-out visitor opens a document',()=>getDoc(doc(anon,'employers/shop3/files/proof')))
 await no('employer deletes evidence during review',()=>deleteDoc(doc(as('shop3'),'employers/shop3/files/proof')))
 await no('employer edits a pending application',()=>send('shop3',{document:'other.pdf'}))
 await no('business self-approval',()=>decide(as('newbiz'),'newbiz','newbiz','Pending','Approved'))
 await yes('post a job',()=>setDoc(doc(b,'publishedJobs/7000'),job()))
 await yes('post a job with types',()=>setDoc(doc(b,'publishedJobs/7002'),job({tags:['weekend','remote']})))
 for(const [label,tags] of [['unknown',['verified']],['repeated',['remote','remote']],['text','remote']])
  await no('post with '+label+' type',()=>setDoc(doc(b,'publishedJobs/7001'),job({tags})))
 await no('employer changes types after posting',()=>updateDoc(doc(b,'publishedJobs/7002'),{tags:['student'],updated:now()}))
 await no('post with client time',()=>setDoc(doc(b,'publishedJobs/7001'),job({created:old})))
 await no('post as already approved',()=>setDoc(doc(b,'publishedJobs/7001'),live()))
 // Details added in Phase 6 are required on new jobs and checked by the rules
 await yes('post with every detail',()=>setDoc(doc(b,'publishedJobs/7003'),job({about:'A small shop',eligibility:'Any',skills:'Billing',benefits:'Meals'})))
 await no('post without details',()=>setDoc(doc(b,'publishedJobs/7001'),oldJob()))
 for(const [label,o] of [['a past deadline',{deadline:inDays(-1)}],['a deadline after 92 days',{deadline:inDays(100)}],['a text deadline',{deadline:'2027-01-01'}],['no vacancies',{vacancies:0}],['too many vacancies',{vacancies:501}],
  ['fewer working days than the minimum',{days:['Mon']}],['a repeated day',{days:['Mon','Mon']}],['an unknown day',{days:['Mon','Funday']}],['an unknown experience',{experience:'Lots'}],['an unknown education',{education:'PhD'}],
  ['a long description',{about:'x'.repeat(601)}],['long benefits',{benefits:'x'.repeat(301)}],['an unknown field',{phone:'1'}]])
  await no('post with '+label,()=>setDoc(doc(b,'publishedJobs/7001'),job(o)))
 await no('employer extends a deadline',()=>updateDoc(doc(b,'publishedJobs/7003'),{deadline:inDays(60),updated:now()}))
 // Expiry
 await yes('visitor opens a current job',()=>getDoc(doc(anon,'publishedJobs/5103')))
 await yes('visitor opens an older job without a deadline',()=>getDoc(doc(anon,'publishedJobs/5100')))
 await no('visitor opens an expired job',()=>getDoc(doc(anon,'publishedJobs/5101')))
 await yes('employer opens own expired job',()=>getDoc(doc(b,'publishedJobs/5101')))
 await no('publish an expired job',()=>decideJob(o,'owner',5102,'Pending','Approved'))
 const applyTo=(id,on)=>{const w=writeBatch(a);w.set(doc(a,'candidates/asha/submissions/'+id),{...sub,job:id,attached:false,days:on});w.set(doc(a,'employers/boss/inbox/asha_'+id),{uid:'asha',job:String(id),created:now()});return w.commit()}
 await no('apply after the deadline',()=>applyTo(5101,['Mon','Tue']))
 await no('apply for days the job does not run',()=>applyTo(5103,['Mon','Tue']))
 await yes('apply to an older job',()=>applyTo(5100,['Mon','Tue']))
 // Reports
 const report=(o={})=>({job:5103,uid:'asha',employer:'boss',title:'Shift',reason:'Asks for money',details:'',status:'Open',created:now(),...o})
 const tell=(db,id,data)=>setDoc(doc(db,'jobReports/'+id),data)
 await yes('look for own earlier report',()=>getDoc(doc(a,'jobReports/5103_asha')))
 await no('signed-out report',()=>tell(anon,'5103_asha',report()))
 for(const [label,id,o] of [['for someone else','5103_mallory',{uid:'mallory'}],['under another ID','5103_x',{}],['with a wrong title','5103_asha',{title:'Other'}],['with a wrong employer','5103_asha',{employer:'chain'}],['with an unknown reason','5103_asha',{reason:'x'}],
  ['with long details','5103_asha',{details:'x'.repeat(301)}],['already handled','5103_asha',{status:'Handled'}],['with client time','5103_asha',{created:old}],['about a hidden job','5102_asha',{job:5102}],['about a missing job','5999_asha',{job:5999}]])
  await no('report '+label,()=>tell(a,id,report(o)))
 await yes('report a job',()=>tell(a,'5103_asha',report()))
 await no('report the same job twice',()=>tell(a,'5103_asha',report()))
 await no('report own job',()=>tell(b,'5103_boss',report({uid:'boss'})))
 await yes('report a job of an administrator',()=>tell(a,'5105_asha',report({job:5105,employer:'rev'})))
 await no('employer reads reports',()=>getDocs(collection(b,'jobReports')))
 await no("read another person's report",()=>getDoc(doc(x,'jobReports/5103_asha')))
 await no('reporter lists reports',()=>getDocs(query(collection(a,'jobReports'),where('uid','==','asha'))))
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
 const handle=(db,uid,id,label='Shift')=>{const w=writeBatch(db),audit=newId(db);w.update(doc(db,'jobReports/'+id),{status:'Handled',audit});w.set(doc(db,'auditLogs/'+audit),entry(uid,'report.close',id,label,'Open','Handled'));return w.commit()}
 await yes('admin lists open reports',()=>getDocs(query(collection(rv,'jobReports'),where('status','==','Open'),limit(100))))
 await no('handle a report without entry',()=>updateDoc(doc(rv,'jobReports/5103_asha'),{status:'Handled',audit:newId(rv)}))
 await no('member handles a report',()=>handle(x,'mallory','5103_asha'))
 await no('admin handles a report about own job',()=>handle(rv,'rev','5105_asha'))
 await no('admin changes a report',()=>updateDoc(doc(rv,'jobReports/5103_asha'),{reason:'Already filled'}))
 await yes('admin handles a report',()=>handle(rv,'rev','5103_asha'))
 await no('handle a report twice',()=>handle(rv,'rev','5103_asha'))
 await no('admin deletes a report',()=>deleteDoc(doc(rv,'jobReports/5103_asha')))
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
  if(list.size!==9)throw Error('expected 9 entries, found '+list.size)
 })
 // More information, decision history and private documents
 await yes('admin opens a document',()=>getDoc(doc(rv,'employers/shop3/files/proof')))
 await no('ask for more without a reason',()=>decide(rv,'rev','shop3','Pending','More information needed'))
 await yes('ask for more information',()=>decide(rv,'rev','shop3','Pending','More information needed',{reason:'Send the licence'}))
 await no('job from an unapproved employer',()=>setDoc(doc(as('shop3'),'publishedJobs/7200'),job({employer:'shop3'})))
 await yes('employer answers with a new submission',()=>send('shop3',{document:'licence.pdf'}))
 const history=db=>getDocs(query(collection(db,'auditLogs'),where('action','==','employer.review'),where('target','==','shop3'),limit(100)))
 await yes('admin reads earlier decisions of an employer',async()=>{const r=await history(rv);if(r.size!==1)throw Error('expected 1, found '+r.size)})
 await no('employer reads decision history',()=>history(as('shop3')))
 await no('admin reads other log entries',()=>getDocs(query(collection(rv,'auditLogs'),where('action','==','admin.grant'))))
 await no('owner edits an entry',()=>updateDoc(doc(o,'auditLogs/grant1'),{label:'x'}))
 await no('owner deletes an entry',()=>deleteDoc(doc(o,'auditLogs/grant1')))
 await no('revoke admin without entry',()=>deleteDoc(doc(o,'reviewers/rev')))
 await yes('revoke admin',()=>end(o,'owner','reviewers','rev','grant1'))
 await no('former admin reviews',()=>decide(rv,'rev','shop','Pending','Approved'))
}finally{await env.clearFirestore();await env.cleanup()}
if(wrong.length){console.error(wrong.join('\n'));process.exit(1)}
console.log(count+' database rule checks passed')