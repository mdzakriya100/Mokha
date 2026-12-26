const record=(...s)=>cloud.f.doc(cloud.store,...s)
const table=(...s)=>cloud.f.collection(cloud.store,...s)
const docs=s=>s.docs.map(d=>({...d.data(),id:d.id}))
const activeHiring=['Applied','Shortlisted','Interview','Offered']
let pipelineRows=[],team=[],roles=[],deskVersion=0
let stopMatches=()=>{},watchKey=''
function watchMatches(){
 const key=db.alert&&user?user.uid+JSON.stringify(db.alert):''
 if(key===watchKey)return
 stopMatches();watchKey=key
 if(!key)return
 const {f}=cloud
 const query=f.query(table('publishedJobs'),f.where('open','==',true),f.orderBy('created','desc'),f.limit(PAGE))
 let initial=true
 stopMatches=f.onSnapshot(query,s=>{
  if(key!==watchKey||!user||!db.alert)return
  const fresh=s.docChanges().some(c=>c.type==='added'&&alertMatches(db.alert,c.doc.data()))
  if(!initial&&fresh){
   note('New job matches your alert. Refresh to view.')
   if(page===0&&!modal.open&&selectedJob===null)refresh()
  }
  initial=false
 },()=>{watchKey='';note('Live alerts unavailable. Refresh to retry.')})
}

async function settingsFor(target,uid){
 const {f}=cloud
 const [admin,alert]=await Promise.all([
 staffLevel(uid),
 f.getDoc(record('candidates',uid,'alerts','search'))])
 target.isOwner=!!admin;target.rootAdmin=admin===2
 if(alert.exists())target.alert=alert.data()
}
function bar(title,actions=''){
 return '<div class="between break panel pageHead"><h1>'+esc(title)+'</h1><div class="row break">'+actions+btn('Refresh','refresh()','outline')+'</div></div>'
}
function statRow(values){return '<div class=metrics>'+values.map(([n,t])=>'<div><strong>'+esc(String(n))+'</strong><small>'+esc(t)+'</small></div>').join('')+'</div>'}
function taskError(e){note(e.code==='permission-denied'?'Access changed. Refresh and try again.':e.message||'Please retry.','error')}
function desk(){return loadConsole(false).catch(e=>{
 if(page===3&&user){
  main.innerHTML='<section class="box stack"><h1>Employer dashboard unavailable</h1><p>Check your access and connection, then retry.</p>'+btn('Retry','desk()','primary')+(recruitingFor?btn('Exit recruiter view','leaveTeam()','outline'):'')+'</section>'
 }
 taskError(e)
})}
function openAdmin(){
 if(!user||!db.isOwner)return
 selectedJob=null;page=4
 if(window.location&&window.location.hash!=='#admin')window.history.pushState(null,'','#admin')
 render();window.scrollTo(0,0)
}
function adminRoute(){
 if(user&&db.isOwner){page=4;return admin()}
 main.innerHTML='<section class="box stack candidate staffLogin"><span class=badge>Restricted access</span><h1>Administrator sign in</h1>'+(user||firebaseSession?.auth.currentUser?'<p>This account does not have administrator access. Administrators must sign in with Google.</p>'+btn('Switch account','signOut()','outline'):'<p>Use your authorized Google account to review employers and job listings.</p>'+btn('Sign in with Google','staffLogin(this)','primary'))+btn('Browse jobs','browseJobs()','outline')+'</section>'
}
function admin(){
 if(!user||!db.isOwner)return
 return (db.rootAdmin&&staffTab?loadDirectory():loadConsole(true)).catch(staffError)
}
async function loadConsole(staff){
 const actor=user.uid,asRecruiter=!staff&&!!recruitingFor
 const uid=asRecruiter?recruitingFor:actor,run=++deskVersion,{f}=cloud
 pipelineRows=[];roles=[];team=[];reports=[]
 const valid=()=>run===deskVersion&&user?.uid===actor&&page===(staff?4:3)&&(!asRecruiter||recruitingFor===uid)
 main.innerHTML=shell(staff?staffNav():deskNav(asRecruiter),skeleton())
 const org=asRecruiter?await f.getDocFromServer(record('employers',uid,'recruiters',user.email.toLowerCase())):await f.getDoc(record('employers',uid))
 if(!valid())return
 if(asRecruiter&&!org.exists())return leaveTeam()
 const business=org.data()
 orgProfile=staff||asRecruiter?null:business
 if(!staff&&!business)return registerCompany()
 if(!staff&&!asRecruiter&&business.review!=='Approved')return orgWaiting(business)
 const jobs=table('publishedJobs')
 const latest=(source,...filters)=>f.getDocs(f.query(source,...filters,f.limit(rowLimit)))
 const newest=f.orderBy('created','desc')
 // Items waiting for review are loaded separately so older ones are never missed.
 const [list,people,locations,members,waitingJobs,waitingPeople,flagged]=await Promise.all([
  asRecruiter?{docs:[]}:staff?latest(jobs,newest):latest(jobs,f.where('employer','==',uid),newest),
  staff?latest(table('employers')):latest(table('employers',uid,'inbox'),newest),
  staff||asRecruiter?null:f.getDocs(table('employers',uid,'branches')),
  staff||asRecruiter?null:f.getDocs(table('employers',uid,'recruiters')),
  staff?latest(jobs,f.where('review','==','Pending')):{docs:[]},
  staff?latest(table('employers'),f.where('review','in',['Pending','Under review'])):{docs:[]},
  staff?latest(table('jobReports'),f.where('status','==','Open')):{docs:[]}
 ])
 if(!valid())return
 const merge=(...lists)=>[...new Map(lists.flatMap(docs).map(x=>[x.id,x])).values()]
 const rows=staff?[]:await Promise.all(docs(people).map(async p=>{
  const ref=record('candidates',p.uid,'submissions',p.job)
  try{const d=await f.getDoc(ref);if(d.exists()&&d.data().employer===uid&&!d.data().practice)return {...d.data(),ref}}catch(e){if(e.code!=='permission-denied')throw e}
 }))
 if(!valid())return
 branches=locations?docs(locations):[]
 recruiters=members?docs(members):[]
 team=staff?merge(waitingPeople,people).sort((a,b)=>Number(['Pending','Under review'].includes(b.review))-Number(['Pending','Under review'].includes(a.review))):[]
 pipelineRows=rows.filter(Boolean).sort((a,b)=>b.updated.toMillis()-a.updated.toMillis())
 roles=merge(waitingJobs,list).sort((a,b)=>(staff?Number(['Pending','Under review'].includes(b.review))-Number(['Pending','Under review'].includes(a.review)):0)||Number(b.id)-Number(a.id))
 reports=docs(flagged).sort((a,b)=>(a.created?.toMillis?.()||0)-(b.created?.toMillis?.()||0))
 const pending=capped(team.filter(x=>x.review==='Pending').length,rowLimit)
 const more=[list,people,waitingJobs,waitingPeople,flagged].some(x=>x.docs.length>=rowLimit)
 const partial=n=>list.docs.length>=rowLimit?n+'+':n
 main.innerHTML=shell(staff?staffNav():deskNav(asRecruiter),bar(staff?'Administrator review':business.company,staff?btn('Test Gmail','testGmail()','outline'):asRecruiter?btn('Exit recruiter view','leaveTeam()','outline'):btn('Recruiter access','openTeam()','outline')+btn('Post a job','postRole()','primary'))+
 (staff?'':asRecruiter?'<p>Recruiter access · Applications only</p>':organizationPanel())+
 (asRecruiter?'':statRow([[partial(roles.length),'Listings'],[partial(roles.filter(x=>x.open&&!expired(x)).length),'Open'],[staff?capped(waitingJobs.docs.length,rowLimit):partial(roles.filter(x=>x.review==='Pending').length),'Pending review'],staff?[pending,'New employers']:[people.docs.length>=rowLimit?pipelineRows.length+'+':pipelineRows.length,'Applications']]))+
 (staff?'<h2>Employer verification</h2><p>Open Checks and history first. Signing in or giving a mobile number is not proof of a business. Suspending an employer blocks new applications and applicant access. Suspension also hides all open listings of that employer. Every decision is recorded in the audit log.</p>'+team.map((o,i)=>'<article class="box stack"><b>'+esc(o.company)+' · '+esc(orgStatus(o.review))+'</b>'+companySummary(o)+(o.reason?'<p>'+esc(o.reason)+'</p>':'')+'<div class="row break">'+btn('Checks and history','checkBusiness('+i+')','outline')+(o.document?btn('Download document','businessFile('+i+')','outline'):'')+reviewBusinessButtons(o,i)+'</div></article>').join('')+(team.length?'':'<p>No verification requests yet.</p>')+reportQueue():'')+
 (asRecruiter?'':'<h2 id=secJobs>Job listings</h2>'+(roles.map((j,i)=>'<article class="box stack"><div class="between break"><b>'+esc(j.title)+' · '+esc(j.company)+'</b>'+badge(j.open&&expired(j)?'Expired':j.review)+'</div><p>'+esc(j.area)+', '+esc(j.city)+' · '+money(j.pay)+'/hr · '+hours(j)+' · '+j.min+' days/week</p><details '+(staff&&j.review==='Pending'?'open':'')+'><summary>Job details</summary><div class=stack>'+jobFacts(j)+jobText(j)+'</div></details>'+(jobTags(j).length?'<div class="row break">'+tagPills(j)+'</div>':'')+'<div class="row break">'+(staff?(j.open||expired(j)?'':btn('Approve and publish','reviewListing('+i+',1)','primary'))+btn('Hide','reviewListing('+i+',0)','outline'):j.open?btn('Close listing','reviewListing('+i+',0)','outline'):'')+'</div></article>').join('')||emptyState('list','No listings yet',staff?'New job listings appear here for review.':'Post your first job. It goes live after Mokha approves it.')))+
 (staff?'':(asRecruiter?'':stageChart(pipelineRows,'Applicants by stage'))+'<div class="between break panel"><h2 id=secApplicants>Applicants</h2><select aria-label="Filter applicants" id=appStage onchange="showPipeline(this.value)">'+opts(['All stages',...activeHiring,'Rejected'],'All stages')+'</select></div><input type=search id=appSearch placeholder="Search applicants by name or job" aria-label="Search applicants" oninput="showPipeline(document.getElementById(&quot;appStage&quot;).value)"><div id=pipeline></div>')+(more?btn('Load more','loadMore()','outline'):''))
 if(!staff)showPipeline('All stages')
 if(!staff&&!asRecruiter&&wantPost){wantPost=false;postRole()}
}
function indiaDay(n){return new Date(Date.now()+n*864e5).toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'})}
// Checks a posted job. The same limits are in validJob and validDetails in firestore.rules.
function jobValues(d,picked,tags){
 const num=(key,low,high,label)=>{const n=Number(d[key]);if(!Number.isInteger(n)||n<low||n>high)throw Error(label+' must be a whole number from '+low+' to '+high.toLocaleString('en-IN')+'.');return n}
 const text=(key,most,label)=>{const v=(d[key]||'').trim();if(label&&!v)throw Error('Enter the '+label+'.');if(v.length>most)throw Error('Shorten the text to '+most+' characters.');return v}
 const values={title:text('title',60,'job title'),city:d.city,area:text('area',60,'neighbourhood'),category:cats.indexOf(d.category),desc:text('desc',600,'responsibilities'),
  pay:num('pay',1,10000,'Hourly pay'),start:num('start',0,23,'Start hour'),end:num('end',1,24,'End hour'),min:num('min',2,7,'Minimum days'),vacancies:num('vacancies',1,500,'Vacancies'),
  days:days.filter(x=>picked.includes(x)),experience:d.experience,education:d.education}
 if(values.end-values.start<3||values.end-values.start>8)throw Error('Shifts must be 3–8 hours.')
 if(values.days.length<values.min)throw Error('Choose at least '+values.min+' working days.')
 if(!cities.slice(1).includes(d.city)||values.category<1||!['None','Needed'].includes(d.experience)||!levels.includes(d.education))throw Error('Check the city, industry, experience and education.')
 if(!/^\d{4}-\d\d-\d\d$/.test(d.deadline||'')||d.deadline<indiaDay(0)||d.deadline>indiaDay(90))throw Error('Choose a last date to apply within the next 90 days.')
 values.deadline=new Date(d.deadline+'T23:59:59+05:30')
 for(const [key,most] of [['about',600],['eligibility',300],['skills',200],['benefits',300]]){const v=text(key,most);if(v)values[key]=v}
 if(tags.length)values.tags=tags
 return values
}
function postRole(i){
 const location=branches[i]||orgProfile||{},area=(name,label,most,hint='')=>'<label>'+label+'<textarea name='+name+' maxlength='+most+(name==='desc'?' required':'')+' placeholder="'+hint+'"></textarea></label>'
 const choose=(name,label,rows)=>'<label>'+label+'<select name='+name+'>'+rows.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label>'
 form('Post a part-time job',input('Job title','title','text','','maxlength=60')+'<div class=two><label>Industry<select name=category>'+opts(cats.slice(1),cats[1])+'</select></label>'+input('Vacancies','vacancies','number',1,'min=1 max=500')+'</div><div class=two><label>City<select name=city>'+opts(cities.slice(1),location.city||'Nellore')+'</select></label>'+input('Neighbourhood','area','text',(location.area||'').slice(0,60),'maxlength=60')+'</div>'+
 '<div class=two>'+input('Hourly pay in ₹','pay','number',125,'min=1 max=10000')+input('Minimum days per week','min','number',3,'min=2 max=7')+input('Start hour (0–23 IST)','start','number',17,'min=0 max=23')+input('End hour (1–24 IST)','end','number',22,'min=1 max=24')+'</div>'+
 '<fieldset class="kindPick weekPick"><legend>Working days</legend>'+days.map(d=>'<label><input type=checkbox name=wday value='+d+' checked>'+d+'</label>').join('')+'<small>Applicants choose from these days.</small></fieldset>'+
 '<div class=two>'+choose('experience','Experience',[['None','Not needed'],['Needed','Needed']])+choose('education','Minimum education',levels.map(v=>[v,v==='None'?'No minimum':v]))+'</div>'+
 input('Last date to apply','deadline','date',indiaDay(30),'min='+indiaDay(0)+' max='+indiaDay(90))+
 area('desc','Responsibilities',600)+area('about','Job description (optional)',600)+area('eligibility','Who can apply (optional)',300)+
 '<label>Skills (optional)<input name=skills maxlength=200 placeholder="Billing, customer service"></label>'+area('benefits','Benefits (optional)',300,'Meals, travel allowance')+
 '<fieldset class=kindPick><legend>Job type (optional)</legend>'+Object.entries(kinds).map(([k,v])=>'<label><input type=checkbox name=tag value='+k+'> '+v[1]+'</label>').join('')+'<small>Choose only what is true for this job. Mokha checks it during review.</small></fieldset><small>Before hiring, check that the person is 18 or over. Never ask applicants for money.</small>','Submit for review',async(d,el)=>{
  const {f}=cloud,uid=user.uid,data=new FormData(el),values=jobValues(d,data.getAll('wday'),data.getAll('tag')),biz=(await f.getDoc(record('employers',uid))).data()
  await f.setDoc(record('publishedJobs',String(Date.now())),{...values,company:biz.company,employer:uid,review:'Pending',open:false,created:f.serverTimestamp(),updated:f.serverTimestamp()})
  modal.close();await desk()
 })
}
function reviewListing(i,yes){return decideListing(roles[i],yes)}
function decideListing(row,yes){
 const staff=page===4
 if(!row||recruitingFor&&!staff||staff&&!db.isOwner)return
 const review=yes?'Approved':staff?'Hidden':'Closed'
 if(staff&&yes&&row.employer===user.uid&&!db.rootAdmin)return note('Another admin must review your own listings.')
 const checks=yes?'<label><input required type=checkbox name=verified> I verified pay, shift details and that no candidate fee is required.</label>':''
 form('Confirm change',checks+'<p>'+esc(row.title)+' → '+review+'</p>','Confirm',async()=>{
  const {f,store}=cloud,ref=record('publishedJobs',row.id)
  await f.runTransaction(store,async tx=>{
   const latest=(await tx.get(ref)).data()
   if(!latest||latest.review!==row.review)throw Error('This listing changed. Refresh and review it again.')
   const change={review,open:!!yes,updated:f.serverTimestamp()}
   if(staff){
    change.audit=auditId()
    writeAudit(tx,change.audit,'job.review',row.id,latest.title,latest.review,review)
   }
   tx.update(ref,change)
  })
  modal.close();await refresh()
 })
}
function showPipeline(stage){
 $('pipeline').innerHTML=pipelineRows.map((a,i)=>(stage!=='All stages'&&a.status!==stage)||!normal(a.name+' '+a.title).includes(normal($('appSearch').value||''))?'':'<article class="box stack"><div class=person><span class=avatar aria-hidden=true>'+esc(a.name.trim().slice(0,1).toUpperCase())+'</span><div><b>'+esc(a.name)+' · '+esc(a.title)+'</b><small>'+esc(a.email)+'</small></div>'+badge(a.status)+'</div><div class=dayList>'+a.days.map(d=>'<span>'+esc(d)+'</span>').join('')+'</div>'+(a.letter?'<p>'+esc(a.letter)+'</p>':'')+(a.meeting?'<div class=meeting>'+ic('calendar')+'<span>'+esc(a.meeting)+'</span></div>':'')+'<div class="row break">'+(a.attached?btn('Download PDF','applicantFile('+i+')','outline'):'')+(activeHiring.includes(a.status)?btn('Update stage','advance('+i+')','primary'):'')+(a.status==='Interview'&&!recruitingFor?btn(user.hasGoogle?'Invite via Gmail':'Invite by email','inviteApplicant('+i+')','outline'):'')+'</div></article>').join('')||emptyState('user',pipelineRows.length?'No applicants match':'No applicants yet',pipelineRows.length?'Try another stage or search.':'Applications to your open jobs appear here.')
}
async function applicantFile(i){
 const a=pipelineRows[i],snap=await cloud.f.getDoc(cloud.f.doc(a.ref,'files','resume'))
 if(!snap.exists()||(recruitingFor||user?.uid)!==a.employer)return
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([snap.data().pdf.toUint8Array()],{type:'application/octet-stream'}))
 link.download='Application.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
function advance(i){
 const a=pipelineRows[i]
 form('Update application','<p>'+esc(a.name)+' · '+esc(a.title)+'</p><label>Stage<select name=status>'+opts(['Shortlisted','Interview','Offered','Rejected'],a.status)+'</select></label><label>Interview time in India<input type=datetime-local name=when></label><label>Location or meeting link<input name=place maxlength=220></label><small>Stage updates are visible to the applicant. Sending an invitation is a separate action.</small>','Save stage',async d=>{
 const meeting=d.status==='Interview'?d.when.replace('T',' ')+' IST · '+d.place.trim():''
 if(meeting&&(!d.place.trim()||!(Date.parse(d.when+':00+05:30')>Date.now())))throw Error('Enter a future interview time and location.')
 const {f,store}=cloud
 await f.runTransaction(store,async tx=>{
 const current=(await tx.get(a.ref)).data()
 if(!current.updated.isEqual(a.updated))throw Error('This application changed. Refresh first.')
 tx.update(a.ref,{status:d.status,meeting,updated:f.serverTimestamp()})
 })
 modal.close();await desk()
 })
}
function alertMatches(a,j){
 return !j.sample&&!j.closed&&!expired(j)&&(!a.category||a.category===j.category)&&(a.city==='All cities'||j.city===a.city)&&j.pay>=a.pay&&j.min<=a.maxdays&&(!a.tag||jobTags(j).includes(a.tag))&&(a.shift==='Any shift'||shiftName(j)===a.shift)&&normal(a.term).split(/\s+/).every(x=>normal([j.title,j.company,j.area,j.city,cats[j.category],j.desc,shiftName(j),...tagNames(j)].join(' ')).includes(x))
}
function alerts(){
 if(needsCandidate())return registerPage(alerts)
 if(!user)return login('Applicant',alerts)
 const a=db.alert,matched=a?db.jobs.filter(j=>alertMatches(a,j)):[]
 pop('My job alert','<div class=stack><p>Save your current search to see matching live jobs here on each visit. No email or SMS is sent.</p>'+(alertGaps()?'<p>An alert uses only the search below. Your other filters are not saved.</p>':'')+'<strong>'+esc([q||'Any role',city,cats[cat],shift,money(alertPay())+'+/hr','up to '+maxdays+' days',feature?kinds[feature][1]:'Any type'].join(' · '))+'</strong>'+btn(a?'Replace saved alert':'Save this alert','setAlert(true)','primary')+(a?'<h3>'+matched.length+' matches</h3><small>'+esc([a.term||'Any role',a.city,cats[a.category],a.shift,money(a.pay)+'+/hr','up to '+a.maxdays+' days',kinds[a.tag]?.[1]||'Any type'].join(' · '))+'</small>'+matched.map(j=>btn(esc(j.title)+' · '+esc(j.company),'modal.close();details('+j.id+')','outline')).join('')+btn('Remove alert','setAlert(false)'):'')+'</div>')
}
const alertGaps=()=>fitOnly||pay&&extra.unit!=='hour'||city!=='All cities'&&extra.within||extra.area||extra.firm||extra.experience||extra.education||extra.days.length||extra.posted
async function setAlert(save){
 const ref=path('alerts','search')
 if(save)await cloud.f.setDoc(ref,{term:q,city,pay:alertPay(),category:cat,shift,maxdays,...(feature?{tag:feature}:{}),updated:cloud.f.serverTimestamp()})
 else await cloud.f.deleteDoc(ref)
 await refresh();alerts()
}
function toolsBar(){
 const n=db.alert?db.jobs.filter(j=>alertMatches(db.alert,j)).length:0
 return '<div id=scope>'+scopeButtons()+'</div><div class="row break portalTools">'+btn('For you','forYou()','outline')+btn('Recently viewed','recentJobs()','outline')+btn('Build resume','resumePreview()','outline')+btn('For employers','employer()','outline')+btn(ic('star')+' Job alert'+(n?' ('+n+')':''),'alerts()','outline')+(db.isOwner?btn('Admin','go(4)','outline'):'')+'</div>'
}
function testGmail(){if(db.isOwner&&user)mailPreview({email:user.email,employer:user.uid},'TEST - Mokha interview invitation','Mokha delivery test. This is not a real interview. No action is required.',true)}
function inviteApplicant(i){
 const a=pipelineRows[i]
 if(!a||a.practice||a.status!=='Interview'||!a.meeting||a.employer!==user.uid)return
 const subject='Interview invitation · '+a.title
 const body=['Hello '+a.name+',','',a.company+' invites you to interview for '+a.title+'.',a.meeting,'','Regards,',a.company].join('\n')
 mailPreview(a,subject,body,false)
}
function mailPreview(a,subject,body,test){
 if(!runtime.outbound)return pop('Test preview','<p>'+esc(subject)+'</p><p style="white-space:pre-wrap">'+esc(body)+'</p><p>Delivery disabled in this environment.</p>')
 if(!user.hasGoogle){
  pop('Review invitation','<div class=stack><small>To '+esc(a.email)+'</small><b>'+esc(subject)+'</b><p style="white-space:pre-wrap">'+esc(body)+'</p><button id=mailInvitation class=primary>Open in my email app</button><small>Sending through Gmail needs a connected Google account.</small></div>')
  $('mailInvitation').onclick=()=>{window.location.href='mailto:'+encodeURIComponent(a.email)+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)}
  return
 }
 pop('Review invitation','<div class=stack><small>From '+esc(user.email)+'<br>To '+esc(a.email)+'</small><b>'+esc(subject)+'</b><p style="white-space:pre-wrap">'+esc(body)+'</p><button id=sendInvitation class=primary>Send via Gmail</button><small id=sendState role=status>Google will ask for send permission. No inbox access is requested.</small></div>')
 const b=$('sendInvitation'),msg=$('sendState')
 b.onclick=async()=>{
 b.disabled=true
 try{
 const {auth,sdk}=firebaseSession,provider=new sdk.GoogleAuthProvider()
 provider.addScope('https://www.googleapis.com/auth/gmail.send')
 provider.setCustomParameters({login_hint:user.email})
 const result=await sdk.reauthenticateWithPopup(auth.currentUser,provider)
 const token=sdk.GoogleAuthProvider.credentialFromResult(result)?.accessToken
 if(!token||!modal.open||!b.isConnected||result.user.uid!==a.employer)throw Error()
 if(test){if(!db.isOwner||result.user.email!==a.email)throw Error()}else{
 const row=(await cloud.f.getDocFromServer(a.ref)).data()
 if(!row.updated.isEqual(a.updated)||row.status!=='Interview')throw Error()
 }
 const r=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({raw:rawMail(a.email,subject,body)})})
 if(!r.ok)throw Error()
 msg.textContent='Gmail accepted the invitation.';b.textContent='Sent'
 }catch{msg.textContent='Could not confirm delivery. Check Gmail Sent and your Google permissions before trying again.';b.disabled=false}
 }
}
