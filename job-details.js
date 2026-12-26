// Job page, sharing, and reports from users to administrators.
let reports=[]
const shortDay=t=>t.toDate().toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium'})
const dayText=j=>!j.days||j.days.length===7?'Any day':days.filter(d=>j.days.includes(d)).join(', ')
function closing(j){
 if(!j.deadline)return ''
 const left=Math.ceil((j.deadline.toMillis()-Date.now())/864e5)
 return left<1||left>7?'':left===1?'Last day to apply':'Closes in '+left+' days'
}
// Older jobs lack some of these details, so only what the employer gave is shown.
function jobFacts(j){
 return '<dl class=jobFacts>'+Object.entries({
  Location:j.area+', '+j.city,'Working hours':hours(j)+' IST',Shift:shiftName(j)+', '+(j.end-j.start)+' hours',
  'Working days':dayText(j),'Minimum days':j.min+' a week',Vacancies:j.vacancies,
  Experience:j.experience&&(j.experience==='None'?'Not needed':'Needed'),
  Education:j.education&&(j.education==='None'?'No minimum':j.education==='Degree'?'Degree':j.education+' or above'),
  'Apply by':j.deadline&&shortDay(j.deadline)
 }).filter(([,v])=>v).map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>'
}
function jobText(j){
 const block=(title,text)=>text?'<h3>'+title+'</h3><p class=lines>'+esc(text)+'</p>':''
 const skills=String(j.skills||'').split(',').map(x=>x.trim()).filter(Boolean)
 return block('Job description',j.about)+block('What you’ll do',brief(j))+block('Who can apply',j.eligibility)+
  (skills.length?'<h3>Skills</h3><div class="row break">'+skills.map(x=>'<span class=pill>'+esc(x)+'</span>').join('')+'</div>':'')+block('Benefits',j.benefits)
}
function firmPanel(j){
 const rows=db.jobs.filter(k=>!k.closed&&sameFirm(j,k)),places=[...new Set(rows.map(k=>k.city))].join(', ')
 return '<section class="box stack"><h2>About the company</h2><div class=row>'+brand(j)+'<div><b>'+esc(j.company)+'</b><div>'+statusLabel(j)+'</div></div></div><p>'+esc(places)+' · '+rows.length+(rows.length===1?' open job':' open jobs')+'</p>'+
  (j.sample?'':'<small>Mokha reviewed this business before it could post. Confirm the pay, hours and workplace yourself before you accept.</small>')+btn('Company profile','companyPage('+j.id+')','outline')+'</section>'
}
function jobPage(id){
 const j=job(id)
 if(!j||expired(j)){main.innerHTML=connecting()?skeleton(2):emptyState('work','This job is unavailable','It may have been filled, closed or passed its last date to apply.',btn('Browse jobs','browseJobs()','primary'));return}
 const daily=payOf(j,'day'),a=application(id),own=user&&j.employer===user.uid
 const similar=recommendations(j).map(k=>'<button class=related onclick="details('+k.id+')">'+brand(k)+'<span><b>'+esc(k.title)+'</b><small>'+esc(k.company)+' · '+esc(k.city)+'</small><small>'+money(k.pay)+'/hr · '+(k.sample?'Sample job':'Open')+'</small></span></button>').join('')
 main.innerHTML=crumbs(['Jobs','browseJobs()'],[j.city,'cityJobs('+id+')'],[j.title])+
  '<div class="between panel">'+btn('← Back to '+(returnPage===6?'my home':returnPage===1?'saved jobs':candidatePages[returnPage]?.[0].toLowerCase()||(browsing?'jobs':'home')),'go(returnPage)','outline')+
  '<div class="row break">'+btn(ic('save')+(saved(j)?'Saved':'Save job'),'save('+id+')','outline')+(j.sample?'':btn(ic('share')+'Share','shareJob('+id+')','outline'))+'</div></div>'+
  '<div class=detailGrid><article class="box stack">'+company(j)+'<h1>'+esc(j.title)+'</h1>'+
  '<div class="row break">'+statusLabel(j)+'<span class=pill>'+esc(cats[j.category])+'</span>'+tagPills(j)+[posted(j),closing(j)].filter(Boolean).map(x=>'<span class=pill>'+x+'</span>').join('')+'</div>'+
  '<div class=pricebox>'+[[j.pay,'per hour'],[daily,'per shift'],[daily*j.min,'per week at minimum days']].map(([n,t])=>'<div><b>'+money(n)+'</b><small>'+t+'</small></div>').join('')+'</div>'+
  '<h2>Job details</h2>'+jobFacts(j)+jobText(j)+
  (profileOf()?'<p>'+fitDays(j).length+' of your available days cover this shift.</p>':'')+
  '<div class=source>'+(j.sample?'Practice only. This example was created by Mokha. No application is sent to '+esc(j.company)+'.':'Review your details before sending. Never pay to apply.')+'</div>'+
  btn(a?'View application':j.sample?'Practice applying':'Apply now',a?'go(2)':'applyJob('+id+')','primary applyBar')+
  (j.sample||own?'':btn('Report this job','reportJob('+id+')','orgLink reportLink'))+'</article>'+
  '<aside>'+firmPanel(j)+'<section class="box stack"><h2>Similar jobs</h2>'+(similar||'<p>No similar jobs right now.</p>')+'</section></aside></div>'
}

async function shareJob(id){
 const j=job(id)
 if(!j)return
 const url=window.location.origin+'/#job-'+id,title=j.title+' at '+j.company
 if(navigator.share)try{return await navigator.share({title,text:title+', '+j.city+', '+money(j.pay)+' an hour',url})}catch(e){if(e.name==='AbortError')return}
 try{await navigator.clipboard.writeText(url);note('Link copied','ok')}
 catch{pop('Share this job','<div class=stack><label>Copy this link<input readonly value="'+esc(url)+'" onfocus="this.select()"></label></div>')}
}

// Must match firestore.rules.
const reportReasons=['Asks for money','Fake or misleading','Wrong pay or hours','Already filled','Unsafe or offensive','Something else']
function reportJob(id){
 const j=job(id)
 if(!j||j.sample)return
 if(!user)return login('Applicant',()=>reportJob(id))
 const uid=user.uid
 form('Report this job','<p>'+esc(j.title)+' · '+esc(j.company)+'</p><fieldset class=kindPick><legend>What is wrong?</legend>'+reportReasons.map(r=>'<label><input type=radio required name=reason value="'+r+'"> '+r+'</label>').join('')+'</fieldset><label>More details (optional)<textarea name=details maxlength=300></textarea></label><small>Only Mokha administrators see this. The employer is not told who reported the job.</small>','Send report',async d=>{
  const details=d.details.trim()
  if(!reportReasons.includes(d.reason))throw Error('Choose what is wrong.')
  if(d.reason==='Something else'&&details.length<5)throw Error('Tell us what is wrong.')
  if(user?.uid!==uid)throw Error('Sign in again.')
  const {f,store}=cloud,ref=record('jobReports',id+'_'+uid)
  try{await f.runTransaction(store,async tx=>{
   if((await tx.get(ref)).exists())throw Error('You already reported this job.')
   tx.set(ref,{job:id,uid,employer:j.employer,title:j.title,reason:d.reason,details,status:'Open',created:f.serverTimestamp()})
  })}catch(e){throw e.code?Error('Could not send your report. The job may have closed.'):e}
  modal.close();note('Report sent. An administrator will check it.','ok')
 })
}
// Administrators only.
function reportQueue(){
 if(!reports.length)return ''
 return '<h2 id=secReports>Reported jobs</h2>'+reports.map((r,i)=>'<article class="box stack"><div class="between break"><b>'+esc(r.title)+'</b>'+badge('Reported',r.reason)+'</div>'+(r.details?'<p class=lines>'+esc(r.details)+'</p>':'')+'<small>Job '+esc(r.job)+' · '+staffDate(r.created)+'</small><div class="row break">'+btn('Hide job','hideReported('+i+')','outline')+btn('Mark as handled','closeReport('+i+')','primary')+'</div></article>').join('')
}
async function hideReported(i){
 const r=reports[i]
 if(!r||!db.isOwner)return
 try{
  const found=await cloud.f.getDoc(record('publishedJobs',String(r.job)))
  if(!found.exists()||!found.data().open)return note('This job is no longer public. Mark the report as handled.')
  decideListing({...found.data(),id:String(r.job)},0)
 }catch(e){taskError(e)}
}
function closeReport(i){
 const r=reports[i]
 if(!r||!db.isOwner)return
 if(r.employer===user.uid&&!db.rootAdmin)return note('Another admin must check reports about your own jobs.')
 form('Mark as handled','<p>'+esc(r.title)+' · '+esc(r.reason)+'</p><p>This closes the report. It does not change the job.</p>','Mark as handled',async()=>{
  const {f,store}=cloud,ref=record('jobReports',r.id)
  await f.runTransaction(store,async tx=>{
   const latest=(await tx.get(ref)).data()
   if(latest?.status!=='Open')throw Error('This report was already handled. Refresh the page.')
   const audit=auditId()
   tx.update(ref,{status:'Handled',audit})
   writeAudit(tx,audit,'report.close',r.id,latest.title,'Open','Handled')
  })
  modal.close();await admin()
 })
}
