// Shared interface pieces. DESIGN_SYSTEM.md explains when to use each one.
Object.assign(paths,{
 home:'M3 11l9-8 9 8v10h-6v-6H9v6H3z',building:'M4 21V4h10v17M14 9h6v12M2 21h20M8 8h2M8 12h2M8 16h2M17 13h0M17 17h0',
 rupee:'M6 4h12M6 9h12M6 4h4q6 0 6 5t-6 5H6l9 7',user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21q0-7 8-7t8 7',
 shield:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5z',list:'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1',book:'M12 6Q8 3 3 4v15q5-1 9 2 4-3 9-2V4q-5-1-9 2zM12 6v15',share:'M18 8a3 3 0 1 0-3-3M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6M8.6 10.5l6.8-4M8.6 13.5l6.8 4',alert:'M12 3l10 18H2zM12 10v5M12 18v0'})
const tones={Approved:'ok',Verified:'ok',Offered:'ok','Recently active':'ok',Pending:'warn','Under review':'warn',Expired:'warn',Reported:'warn',
 Interview:'info',Shortlisted:'info',Owner:'info',Admin:'info',Rejected:'bad',Suspended:'bad',Hidden:'bad'}
const badge=(state,label=state)=>'<span class="badge '+(tones[state]||'')+'">'+esc(label)+'</span>'
const shortDate=t=>t.toDate().toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})
let connectionFailed=false
const connecting=()=>!cloud&&!connectionFailed&&!!authReady
const loadFailed=()=>db.failed||!cloud&&connectionFailed
function retryConnection(){connectionFailed=false;if(cloud)return refresh();startAuth().catch(()=>{});render()}

// Items are [label, action]. The last one is the current page.
function crumbs(...items){
 return '<nav class=crumbs aria-label=Breadcrumb><ol>'+items.map(([label,act])=>act?'<li>'+btn(esc(label),act,'orgLink')+'</li>':'<li aria-current=page>'+esc(label)+'</li>').join('')+'</ol></nav>'
}
function emptyState(icon,title,text,actions='',failed=false){
 return '<div class="box empty'+(failed?' failed':'')+'">'+ic(icon)+'<h3>'+esc(title)+'</h3><p>'+esc(text)+'</p>'+(actions?'<div class="row break">'+actions+'</div>':'')+'</div>'
}
function skeleton(cards=3){
 return '<div class=skel role=status><span class=srOnly>Loading</span>'+'<div aria-hidden=true><i></i><i></i><i></i></div>'.repeat(cards)+'</div>'
}
const shell=(side,body)=>'<div class=dash>'+side+'<section class=operations>'+body+'</section></div>'
// On phones the menu scrolls sideways, so bring the current item into view.
function showCurrentTab(){
 const tab=document.querySelector('.dashSide [aria-current]')
 if(tab?.parentElement)tab.parentElement.scrollLeft=tab.offsetLeft-60
}
const sideNav=(name,items)=>{setTimeout(showCurrentTab);return '<nav class=dashSide aria-label="'+name+'">'+items.map(([icon,label,act,on])=>
 '<button type=button '+(on?'aria-current=page ':'')+'onclick="'+act+'">'+ic(icon)+label+'</button>').join('')+'</nav>'}
const candidateNav=active=>sideNav('My account',[['home','Overview',6],['work','My applications',2],['save','Saved list',1],['user','Profile and hours',5]]
 .map(([icon,label,n])=>[icon,label,'go('+n+')',n===active]).concat([['star','Alerts','alerts()']]))
const deskNav=recruiter=>recruiter?'':sideNav('Employer sections',[['home','Overview',"jumpTo('main')"],['list','Listings',"jumpTo('secJobs')"],['user','Candidates',"jumpTo('secApplicants')"]])
function jumpTo(id){$(id)?.scrollIntoView({block:'start'})}

// One series, so one colour and no legend. Every bar carries its own value.
function stageChart(rows,title){
 const count=s=>rows.filter(a=>a.status===s).length
 const data=[...activeHiring,'Rejected','Withdrawn'].map(s=>[s,count(s)]).filter(([s,n])=>n||activeHiring.includes(s))
 const top=Math.max(...data.map(x=>x[1]))
 if(!top)return ''
 return '<figure class="box chart"><figcaption>'+esc(title)+'</figcaption><dl>'+data.map(([s,n])=>
  '<div><dt>'+s+'</dt><dd><i '+(n?'':'class=zero ')+'style="width:'+Math.round(n/top*100)+'%"></i><b>'+n+'</b></dd></div>').join('')+'</dl></figure>'
}
// Rows are [cells, actions, id]. Cells is an object of heading and value.
function dataTable(name,rows){
 const cell=(k,v)=>['Activity','Access'].includes(k)?badge(v):esc(v||'Unavailable')
 return '<div class=tableWrap><table><caption class=srOnly>'+esc(name)+'</caption><thead><tr>'+Object.keys(rows[0][0]).concat(rows.some(r=>r[1])?['Actions']:[]).map(h=>'<th scope=col>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(([cells,action,id])=>'<tr>'+Object.entries(cells).map(([k,v],i)=>'<td data-label="'+esc(k)+'"><div>'+cell(k,v)+(i?'':'<small>'+esc(id)+'</small>')+'</div></td>').join('')+(action?'<td data-label=Actions><div>'+action+'</div></td>':rows.some(r=>r[1])?'<td></td>':'')+'</tr>').join('')+'</tbody></table></div>'
}
function listEmpty(){
 if(connecting())return skeleton()
 if(loadFailed())return emptyState('alert','Could not load jobs','Check your internet connection and try again.',btn('Try again','retryConnection()','primary'),true)
 if(page)return emptyState('save','No saved jobs yet','Use the bookmark on a job to find it here.',btn('Browse all jobs','reset()','primary'))
 return emptyState('find','No matching jobs','Try another city or change your filters. A job alert shows matching jobs on your next visit.',btn('Browse all jobs','reset()','primary')+btn('Create job alert','alerts()','outline'))
}
function cityJobs(id){const j=job(id);if(j)runSearch('',j.city,true)}
function drawHeader(){
 const jobs=['find','Jobs','browseJobs()',page===0&&(browsing||selectedJob!==null)],firms=['building','Companies','directory()']
 const types=(c='')=>['grid','Categories',"openHome('secCats')",false,c]
 const items=user?[jobs,types('wideOnly'),['save','Saved','go(1)',page===1],['work','Applications','go(2)',page===2],firms]:[jobs,types(),firms,['rupee','Salaries','salaries()']]
 if(user&&db.isOwner)items.push(['shield','Administrator','openAdmin()',page===4,'adminLink'])
 head.innerHTML=btn(mokhaLogo(),'homeCity()','logo')+'<nav aria-label=Main>'+items.map(([icon,label,act,on,c=''])=>'<button type=button class="'+c+'" '+(on?'aria-current=page ':'')+'onclick="'+act+'">'+ic(icon)+(c==='adminLink'?'<span>'+label+'</span>':label)+'</button>').join('')+'</nav><div class="row account">'+
  btn(user?'Employers':'Employer login','employer()','employerTop')+(user?'':btn('Post a job','postJob()','outline wideOnly'))+btn(user?'My home':'Register',user?'go(6)':'registerPage()','outline')+btn(user?esc(user.name.split(' ')[0].slice(0,12)):'Sign in',user?'account()':'login()','primary')+'</div>'
}
function drawFooter(){
 $('foot').innerHTML='<div class=footGrid><section>'+mokhaLogo()+'<p>One opportunity changes everything. Part-time jobs across India.</p></section>'+
  '<section><h2>Job seekers</h2>'+btn('Find jobs','browseJobs()')+btn('Job categories',"openHome('secCats')")+btn('Company list','directory()')+btn('Pay guide','salaries()')+(user?'':btn('Create a profile','registerPage()'))+'</section>'+
  '<section><h2>Employers</h2>'+btn('Hire on Mokha','employer()')+(user?'':btn('Post a job','postJob()'))+(user&&db.isOwner?btn('Administration','openAdmin()'):'')+'</section>'+
  '<section><h2>Stay safe</h2><p>Never pay to apply or for an interview. Never share a password or OTP.</p>'+btn('Safety advice',"openHome('secSafe')")+btn('Questions and answers',"openHome('secFaq')")+'</section></div>'+
  '<p class=footEnd>Mokha India · Only approved vacancies are published · Mokha is for people aged 18 and over.</p>'
}