// The original employer UID remains the organization ID. No record migration.
let orgProfile=null,branches=[],recruiters=[],recruitingFor='',stopRecruiting=()=>{}
function clearOrganization(){
 stopRecruiting();stopRecruiting=()=>{}
 orgProfile=null;branches=[];recruiters=[];recruitingFor=''
}
const orgStatus=s=>s==='Approved'?'Verified':s
function companySummary(o){
 return infoList(Object.entries({
  'Legal name':o.company,'Type':o.kind==='Proprietor'?'Individual / proprietor':o.kind,Industry:o.industry,Employees:o.size,About:o.about,'Registered address':o.address||o.area,
  'Primary branch':[o.area,o.city].filter(Boolean).join(', '),'Head office':o.headquarters,Contact:[o.contact,o.designation].filter(Boolean).join(', '),'Role in the business':o.relation,
  'Work email':o.email,'Mobile':o.mobile,'Website':o.site,GSTIN:o.gstin,CIN:o.cin,'Registration reference':o.registration,'Other proof':o.proof,Document:o.document,
  'Hires in':o.places?.join(', '),'Kinds of work':o.categories?.map(c=>cats[c]).join(', '),'Openings now':o.openings,'Hires how often':o.frequency,'Prefers to hire':o.workforce
 }).filter(([,v])=>v))
}
function reviewBusinessButtons(o,i){
 const actions={'Pending':['Under review','More information needed','Approved','Rejected'],'Under review':['More information needed','Approved','Rejected'],'More information needed':['Approved','Rejected'],
 'Approved':['Suspended'],'Suspended':['Approved'],Rejected:[]}
 const labels={'Under review':'Start review','More information needed':'Ask for more information',Approved:o.review==='Suspended'?'Restore employer':'Approve employer',
 Rejected:'Reject',Suspended:'Suspend'}
 return (actions[o.review]||[]).map(state=>btn(labels[state],"decideBusiness("+i+",'"+state+"')",state==='Approved'?'primary':'outline')).join('')
}
function decideBusiness(i,review){
 const row=team[i]
 if(!db.isOwner||page!==4||!row)return
 if(row.id===user.uid&&!db.rootAdmin)return note('Another administrator must review your organization.')
 const reason=['Rejected','Suspended','More information needed'].includes(review)
 const field=reason?'<label>Reason shown to the employer<textarea required name=reason minlength=5 maxlength=280></textarea></label>':
 review==='Approved'?(row.review==='Suspended'?'<label><input required type=checkbox> The reason for the suspension is resolved.</label>':Object.values(approvalChecks).map(t=>'<label class=acceptLine><input required type=checkbox><span>'+t+'</span></label>').join(''))+'<label>Review note (optional, the employer can see it)<textarea name=reason maxlength=280></textarea></label>':''
 form('Confirm '+orgStatus(review).toLowerCase()+' status','<p>'+esc(row.company)+'</p>'+(review==='Suspended'?'<p>All open listings of this employer will be hidden. Restoring access does not republish them.</p>':'')+field,'Confirm decision',async d=>{
  const text=(d.reason||'').trim()
  if(reason&&text.length<5)throw Error('Give the employer a clear reason.')
  const {f,store}=cloud,ref=record('employers',row.id)
  // Read the listings again: the screen may not show all of them.
  const open=review==='Suspended'?docs(await f.getDocsFromServer(f.query(table('publishedJobs'),f.where('employer','==',row.id),f.where('open','==',true),f.limit(400)))):[]
  await f.runTransaction(store,async tx=>{
   const latest=(await tx.get(ref)).data()
   if(!latest||latest.review!==row.review||latest.company!==row.company||latest.email!==row.email)throw Error('The employer record changed. Refresh and review it again.')
   const audit=auditId()
   for(const job of open)tx.update(record('publishedJobs',job.id),{open:false,review:'Hidden',audit,updated:f.serverTimestamp()})
   tx.update(ref,{review,reason:text,checkedBy:user.uid,checkedAt:f.serverTimestamp(),audit})
   writeAudit(tx,audit,'employer.review',row.id,latest.company,latest.review,review,text)
  })
  modal.close();await admin()
 })
}
function orgWaiting(o){
 const copy={'Pending':'Your registration is under review. You can post jobs after approval.',
 'Under review':'A reviewer is checking your company details.',
 'More information needed':'The reviewer needs more information. Update your details and submit again.',
 'Rejected':'Correct your details and resubmit for verification.',
 'Suspended':'Job posting and access to applicants are suspended.'}
 main.innerHTML='<section class=operations>'+bar('Employer dashboard',btn('Recruiter access','openTeam()','outline'))+
 '<ol class=steps>'+['Submitted','In review','Decision'].map((t,i)=>{const at=o.review==='Pending'?0:o.review==='Rejected'||o.review==='Suspended'?2:1;return '<li class='+(i<=at?'done':'next')+(i===at?' aria-current=step':'')+'><span>'+t+'</span></li>'}).join('')+'</ol><article class="box stack"><div>'+badge(o.review,orgStatus(o.review))+'</div><h3>'+esc(o.company)+'</h3><p>'+esc(copy[o.review])+'</p>'+
 (o.reason?'<p><strong>Reviewer feedback</strong> '+esc(o.reason)+'</p>':'')+companySummary(o)+
 (['Rejected','More information needed'].includes(o.review)?btn('Correct and resubmit','registerCompany(orgProfile)','primary'):'')+'</article></section>'
}
function organizationPanel(){
 return '<div class=orgPanel><details class=box><summary>Company profile</summary>'+companySummary(orgProfile)+'</details>'+
 '<details class=box><summary>Branches ('+(branches.length+1)+')</summary><p>Primary · '+esc(orgProfile.area)+', '+esc(orgProfile.city)+'</p>'+
 branches.map((b,i)=>'<div class=orgLine><span><b>'+esc(b.label)+'</b> · '+esc(b.area)+', '+esc(b.city)+'</span><div>'+
 btn('Post here','postRole('+i+')','outline')+btn('Edit','branchForm('+i+')')+btn('Remove','removeBranch('+i+')')+'</div></div>').join('')+
 btn('Add branch','branchForm()','primary')+'</details>'+
 '<details class=box><summary>Recruiters ('+recruiters.length+')</summary><p>Share this organization ID with authorized recruiters.</p><code>'+esc(user.uid)+'</code>'+
 recruiters.map((r,i)=>'<div class=orgLine><span>'+esc(r.id)+'</span>'+btn('Revoke','recruiterForm('+i+')','outline')+'</div>').join('')+
 btn('Add recruiter','recruiterForm()','primary')+'</details></div>'
}
function branchForm(i){
 const row=branches[i]||{},uid=user.uid
 form(row.id?'Edit branch':'Add branch',input('Branch name','label','text',row.label||'','maxlength=60')+
 '<label>City<select name=city>'+opts(cities.slice(1),row.city||orgProfile.city)+'</select></label>'+
 input('Neighbourhood','area','text',row.area||'','maxlength=60')+'<small>Existing job listings keep their original address.</small>','Save branch',async d=>{
  const data={label:d.label.trim(),area:d.area.trim(),city:d.city,updated:cloud.f.serverTimestamp()}
  if(!data.label||!data.area)throw Error('Enter a branch name and location.')
  const ref=row.id?record('employers',uid,'branches',row.id):cloud.f.doc(table('employers',uid,'branches'))
  await cloud.f.setDoc(ref,data);modal.close();await desk()
 })
}
function removeBranch(i){
 const row=branches[i],uid=user.uid
 form('Remove branch','<p>Remove '+esc(row.label)+' from saved locations? Existing jobs remain unchanged.</p>','Remove',async()=>{
  await cloud.f.deleteDoc(record('employers',uid,'branches',row.id))
  modal.close();await desk()
 })
}
function recruiterForm(i){
 const row=recruiters[i],owner=user.uid,business=orgProfile.company
 form(row?'Revoke recruiter':'Add recruiter',(row?'<p>Remove applicant access for '+esc(row.id)+'?</p>':
 input('Recruiter email','email','email','','maxlength=254')+'<p>This person can review applications, download shared resumes and update stages across all branches. They cannot post jobs or manage the team. Share the organization ID separately. They sign in to Mokha with this email.</p>')+confirmField(),
 confirmLabel(),async d=>{
  const email=row?.id||d.email.trim().toLowerCase()
  if(email===user.email.toLowerCase()||email.includes('/'))throw Error('Enter a different valid work email.')
  if(await recheckAccount(d.confirmation)!==owner)throw Error('Account changed.')
  const ref=record('employers',owner,'recruiters',email),{f}=cloud
  if(row)await f.deleteDoc(ref)
  else await f.setDoc(ref,{company:business,added:f.serverTimestamp()})
  modal.close();await desk()
 })
}
function openTeam(){
 form('Recruiter access','<p>Use the account with the email your employer added.</p>'+input('Organization ID','id','text','','maxlength=128 autocomplete=off'),'Open applicants',async d=>{
  const id=d.id.trim(),uid=user.uid
  if(!/^[A-Za-z0-9_-]{1,128}$/.test(id))throw Error('Check the organization ID.')
  const ref=record('employers',id,'recruiters',user.email.toLowerCase())
  const snap=await cloud.f.getDocFromServer(ref)
  if(!snap.exists()||uid!==user?.uid)throw Error('Ask your employer to add this email.')
  modal.close();clearOrganization();recruitingFor=id
  const leave=()=>{
   if(recruitingFor!==id||user?.uid!==uid)return
   clearOrganization()
   if(page===3){modal.close();desk();note('Recruiter access changed.')}
  }
  stopRecruiting=cloud.f.onSnapshot(ref,r=>{if(!r.exists())leave()},leave)
  await desk()
 })
}
function leaveTeam(){
 clearOrganization();desk()
}
