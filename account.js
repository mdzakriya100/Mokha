// Job seeker dashboard pages. Everything shown comes from the signed-in person's own records.
const candidatePages={7:['Notifications',notificationsPage],8:['Settings and privacy',settingsPage],9:['My résumé',resumePage],10:['Recommended jobs',recommendedPage],11:['Recently viewed',viewedPage],12:['Interviews',interviewsPage]}
const candidateViews=[1,2,5,6,...Object.keys(candidatePages).map(Number)]
const candidateNav=active=>sideNav('My account',[['home','Overview',6],['user','My profile',5],['clock','Availability',"openPart(5,'secHours')"],['find','Search jobs','browseJobs()'],['star','Recommended',10],['save','Saved jobs',1],['work','Applications',2],
 ['calendar','Interviews',12],['list','Recently viewed',11],['book','Résumé',9],['star','Job alerts','alerts()'],['alert','Notifications'+(freshNotices()?' ('+freshNotices()+')':''),7],['shield','Settings and privacy',8],['building','Help',"openPart(8,'secHelp')"],['close','Sign out','signOut()']]
 .map(([icon,label,to])=>[icon,label,typeof to==='number'?'go('+to+')':to,to===active]))
function openPart(n,id){go(n);jumpTo(id)}
function candidatePage(){
 const [title,draw]=candidatePages[page]
 main.innerHTML=shell(candidateNav(page),bar(title)+draw())
 if(page===7){markNoticesSeen();return}
 if(page===8&&cloud)showClosure(main).catch(()=>{})
 if(page===9&&$('resumeForm'))$('resumeForm').onsubmit=sendResume
}
const jobRows=(rows,empty)=>rows.length?'<div class=joblist>'+rows.map(listing).join('')+'</div>':empty

// How well an open job suits the saved profile and preferences.
function suits(j){
 const p=profileOf()||{},skills=normal(p.skills||'').split(/[^a-z0-9]+/).filter(x=>x.length>2)
 return 10*fits(j)+4*!!p.categories?.includes(j.category)+2*!!p.shifts?.includes(shiftName(j))+2*!!(p.payMin&&j.pay>=p.payMin)+skills.filter(x=>normal(j.title+' '+brief(j)).includes(x)).length
}
function recommended(){
 const p=profileOf(),home=p?.city||(city==='All cities'?'Nellore':city),places=new Set([home,...p?.places||[]])
 return db.jobs.filter(j=>!j.closed&&!application(j.id)&&places.has(j.city)).map(j=>[suits(j),j]).sort(([x,a],[y,b])=>Number(!!a.sample)-Number(!!b.sample)||y-x||b.pay-a.pay).map(x=>x[1])
}
function recommendedPage(){
 return '<p>Open jobs in your cities that you have not applied for. Best matches for your hours, preferences and skills come first.</p>'+jobRows(recommended(),emptyState('star','No recommendations yet','Add more preferred cities or check your availability.',btn('Edit profile','go(5)','primary')+btn('Search jobs','browseJobs()','outline')))
}
function viewedPage(){
 return '<p>This list stays on this device.</p>'+jobRows(views(),emptyState('list','Nothing viewed yet','Open a job to see it here.',btn('Search jobs','browseJobs()','primary')))+(views().length?btn('Clear history','localStorage.removeItem(viewKey());render()','outline'):'')
}

const interviewTime=a=>Date.parse(String(a.meeting||'').slice(0,16).replace(' ','T')+':00+05:30')||0
function interviews(){
 const all=db.apps.filter(a=>!a.practice&&a.status==='Interview'&&a.meeting).sort((a,b)=>interviewTime(a)-interviewTime(b))
 return [all.filter(a=>interviewTime(a)>=Date.now()-36e5),all.filter(a=>interviewTime(a)<Date.now()-36e5)]
}
function interviewsPage(){
 const [next,past]=interviews()
 const card=a=>'<article class="box stack"><div class="between break"><b>'+esc(a.title)+' · '+esc(a.company)+'</b>'+badge('Interview')+'</div><div class=meeting>'+ic('calendar')+'<span>'+esc(a.meeting)+'</span></div><div class="row break">'+(job(a.job)?btn('View job','details('+a.job+')','outline'):'')+btn('All applications','go(2)','outline')+'</div></article>'
 return '<div class=stack>'+(next.map(card).join('')||emptyState('calendar','No upcoming interviews','When an employer schedules one, the time and place appear here.'))+'</div>'+(past.length?'<h2>Past interview times</h2><div class=stack>'+past.map(card).join('')+'</div>':'')
}

// Built from the person's applications and alert, so there is nothing separate to keep in step.
function noticeList(){
 const words={Shortlisted:'You are shortlisted',Interview:'Interview scheduled',Offered:'You have an offer',Rejected:'Not selected this time'}
 const rows=db.apps.filter(a=>!a.practice&&words[a.status]).map(a=>({at:a.updated.toMillis(),icon:a.status==='Interview'?'calendar':'work',title:words[a.status],text:a.title+' · '+a.company+(a.status==='Interview'&&a.meeting?' · '+a.meeting:''),act:'go(2)',label:'View application'}))
 if(db.alert)for(const j of db.jobs.filter(j=>alertMatches(db.alert,j)&&postedAt(j)))rows.push({at:postedAt(j),icon:'star',title:'New job matches your alert',text:j.title+' · '+j.company+', '+j.city,act:'details('+j.id+')',label:'View job'})
 return rows.sort((a,b)=>b.at-a.at).slice(0,50)
}
const seenKey=()=>'mokha:seen:'+user?.uid
function lastSeen(){try{return Number(localStorage.getItem(seenKey()))||0}catch{return 0}}
const freshNotices=()=>user?noticeList().filter(n=>n.at>lastSeen()).length:0
function markNoticesSeen(){try{localStorage.setItem(seenKey(),String(Date.now()))}catch{}}
const noticeCard=n=>'<article class="box noticeCard">'+ic(n.icon)+'<div><b>'+esc(n.title)+'</b>'+(n.at>lastSeen()?' '+badge('Interview','New'):'')+'<p>'+esc(n.text)+'</p><small>'+new Date(n.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})+'</small></div>'+btn(n.label,n.act,'outline')+'</article>'
function notificationsPage(){
 const rows=noticeList()
 return '<p>Updates appear here when you visit Mokha. No email or SMS is sent.</p><div class=stack>'+(rows.map(noticeCard).join('')||emptyState('alert','No notifications yet','Changes to your applications and matches for your job alert appear here.',btn('Set a job alert','alerts()','outline')))+'</div>'
}

function resumePage(){
 const p=profileOf()
 if(!p)return emptyState('book','Complete your profile first','Your résumé is built from your profile.',btn('Build profile','go(5)','primary'))
 return '<div class=stack><section class="box stack"><h2>Uploaded PDF</h2><p>'+(p.resumeName?'Saved: '+esc(p.resumeName):'You have not uploaded a résumé. It is optional.')+'</p><form id=resumeForm class=stack><label>'+(p.resumeName?'Replace it':'Choose a PDF')+', up to 640 KB<input required type=file name=resume accept=".pdf,application/pdf"></label><p class=error id=resumeError role=alert></p><div class="row break"><button class=primary>Save PDF</button>'+(p.resumeName?btn('Download','downloadCV()','outline')+btn('Remove','dropResume()','outline'):'')+'</div></form><small>Only you can open it. An employer sees it only if you attach it to an application.</small></section>'+
  '<section class="box stack"><h2>Résumé from your profile</h2><p>Mokha lays out your profile as a résumé that you can print or save as a PDF.</p><div class="row break">'+btn('Preview résumé','resumePreview()','primary')+btn('Edit profile','go(5)','outline')+'</div></section></div>'
}
async function storeResume(file){
 const {f,store}=cloud,uid=user.uid,p=profileOf(),batch=f.writeBatch(store),ref=record('candidates',uid,'files','resume')
 if(file)batch.set(ref,{pdf:f.Bytes.fromUint8Array(await pdfBytes(file))});else batch.delete(ref)
 batch.update(record('candidates',uid),{resumeName:file?file.name.slice(0,120):'',created:p.created||f.serverTimestamp(),updated:f.serverTimestamp()})
 if(user?.uid!==uid)throw Error('Sign in again.')
 await batch.commit();await refresh()
}
async function sendResume(event){
 event.preventDefault()
 const button=event.submitter,file=event.target.elements.resume.files[0]
 if(button)button.disabled=true
 try{await storeResume(file);note('Résumé saved','ok')}
 catch(e){if($('resumeError'))$('resumeError').textContent=e.code?'Could not save. Please try again.':e.message}
 finally{if(button)button.disabled=false}
}
function dropResume(){form('Remove résumé?','<p>This deletes the saved PDF. Applications you already sent keep their copy.</p>','Remove résumé',async()=>{await storeResume(null);modal.close();note('Résumé removed','ok')})}

function settingsPage(){
 const part=(id,title,body)=>'<section class="box stack" id='+id+'><h2>'+title+'</h2>'+body+'</section>'
 return '<div class=stack>'+
  part('secAccount','Account','<p>'+esc(user.email)+'</p><p>You can sign in with '+[user.hasGoogle&&'Google',user.hasPassword&&'your email and password'].filter(Boolean).join(' or ')+'.</p><div class="row break">'+(db.isOwner?'':btn(user.hasPassword?'Change password':'Add a password','passwordForm()','outline'))+(user.hasGoogle?'':btn('Connect Google','addGoogle()','outline'))+btn('Edit profile','go(5)','outline')+'</div>')+
  part('secPrivacy','Privacy','<ul class=noticeList>'+notices.privacy[1].map(x=>'<li>'+x+'</li>').join('')+'</ul><div class="row break">'+btn('Download my data','downloadData()','outline')+btn('Read the rules',"showNotice('terms')",'outline')+'</div>')+
  part('secSecurity','Security','<p>You sign in again every '+sessionDays+' days. Sign out when you use a shared phone or computer.</p><p>Mokha never asks for an OTP, password or payment by phone or message.</p>'+btn('Sign out','signOut()','outline'))+
  part('secHelp','Help and support','<div class="row break">'+btn('Trouble signing in?','signInHelp()','outline')+btn('Safety advice',"openHome('secSafe')",'outline')+btn('Questions and answers',"openHome('secFaq')",'outline')+'</div><p>To report a bad job, open it and choose Report this job.</p>')+
  part('secDelete','Delete account','<p>Send a request and Mokha reviews it. Your account stays until the deletion is done.</p><button type=button class="outline closureButton" onclick="requestClosure()">Request deletion</button><small class=closureState role=status></small>')+'</div>'
}
function plain(value){
 if(value?.toDate)return value.toDate().toISOString()
 if(Array.isArray(value))return value.map(plain)
 return value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([k,v])=>[k,plain(v)])):value
}
const myData=()=>plain({account:{name:user.name,email:user.email},profile:profileOf(),applications:db.apps,savedJobs:db.saved.map(s=>s.id),jobAlert:db.alert||null})
function downloadData(){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(myData(),null,1)],{type:'application/json'}))
 a.download='mokha-my-data.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
