// Profile details shared by registration, the profile page and the résumé, plus saved drafts and step forms.
// Values must match validExtras in firestore.rules.
const termsVersion='2026-12-26'
const eduLevels=['Class 10','Class 12','Diploma','Degree','Postgraduate']
const joinTimes=['Immediately','Within 1 week','Within 2 weeks','Within 1 month']
const shiftNames=['Morning','Afternoon','Evening']
const languageNames=['Telugu','Hindi','English','Tamil','Kannada','Malayalam','Marathi','Bengali','Gujarati','Urdu']
const extraKeys=['level','student','course','specialization','gradYear','categories','places','payMin','minDays','maxHours','shifts','joining','languages','certifications','history']

const choose=(label,name,rows,value='',blank='Choose')=>'<label>'+label+'<select name='+name+'>'+(blank?'<option value="">'+blank+'</option>':'')+rows.map(r=>Array.isArray(r)?r:[r,r]).map(([v,t])=>'<option value="'+esc(v)+'"'+(String(v)===String(value)?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>'
// Each box has its own name, so an ordinary form object holds every choice.
const ticks=(legend,prefix,rows,on=[],hint='')=>'<fieldset class="kindPick tickGrid"><legend>'+legend+'</legend>'+rows.map(r=>Array.isArray(r)?r:[r,r]).map(([v,t])=>'<label><input type=checkbox value=1 name="'+prefix+v+'"'+(on.includes(v)?' checked':'')+'>'+esc(t)+'</label>').join('')+(hint?'<small>'+hint+'</small>':'')+'</fieldset>'
const ticked=(d,prefix,values)=>values.filter(v=>d[prefix+v])
const line=(label,name,most,value='',hint='')=>'<label>'+label+'<input name='+name+' maxlength='+most+' value="'+esc(value)+'" placeholder="'+hint+'"></label>'
const number=(label,name,low,high,value='')=>'<label>'+label+'<input type=number inputmode=numeric name='+name+' min='+low+' max='+high+' value="'+esc(value)+'"></label>'
const jobCats=()=>cats.slice(1).map((c,i)=>[i+1,c])

const eduFields=p=>'<input type=hidden name=more value=1><div class=two>'+choose('Education level','level',eduLevels,p.level)+choose('Are you studying now?','student',[['yes','Yes'],['no','No']],p.student===undefined?'':p.student?'yes':'no')+'</div>'+
 line('College, university or school','college',80,p.college)+'<div class=two>'+line('Course','course',80,p.course,'B.Com')+line('Specialization','specialization',80,p.specialization,'Accounting')+'</div>'+number('Completion year','gradYear',1980,2040,p.gradYear)
const workFields=p=>ticks('Preferred work','cat',jobCats(),p.categories)+ticks('Preferred cities','place',cities.slice(1),p.places,'Choose up to 5.')+
 ticks('Preferred shifts','shift',shiftNames,p.shifts)+'<div class=two>'+number('Expected hourly pay in ₹','payMin',1,10000,p.payMin)+number('Most hours per week','maxHours',1,70,p.maxHours)+
 choose('Fewest days per week','minDays',[2,3,4,5,6,7],p.minDays)+choose('When can you start?','joining',joinTimes,p.joining)+'</div>'
const skillFields=p=>line('Skills','skills',160,p.skills,'Customer service, billing')+ticks('Languages','lang',languageNames,p.languages)+line('Certifications','certifications',200,p.certifications,'Tally, food safety')+
 '<label>Work experience<textarea name=history maxlength=600 placeholder="Sales helper, 6 months, clothing shop in Nellore">'+esc(p.history)+'</textarea></label>'

// Without the hidden "more" field the form did not show these details, so the saved ones are kept.
function profileExtras(d,p={}){
 if(!d.more)return Object.fromEntries(extraKeys.filter(k=>p[k]!==undefined).map(k=>[k,p[k]]))
 const out={},whole=(key,low,high,label)=>{
  if(!d[key])return
  const n=Number(d[key]);if(!Number.isInteger(n)||n<low||n>high)throw Error(label+' must be from '+low+' to '+high.toLocaleString('en-IN')+'.')
  out[key]=n
 }
 whole('gradYear',1980,2040,'Completion year');whole('payMin',1,10000,'Expected hourly pay');whole('minDays',2,7,'Fewest days');whole('maxHours',1,70,'Most hours per week')
 for(const [key,most] of [['course',80],['specialization',80],['certifications',200],['history',600]]){const v=(d[key]||'').trim().slice(0,most);if(v)out[key]=v}
 if(eduLevels.includes(d.level))out.level=d.level
 if(joinTimes.includes(d.joining))out.joining=d.joining
 if(['yes','no'].includes(d.student))out.student=d.student==='yes'
 const lists={categories:ticked(d,'cat',[1,2,3,4,5]),places:ticked(d,'place',cities.slice(1)),shifts:ticked(d,'shift',shiftNames),languages:ticked(d,'lang',languageNames)}
 if(lists.places.length>5)throw Error('Choose up to 5 preferred cities.')
 for(const [key,list] of Object.entries(lists))if(list.length)out[key]=list
 return out
}
const weekText=week=>days.filter(d=>week?.[d]).map(d=>d+' '+week[d].map(hhmm).join(' – ')).join(', ')
// Heading and value for every detail the person gave.
function profileRows(p){
 return Object.entries({
  Name:p.contact,City:p.city,Mobile:p.mobile,'Work status':p.experience,'Education level':p.level,Studying:p.student===undefined?'':p.student?'Yes':'No','College or school':p.college,Course:[p.course,p.specialization].filter(Boolean).join(', '),'Completion year':p.gradYear,
  'Preferred work':p.categories?.map(c=>cats[c]).join(', '),'Preferred cities':p.places?.join(', '),'Preferred shifts':p.shifts?.join(', '),'Expected pay':p.payMin&&money(p.payMin)+'/hr','Fewest days per week':p.minDays,'Most hours per week':p.maxHours,'Can start':p.joining,
  'Availability (IST)':weekText(p.week),Skills:p.skills,Languages:p.languages?.join(', '),Certifications:p.certifications,'Work experience':p.history
 }).filter(([,v])=>v)
}
const infoList=rows=>'<dl class=orgInfo>'+rows.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd class=lines>'+esc(v)+'</dd>').join('')+'</dl>'
function resumePaper(p,email){
 const part=(title,text)=>text?'<h3>'+title+'</h3><p>'+esc(text)+'</p>':''
 return '<article id=paper class=stack><h2>'+esc(p.contact)+'</h2><p>'+esc([p.city,email,p.mobile].filter(Boolean).join(' · '))+'</p>'+part('Profile',p.bio)+
  part('Education',[[p.level,p.course,p.specialization].filter(Boolean).join(', '),p.college,p.gradYear].filter(Boolean).join('\n'))+part('Work experience',p.history)+part('Skills',p.skills)+part('Certifications',p.certifications)+part('Languages',p.languages?.join(', '))+
  part('Availability (IST)',days.filter(d=>p.week?.[d]).map(d=>d+' '+p.week[d].map(hhmm).join(' – ')).join('\n'))+'</article>'
}

// Unfinished forms stay on this device for 7 days. Files and passwords are never kept.
const draftText='Your answers stay on this device for 7 days, or until you submit or sign out. '
const draftKey=kind=>'mokha:draft:'+kind
function saveDraft(kind,form,step){
 try{localStorage.setItem(draftKey(kind),JSON.stringify({at:Date.now(),step,data:Object.fromEntries([...new FormData(form)].filter(([k,v])=>typeof v==='string'&&k!=='accept'))}))}catch{}
}
function clearDraft(kind){try{localStorage.removeItem(draftKey(kind))}catch{}}
function loadDraft(kind){
 try{
  const draft=JSON.parse(localStorage.getItem(draftKey(kind)))
  if(draft&&draft.data&&Date.now()-draft.at<7*864e5)return draft
 }catch{}
 clearDraft(kind);return null
}
function fillForm(form,data){
 for(const field of form.elements||[]){
  if(!field.name||field.type==='file'||field.type==='hidden'||field.readOnly)continue
  const value=data[field.name]
  if(['checkbox','radio'].includes(field.type))field.checked=field.type==='radio'?field.value===value:!!value
  else if(value!==undefined)field.value=value
 }
}
// Step forms: one pane per step inside one form.
const stepBar=(id,names)=>'<ol class=steps id='+id+'>'+names.map(n=>'<li><span>'+n+'</span></li>').join('')+'</ol><p class=stepNow id='+id+'Now role=status></p>'
function showStep(id,names,step){
 names.forEach((name,i)=>{
  const pane=$(id+i);pane.hidden=i!==step
  const mark=$(id).children?.[i]
  if(mark){mark.className=i<step?'done':'';if(i===step)mark.setAttribute('aria-current','step');else mark.removeAttribute('aria-current')}
 })
 $(id+'Now').textContent='Step '+(step+1)+' of '+names.length+': '+names[step]
}
function paneReady(pane){
 const bad=[...pane.querySelectorAll('input,select,textarea')].find(e=>e.checkValidity&&!e.checkValidity())
 bad?.reportValidity()
 return !bad
}

// Plain summaries. The owner must have them checked by a lawyer.
const notices={
 terms:['Rules for using Mokha',['Mokha is for people aged 18 and over.','Give true information and keep one account.','You never pay to register, apply or attend an interview.','Mokha reviews employers and jobs, but it is not your employer. Confirm the pay, hours and workplace yourself.','Accounts that mislead or harm others can be suspended.']],
 business:['Rules for employers',['Register only a business you are allowed to hire for.','Post real jobs with true pay, hours and place.','Never ask applicants for money, bank details, passwords or codes.','Use applicant details only for hiring. Check that each person is 18 or over before they start.','Mokha can hide jobs or suspend an employer that breaks these rules.']],
 privacy:['How Mokha uses your information',['Job seekers: your profile is private. The site owner can see it for account review.','When you apply, that employer sees your name, email, chosen days and message, and your résumé if you attach it.','Employers: your business and contact details are seen only by you and Mokha administrators. Your company name appears on your jobs.','Your information is stored with Google Firebase. The database is in Mumbai. Mokha does not sell it.','You can ask Mokha to delete your account from your account menu.']]}
function showNotice(kind){
 const [title,rows]=notices[kind],text='<ul class=noticeList>'+rows.map(x=>'<li>'+x+'</li>').join('')+'</ul>'
 pop(title,'<div class=stack>'+text+'<small>Version '+termsVersion+'</small>'+btn('Close','modal.close()','primary')+'</div>')
}
const acceptField=kind=>'<label class=acceptLine><input type=checkbox required name=accept value=1><span>I accept the rules and the privacy notice.</span></label><div class="row break">'+btn('Read the rules',"showNotice('"+kind+"')",'orgLink')+btn('Read the privacy notice',"showNotice('privacy')",'orgLink')+'</div>'
