let stageFilter='',onlyLive=false
const localities=['Magunta Layout','Dargamitta','Mini Bypass','Vedayapalem','Stonehousepet','Trunk Road']
const inCity=j=>!j.closed&&(city==='All cities'||j.city===city)
function cityIntro(){
 const scene='<svg class="skyline" viewBox="0 0 360 164" aria-hidden="true"><circle cx="228" cy="81" r="68" fill="#bcd7ff"/><path fill="#8bb7fc" d="M0 109l50-21 55 6 32-25 44 31 83-25 96 30v40H0z"/><path fill="#6193ec" d="M0 124h360q-75 24-168 29T0 124"/><g stroke="#1c459e" stroke-width="4" fill="#f2f7ff"><path d="M26 101h306v11H26z"/>'+[60,120,180,240,300].map(x=>'<path d="M'+x+' 112v22h8v-22"/>').join('')+'</g><g fill="#13377f">'+[55,307].map((x,i)=>'<g transform="translate('+x+' '+(i?5:22)+') scale('+(i?-1:1)+' 1)"><path d="M0 120Q21 69 8 28Q29 70 11 120Z"/><path d="M10 32Q-14 6-33 39Q-19 31 10 32Q-21 38-15 65Q-6 42 10 32Q31 37 41 57Q44 31 10 32Q32 16 52 23Q33 2 10 32Q1 9-15 12Z"/></g>').join('')+'</g><path stroke="#153c90" fill="none" stroke-width="2.5" d="M106 37q9-4 15 4 7-8 15-4m9-14q7-3 12 3 6-6 12-3"/><path stroke="white" stroke-width="3" d="M87 138h60m9 5h74m14-10h34"/></svg>'
 return '<div class="intro launch"><div><strong>ONE OPPORTUNITY CHANGES EVERYTHING</strong><h1>Part-time jobs <em>'+(city==='All cities'?'across India':'in '+esc(city))+'</em></h1><p>Search by company, shift or hourly pay. For ages 18–23.</p></div>'+(city==='Nellore'?scene:'')+'</div>'
}
function nearby(){
 return (city==='Nellore'?'<div class=places>'+localities.map((x,i)=>btn(x,'localSearch('+i+')','local')).join('')+'</div>':'')+'<p class=trust>Practice jobs are examples. Never pay to apply or share an OTP.</p>'
}
function homeCity(){onlyLive=false;runSearch('','Nellore',true);window.scrollTo(0,0)}
function localSearch(i){runSearch(localities[i],'Nellore',true)}
function scopeButtons(){
 const live=db.jobs.filter(j=>inCity(j)&&!j.sample).length
 return '<div class=scope>'+btn('All listings','setScope(false)',onlyLive?'':'selected')+btn('Live only · '+live,'setScope(true)',onlyLive?'selected':'')+(!live?'<small>No live openings here yet. Save a job alert to check for new roles.</small>':'')+'</div>'
}
function setScope(v){onlyLive=v;list();showResults()}
function jobLinks(rows,empty='No jobs to display.'){
 return rows.map(j=>'<button class=related onclick="modal.close();details('+j.id+')">'+brand(j)+'<span><b>'+esc(j.title)+'</b><small>'+esc(j.company)+' · '+esc(j.area)+' · '+money(j.pay)+'/hr</small><small>'+(j.sample?'Practice only':'Live')+' · '+hours(j)+'</small></span></button>').join('')||'<p>'+empty+'</p>'
}
function viewKey(){return historyKey()+':views'}
function views(){
 try{return JSON.parse(localStorage.getItem(viewKey())||'[]').map(job).filter(j=>j&&!j.closed)}catch{return []}
}
function rememberJob(id){
 if(!user)return
 try{localStorage.setItem(viewKey(),JSON.stringify([...new Set([id,...views().map(j=>j.id)])].slice(0,10)))}catch{}
}
function recentJobs(){
 if(needsCandidate())return registerPage(recentJobs)
 if(!user)return login("Applicant",recentJobs)
 pop('Recently viewed','<div class=stack>'+jobLinks(views(),'Open a job to see it here on this device.')+btn('Clear history','localStorage.removeItem(viewKey());recentJobs()','outline')+'</div>')
}
function forYou(){
 if(needsCandidate())return registerPage(forYou)
 if(!user)return login('Applicant',forYou)
 const p=profileOf()
 if(!p){modal.close();return go(5)}
 const skills=normal(p.skills||'').split(/[^a-z0-9]+/).filter(w=>w.length>=3)
 const related=j=>skills.filter(w=>normal(j.title+' '+brief(j)).includes(w)).length
 const rows=db.jobs.filter(j=>!j.closed&&fits(j)&&!application(j.id)).sort((a,b)=>Number(a.sample)-Number(b.sample)||related(b)-related(a)||b.pay-a.pay)
 pop('Recommended for you','<div class=stack><p>Unapplied roles in '+esc(p.city)+' that fit your availability, ranked by live status, skills and pay.</p>'+jobLinks(rows,'No matches yet. Update your availability or check back later.')+btn('Edit profile','modal.close();go(5)','outline')+'</div>')
}
function directory(){
 pop('Explore companies','<div class=stack><input type=search id=companyQuery aria-label="Company name" placeholder="Search companies across India" oninput="companyList(this.value)"><div id=companies>'+companyCards('')+'</div></div>')
}
function companyList(term){$('companies').innerHTML=companyCards(term)}
function sameFirm(a,b){return a.sample===b.sample&&(a.sample?a.company===b.company:a.employer===b.employer)}
function companyCards(term){
 const rows=db.jobs.filter(j=>!j.closed&&normal(j.company).includes(normal(term)))
 return rows.filter((j,i)=>rows.findIndex(k=>sameFirm(j,k))===i).sort((a,b)=>Number(a.sample)-Number(b.sample)||a.company.localeCompare(b.company)).map(j=>'<button class=related onclick="companyPage('+j.id+')">'+brand(j)+'<span><b>'+esc(j.company)+'</b><small>'+rows.filter(k=>sameFirm(k,j)).length+' listings · '+(j.sample?'Practice only':'Reviewed employer')+'</small></span></button>').join('')||'<p>No matching companies.</p>'
}
function companyPage(id){
 const j=job(id)
 if(!j)return directory()
 const rows=db.jobs.filter(k=>!k.closed&&sameFirm(j,k))
 pop(j.company,'<div class=stack>'+statusLabel(j)+'<p>'+esc([...new Set(rows.map(k=>k.city))].join(', '))+'</p><p>'+(j.sample?'Illustrative roles only. No affiliation or active hiring is implied.':'Listings approved by Mokha. Verify interview details directly with the business.')+'</p>'+jobLinks(rows)+btn('All companies','directory()','outline')+'</div>')
}
function salaries(){
 const rows=db.jobs.filter(j=>inCity(j)&&!j.sample)
 const groups=cats.slice(1).map((name,i)=>{
  const rates=rows.filter(j=>j.category===i+1).map(j=>j.pay)
  return rates.length?'<p><b>'+esc(name)+'</b> · '+money(Math.min(...rates))+' – '+money(Math.max(...rates))+'/hr ('+rates.length+')</p>':''
 }).join('')
 pop('Pay in '+city,'<div class=stack><p>Hourly ranges from live listings only.</p>'+(groups||'<p>No live pay data yet.</p>')+'<h3>Estimate your earnings</h3>'+[['Hourly pay','rate',120,10000],['Hours per shift','length',4,8],['Days per week','days',3,7]].map(([label,id,v,max])=>input(label,'calc'+id,'number',v,'id=calc'+id+' min=1 max='+max+' oninput="estimate()"')).join('')+'<output class=source id=earnings aria-live=polite></output></div>')
 estimate()
}
function estimate(){
 const fields=['calcrate','calclength','calcdays'].map($)
 const total=fields.reduce((v,e)=>v*Number(e.value),1)
 $('earnings').textContent=fields.every(e=>e.validity?.valid)?money(total)+' per week · '+money(Math.round(total*52/12))+' per month on average before deductions.':'Enter valid pay, hours and days.'
}
function stageMenu(){
 return '<label class=panel>Application status <select onchange="stageFilter=this.value;track()"><option value="">All applications</option>'+opts([...new Set(db.apps.map(a=>a.status))],stageFilter)+'</select></label>'
}
function resumePreview(){
 if(needsCandidate())return registerPage(resumePreview)
 if(!user)return login('Applicant',resumePreview)
 const p=profileOf()
 if(!p){modal.close();return go(5)}
 pop('My résumé','<article id=paper class=stack><h1>'+esc(p.contact)+'</h1><p>'+esc(p.city)+' · '+esc(user.email)+'</p>'+[['Profile',p.bio],['Education',p.college],['Skills',p.skills]].map(([n,v])=>v?'<h3>'+n+'</h3><p>'+esc(v)+'</p>':'').join('')+'<h3>Availability (IST)</h3><p>'+days.filter(d=>p.week[d]).map(d=>d+' '+p.week[d].map(hhmm).join(' – ')).join('<br>')+'</p></article><div class="row break">'+btn('Edit profile','modal.close();go(5)','outline')+btn('Print / Save PDF','window.print()','primary')+'</div>')
}
