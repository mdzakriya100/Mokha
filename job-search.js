// Job search: filters, sorting and the results list. It works on the jobs loaded in this browser.
// Education levels are ordered. Values must match firestore.rules.
const levels=['None','Class 10','Class 12','Diploma','Degree']
const payUnits={hour:['Per hour','/hr',[100,125,150,175]],day:['Per day','/day',[500,700,900,1200]],month:['Per month','/month',[8000,12000,16000,20000]]}
const distances=[[50,'Within 50 km'],[200,'Within 200 km'],[400,'Within 400 km']]
const ages=[[1,'Last 24 hours'],[3,'Last 3 days'],[7,'Last 7 days'],[30,'Last 30 days']]
const sorts=['Relevance','Newest','Highest pay','Fewest days','Nearest']
// pay is the minimum amount in extra.unit.
const blankFilters=()=>({area:'',within:0,unit:'hour',firm:'',experience:'',education:'',days:[],posted:0})
let extra=blankFilters(),moreOpen=false

const expired=j=>!!j.deadline&&j.deadline.toMillis()<=Date.now()
const firmKey=j=>j.sample?j.company:j.employer
const jobDays=j=>j.days||days
function payOf(j,unit='hour'){
 const shiftPay=j.pay*(j.end-j.start)
 return unit==='hour'?j.pay:unit==='day'?shiftPay:Math.round(shiftPay*j.min*52/12)
}
const alertPay=()=>extra.unit==='hour'?pay:0
// Distances are between city centres. Mokha does not store a map position for a job.
const cityKm=(a,b)=>cityPoints[a]&&cityPoints[b]?kmBetween(cityPoints[a],cityPoints[b]):Infinity
const startCity=()=>city!=='All cities'?city:nearPlace||profileOf()?.city||''
const placeOk=j=>city==='All cities'||j.city===city||extra.within>0&&cityKm(city,j.city)<=extra.within

function matches(j,ignore=''){
 if(j.closed||expired(j))return false
 if(page===1)return saved(j)
 if(onlyLive&&j.sample||fitOnly&&!fits(j)||cat&&cat!==j.category||!placeOk(j))return false
 if(ignore!=='pay'&&payOf(j,extra.unit)<pay||j.min>maxdays)return false
 if(ignore!=='shift'&&shift!=='Any shift'&&shift!==shiftName(j))return false
 if(feature&&!jobTags(j).includes(feature)||extra.firm&&extra.firm!==firmKey(j))return false
 if(extra.area&&!normal(j.area).includes(normal(extra.area)))return false
 if(extra.experience==='None'&&(j.experience||'None')!=='None')return false
 if(extra.education&&levels.indexOf(j.education||'None')>levels.indexOf(extra.education))return false
 if(extra.days.length&&jobDays(j).filter(d=>extra.days.includes(d)).length<j.min)return false
 if(extra.posted&&postedAt(j)<Date.now()-extra.posted*864e5)return false
 const text=normal([j.title,j.area,j.company,cats[j.category],j.city,shiftName(j),brief(j),j.skills||'',...tagNames(j)].join(' '))
 return normal(q).split(/\s+/).every(word=>text.includes(word))
}

function relevance(j){
 const words=normal(q).split(/\s+/).filter(Boolean),hits=(value,points)=>points*words.filter(w=>normal(value).includes(w)).length
 return hits(j.title,4)+hits(j.company,2)+hits(j.area,1)+Number(fits(j))
}
function sorted(rows){
 const from=startCity()
 const rank={Relevance:j=>-relevance(j),'Highest pay':j=>-payOf(j,extra.unit),'Fewest days':j=>j.min,Nearest:j=>from?cityKm(from,j.city):0}[sort]||(()=>0)
 return rows.map(j=>[rank(j),j]).sort(([x,a],[y,b])=>(x===y?0:x-y)||Number(!!a.sample)-Number(!!b.sample)||postedAt(b)-postedAt(a)||(a.sample?a.id-b.id:b.id-a.id)).map(x=>x[1])
}
function setSort(select){
 if(select.value==='Nearest'&&!startCity()){select.value=sort;return note('Choose a city first, then sort by nearest.')}
 sort=select.value;list()
}
function pickCity(place){nearPlace=city=place;modal.close();render()}

// Each filter in use: its label and how to remove it.
function panelFilters(){
 const x=extra,firm=x.firm&&db.jobs.find(j=>firmKey(j)===x.firm)
 return [
  [city!=='All cities'&&x.within?'Within '+x.within+' km':'',()=>x.within=0],[x.area,()=>x.area=''],
  [shift==='Any shift'?'':shift,()=>shift='Any shift'],[pay?money(pay)+'+'+payUnits[x.unit][1]:'',()=>pay=0],
  [feature?kinds[feature][1]:'',()=>feature=''],[maxdays===7?'':'Up to '+maxdays+' days',()=>maxdays=7],
  [x.days.length?x.days.join(', '):'',()=>x.days=[]],[x.experience?'No experience needed':'',()=>x.experience=''],
  [x.education?'Education: '+x.education:'',()=>x.education=''],[x.firm?firm?.company||'Selected company':'',()=>x.firm=''],
  [ages.find(a=>a[0]===x.posted)?.[1],()=>x.posted=0]].filter(f=>f[0])
}
function activeFilters(){
 return [[q,()=>q=''],[city==='All cities'?'':city,()=>{city='All cities';extra.within=0}],[cat?cats[cat]:'',()=>cat=0],[fitOnly?'Fits my week':'',()=>fitOnly=false]].filter(f=>f[0]).concat(panelFilters())
}
function removeFilter(i){activeFilters()[i]?.[1]();render()}

function discoveryTools(){
 const terms=new Set()
 for(const j of db.jobs)if(!j.closed&&placeOk(j))for(const v of [j.title,j.company,j.area,j.city])terms.add(v)
 $('roleHints').innerHTML=[...terms].sort().map(x=>'<option value="'+esc(x)+'"></option>').join('')
 recentBar()
 const chips=activeFilters().map(([v],i)=>'<button aria-label="Remove '+esc(v)+'" onclick="removeFilter('+i+')"><span>'+esc(v)+'</span> ×</button>').join('')
 if($('chips'))$('chips').innerHTML=chips?'<div class=quick>'+chips+btn('Clear all','reset()','clear')+'</div>':''
}
const pick=(name,label,rows,value,attrs='')=>'<label class=pickLine><span>'+label+'</span><select name='+name+' '+attrs+'>'+rows.map(([v,t])=>'<option value="'+esc(v)+'"'+(String(v)===String(value)?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>'
function filterFields(){
 const x=extra,unit=payUnits[x.unit],anyCity=city==='All cities'
 const choice=(name,value,label,selected,total)=>'<label><input type=radio name='+name+' value="'+value+'" '+(selected===value?'checked':'')+'>'+label+'<small>'+total+'</small></label>'
 const byShift=db.jobs.filter(j=>matches(j,'shift')),byPay=db.jobs.filter(j=>matches(j,'pay'))
 const open=db.jobs.filter(j=>!j.closed&&!expired(j))
 const firms=open.filter((j,i)=>open.findIndex(k=>sameFirm(j,k))===i).map(j=>[firmKey(j),j.company]).sort((a,b)=>a[1].localeCompare(b[1]))
 if(x.firm&&!firms.some(f=>f[0]===x.firm))firms.push([x.firm,'Selected company'])
 return '<div class=block><strong>Location</strong><label class=pickLine><span>Area or neighbourhood</span><input type=text name=area maxlength=60 value="'+esc(x.area)+'"></label>'+
   pick('within','Distance',[[0,anyCity?'Choose a city first':'Only '+city],...distances],anyCity?0:x.within,anyCity?'disabled':'')+
   btn(ic('pin')+'Use my location','findMe(pickCity)','outline')+'<small class=hint>Distance is measured between city centres.</small></div>'+
  '<div class=block><strong>Pay</strong>'+pick('unit','Show pay',Object.entries(payUnits).map(([k,v])=>[k,v[0]]),x.unit)+
   choice('pay',0,'Any pay',pay,byPay.length)+unit[2].map(n=>choice('pay',n,money(n)+' and above',pay,byPay.filter(j=>payOf(j,x.unit)>=n).length)).join('')+
   (x.unit==='hour'?'':'<small class=hint>Estimated from hourly pay, shift hours'+(x.unit==='month'?' and minimum days':'')+'.</small>')+'</div>'+
  '<div class=block><strong>Shift timing</strong>'+['Any shift','Morning','Afternoon','Evening'].map(s=>choice('shift',s,s,shift,byShift.filter(j=>s==='Any shift'||shiftName(j)===s).length)).join('')+'</div>'+
  '<div class=block>'+pick('kind','Job type',[['','Any type'],...Object.entries(kinds).map(([k,v])=>[k,v[1]])],feature)+'</div>'+
  '<details class=block '+(moreOpen?'open':'')+' ontoggle="moreOpen=this.open"><summary>More filters</summary>'+
   '<fieldset class=weekPick><legend>Days I can work</legend>'+days.map(d=>'<label><input type=checkbox name=wday value='+d+(x.days.includes(d)?' checked':'')+'>'+d+'</label>').join('')+'</fieldset>'+
   pick('max','Most days per week',[2,3,4,5,6,7].map(n=>[n,n===7?'Any number':'Up to '+n+' days']),maxdays)+
   pick('experience','Experience',[['','Any'],['None','No experience needed']],x.experience)+
   pick('education','My education',[['','Any'],...levels.slice(1).map(v=>[v,v])],x.education)+
   pick('firm','Company',[['','All companies'],...firms],x.firm)+
   pick('posted','Date posted',[[0,'Any time'],...ages],x.posted)+'</details>'+
  '<p class="block hint">'+ic('reviewed')+' Mokha reviews every employer before they can post.</p>'
}
// Redraws the filters without losing the control in use.
function drawFilters(host){
 if(!host)return
 const old=document.activeElement,held=old?.form&&host.contains?.(old)?[old.name,old.value,old.type]:null
 host.innerHTML='<form onsubmit="event.preventDefault();updateFilters(this)" onchange="updateFilters(this)">'+filterFields()+'</form>'
 if(held)[...host.querySelectorAll('input,select')].find(e=>e.name===held[0]&&(!['radio','checkbox'].includes(held[2])||e.value===held[1]))?.focus({preventScroll:true})
}
function updateFilters(f){
 const e=f.elements,x=extra
 shift=e.shift.value;feature=e.kind.value;maxdays=+e.max.value
 pay=e.unit.value===x.unit?+e.pay.value:0
 Object.assign(x,{area:e.area.value.trim(),within:+e.within.value,unit:e.unit.value,firm:e.firm.value,experience:e.experience.value,education:e.education.value,posted:+e.posted.value,
  days:[...f.querySelectorAll('[name=wday]:checked')].map(d=>d.value)})
 list()
}
const filterLabel=()=>ic('tune')+' Filters'+(panelFilters().length?' ('+panelFilters().length+')':'')
function filters(){
 pop('Filter jobs','<div id=filterBox class=filterBox></div><div class="between filterEnd">'+btn('Clear all','modal.close();reset()','clear')+btn('Show jobs','modal.close()','primary')+'</div>')
 drawFilters($('filterBox'));countFound()
}
const found=()=>sorted(db.jobs.filter(j=>matches(j)))
function countFound(){
 const button=modal.querySelector?.('.filterEnd .primary'),n=button&&found().length
 if(button)button.textContent='Show '+n+(n===1?' job':' jobs')
}
function list(){
 if(!page&&!browsing)return drawHome()
 if(!page){
  $('scope').innerHTML=scopeButtons()
  $('cats').innerHTML=cats.map((x,i)=>{
   const count=db.jobs.filter(j=>inCity(j)&&(!onlyLive||!j.sample)&&(!i||j.category===i)).length
   return '<button aria-pressed="'+(cat===i)+'" class="'+(cat===i?'active':'')+'" onclick="cat='+i+';list();showResults()">'+ic(['grid','food','coffee','hotel','retail','star'][i])+'<span><b>'+x+'</b><small>'+(connecting()?'&nbsp;':count+(count===1?' role':' roles'))+'</small></span></button>'
  }).join('')
  discoveryTools()
  if(!$('facetForm'))$('facets').innerHTML='<div class=between><b>'+ic('tune')+' Filters</b>'+btn('Clear all','reset()','clear')+'</div><div id=facetForm></div>'
  drawFilters($('facetForm'))
  if($('filterOpen'))$('filterOpen').innerHTML=filterLabel()
  if(modal.open&&modal.querySelector?.('#filterBox')){drawFilters($('filterBox'));countFound()}
 }
 const jobs=found()
 $('title').innerHTML=(page?'Saved jobs':q?'Results for “'+esc(q)+'”':city==='All cities'?'Part-time jobs':extra.within?'Jobs within '+extra.within+' km of '+esc(city):'Jobs in '+esc(city))+(connecting()?'':' <span class=count>'+jobs.length+'</span>')
 $('jobs').innerHTML=(jobs.map(listing).join('')||listEmpty())+(!page&&db.moreJobs?btn('Load more jobs','loadMore()','outline'):'')
}
// Extra labels on a job card.
function listPills(j){
 const from=startCity(),km=!page&&from&&j.city!==from&&(extra.within||sort==='Nearest')?cityKm(from,j.city):0
 return [posted(j),closing(j),km&&km<Infinity?'About '+Math.round(km)+' km from '+from:'',!page&&extra.unit==='month'?'About '+money(payOf(j,'month'))+' a month':'']
  .filter(Boolean).map(x=>'<span class=pill>'+esc(x)+'</span>').join('')
}
