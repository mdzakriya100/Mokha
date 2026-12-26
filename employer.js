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
 main.innerHTML='<section class="bizCard bizLogin">'+ic('work')+'<small>MOKHA FOR EMPLOYERS</small><h1>Employer login</h1><p>Use your work account to manage jobs and review applicants.</p><button id=googleContinue disabled class=primary>Continue with Google</button><p id=authStatus role=status aria-live=polite>Connecting…</p>'+emailSignIn()+'<div class=bizStart><b>New employer?</b><p>Create your account, then register your business in five short steps. We review every business before it can post jobs.</p><button id=employerRegister disabled class=outline onclick="document.getElementById(\'googleContinue\').click()">Register with Google</button>'+btn('Register with email and password',"createAccount('Employer')",'outline')+'</div></section>'
 window.scrollTo(0,0)
 return login('Employer')
}
// Values must match companyDetails in firestore.rules.
const bizSteps=['Your details','Company','Business checks','Hiring needs','Review']
const relations=['Owner or director','HR or recruiter','Branch or store manager','Other authorized person']
const industries=['Food and beverage','Hotels','Retail','Events','Logistics','Education','Healthcare','Office services','Other']
const sizes=['1 to 10','11 to 50','51 to 200','201 to 1,000','More than 1,000']
const hireOften=['One time','Every month','Every season','All year']
const workforce=['Students','Freshers','Experienced','Anyone suitable']
let bizStep=0
function siteOrigin(value){
 const site=(value||'').trim()
 if(!site)return ''
 let url
 try{url=new URL(site)}catch{throw Error('Enter the official website starting with https://')}
 if(url.protocol!=='https:'||url.username||url.password||url.port||!/^([a-z0-9-]+[.])+[a-z]{2,}$/.test(url.hostname))throw Error('Enter the official HTTPS business website.')
 return url.origin
}
function businessChecks(d){
 const gstin=(d.gstin||'').trim().toUpperCase(),cin=(d.cin||'').trim().toUpperCase()
 if(gstin&&!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin))throw Error('Check the GSTIN. It has 15 letters and numbers.')
 if(cin&&!/^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/.test(cin))throw Error('Check the CIN. It has 21 letters and numbers.')
 const out={gstin,cin,registration:(d.registration||'').trim(),proof:(d.proof||'').trim(),document:d.document?.size?d.document.name.slice(0,120):''}
 if(!Object.values(out).some(Boolean))throw Error('Give at least one way to check your business.')
 return out
}
function businessRecord(d,email){
 const contact=d.contact.trim(),company=d.company.trim(),area=d.area.trim()
 if(contact.length<2||!company||!area||!cities.slice(1).includes(d.city))throw Error('Complete your name, company and branch details.')
 if(!['Company','Proprietor'].includes(d.kind)||!/^[6-9][0-9]{9}$/.test(d.mobile))throw Error('Check account type and mobile number.')
 if(!(d.designation||'').trim()||!relations.includes(d.relation))throw Error('Enter your job title and your role in the business.')
 const out={contact,company,area,address:(d.address||'').trim(),site:siteOrigin(d.site),email,kind:d.kind,mobile:d.mobile,city:d.city,designation:d.designation.trim(),relation:d.relation,review:'Pending',terms:termsVersion}
 const more={...businessChecks(d),about:(d.about||'').trim(),headquarters:(d.headquarters||'').trim(),industry:industries.includes(d.industry)?d.industry:'',size:sizes.includes(d.size)?d.size:'',frequency:hireOften.includes(d.frequency)?d.frequency:'',workforce:workforce.includes(d.workforce)?d.workforce:''}
 for(const [k,v] of Object.entries(more))if(v)out[k]=v
 const places=ticked(d,'place',cities.slice(1)),categories=ticked(d,'cat',[1,2,3,4,5]),openings=Number(d.openings||0)
 if(!Number.isInteger(openings)||openings<0||openings>1000)throw Error('Openings must be a whole number up to 1,000.')
 if(places.length)out.places=places
 if(categories.length)out.categories=categories
 if(openings)out.openings=openings
 return out
}
const bizDraft=()=>'employer:'+user.uid
function registerCompany(previous=null){
 const uid=user.uid,email=user.email,kind=bizDraft(),p=previous||{},draft=loadDraft(kind),old=p.document
 const pane=(i,icon,title,text,body)=>'<div id=biz'+i+' hidden>'+ic(icon)+'<h1 tabindex=-1>'+title+'</h1><p>'+text+'</p>'+body+'</div>'
 main.innerHTML='<div class=bizWrap>'+stepBar('biz',bizSteps)+'<section class=bizCard><form id=businessForm novalidate>'+
  pane(0,'user','Register your business','Tell us who will manage your employer account.',btn('Joining as a recruiter?','openTeam()','outline')+'<label>Mobile number<span class=bizPhone><b>+91</b><input type=tel required name=mobile autocomplete=tel-national inputmode=numeric maxlength=10 pattern="[6-9][0-9]{9}" placeholder="10-digit mobile number"></span></label><fieldset><legend>Account type</legend><div class=bizKinds><label><input type=radio name=kind value=Company checked> Company / business</label><label><input type=radio name=kind value=Proprietor> Individual / proprietor</label></div></fieldset>'+input('Full name','contact','text',user.name||'','minlength=2 maxlength=80 autocomplete=name')+input('Your job title','designation','text','','maxlength=60 autocomplete=organization-title placeholder="Store manager"')+choose('Your role in the business','relation',relations).replace('<select','<select required')+'<label>Work email<input readonly type=email value="'+esc(email)+'"></label><small>Confirmed when you signed in. '+btn('Switch account','signOut()','homeLink')+'</small>')+
  pane(1,'building','Company details','We use these details to review your business.',input('Legal business name','company','text','','maxlength=60 autocomplete=organization')+choose('Industry (optional)','industry',industries)+choose('Number of employees (optional)','size',sizes)+'<label>About the company (optional)<textarea name=about maxlength=400></textarea></label>'+input('Registered address','address','text','','maxlength=180 autocomplete=street-address')+line('Head office city (optional)','headquarters',80)+'<label>Primary branch city<select name=city>'+opts(cities.slice(1),city==='All cities'?'Nellore':city)+'</select></label>'+input('Branch address','area','text','','maxlength=120')+'<label>Official website (optional)<input type=url name=site maxlength=150 placeholder="https://example.com"></label><small>You can add more branches after approval.</small>')+
  pane(2,'shield','Business checks','Fill in what applies to you. One is enough to start.',line('GSTIN (optional)','gstin',15)+line('Company CIN (optional)','cin',21)+line('Other registration (optional)','registration',80,'','Shop licence or Udyam number')+'<label>No registration yet? Tell us how to check your business<textarea name=proof maxlength=300 placeholder="Shop location, years open, social page or a business phone number"></textarea></label><label>Business document (optional PDF, up to 640 KB)<input type=file name=document accept=".pdf,application/pdf"></label><small>'+(old?'You sent '+esc(old)+' before. Choose it again if it is still needed. ':'')+'Only Mokha administrators can open it. Do not send Aadhaar, a personal PAN card or bank details.</small>')+
  pane(3,'work','Hiring needs','This helps us understand your hiring. You can skip it.',ticks('Cities where you hire','place',cities.slice(1))+ticks('Kinds of work','cat',jobCats())+number('Openings now','openings',1,1000)+choose('How often do you hire?','frequency',hireOften)+choose('Who do you prefer to hire?','workforce',workforce))+
  pane(4,'reviewed','Review and submit','Check your details. An administrator reviews every business.','<div id=bizReview></div>'+acceptField('business')+'<small>Applicants cannot see your phone number or documents.</small>')+
  '<p role=alert class=error id=bizError tabindex=-1></p><div class=bizButtons><button type=button class=outline id=bizBack onclick="moveBusiness(-1)">Back</button><button class=primary id=bizNext>Continue</button></div><small class=draftLine>'+draftText+btn('Clear answers',"clearDraft(bizDraft());registerCompany(orgProfile)",'orgLink')+'</small></form></section></div>'
 const form=$('businessForm')
 if(previous)fillForm(form,{...p,...Object.fromEntries([...(p.places||[]).map(x=>['place'+x,1]),...(p.categories||[]).map(x=>['cat'+x,1])])})
 if(draft)fillForm(form,draft.data)
 bizStep=Math.min(draft?.step||0,3)
 showStep('biz',bizSteps,bizStep);businessButtons()
 form.oninput=()=>saveDraft(kind,form,bizStep)
 form.onsubmit=async event=>{
  event.preventDefault()
  if(form.getAttribute?.('aria-busy')==='true')return
  if(bizStep<bizSteps.length-1)return moveBusiness(1)
  if(!paneReady($('biz'+bizStep)))return
  const button=event.submitter
  form.setAttribute?.('aria-busy','true')
  if(button)button.disabled=true
  try{
   const values=Object.fromEntries(new FormData(form)),data=businessRecord(values,email),{f,store}=cloud,batch=f.writeBatch(store),file=record('employers',uid,'files','proof')
   if(!values.accept)throw Error('Accept the rules and the privacy notice.')
   if(data.document)batch.set(file,{pdf:f.Bytes.fromUint8Array(await pdfBytes(values.document))})
   else if(old)batch.delete(file)
   if(user?.uid!==uid)return
   batch.set(record('employers',uid),{...data,submitted:f.serverTimestamp(),accepted:f.serverTimestamp()})
   await batch.commit();clearDraft(kind)
   if(user?.uid===uid&&page===3)await desk()
  }catch(e){if(user?.uid===uid)businessError(e.code?'Could not submit. Refresh to check your verification status.':e.message)}
  finally{form.setAttribute?.('aria-busy','false');if(button)button.disabled=false}
 }
}
function businessError(text){const box=$('bizError');if(box){box.textContent=text;if(text)box.focus?.()}}
function businessButtons(){$('bizBack').hidden=!bizStep;$('bizNext').textContent=bizStep===bizSteps.length-1?'Submit for review':'Continue'}
async function moveBusiness(by){
 const form=$('businessForm'),d=Object.fromEntries(new FormData(form)),from=bizStep
 businessError('')
 if(by>0){
  if(!paneReady($('biz'+from)))return
  try{
   if(from===0&&d.contact.trim().length<2)throw Error('Enter your full name.')
   if(from===1)siteOrigin(d.site)
   if(from===2){businessChecks(d);if(d.document?.size)await pdfBytes(d.document)}
   if(from===3)$('bizReview').innerHTML=companySummary(businessRecord(d,user.email))
  }catch(e){return businessError(e.message)}
  if(bizStep!==from||$('businessForm')!==form)return
 }
 bizStep=from+by
 showStep('biz',bizSteps,bizStep);businessButtons();saveDraft(bizDraft(),form,bizStep)
 $('biz'+bizStep).querySelector?.('h1')?.focus()
 window.scrollTo(0,0)
}
