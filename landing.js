// Public homepage. Every number here is counted from the open jobs loaded from the database.
// Employers choose these when posting. Admins see them during review. Keys must match firestore.rules.
const kinds={
 weekend:['Weekend jobs','Weekend shifts','calendar','Shifts on Saturday or Sunday.'],
 student:['Student-friendly jobs','Student friendly','book','Hours that work around classes.'],
 flexible:['Flexible shift jobs','Flexible shifts','clock','Agree your shifts with the employer.'],
 remote:['Work-from-home jobs','Work from home','home','No travel to a workplace.']}
const jobTags=j=>(Array.isArray(j.tags)?j.tags:[]).filter(t=>Object.hasOwn(kinds,t))
const tagNames=j=>jobTags(j).map(t=>kinds[t][1])
const tagPills=j=>tagNames(j).map(x=>'<span class=pill>'+x+'</span>').join('')
const kindField=()=>'<div class=block><strong>Job type</strong><select aria-label="Job type" name=kind><option value="">Any type</option>'+Object.entries(kinds).map(([k,v])=>'<option value='+k+(feature===k?' selected':'')+'>'+v[1]+'</option>').join('')+'</select></div>'

const homeCities=['Hyderabad','Bengaluru','Chennai','Pune','Mumbai','Delhi','Nellore','Vijayawada','Visakhapatnam']
// Approximate city centres, used only on this device to pick the closest city.
const cityPoints={Pune:[18.52,73.86],Mumbai:[19.08,72.88],Bengaluru:[12.97,77.59],Hyderabad:[17.39,78.49],Delhi:[28.61,77.21],Chennai:[13.08,80.27],Kolkata:[22.57,88.36],Nellore:[14.44,79.99],Ahmedabad:[23.02,72.57],Jaipur:[26.91,75.79],Gurugram:[28.46,77.03],Noida:[28.54,77.39],Kochi:[9.93,76.27],Visakhapatnam:[17.69,83.22],Vijayawada:[16.51,80.65]}
let nearPlace='',wantPost=false

function clearFilters(place){
 fitOnly=onlyLive=false;q=feature='';pay=cat=0;maxdays=7;shift='Any shift';sort='Featured';city=place
}
function openResults(){
 browsing=true
 if(window.location&&window.location.hash!=='#jobs')window.history.pushState(null,'','#jobs')
}
function browse({place='All cities',category=0,kind=''}={}){
 clearFilters(place);cat=category;feature=kind
 page=0;selectedJob=null;openResults();render();showResults()
}
function browseJobs(){browsing=true;go(0)}
function openHome(section){browsing=false;go(0);if(section)jumpTo(section)}
function homeCity(){clearFilters('Nellore');openHome()}
// Opens the posting form after sign-in and approval. Until then the employer sees the next step.
function postJob(){employer();wantPost=true}
function alertFor(place,kind=''){clearFilters(place);feature=kind;alerts()}

function closestCity(lat,lng,limit=75){
 const rad=x=>x*Math.PI/180
 const far=([a,b])=>12742*Math.asin(Math.sqrt(Math.sin(rad(a-lat)/2)**2+Math.cos(rad(lat))*Math.cos(rad(a))*Math.sin(rad(b-lng)/2)**2))
 const [name,km]=Object.entries(cityPoints).map(([k,p])=>[k,far(p)]).sort((a,b)=>a[1]-b[1])[0]
 return km<=limit?name:''
}
function setNear(place){
 if(!cities.slice(1).includes(place))return
 nearPlace=place
 if($('homeLive')){$('homeLive').innerHTML=homeLive();$('nearCity')?.focus()}
}
function findMe(){
 if(!navigator.geolocation)return note('This browser cannot share a location. Choose your city instead.','error')
 note('Checking your location…')
 navigator.geolocation.getCurrentPosition(({coords})=>{
  const place=closestCity(coords.latitude,coords.longitude)
  if(!place)return note('No listed city is within 75 km of you. Choose a city instead.','error')
  setNear(place);note('Showing jobs in '+place,'ok')
 },()=>note('Could not read your location. Choose your city instead.','error'),{maximumAge:6e5,timeout:1e4})
}

const postedAt=j=>j.created?.toMillis?.()||0
function posted(j){
 if(!postedAt(j))return ''
 const n=Math.max(0,Math.floor((Date.now()-postedAt(j))/864e5))
 return n?n===1?'Posted 1 day ago':'Posted '+n+' days ago':'Posted in the last 24 hours'
}
function jobTile(j){
 return '<button type=button class=homeJob onclick="details('+j.id+')">'+brand(j)+(j.sample?'<small>Practice only</small>':'')+'<strong>'+esc(j.title)+'</strong><span>'+esc(j.company)+'</span><span>'+esc(j.area)+', '+esc(j.city)+'</span><span>'+hours(j)+'</span><b>'+money(j.pay)+'/hr</b>'+(posted(j)?'<small>'+posted(j)+'</small>':'')+'</button>'
}
const tiles=rows=>'<div class="homeCards tiles">'+rows.map(jobTile).join('')+'</div>'
const homeSection=(id,title,body,action='')=>'<section class=homeSec aria-labelledby='+id+'><div class="between break"><h2 id='+id+'>'+title+'</h2>'+action+'</div>'+body+'</section>'

function homeLive(){
 if(connecting())return homeSection('secLatest','Latest part-time jobs',skeleton(2))
 if(loadFailed())return homeSection('secLatest','Latest part-time jobs',listEmpty())
 const live=db.jobs.filter(j=>!j.closed&&!j.sample).sort((a,b)=>postedAt(b)-postedAt(a))
 // More jobs may exist than the first page holds, so a count can be a minimum.
 const amount=rows=>rows.length+(rows.length&&db.moreJobs?'+':'')
 const open=rows=>rows.length?amount(rows)+' open job'+(rows.length===1&&!db.moreJobs?'':'s'):'No open jobs yet'
 const place=nearPlace||profileOf()?.city||(city==='All cities'?'Nellore':city),near=live.filter(j=>j.city===place)
 const groups=cats.slice(1).map((name,i)=>[name,i+1,live.filter(j=>j.category===i+1)]).sort((a,b)=>b[2].length-a[2].length)
 const firms=live.filter((j,i)=>live.findIndex(k=>sameFirm(j,k))===i)
 const places=[...homeCities,...cities.slice(1).filter(c=>!homeCities.includes(c)&&live.some(j=>j.city===c))]
 return homeSection('secLatest','Latest part-time jobs',live.length?'<p>'+open(live)+' across India</p>'+tiles(live.slice(0,6)):
   emptyState('work','No open jobs right now','Every job is checked before it goes live. Create a job alert and matching jobs will show when you visit.',btn('Create job alert',"alertFor('All cities')",'primary')+btn('Hiring? Post a job','postJob()','outline')),
   live.length?btn('View all jobs','browse()','homeLink'):'')+
  homeSection('secNear','Jobs near you','<div class="row break nearBar"><label>City <select id=nearCity onchange="setNear(this.value)">'+opts(cities.slice(1),place)+'</select></label>'+btn(ic('pin')+'Use my location','findMe()','outline')+'<small>Your location stays on this device.</small></div>'+
   (near.length?tiles(near.slice(0,3)):'<div class="box between break"><p>No open jobs in '+esc(place)+' yet.</p>'+btn('Alert me for '+esc(place),"alertFor('"+place+"')",'outline')+'</div>'),
   near.length?btn('View '+open(near),"browse({place:'"+place+"'})",'homeLink'):'')+
  homeSection('secCats','Popular categories','<div class=sectors>'+groups.map(([name,i,rows])=>'<button type=button onclick="browse({category:'+i+'})">'+ic(['grid','food','coffee','hotel','retail','star'][i])+'<span><b>'+name+'</b><small>'+open(rows)+'</small></span></button>').join('')+'</div>')+
  homeSection('secKinds','Jobs that fit your life','<div class=kindGrid>'+Object.entries(kinds).map(([key,[title,,icon,text]])=>{
   const rows=live.filter(j=>jobTags(j).includes(key))
   return '<article class=box>'+ic(icon)+'<h3>'+title+'</h3><p>'+text+'</p><small>'+open(rows)+'</small>'+(rows.length?btn('View jobs',"browse({kind:'"+key+"'})",'outline'):btn('Create alert',"alertFor('All cities','"+key+"')",'outline')).replace('<button','<button aria-label="'+(rows.length?'View ':'Create alert for ')+title.toLowerCase()+'"')+'</article>'
  }).join('')+'</div>')+
  homeSection('secFirms','Verified employers',firms.length?'<p>Mokha reviewed these businesses before they could post.</p><div class=firmGrid>'+firms.slice(0,6).map(j=>'<button type=button class=box onclick="companyPage('+j.id+')">'+brand(j)+'<span><b>'+esc(j.company)+'</b><small>'+open(live.filter(k=>sameFirm(j,k)))+'</small></span></button>').join('')+'</div>':
   '<div class="box between break"><p>No verified employer has an open job right now.</p>'+btn('Register your business','employer()','outline')+'</div>',
   firms.length>6?btn('All companies','directory()','homeLink'):'')+
  homeSection('secCities','Jobs by city','<div class=cityGrid>'+places.map(c=>'<button type=button onclick="browse({place:\''+c+'\'})">'+ic('pin')+'<span><b>'+c+'</b><small>'+open(live.filter(j=>j.city===c))+'</small></span></button>').join('')+'</div>')
}

const faqs=[
 ['Is Mokha free for job seekers?','Yes. You never pay to register, apply or attend an interview.'],
 ['How do I sign in?','Use your Google account, or register with your email and a password. Both open the same Mokha account when the email is the same. You confirm your email once before you can start.'],
 ['Who can use Mokha?','Mokha is for people aged 18 and over.'],
 ['How are employers verified?','An administrator reviews the business details before an employer can post. Each job is also reviewed before it goes live. Still confirm the pay, hours and workplace yourself before you accept.'],
 ['Do I need a résumé?','No. You can apply with your profile and available days. Adding a PDF résumé is optional.'],
 ['How do job alerts work?','Save a search as your alert. Matching open jobs appear when you visit Mokha. Alerts are not sent by email or SMS.'],
 ['How do I post a job?','Sign in as an employer with Google or your email, and register your business. After approval you can post jobs for review.']]
function homeStatic(){
 const steps=(title,rows)=>'<div class=box><h3>'+title+'</h3><ol>'+rows.map(([a,b])=>'<li><b>'+a+'</b><span>'+b+'</span></li>').join('')+'</ol></div>'
 return homeSection('secHow','How Mokha works','<div class=homePair>'+
   steps('For job seekers',[['Create a profile','Sign up with Google or your email and add the days and hours you can work.'],['Find a shift','Search by city, category, pay and timing.'],['Apply and track','Send your application and follow its status in your account.']])+
   steps('For employers',[['Register your business','Sign up with Google or your email and add your business details.'],['Get verified','An administrator reviews your business and each job.'],['Review applicants','Shortlist, interview and make offers from one page.']])+'</div>')+
  homeSection('secJoin','Get started','<div class=homePair><div class="box joinCard"><h3>Looking for part-time work?</h3><p>Registration is free. Choose the days that suit you and apply to open jobs.</p><div class="row break">'+
   (user?btn('Go to my home','go(6)','primary'):btn('Register as a job seeker','registerPage()','primary')+btn('Sign in','login()','outline'))+'</div></div>'+
   '<div class="box joinCard"><h3>Hiring part-time staff?</h3><p>Register your business, then post jobs and manage applicants in one place.</p><div class="row break">'+btn('Register your business','employer()','primary')+btn('Post a job now','postJob()','outline')+'</div></div></div>')+
  homeSection('secSafe','Stay safe','<ul class="box safeList">'+[['Never pay for a job','Real employers do not charge for applications, interviews, training or uniforms.'],['Keep codes private','Never share an OTP, password, PIN or bank card details.'],['Check before you go','Confirm the address, pay and hours. Tell someone where you are going.']].map(([a,b])=>'<li>'+ic('shield')+'<div><h3>'+a+'</h3><p>'+b+'</p></div></li>').join('')+'</ul>')+
  homeSection('secFaq','Frequently asked questions','<div class=faq>'+faqs.map(([a,b])=>'<details class=box><summary>'+a+'</summary><p>'+b+'</p></details>').join('')+'</div>')
}
// A background refresh replaces only the live part, so typed text and open answers are kept.
function drawHome(){
 const key=(user?.uid||'')+'|'+city
 if(main.querySelector?.('#homeLive')?.dataset.key===key)$('homeLive').innerHTML=homeLive()
 else main.innerHTML=hero()+'<div class=landing><div id=homeLive data-key="'+esc(key)+'">'+homeLive()+'</div>'+homeStatic()+'</div>'
 discoveryTools()
}
