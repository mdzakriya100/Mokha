function employerRoute(){return window.location?.hash==='#employer'}
function employer(){
 if(joinBusy)return
 joining=false;afterJoin=null;selectedJob=null;wantPost=false
 modal.close();modal.innerHTML=''
 if(window.location&&!employerRoute())window.history.pushState(null,'','#employer')
 page=user?3:0
 if(!user)return employerWelcome()
 render();window.scrollTo(0,0)
}
function employerWelcome(){
 head.innerHTML='<button class=joinBrand onclick="homeCity()">'+mokhaLogo()+'</button>'+btn('Browse jobs','browseJobs()','outline')
 main.innerHTML='<section class="bizCard bizLogin">'+ic('work')+'<small>MOKHA FOR EMPLOYERS</small><h1>Employer login</h1><p>Use your work account to manage jobs and review applicants.</p><button id=googleContinue disabled class=primary>Continue with Google</button><p id=authStatus role=status aria-live=polite>Connecting…</p>'+emailSignIn()+'<div class=bizStart><b>New employer?</b><p>Create your account, then register your business in two steps. We review every business before it can post jobs.</p><button id=employerRegister disabled class=outline onclick="document.getElementById(\'googleContinue\').click()">Register with Google</button>'+btn('Register with email and password',"createAccount('Employer')",'outline')+'</div></section>'
 window.scrollTo(0,0)
 return login('Employer')
}
function businessRecord(d,email){
 const contact=d.contact.trim(),company=d.company.trim(),area=d.area.trim()
 if(contact.length<2||!company||!area||!cities.slice(1).includes(d.city))throw Error('Complete your name, company and branch details.')
 if(!['Company','Proprietor'].includes(d.kind)||!/^[6-9][0-9]{9}$/.test(d.mobile))throw Error('Check account type and mobile number.')
 const site=(d.site||'').trim()
 let url
 if(site){
 try{url=new URL(site)}catch{throw Error('Enter the official website starting with https://')}
 if(url.protocol!=='https:'||url.username||url.password||url.port||!/^([a-z0-9-]+[.])+[a-z]{2,}$/.test(url.hostname))throw Error('Enter the official HTTPS business website.')
 }
 return {contact,company,area,address:(d.address||'').trim(),registration:(d.registration||'').trim(),site:url?.origin||'',email,kind:d.kind,mobile:d.mobile,city:d.city,review:'Pending'}
}
function registerCompany(previous=null){
 const uid=user.uid,email=user.email
 main.innerHTML='<div class=bizWrap><div class=bizSteps><span id=basicStep aria-current=step>Basic details</span><i></i><span id=companyStep>Company details</span></div><section class=bizCard><form id=businessForm><div id=basicPane><div class=bizIcon><svg viewBox="0 0 44 34" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="2" width="40" height="30" rx="4"/><circle cx="14" cy="13" r="4"/><path d="M7 25q7-13 14 0M25 11h11m-11 6h11m-11 6h8"/></svg></div><h1 tabindex=-1>Register your business</h1><p>Tell us who will manage your employer account.</p>'+btn('Joining as a recruiter?','openTeam()','outline')+'<label>Mobile number<span class=bizPhone><b>+91</b><input type=tel required name=mobile autocomplete=tel-national inputmode=numeric maxlength=10 pattern="[6-9][0-9]{9}" placeholder="10-digit mobile number"></span></label><fieldset><legend>Account type</legend><div class=bizKinds><label><input type=radio name=kind value=Company checked> Company / business</label><label><input type=radio name=kind value=Proprietor> Individual / proprietor</label></div></fieldset>'+input('Full name','contact','text',user.name||'','minlength=2 maxlength=80 autocomplete=name placeholder="Name as per PAN"')+'<label>Official email address<input readonly type=email value="'+esc(email)+'"></label><small>Verified email. '+btn('Switch account','signOut()','homeLink')+'</small><button class=primary>Continue</button></div><div id=companyPane hidden>'+ic('work')+'<h1 tabindex=-1>Company details</h1><p>We use these details to review your business.</p>'+input('Legal business name','company','text','','maxlength=60 autocomplete=organization')+input('Registered address','address','text','','maxlength=180 autocomplete=street-address')+'<label>Registration reference (optional)<input name=registration maxlength=80 placeholder="Business registration reference"></label><small>Do not enter personal ID or tax numbers.</small><label>Primary branch city<select name=city>'+opts(cities.slice(1),city==='All cities'?'Nellore':city)+'</select></label>'+input('Branch address','area','text','','maxlength=120 autocomplete=street-address')+'<label>Official website (optional)<input type=url name=site maxlength=150 placeholder="https://example.com"></label><small>Your contact details are shared with the Mokha administrator for verification. Applicants cannot see your phone number.</small><div class=bizButtons>'+btn('Back','businessStep(false)','outline')+'<button class=primary>Submit for review</button></div></div><p role=alert class=error id=bizError tabindex=-1></p></form></section></div>'
 if(previous){
  const fields=$('businessForm').elements
  for(const key of ['contact','mobile','kind','company','address','registration','city','area','site']){
   if(fields.namedItem(key))fields.namedItem(key).value=previous[key]||''
  }
 }
 businessStep(false)
 $('businessForm').onsubmit=async event=>{
  event.preventDefault()
  if($('companyPane').hidden){
   const contact=event.target.elements?.namedItem('contact')
   if(contact&&contact.value.trim().length<2){$('bizError').textContent='Enter your full name.';contact.focus();return}
   return businessStep(true)
  }
  const button=event.submitter,form=event.target
  if(form.getAttribute?.('aria-busy')==='true')return
  form.setAttribute?.('aria-busy','true')
  if(button)button.disabled=true
  try{
   const data=businessRecord(Object.fromEntries(new FormData(form)),email)
   if(user?.uid!==uid)return
   await cloud.f.setDoc(record('employers',uid),{...data,submitted:cloud.f.serverTimestamp()})
   if(user?.uid===uid&&page===3)await desk()
  }catch(e){
   const error=$('bizError')
   if(error&&user?.uid===uid){
    error.textContent=e.code?'Could not submit. Refresh to check your verification status.':e.message
    error.focus?.()
   }
  }
  finally{form.setAttribute?.('aria-busy','false');if(button)button.disabled=false}
 }
}
function businessStep(second){
 const first=$('basicPane'),last=$('companyPane')
 $('bizError').textContent=''
 first.hidden=second;last.hidden=!second
 for(const el of last.querySelectorAll('input,select'))el.disabled=!second
 $('basicStep').setAttribute('aria-current',second?'false':'step')
 $('companyStep').setAttribute('aria-current',second?'step':'false')
 ;(second?last:first).querySelector?.('h1')?.focus()
 window.scrollTo(0,0)
}
