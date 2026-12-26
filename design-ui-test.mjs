// Renders every major screen at five widths with fictional data and no network. Checks layout,
// headings, contrast, tap size and names. Usage: node design-ui-test.mjs [screenshot-folder] [screens]
import {chromium} from 'playwright'
import {readFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const out=process.argv[2],half=/^([12])\/2$/.exec(process.argv[3]||'')?.[1],only=half?'':process.argv[3];if(out)mkdirSync(out,{recursive:true})
const html=readFileSync('dist/development/index.html','utf8').replace('startAuth().catch(()=>{})','authReady=new Promise(()=>{})')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
const report=[]
const setup=()=>{
 const T=n=>({toMillis:()=>Date.now()-n*36e5,toDate:()=>new Date(Date.now()-n*36e5),isEqual:()=>true})
 const mk=(id,title,company,area,city,category,pay,start,end,min)=>({id,title,company,area,city,category,pay,start,end,min,desc:'Greet guests, take orders and keep the counter tidy during the evening shift.',employer:'boss',open:true,review:'Approved',sample:false,closed:false,hidden:false,created:T(5),updated:T(2),deadline:T(-24*20),vacancies:3,days:['Mon','Tue','Wed','Thu','Fri'],experience:'None',education:'None'})
 const jobs=[mk(2001,'Counter assistant','Test Cafe One','Magunta Layout','Nellore',1,120,17,22,3),{...mk(2002,'Store helper','Test Mart With A Rather Long Business Name','Trunk Road','Nellore',2,140,9,14,2),tags:['weekend','student','flexible'],days:['Fri','Sat','Sun'],deadline:T(-60),education:'Class 12',experience:'Needed',about:'A busy neighbourhood shop with a friendly team.',eligibility:'Able to stand for a full shift.',skills:'Billing, Customer service, Telugu',benefits:'Meals and travel allowance'},mk(2003,'Event crew','Test Events','Banjara Hills','Hyderabad',3,175,12,18,2),mk(2004,'Front desk','Test Stay','Anna Nagar','Chennai',4,150,8,14,4)]
 const apps=[{job:2001,title:jobs[0].title,company:jobs[0].company,employer:'boss',name:'Test Candidate',email:'candidate@example.test',letter:'Available from Monday.',days:['Mon','Wed'],attached:true,practice:false,status:'Interview',meeting:'2027-01-05 10:00 IST · Main branch',created:T(48),updated:T(3)},{job:2003,title:jobs[2].title,company:jobs[2].company,employer:'boss',name:'Test Candidate',email:'candidate@example.test',letter:'',days:['Sat','Sun'],attached:false,practice:false,status:'Applied',created:T(20),updated:T(20)}]
 const biz=(id,company,review)=>({id,company,review,kind:'Company',contact:'Test Owner',email:id+'@example.test',mobile:'9000000000',city:'Nellore',area:'Main branch',address:'Example Street',registration:'',site:'',reason:review==='Rejected'?'Confirm the address':'',submitted:T(9)})
 const snap=rows=>({docs:rows.map(({id,...d})=>({id:String(id),data:()=>d,exists:()=>true}))})
 const data={publishedJobs:[...jobs,{...jobs[1],id:2009,title:'Weekend cashier',review:'Pending',open:false}],employers:[biz('boss','Test Cafe One','Approved'),biz('new','Test Mart','Pending')],
  members:[{id:'c1',name:'Test Candidate',email:'candidate@example.test',signedIn:true,seen:T(0)},{id:'boss',name:'Test Owner',email:'boss@example.test',signedIn:false,seen:T(30)}],
  candidates:[{id:'c1',contact:'Test Candidate',city:'Nellore',mobile:'9000000000',college:'Test College',experience:'Fresher',skills:'Service',bio:'',week:{Mon:[960,1320]},resumeName:''}],
  submissions:apps.map((a,i)=>({...a,id:i+1})),reviewers:[{id:'r1',email:'reviewer@example.test',added:T(70)}],suspensions:[],deletionRequests:[],
  auditLogs:[{id:'a1',action:'job.review',label:'Counter assistant',from:'Pending',to:'Approved',actorEmail:'boss@example.test',reason:'',at:T(4),target:'2001'}],
  jobReports:[{id:'2002_c1',job:2002,uid:'c1',employer:'boss',title:'Store helper',reason:'Asks for money',details:'They asked for a deposit before the interview.',status:'Open',created:T(6)}],
  branches:[{id:'b1',label:'East',city:'Nellore',area:'East Road'}],recruiters:[{id:'hr@example.test'}],inbox:[{id:'c1_2001',uid:'c1',job:'2001'},{id:'c1_2003',uid:'c1',job:'2003'}]}
 const last=k=>String(k).split('/').pop()
 cloud={store:'s',f:{doc:(...p)=>p.join('/'),collection:(...p)=>p.join('/'),collectionGroup:(_,k)=>k,query:k=>k,where(){},orderBy(){},limit(){},serverTimestamp:()=>T(0),
  getDocs:async k=>snap(data[last(k)]||[]),getDocsFromServer:async k=>snap(data[last(k)]||[]),
  getDoc:async k=>{const parts=String(k).split('/'),row=parts.at(-2)==='submissions'?apps.find(a=>a.job===+parts.at(-1)):(data[parts.at(-2)]||[]).find(x=>String(x.id)===parts.at(-1));return {exists:()=>!!row,data:()=>row}}}}
 cloud.f.getDocFromServer=cloud.f.getDoc;watchMatches=()=>{};offerGoogle=()=>{}
 window.fix={jobs,apps,T,as(kind){
  verifiedUid=kind==='guest'?null:'boss';user=kind==='guest'?null:{uid:kind==='candidate'?'c1':'boss',name:'Test Person',email:kind==='candidate'?'candidate@example.test':'boss@example.test',role:'Applicant',photo:'',hasGoogle:kind!=='candidate',hasPassword:kind==='candidate'}
  mode=user?'Applicant':'Guest'
  db={jobs,apps:kind==='candidate'?apps:[],profiles:kind==='candidate'?{'candidate@example.test':{contact:'Test Candidate',city:'Nellore',college:'Test College',skills:'Service, billing',bio:'Friendly and punctual.',experience:'Fresher',mobile:'9000000000',week:{Mon:[960,1380],Tue:[960,1380],Wed:[960,1380]},resumeName:''}}:{},saved:kind==='candidate'?[{id:2002,user:'candidate@example.test'}]:[],isOwner:kind==='admin',rootAdmin:kind==='admin',isSigned:!!user,user,moreJobs:kind==='guest'}
  employerOnly=kind==='employer'}}
}
const S={
 home:()=>{fix.as('guest');homeCity()},empty:()=>{fix.as('guest');db.jobs=[];db.moreJobs=false;homeCity()},results:()=>{fix.as('guest');browseJobs()},noResults:()=>{fix.as('guest');db.jobs=[];db.moreJobs=false;browseJobs()},memberHome:()=>{fix.as('candidate');homeCity()},adminHome:()=>{fix.as('admin');homeCity()},job:()=>{fix.as('guest');details(2001)},jobFull:()=>{fix.as('candidate');details(2002)},report:()=>{fix.as('candidate');details(2002);reportJob(2002)},filters:()=>{fix.as('guest');browseJobs();moreOpen=true;filters()},filtered:()=>{fix.as('guest');browseJobs();moreOpen=true;extra.within=200;extra.unit='month';sort='Nearest';extra.education='Class 12';extra.days=['Mon','Tue','Wed','Thu','Fri'];render()},company:()=>{fix.as('guest');go(0);companyPage(2001)},
 login:()=>{fix.as('guest');go(0);login()},register:()=>{fix.as('guest');registerPage()},...Object.fromEntries([1,2,3,4,5,6].map(n=>['join'+n,'()=>{fix.as("guest");firebaseSession={auth:{currentUser:{uid:"n1",email:"a.rather.long.address.for.testing@example.test",emailVerified:true,providerData:[{providerId:"google.com",displayName:"Test Person"}]}}};registerPage();const f=$("joinForm").elements;f.experience[0].checked=f.Mon.checked=f.Tue.checked=true;f.skills.value="Billing, customer service";f.level.value="Degree";joinStep='+Math.min(n,5)+';showJoin();'+(n===6?'return moveJoin(1)':'')+'}'])),
 recommended:()=>{fix.as('candidate');go(10)},viewed:()=>{fix.as('candidate');rememberJob(2001);go(11)},interviews:()=>{fix.as('candidate');go(12)},notifications:()=>{fix.as('candidate');db.alert={term:'',city:'All cities',pay:0,category:0,shift:'Any shift',maxdays:7};go(7)},resume:()=>{fix.as('candidate');go(9)},resumeSheet:()=>{fix.as('candidate');go(9);resumePreview()},settings:()=>{fix.as('candidate');go(8)},emptyMember:()=>{fix.as('candidate');db.apps=[];db.saved=[];db.profiles={};go(6)},notice:()=>{fix.as('guest');homeCity();showNotice('privacy')},employerLogin:()=>{fix.as('guest');employer()},
 myhome:()=>{fix.as('candidate');go(6)},saved:()=>{fix.as('candidate');go(1)},applications:()=>{fix.as('candidate');go(2)},profile:()=>{fix.as('candidate');go(5)},apply:()=>{fix.as('candidate');db.apps=[];details(2001);applyJob(2001)},account:()=>{fix.as('candidate');go(6);account()},signInHelp:()=>{fix.as('guest');homeCity();signInHelp()},signUp:()=>{fix.as('guest');homeCity();createAccount()},confirm:()=>{fix.as('guest');homeCity();firebaseSession={auth:{currentUser:{email:'a.rather.long.address.for.testing@example.test'}}};showConfirm('Applicant')},forgot:()=>{fix.as('guest');homeCity();forgotPassword()},changePassword:()=>{fix.as('candidate');go(6);passwordForm()},closure:()=>{fix.as('candidate');go(6);requestClosure()},
 business:async()=>{fix.as('employer');page=3;await desk();registerCompany()},...Object.fromEntries([1,2,3,4].map(n=>['business'+n,'async()=>{fix.as("employer");page=3;await desk();registerCompany({...orgProfile,site:"https://example.test",designation:"Manager",relation:"Owner or director",registration:"SHOP-1",industry:"Retail"});bizStep='+Math.min(n,3)+';showStep("biz",bizSteps,bizStep);businessButtons();'+(n===4?'await moveBusiness(1)':'')+'}'])),
 waiting:async()=>{fix.as('employer');page=3;await desk();orgWaiting({...orgProfile,review:'More information needed',reason:'Send a photo of the shop licence.',proof:'Open for four years'})},checks:async()=>{fix.as('admin');staffTab=0;page=4;render();await admin();await checkBusiness(0)},approve:async()=>{fix.as('admin');staffTab=0;page=4;render();await admin();decideBusiness(0,'Approved')},desk:async()=>{fix.as('employer');page=3;render();await desk()},post:async()=>{fix.as('employer');page=3;render();await desk();postRole()},
 admin:async()=>{fix.as('admin');staffTab=0;page=4;render();await admin()},users:async()=>{fix.as('admin');page=4;render();staffTab=1;await admin()},audit:async()=>{fix.as('admin');page=4;render();staffTab=5;await admin()}}
const pageErrors=[]
await Promise.all([[1366,850],[390,844],[320,640],[768,1024],[1920,1000]].map(async([w,h])=>{
 const ctx=await browser.newContext({viewport:{width:w,height:h},reducedMotion:'reduce'})
 for(const [index,[name,fn]] of Object.entries(S).entries()){
  if(half&&index%2!==half-1||only&&!only.split(',').includes(name))continue
  const p=await ctx.newPage();p.on('pageerror',e=>pageErrors.push(name+' '+w+' '+e.message))
  await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort())
  await p.goto('http://localhost:5000/');await p.evaluate(setup)
  try{await p.evaluate('('+fn+')()')}catch(e){pageErrors.push(name+' '+w+' eval '+e.message.slice(0,200))}
  await p.waitForTimeout(150)
  const m=await p.evaluate(()=>{
   const vis=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'
   const rgb=s=>{const m=s.match(/[\d.]+/g).map(Number);return m.length>3?m:[...m,1]}
   const lum=c=>{const [r,g,b]=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b}
   const low=new Set()
   for(const e of document.querySelectorAll('body *')){
    if(!vis(e)||e.closest('svg,script,style')||e.disabled||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue
    let b=e,bg=null;while(b){const s=getComputedStyle(b);if(s.backgroundImage!=='none'){bg=null;break}const c=rgb(s.backgroundColor);if(c[3]>=1){bg=c;break}if(c[3]>0){bg=null;break}b=b.parentElement;if(!b)bg=[255,255,255]}
    if(!bg)continue
    const s=getComputedStyle(e),a=lum(rgb(s.color)),z=lum(bg),r=(Math.max(a,z)+.05)/(Math.min(a,z)+.05),big=parseFloat(s.fontSize)>=24||(parseFloat(s.fontSize)>=18.66&&+s.fontWeight>=700)
    if(r<(big?3:4.5))low.add(r.toFixed(1)+' '+e.tagName+'.'+e.className+' "'+e.textContent.trim().slice(0,24)+'"')
   }
   const small=[...document.querySelectorAll('button,a,select,input:not([type=checkbox]):not([type=radio])')].filter(e=>vis(e)&&e.getBoundingClientRect().height<24).map(e=>(e.textContent||e.name).trim().slice(0,24)+' '+Math.round(e.getBoundingClientRect().height))
   const unnamed=[...document.querySelectorAll('button,a,input,select,textarea')].filter(e=>vis(e)&&!(e.textContent.trim()||e.getAttribute('aria-label')||e.querySelector('svg[aria-label]')||e.labels?.length||e.title)).map(e=>e.outerHTML.slice(0,90))
   const box=document.querySelector('dialog[open]')
   return {spill:Math.max(document.documentElement.scrollWidth-innerWidth,box?box.scrollWidth-box.clientWidth:0),low:[...low],small,unnamed,h1:[...document.querySelectorAll('h1')].filter(vis).length}
  })
  report.push([name,w,m])
  if(out)await p.screenshot({path:out+'/'+name+'-'+w+'.png',fullPage:w!==320})
  await p.close()
 }
}))
const problems=[...pageErrors]
for(const [name,w,m] of report){
 if(m.spill>1)problems.push(name+' '+w+': sideways overflow '+m.spill)
 if(m.h1!==1)problems.push(name+' '+w+': '+m.h1+' main headings')
 for(const [kind,list] of [['low contrast',m.low],['small target',m.small],['no name',m.unnamed]])if(list.length)problems.push(name+' '+w+': '+kind+' '+list.slice(0,4).join(' | '))
}
if(half==='2'){await browser.close();if(problems.length)console.error(problems.join('\n'));else console.log(report.length+' screen layouts passed');process.exit(problems.length?1:0)}
// Loading, failed and keyboard states.
const p=await browser.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(5000)
await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort())
await p.goto('http://localhost:5000/')
await p.locator('#homeLive .skel').waitFor()
assert.equal(await p.getByText('No open jobs right now').count(),0,'Loading must not look like no jobs')
await p.evaluate(()=>browseJobs())
await p.locator('#jobs .skel').waitFor()
assert.equal(await p.getByText('No matching jobs').count(),0,'Loading must not look like an empty result')
await p.evaluate(()=>{authReady=null;startAuth().catch(()=>{})})
await p.getByText('Could not load jobs').waitFor()
await p.evaluate(()=>{window.retried=0;startAuth=async()=>{window.retried++}})
await p.getByRole('button',{name:'Try again'}).click()
assert.equal(await p.evaluate(()=>window.retried),1)
await p.evaluate(setup);await p.evaluate(()=>{fix.as('guest');go(0)})
assert.equal(await p.evaluate(()=>document.querySelector('button,a,input,select').textContent),'Skip to main content','First keyboard stop')
await p.locator('.skip').focus()
assert((await p.locator('.skip').boundingBox()).y>=0,'Skip button appears on focus')
await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>document.activeElement.id),'main')
const nav=await p.locator('#head>nav').boundingBox()
assert(Math.round(nav.y+nav.height)===844,'Phone menu sits at the bottom')
await p.evaluate(()=>{fix.as('admin');drawHeader()})
const widths=await p.locator('#head>nav button:visible').evaluateAll(x=>x.map(e=>Math.round(e.getBoundingClientRect().width)))
assert(widths.length===5&&Math.max(...widths)-Math.min(...widths)<=1,'Phone menu items share the width: '+widths)
await p.evaluate(()=>{fix.as('guest');go(0);login()});assert.equal(await p.getByRole('dialog',{name:'Sign in to Mokha'}).count(),1)
await p.keyboard.press('Escape');assert.equal(await p.locator('dialog[open]').count(),0)
// Google sign-in problems, and other apps' built-in browsers.
await p.evaluate(()=>{window.normalAuth=startAuth;startAuth=async()=>{};firebaseSession={auth:{currentUser:null},sdk:{GoogleAuthProvider:class{setCustomParameters(o){window.asked=o}},async signInWithPopup(){throw {code:window.fault}}}};login()})
await p.locator('#googleContinue:enabled').waitFor()
for(const [code,want] of [['auth/popup-blocked',/blocked the Google window/],['auth/popup-closed-by-user',/cancelled/],['auth/network-request-failed',/internet connection/]]){
 await p.evaluate(c=>{window.fault=c},code);await p.locator('#googleContinue').click()
 await p.waitForFunction(()=>!document.getElementById('googleContinue').disabled)
 assert.match(await p.locator('#authStatus').innerText(),want);assert(await p.locator('#emailSubmit').isVisible(),'Email sign-in stays available')
}
assert.deepEqual(await p.evaluate(()=>window.asked),{prompt:'select_account'})
await p.getByRole('button',{name:'Trouble signing in?'}).click();await p.getByRole('button',{name:'Back to sign in'}).click();await p.getByRole('dialog',{name:'Sign in to Mokha'}).waitFor()
await p.evaluate(()=>{modal.close();Object.defineProperty(navigator,'userAgent',{configurable:true,value:'Mozilla/5.0 (Linux; Android 14; wv) Instagram 300'});login()})
await p.getByText('may not work inside this app').waitFor()
await p.evaluate(()=>{modal.close();delete navigator.userAgent;firebaseSession=null;startAuth=window.normalAuth})
// Homepage behaviour.
await p.evaluate(()=>{fix.as('guest');homeCity()})
const text=()=>p.locator('main').innerText()
for(const title of ['Latest part-time jobs','Jobs near you','Popular categories','Weekend jobs','Student-friendly jobs','Flexible shift jobs','Work-from-home jobs','Verified employers','Jobs by city','How Mokha works','Stay safe','Frequently asked questions'])
 assert.equal(await p.locator('main').getByRole('heading',{name:title,exact:true}).count(),1,title)
await p.locator('#query').fill('half typed');await p.locator('summary').first().click()
await p.evaluate(()=>{db.jobs=db.jobs.slice(0,3);render()})
assert.equal(await p.locator('#query').inputValue(),'half typed','A refresh keeps typed text')
assert.equal(await p.locator('.faq details[open]').count(),1,'A refresh keeps an open answer')
assert.match(await text(),/3\+ open jobs across India/)
await p.locator('#query').fill('store');await p.selectOption('#catPick','2');await p.getByRole('button',{name:'Search jobs'}).click()
assert.equal(await p.locator('#jobs article').count(),1);assert.match(p.url(),/#jobs$/)
await p.goBack();await p.locator('#homeLive').waitFor()
await p.getByRole('button',{name:'View weekend jobs'}).click()
assert.equal(await p.locator('#jobs article').count(),1);assert.match(await p.locator('#chips').innerText(),/Weekend shifts/)
await p.locator('#jobs .rolelink').click();await p.getByRole('button',{name:/Back to jobs/}).click()
assert.match(await p.locator('#chips').innerText(),/Weekend shifts/,'Filters survive opening a job')
// Search filters, on a wide screen so the sidebar shows.
await p.setViewportSize({width:1366,height:850})
const cards=()=>p.locator('#jobs .rolelink').allInnerTexts(),panel=p.locator('#facetForm')
await p.evaluate(()=>{fix.as('guest');browse()})
assert.equal((await cards()).length,4)
await panel.locator('summary').click()
const narrow=async(name,value,want)=>{
 if(['wday'].includes(name))for(const v of value)await panel.locator('[value='+v+']').check()
 else if(name==='area'){await panel.locator('[name=area]').fill(value);await panel.locator('[name=area]').press('Enter')}
 else await panel.locator('[name='+name+']').selectOption(value)
 assert.deepEqual((await cards()).sort(),[...want].sort(),name+' '+value)
 await p.locator('.quick').getByRole('button',{name:'Clear all'}).click();assert.equal((await cards()).length,4)
}
await narrow('area','trunk',['Store helper']);await narrow('education','Class 10',['Counter assistant','Event crew','Front desk']);await narrow('experience','None',['Counter assistant','Event crew','Front desk'])
await narrow('wday',['Sat','Sun'],['Store helper']);await narrow('kind','weekend',['Store helper']);await narrow('max','2',['Store helper','Event crew'])
await p.evaluate(()=>{db.jobs[0].employer='other';db.jobs[3].created=fix.T(24*5);list()})
await narrow('firm','other',['Counter assistant']);await narrow('posted','3',['Counter assistant','Store helper','Event crew'])
await panel.locator('[name=unit]').selectOption('day');await panel.getByLabel(/₹900 and above/).check()
assert.deepEqual((await cards()).sort(),['Event crew','Front desk'],'Daily pay is hourly pay times hours')
await panel.locator('[name=unit]').selectOption('month');assert.equal((await cards()).length,4,'A new unit clears the amount')
await panel.getByLabel(/12,000 and above/).check();assert.deepEqual(await cards(),['Front desk'])
assert.equal(await p.evaluate(()=>document.activeElement.name),'pay','Focus stays on the filter')
assert.equal(await p.evaluate(()=>alertPay()),0,'Alerts store hourly pay only')
await p.evaluate(()=>browse({place:'Nellore'}));assert.equal((await cards()).length,2)
await panel.locator('[name=within]').selectOption('200');assert.equal((await cards()).length,3,'Chennai is within 200 km of Nellore')
await p.locator('.sort select').selectOption('Nearest');assert.equal((await cards())[2],'Front desk');assert.match(await p.locator('#jobs').innerText(),/About 15\d km from Nellore/)
await p.locator('.quick').getByRole('button',{name:'Remove Nellore'}).click();assert.equal((await cards()).length,4)
await p.evaluate(()=>browse());await p.locator('.sort select').selectOption('Highest pay');assert.equal((await cards())[0],'Event crew')
await p.locator('.sort select').selectOption('Nearest');assert.equal(await p.locator('.sort select').inputValue(),'Highest pay');assert.match(await p.locator('#toast').innerText(),/Choose a city/)
await p.evaluate(()=>{sort='Relevance';db.jobs[2].desc='Store the chairs';q='store';render()});assert.deepEqual(await cards(),['Store helper','Event crew'],'A title match comes first')
// Expired jobs disappear everywhere, and a shared link explains it.
await p.evaluate(()=>{browse();db.jobs[1].deadline=fix.T(1);list()});assert.equal((await cards()).length,3)
await p.evaluate(()=>{homeCity()});assert(!(await text()).includes('Store helper'))
await p.evaluate(()=>{selectedJob=2002;render()});assert.match(await text(),/This job is unavailable/)
// Job page.
await p.evaluate(()=>{db.jobs=[...fix.jobs];db.jobs[1]={...db.jobs[1],deadline:fix.T(-60)};fix.jobs[1]=db.jobs[1];details(2002)})
for(const t of ['Vacancies','Working days','Fri, Sat, Sun','Class 12 or above','Apply by','Closes in 3 days','Who can apply','Customer service','Meals and travel allowance','About the company','Similar jobs'])assert((await text()).includes(t),t)
await p.evaluate(()=>{Object.defineProperty(navigator,'share',{configurable:true,value:undefined});Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.copied=t}}})})
await p.getByRole('button',{name:'Share'}).click();assert.match(await p.evaluate(()=>window.copied),/\/#job-2002$/)
await p.getByRole('button',{name:'Report this job'}).click();assert.equal(await p.getByRole('dialog',{name:'Sign in to Mokha'}).count(),1,'Reporting needs an account');await p.keyboard.press('Escape')
await p.setViewportSize({width:390,height:844})
await p.evaluate(()=>browse());await p.getByRole('button',{name:'Filters'}).click()
await p.locator('dialog').getByLabel('Morning').check();await p.getByRole('button',{name:'Show 2 jobs'}).click()
assert.equal((await cards()).length,2);assert.match(await p.locator('#filterOpen').innerText(),/\(1\)/)
await p.evaluate(()=>{homeCity();Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition:ok=>ok({coords:{latitude:17.4,longitude:78.5}})}})})
await p.getByRole('button',{name:'Use my location'}).click()
assert.equal(await p.locator('#nearCity').inputValue(),'Hyderabad');assert.match(await text(),/Event crew/)
await p.evaluate(()=>{Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition:(ok,no)=>no({code:1})}})})
await p.getByRole('button',{name:'Use my location'}).click()
assert.match(await p.locator('#toast').innerText(),/Choose your city/)
await p.evaluate(()=>{fix.as('candidate');homeCity()})
await p.getByRole('button',{name:'Create alert for work-from-home jobs'}).click()
assert.match(await p.locator('dialog').innerText(),/All cities.*Work from home/)
await p.keyboard.press('Escape')
await p.evaluate(()=>{db.failed=true;homeCity()});await p.getByText('Could not load jobs').waitFor()
await p.evaluate(async()=>{fix.as('employer');page=3;wantPost=true;await desk()})
assert.equal(await p.getByRole('dialog',{name:'Post a part-time job'}).count(),1,'Post a job opens the form')
assert.equal(await p.evaluate(()=>wantPost),false)
// Job seeker dashboard: real numbers, notices, settings and the menu.
await p.evaluate(()=>{fix.as('candidate');db.apps[0].meeting=indiaDay(3)+' 10:00 IST · Main branch';localStorage.removeItem('mokha:seen:c1');modal.close();go(6)})
assert.deepEqual(await p.locator('.homeStats b').allInnerTexts(),['1','2','0','1'],'Saved, applied, shortlisted, interviews')
assert.match(await text(),/Next: add your education/)
await p.locator('.dashSide').getByRole('button',{name:/Notifications \(1\)/}).click()
assert.match(await text(),/Interview scheduled[\s\S]*Counter assistant/);await p.evaluate(()=>render())
assert.equal(await p.locator('.dashSide').getByRole('button',{name:'Notifications',exact:true}).count(),1,'Seen notices are not counted again')
for(const [name,want] of [['Interviews',/Main branch/],['Recommended',/Store helper/],['Résumé',/Uploaded PDF/],['Settings and privacy',/Delete account/],['Availability',/Weekly availability/],['Help',/Trouble signing in/],['Applications',/Event crew/],['Saved jobs',/Store helper/]]){
 await p.locator('.dashSide').getByRole('button',{name,exact:true}).click();assert.match(await text(),want,name)
}
await p.evaluate(()=>{db.apps[0].meeting='2020-01-05 10:00 IST · Main branch';go(12)});assert.match(await text(),/No upcoming interviews[\s\S]*Past interview times/)
assert.deepEqual(await p.evaluate(()=>{const d=myData();return [d.account.email,d.applications.length,d.savedJobs,typeof d.applications[0].updated]}),['candidate@example.test',2,[2002],'string'])
await p.evaluate(()=>{fix.jobs[0].city='Nellore';db.apps=[];db.profiles['candidate@example.test'].categories=[1];go(10)})
assert.equal((await p.locator('.joblist .rolelink').allInnerTexts())[0],'Counter assistant','A preferred category and matching hours come first')
// Employer checks shown to administrators.
await p.evaluate(async()=>{fix.as('admin');page=4;staffTab=0;render();await admin();await checkBusiness(0)})
for(const t of ['Not confirmed by SMS','Same name as','Previous decisions'])assert((await p.locator('dialog').innerText()).includes(t),t)
await browser.close()
if(problems.length){console.error(problems.join('\n'));process.exit(1)}
console.log(report.length+' screen layouts, loading, error and keyboard checks passed')