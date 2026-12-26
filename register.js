let pendingLogin=null,joining=window.location?.hash==='#register',afterJoin=null,joinBusy=false
function needsCandidate(){return employerOnly&&user&&!profileOf()}
function cancelIncomplete(){
 if(!user&&firebaseSession?.auth.currentUser&&!joinBusy){
  accessVersion++
  firebaseSession.sdk.signOut(firebaseSession.auth).catch(()=>note('Unable to sign out. Please retry.'))
 }
}
function syncRegistration(){
 joining=window.location?.hash==='#register'
 if(!joining){afterJoin=null;cancelIncomplete()}
}
async function save(id){
 if(!user)return login('Applicant',()=>save(id))
 if(needsCandidate())return registerPage(()=>save(id))
 if(!job(id))return note('This job is unavailable.')
 try{await api('save',{id})}catch{return note('Could not update your saved jobs. Please retry.','error')}
 if(selectedJob!==null)jobPage(selectedJob)
 else list()
 note(saved(job(id))?'Job saved':'Removed from saved jobs','ok')
}
function registerPage(done){
 if(user&&profileOf())return go(5)
 modal.close();afterJoin=done;joining=true
 if(window.location&&window.location.hash!=='#register')window.history.pushState(null,'','#register')
 render();window.scrollTo(0,0)
}
function leaveRegistration(signIn=false){
 if(joinBusy)return
 const next=afterJoin
 joining=false;afterJoin=null
 if(!signIn)cancelIncomplete()
 if(window.location)window.history.replaceState(null,'',window.location.pathname+window.location.search+(selectedJob!==null?'#job-'+selectedJob:!page&&browsing?'#jobs':''))
 render()
 if(signIn&&!user)return login('Applicant',next)
 if(signIn&&next)return next()
 if(signIn&&user)go(6)
}
function privateFields(p){
 return '<div class=pair><label>Work status<select name=experience>'+opts(['','Fresher','Experienced'],p.experience||'')+'</select></label>'+phoneField(p.mobile)+'</div>'
}
function phoneField(value=''){
 return '<label>Mobile number (optional)<input type=tel inputmode=numeric autocomplete=tel-national placeholder="10-digit Indian number" name=mobile maxlength=10 pattern="[6-9][0-9]{9}" value="'+esc(value)+'"></label>'
}
function privateValues(d,p){
 const mobile=(d.mobile??p.mobile??'').trim(),experience=d.experience??p.experience??''
 if(mobile&&!/^[6-9][0-9]{9}$/.test(mobile))throw Error('Enter a valid 10-digit mobile number.')
 if(!['','Fresher','Experienced'].includes(experience))throw Error('Choose your work status.')
 return {mobile,experience}
}
const joinSteps=['Account','About you','Education','Work preferences','Skills','Résumé','Review']
let joinStep=0,joinUid=''
const joinError=text=>{const box=$('joinError');if(box){box.textContent=text;if(text)box.focus?.()}}
function drawRegistration(){
 // During sign-in, finishSignIn leaves this page itself.
 if(user&&profileOf()){if(!loginBusy)leaveRegistration(true);return}
 const who=memberProfile(firebaseSession?.auth.currentUser),uid=who?.uid||''
 if(main.querySelector?.('#joinForm')&&joinUid===uid)return
 const draft=uid?loadDraft('seeker:'+uid):null
 joinUid=uid;joinStep=uid?Math.max(1,Math.min(draft?.step||1,5)):0
 head.innerHTML='<button class=joinBrand onclick="leaveRegistration()">'+mokhaLogo()+'</button><div class=signupLine>'+(who?'Email confirmed':'Already registered? '+btn('Login','leaveRegistration(true)'))+'</div>'+btn('For employers','employer()','outline')
 const art='<svg viewBox="0 0 240 145" aria-hidden="true"><ellipse cx="120" cy="131" rx="104" ry="9" fill="#dfeaff"/><circle cx="119" cy="69" r="65" fill="#eaf1ff"/><g transform="rotate(-8 120 75)"><rect x="65" y="15" width="106" height="116" rx="12" fill="#3766e8"/><rect x="72" y="22" width="92" height="102" rx="8" fill="white"/><rect x="98" y="10" width="43" height="17" rx="6" fill="#142e67"/><circle cx="98" cy="52" r="14" fill="#bed3ff"/><circle cx="98" cy="49" r="5" fill="#3766e8"/><path d="M89 61q9-15 18 0" fill="#3766e8"/><path d="M122 46h25m-25 10h17M88 79h59M88 92h59M88 105h37" stroke="#a9bfe7" stroke-width="5" stroke-linecap="round"/></g><circle cx="173" cy="96" r="25" fill="#275be1"/><path d="m161 96 8 8 16-17" stroke="white" stroke-width="5" fill="none" stroke-linecap="round"/><path fill="#8cb8ff" d="m40 38 4 11 11 4-11 4-4 11-4-11-11-4 11-4zm153-24 4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/></svg>'
 const status=[['Fresher','Looking for my first job','star'],['Experienced','I have worked before','work']].map(([v,t,k])=>'<label><input type=radio required name=experience value="'+v+'"><span>'+ic(k)+'<b>'+v+'</b><small>'+t+'</small></span></label>').join('')
 const week=days.map(d=>'<label><input type=checkbox name="'+d+'"><span>'+d+'</span></label>').join('')
 const pane=(i,title,body)=>'<div id=join'+i+' hidden><h2 tabindex=-1>'+title+'</h2>'+body+'</div>'
 main.innerHTML='<div class=joinLayout><aside>'+art+'<h2>With a free account</h2><ul><li>Find part-time shifts that fit your week</li><li>Save jobs and get alerts for new openings</li><li>Track applications and interviews</li></ul></aside><section><button class=joinBack onclick="leaveRegistration()">← Back to jobs</button><h1>Create your Mokha profile</h1><p>Find part-time work near you. Registration is free.</p>'+stepBar('join',joinSteps)+'<form id=joinForm novalidate>'+
  pane(0,'Start with your account','<p>Your email is confirmed first. If you already have a profile, you go straight to your dashboard.</p><button type=button class=primary id=joinGoogle disabled onclick="googleJoin(this)">Continue with Google</button><button type=button id=joinEmail class=outline onclick="createAccount(\'Applicant\',afterJoin)">Register with email and password</button><p class=joinPrivacy>If you use Google, it gives Mokha your name, email and profile photo. Mokha is for people aged 18 and over.</p>')+
  pane(1,'About you',(who?.photo?'<div class=joinPhoto><img alt="" width=56 height=56 referrerpolicy=no-referrer src="'+esc(who.photo)+'"><small>Your profile photo comes from Google.</small></div>':'')+input('Full name','contact','text',who?.name.slice(0,48)||'','autocomplete=name maxlength=48')+'<label>Email address<input readonly type=email value="'+esc(who?.email)+'"></label><small>Confirmed. '+btn('Use another account','signOut()','orgLink')+'</small><div class=joinPair>'+phoneField()+'<label>Current city<select name=city>'+opts(cities.slice(1),city==='All cities'?'Nellore':city)+'</select></label></div><fieldset><legend>Work status</legend><div class=joinTypes>'+status+'</div></fieldset>')+
  pane(2,'Education','<p>Optional. Some employers ask for a minimum level.</p>'+eduFields({}))+
  pane(3,'Work preferences','<fieldset><legend>Available days <small>Choose at least two</small></legend><div class=joinDays>'+week+'</div></fieldset><div class=joinPair>'+input('Available from (IST)','start','time','16:00')+input('Until (IST)','end','time','22:00')+'</div><small>You can set different hours for each day in your profile.</small>'+workFields({}))+
  pane(4,'Skills and experience','<p>Optional. These details fill your résumé.</p>'+skillFields({})+'<label>About you<textarea name=bio maxlength=400></textarea></label>')+
  pane(5,'Résumé','<p>Optional. You can skip this step and add a résumé later.</p><label>Upload a PDF, up to 640 KB<input type=file name=resume accept=".pdf,application/pdf"></label><p>No PDF? Mokha can make a résumé from your answers.</p>'+btn('Preview my résumé','joinPreview()','outline'))+
  pane(6,'Review and finish','<div id=joinReview></div>'+acceptField('terms')+'<p class=joinPrivacy>Your profile is private. Registering does not send an application.</p>')+
  '<div role=alert id=joinError tabindex=-1></div><div class=stepButtons id=joinMoves><button type=button class=outline id=joinPrev onclick="moveJoin(-1)">Back</button><button type=submit id=joinButton>Continue</button></div><small id=joinDraft class=draftLine>'+draftText+btn('Clear answers','clearJoin()','orgLink')+'</small></form></section></div>'
 const form=$('joinForm')
 if(draft)fillForm(form,draft.data)
 showJoin()
 form.oninput=()=>saveDraft('seeker:'+uid,form,joinStep)
 form.onsubmit=submitRegistration
 if(!uid)startAuth().then(()=>{if(form===$('joinForm'))$('joinGoogle').disabled=false}).catch(e=>joinError(e.message))
}
function showJoin(){
 showStep('join',joinSteps,joinStep)
 $('joinMoves').hidden=$('joinDraft').hidden=!joinStep
 $('joinPrev').hidden=joinStep<2
 $('joinButton').textContent=joinStep===6?'Create my profile':'Continue'
}
function clearJoin(){clearDraft('seeker:'+joinUid);main.innerHTML='';drawRegistration()}
// Not named joinGoogle: inside the form that name means the button.
async function googleJoin(button){
 if(loginBusy||joinBusy)return
 button.disabled=true;loginBusy=true;joinError('')
 try{
  const {sdk,auth}=firebaseSession
  await finishSignIn(await sdk.signInWithPopup(auth,googleChooser()),'Applicant',afterJoin)
 }catch(e){joinError(signInProblem(e))}
 finally{loginBusy=false;button.disabled=false}
}
const joinData=()=>Object.fromEntries(new FormData($('joinForm')))
function joinPreview(){
 try{pop('My résumé',resumePaper(profileValues(registrationValues(joinData())),memberProfile(firebaseSession?.auth.currentUser).email)+btn('Back to registration','modal.close()','primary'))}
 catch(e){joinError(e.message)}
}
function registrationValues(d){
 if(!d.contact.trim()||!d.experience)throw Error('Enter your name and select your work status.')
 privateValues(d,{})
 if(days.filter(day=>d[day]).length<2)throw Error('Select at least two available days.')
 if(!d.start||!d.end||d.start>=d.end)throw Error('End time must be later than start time.')
 const result={college:'',skills:'',bio:'',...d}
 days.forEach((day,i)=>{result['s'+i]=d.start;result['e'+i]=d.end})
 return result
}
async function moveJoin(by){
 const form=$('joinForm'),from=joinStep
 joinError('')
 if(by>0){
  if(!paneReady($('join'+from)))return
  try{
   const d=joinData()
   if(from===1&&!d.contact.trim())throw Error('Enter your name.')
   if(from===3)registrationValues(d)
   profileExtras(d)
   if(from===5){
    if(d.resume?.size)await pdfBytes(d.resume)
    $('joinReview').innerHTML=infoList([...profileRows(profileValues(registrationValues(d))),['Résumé',d.resume?.size?d.resume.name:'Not added']])
   }
  }catch(e){return joinError(e.message)}
  if(joinStep!==from||form!==$('joinForm'))return
 }
 joinStep=from+by
 showJoin();saveDraft('seeker:'+joinUid,form,joinStep)
 $('join'+joinStep).querySelector?.('h2')?.focus()
 window.scrollTo(0,0)
}
async function submitRegistration(e){
 e.preventDefault()
 if(joinBusy||!joinStep)return
 if(joinStep<6)return moveJoin(1)
 if(!paneReady($('join6')))return
 const form=e.target,button=$('joinButton'),identity=firebaseSession?.auth.currentUser
 joinBusy=true;button.disabled=true;form.setAttribute?.('aria-busy','true');joinError('')
 const same=()=>joining&&firebaseSession.auth.currentUser?.uid===identity.uid&&form===$('joinForm')
 try{
  const d=registrationValues(joinData())
  if(!d.accept)throw Error('Accept the rules and the privacy notice.')
  if(!memberProfile(identity))throw Error('Sign in with a confirmed account.')
  await checkAccess(identity)
  if(!same())return
  const created=await saveCandidate(d,{},identity.uid,true)
  clearDraft('seeker:'+identity.uid)
  if(!same())return
  employerOnly=false;verifiedUid=identity.uid
  await refresh()
  if(!joining||user?.uid!==identity.uid)return
  joinBusy=false
  const next=afterJoin
  leaveRegistration(true)
  if(!created||next)note(created?'Your profile is ready.':'Welcome back. Your existing profile was kept.','ok')
  else pop('Registration complete','<div class=stack><p>Your profile is ready. You can now save jobs and apply.</p>'+btn('Find jobs','modal.close();browseLocal()','primary')+btn('Go to my dashboard','modal.close()','outline')+'</div>')
 }catch(ex){
  joinError(authProblems[ex.code]||(ex.code&&ex.code!=='mokha/suspended'?'Could not finish registration. Check your connection and retry.':ex.message))
 }finally{form.setAttribute?.('aria-busy','false');button.disabled=false;joinBusy=false}
}
