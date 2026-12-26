let homeTab=0
function homeGroups(){
 const local=recommended()
 return [['For you',local],['Fits my week',local.filter(fits)],['Saved',db.jobs.filter(j=>!j.closed&&saved(j))],['Viewed',views()]]
}
function homeJobs(){
 const groups=homeGroups(),rows=groups[homeTab][1]
 const tabs=groups.map(([label,items],i)=>'<button aria-pressed="'+(homeTab===i)+'" onclick="homeTab='+i+';candidateHome()">'+label+' ('+items.length+')</button>').join('')
 const cards=rows.slice(0,3).map(jobTile).join('')
 return '<div class=homeTabs>'+tabs+'</div><div class=homeCards>'+cards+'</div>'+(cards?'':'<p>'+['No more local roles. Try a different city or set an alert.','Check your availability or browse other shifts.','Save jobs to compare them here.','Open a job to see it here.'][homeTab]+'</p>')
}
function allHomeJobs(){
 const [title,rows]=homeGroups()[homeTab]
 pop(title,'<div class=stack>'+jobLinks(rows)+'</div>')
}
function candidateHome(){
 if(!user)return go(0)
 const p=profileOf(),percent=completion(p),place=p?.city||(city==='All cities'?'Nellore':city)
 const name=p?.contact||user.name
 const face=user.photo?'<img alt="" referrerpolicy=no-referrer src="'+esc(user.photo)+'">':esc(name.slice(0,1).toUpperCase())
 const real=db.apps.filter(a=>!a.practice),[coming]=interviews(),news=noticeList().slice(0,3),next=missingParts(p)[0]
 main.innerHTML=shell(candidateNav(6),'<div class=greet><h1>Welcome, '+esc(name)+'</h1><p>Part-time work in '+esc(place)+'</p></div><div class=homeGrid>'+
 '<div class=homeFeed><section class="homeBox homeBanner"><div><h2>Find your next shift</h2>'+btn('Browse jobs','browseLocal()','homeCTA')+'</div>'+ic('work')+'</section>'+
 '<section class=homeBox><div class=between><h2>Recommended jobs</h2>'+btn('View all',homeTab?'allHomeJobs()':'go(10)','homeLink')+'</div>'+homeJobs()+'</section>'+
 '<section class=homeBox><div class=between><h2>Interviews</h2>'+btn('View all','go(12)','homeLink')+'</div>'+(coming.slice(0,3).map(a=>'<div class=meeting>'+ic('calendar')+'<span><b>'+esc(a.company)+' · '+esc(a.title)+'</b><br>'+esc(a.meeting)+'</span></div>').join('')||'<p>Interview invitations will appear here.</p>')+'</section>'+
 '<section class=homeBox><div class=between><h2>Recent notifications</h2>'+btn('View all','go(7)','homeLink')+'</div>'+(news.length?'<div class=stack>'+news.map(noticeCard).join('')+'</div>':'<p>Changes to your applications appear here.</p>')+'</section></div>'+
 '<aside class=homeSide><section class="homeBox homeIdentity"><div class=homeFace style="--done:'+percent+'%"><div>'+face+'</div></div><strong>'+esc(name)+'</strong><small>Profile '+percent+'% complete</small>'+(next?'<p>Next: add '+next+'.</p>':'')+btn(next?'Complete profile':'View profile','go(5)','homeCTA')+
 '<div class=homeStats>'+btn('<b>'+db.saved.length+'</b>Saved','go(1)')+btn('<b>'+real.length+'</b>Applied','go(2)')+btn('<b>'+real.filter(a=>a.status==='Shortlisted').length+'</b>Shortlisted','go(2)')+btn('<b>'+coming.length+'</b>Interviews','go(12)')+'</div></section>'+
 '<section class=homeBox>'+ic('star')+'<h3>Job alerts</h3><p>'+(db.alert?db.jobs.filter(j=>alertMatches(db.alert,j)).length+' live matches for your saved search.':'Save a search to see matching live openings.')+'</p>'+btn(db.alert?'Manage alert':'Create alert',db.alert?'alerts()':'browseLocal();alerts()','homeCTA')+'</section><section class=homeBox>'+ic('shield')+'<h3>Stay safe</h3><p>Never pay for an interview. Keep passwords and OTPs private.</p></section></aside></div>')
}
function browseLocal(){runSearch('',profileOf()?.city||(city==='All cities'?'Nellore':city),true)}
