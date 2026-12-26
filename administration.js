// Only the original owner can read the directory or manage reviewer access.
let staffTab=0,directoryRows=[]
const staffTabs=['Review queue','Users','Candidates','Applications','Admins','Audit log']
// Rules accept a staff change only together with its audit entry, in one commit.
const auditId=()=>cloud.f.doc(table('auditLogs')).id
function writeAudit(tx,id,action,target,label,from,to,reason=''){
 tx.set(record('auditLogs',id),{actor:user.uid,actorEmail:user.email,action,target,label,from,to,reason,at:cloud.f.serverTimestamp()})
}
async function staffLevel(uid){
 const exists=async ref=>{
  try{return (await cloud.f.getDocFromServer(ref)).exists()}
  catch(e){if(e.code==='permission-denied')return false;throw e}
 }
 if(await exists(record('private','admin')))return 2
 return await exists(record('reviewers',uid))?1:0
}
async function staffLogin(button){
 button.disabled=true
 try{
  await startAuth()
  loginBusy=true
  const {auth,sdk}=firebaseSession
  const provider=new sdk.GoogleAuthProvider()
  provider.setCustomParameters({prompt:'select_account'})
  await finishSignIn(await sdk.signInWithPopup(auth,provider),'Admin')
 }catch(e){note(signInProblem(e),'error')}
 finally{loginBusy=false;button.disabled=false}
}
function recordActivity(signedIn){
 const person=memberProfile(firebaseSession?.auth.currentUser)
 if(!person||!cloud?.f.setDoc)return
 const {f}=cloud
 f.setDoc(record('members',person.uid),{
  email:person.email,name:person.name.slice(0,160),signedIn,seen:f.serverTimestamp()
 }).catch(()=>{})
}
if(typeof setInterval==='function')setInterval(()=>{
 if(!document.hidden&&firebaseSession?.auth.currentUser)recordActivity(true)
},240000)
function staffNav(){
 return sideNav('Administration',staffTabs.slice(0,db.rootAdmin?staffTabs.length:1).map((t,i)=>[['shield','user','work','list','star','clock'][i],t,'switchStaff('+i+')',staffTab===i]))
}
function switchStaff(i){
 if(!user||!db.rootAdmin||page!==4)return
 staffTab=i;directoryRows=[];rowLimit=PAGE;admin()
}
function staffError(e){
 if(page!==4)return
 main.innerHTML='<section class="box stack"><h1>Unable to load administration</h1><p>Refresh to check access and connectivity.</p>'+btn('Refresh','refresh()','primary')+'</section>'
 taskError(e)
}
const staffDate=t=>t?.toDate?shortDate(t):'Unknown'
function memberStatus(m){
 if(!m.signedIn)return 'Signed out'
 return Date.now()-m.seen?.toMillis?.()<300000?'Recently active':'Last seen'
}
async function loadDirectory(){
 const run=++deskVersion,uid=user.uid,tab=staffTab,{f,store}=cloud
 directoryRows=[]
 main.innerHTML=shell(staffNav(),skeleton())
 const fetchRows=async query=>docs(await f.getDocsFromServer(query))
 const top=(source,...order)=>f.query(source,...order,f.limit(rowLimit))
 const source=[null,()=>top(table('members'),f.orderBy('seen','desc')),()=>top(table('candidates')),
  ()=>top(f.collectionGroup(store,'submissions'),f.where('practice','==',false),f.orderBy('updated','desc')),
  ()=>table('reviewers'),()=>top(table('auditLogs'),f.orderBy('at','desc'))]
 const [rows,admins,blocked,requests]=await Promise.all([
  fetchRows(source[tab]()),
  tab===1?fetchRows(table('reviewers')):[],
  tab===1?fetchRows(table('suspensions')):[],tab===1?fetchRows(table('deletionRequests')):[]])
 const people=tab===2?await Promise.all(rows.map(async r=>({id:r.id,email:(await f.getDoc(record('members',r.id))).data()?.email}))):[]
 if(page!==4||run!==deskVersion||uid!==user?.uid||!db.rootAdmin)return
 const members=new Map(people.map(m=>[m.id,m.email]))
 const grants=new Set(admins.map(m=>m.id))
 const suspended=new Set(blocked.map(m=>m.id)),deletions=new Map(requests.map(m=>[m.id,m.requested]))
 directoryRows=rows.map(r=>({...r,suspended:suspended.has(r.id),requested:deletions.get(r.id),memberEmail:members.get(r.id),reviewer:grants.has(r.id)}))
 const stamp=r=>(r.seen||r.updated||r.added||r.at)?.toMillis?.()||0
 directoryRows.sort((a,b)=>stamp(b)-stamp(a))
 const hints=['','Activity is updated every four minutes on visible pages. Recently active means seen within five minutes.','Open a profile to review contact details, skills and availability.','Live applications across all stages, including withdrawals.','To add an admin, open Users and choose a verified account. Admins must sign in with Google. They can review employers and jobs. Only you can manage access and see private records.','Decisions by you and your admins since 26 December 2026. Entries cannot be edited or deleted.']
 main.innerHTML=shell(staffNav(),bar('Administrator review')+
 '<div class="box stack records"><h2>'+staffTabs[tab]+' ('+(tab===4?rows.length:capped(rows.length,rowLimit))+')</h2><p>'+hints[tab]+'</p>'+
 (tab===4?'<p><b>Owner</b> &middot; '+esc(user.email)+'</p>'+btn('Add admin','switchStaff(1)','primary'):'')+
 '<input type=search placeholder="Search records" aria-label="Search records" oninput="drawRecords(this.value)"></div><div id=records class=stack></div>'+(tab!==4&&rows.length>=rowLimit?'<p>Showing '+rows.length+' records. Search covers the records shown.</p>'+btn('Load more','loadMore()','outline'):''))
 drawRecords('')
}
const auditNames={'employer.review':'Employer review','job.review':'Job review','report.close':'Report handled','admin.grant':'Admin added','admin.revoke':'Admin removed','account.suspend':'Account suspended','account.restore':'Account restored'}
// Creates or removes the access record at kind/{uid} and logs it.
async function changeAccess(kind,row,on,data,[action,from,to]){
 const {f,store}=cloud,ref=record(kind,row.id)
 await f.runTransaction(store,async tx=>{
  const current=await tx.get(ref)
  if(current.exists()===on)return
  const id=on?auditId():(current.data().audit||row.id)+'_end'
  if(on)tx.set(ref,{...data,audit:id});else tx.delete(ref)
  writeAudit(tx,id,action,row.id,row.email,from,to)
 })
}
function drawRecords(term){
 if(!db.rootAdmin||page!==4)return
 const lines=directoryRows.map((r,i)=>{
  const fields=staffTab===1?{Name:r.name,Email:r.email,Activity:r.suspended?'Suspended':memberStatus(r),'Deletion request (IST)':r.requested?staffDate(r.requested):'None','Last seen (IST)':staffDate(r.seen),Access:r.id===user.uid?'Owner':r.reviewer?'Admin':'Member'}:
   staffTab===2?{Name:r.contact,Email:r.memberEmail,City:r.city,Mobile:r.mobile,College:r.college,Experience:r.experience,Skills:r.skills,Bio:r.bio,Availability:Object.entries(r.week||{}).map(([day,v])=>day+' '+hhmm(v[0])+' - '+hhmm(v[1])).join(', '),Resume:r.resumeName,...Object.fromEntries(profileRows(r).filter(([k])=>!['Name','City','Mobile','Work status','College or school','Skills','Availability (IST)'].includes(k)))}:
   staffTab===3?{Role:r.title,Company:r.company,Status:r.status,Applicant:r.name,Email:r.email,Days:r.days?.join(', '),Letter:r.letter,Interview:r.meeting,Resume:r.attached?'Attached':'None','Applied (IST)':staffDate(r.created),'Updated (IST)':staffDate(r.updated),'Job ID':r.job,'Employer ID':r.employer}:
   staffTab===5?{Change:auditNames[r.action]||r.action,Subject:r.label,Result:r.from+' to '+r.to,By:r.actorEmail,'When (IST)':staffDate(r.at),Reason:r.reason||'None','Record ID':r.target}:
   {Email:r.email,'Added (IST)':staffDate(r.added)}
  fields[staffTab===3?'Application ID':staffTab===5?'Entry ID':'User ID']=r.id
  const values=Object.values(fields)
  if(!normal(values.join(' ')).includes(normal(term)))return ''
  let action=staffTab===4?btn('Remove admin','changeReviewer('+i+',false)','outline'):
   staffTab===1&&r.id!==user.uid&&!r.reviewer&&!r.suspended?btn('Add admin','changeReviewer('+i+',true)','outline'):''
  if(staffTab===1&&r.id!==user.uid)action+=btn(r.suspended?'Restore access':'Suspend access','changeSuspension('+i+')','outline')
  if([1,4,5].includes(staffTab)){
   const hidden=['User ID','Entry ID','Record ID'],id=Object.entries(fields).filter(([k])=>hidden.includes(k)&&k!=='Entry ID').map(([k,v])=>k+' '+v).join('')
   return [Object.fromEntries(Object.entries(fields).filter(([k])=>!hidden.includes(k))),action,id]
  }
  return '<details class="box staffRecord"><summary>'+values.slice(0,3).filter(Boolean).map(esc).join(' &middot; ')+'</summary><dl>'+
    Object.entries(fields).map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v||'Unavailable')+'</dd>').join('')+'</dl>'+action+'</details>'
 }).filter(Boolean)
 $('records').innerHTML=!lines.length?emptyState('find',term?'No matching records':'No records yet',term?'Try a different search.':'Records appear here as people use Mokha.'):Array.isArray(lines[0])?dataTable(staffTabs[staffTab],lines):lines.join('')
}
function changeReviewer(i,grant){
 const row=directoryRows[i]
 if(!db.rootAdmin||page!==4||staffTab!==(grant?1:4)||!row||row.id===user.uid)return
 const label=grant?'Add admin':'Remove admin'
 form(label,'<p>'+esc(row.email)+'</p><p>'+(grant?'This account can view employer contact details, approve or suspend employers and publish or hide jobs.':'This account will lose reviewer permissions.')+'</p>',label,async()=>{
  await recheckAccount()
  await changeAccess('reviewers',row,grant,{email:row.email,added:cloud.f.serverTimestamp()},
   grant?['admin.grant','member','admin']:['admin.revoke','admin','member'])
  modal.close();switchStaff(4)
 })
}

function changeSuspension(i){
 const row=directoryRows[i]
 if(!db.rootAdmin||page!==4||staffTab!==1||!row||row.id===user.uid)return
 const label=row.suspended?'Restore account access':'Suspend account access'
 form(label,'<p>'+esc(row.email)+'</p><p>This changes access to private Mokha data. Public jobs remain visible. No records will be deleted.</p>','Confirm with Google',async()=>{
  await recheckAccount()
  await changeAccess('suspensions',row,!row.suspended,{at:cloud.f.serverTimestamp()},
   row.suspended?['account.restore','suspended','active']:['account.suspend','active','suspended'])
  modal.close();switchStaff(1)
 })
}
