// Firebase Hosting uses Firebase Auth and the public sample catalogue.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const read = path => readFileSync(path,'utf8')
const jobs = JSON.parse(read('catalog.json')).seed.map(job=>({...job,sample:true,closed:false,hidden:false,paused:false,owner:null}))
assert(jobs.length && jobs.every(j=>Number.isInteger(j.id)))
for(const [id,area] of [[0,'Gachibowli'],[1,'Jubilee Hills'],[2,'Banjara Hills'],[3,'Kondapur'],[5,'Madhapur']]){
 jobs.push({...jobs[id],id:jobs.length,city:'Hyderabad',area})
}

for(const [id,area,company] of [
 [0,'Magunta Layout','Coastal Bites'],[1,'Dargamitta','Penny Coffee'],
 [2,'Mini Bypass','Riverfront Inn'],[3,'Vedayapalem','Playfield Sports'],
 [5,'Stonehousepet','Pennar Events'],[4,'Trunk Road','Coastal Bites']
])jobs.push({...jobs[id],id:jobs.length,city:'Nellore',area,company})
const catalog=JSON.stringify(jobs).replaceAll('<','\\u003c')
const auth=read('firebase-login.js').replace('PUBLIC_CATALOG',()=>catalog)
const source=read('index.html').replaceAll('\r\n','\n')
const gmail=read('google-ui.js')
const hiring=read('explore.js')+'\n'+read('hiring.js')+'\n'+gmail.slice(gmail.indexOf('function encode64'),gmail.indexOf('async function invite('))
const controls=source.slice(source.indexOf('const input='),source.indexOf('async function login('))
const html=source
  .replace("Part-time jobs in India</title>","Part-time jobs in Nellore and across India</title>")
  .replace(/function directory\(\)\{[\s\S]*?\n\}/,'')
  .replace("if(page===1)return saved(j)","if(page===1)return saved(j);if(onlyLive&&j.sample)return false")
  .replace("function reset(){","function reset(){onlyLive=false;")
  .replace("if(fresh){","if(fresh){onlyLive=false;")
  .replace("if(!page){\n$('cats')","if(!page){\n$('scope').innerHTML=scopeButtons();$('cats')")
  .replace("filter(j=>!j.closed&&(!i", "filter(j=>!j.closed&&(!onlyLive||!j.sample)&&(!i")
  .replace("esc(j.company)+statusLabel(j)", "btn(esc(j.company),'companyPage('+j.id+')','orgLink')+statusLabel(j)")
  .replace("btn('Companies','directory()')","btn('Companies','directory()')+btn('Salaries','salaries()')")
  .replace("btn('Employers','employer()','outline')", "btn(user?'Profile':'Register',user?'go(5)':'login()','outline')")
  .replace("'reset()','logo'","'homeCity()','logo'")
  .replace("city='All cities',q=", "city='Nellore',q=")
  .replace('[j.id]:[', '[j.id%12]||"#13664f":[')
  .replace(/<div class=intro>.*?<form class=findbar/,()=>"' + cityIntro() + '<form class=findbar")
  .replace('<div id=recent>',"' + nearby() + '<div id=recent>")
  .replace("Sample job</span>","Practice only</span>")
  .replace("Employer approved</span>","Reviewed employer</span>")
  .replace(/async function api\([\s\S]*?\n\}/,'')
  .replace(/function details\(id\)[\s\S]*?\nrefresh\(\)\.catch/,()=>controls+'\nrefresh().catch')
  .replace(/function go\(n\).*?\n/,'')
  .replace('/* GOOGLE_UI */',()=>auth+'\n'+read('candidate.js')+'\n'+hiring)
  .replace("(!page?hero():'')","(!page?hero()+toolsBar():'')")
  .replace("if(page===4)return user?.role==='Admin'?", "if(page===4)return db.isOwner?")
  .replace("</p><small>Applied '","</p>'+((a.status==='Interview'&&a.meeting)?'<p>Interview · '+esc(a.meeting)+'</p>':'')+'<small>Applied '")
  .replace("onclick=\"login('Admin')\"","onclick=\"go(4)\"")
  .replace('!document.hidden&&!modal.open','!document.hidden&&!modal.open&&page!==5')
  .replace("if(user?.role==='Admin'&&page===2)page=4", "if(selectedJob!==null)return jobPage(selectedJob);if(page===5&&user)return profilePage()")

  .replace("' My availability','profile()'","' My profile','go(5)'")
  .replace("function runSearch(term,place,fresh=false){","function runSearch(term,place,fresh=false){if(selectedJob!==null)go(0)")
  .replace("await api('save',{id})\nlist()", "await api('save',{id})\nif(selectedJob!==null)return jobPage(id);list()")
  .replace('Ages 18–23.</p>', 'Ages 18–23.</p><small>Sample jobs are for private practice only.</small>')
  .replace('onclick="go(4)"','hidden onclick="go(4)"')
  .replace('</style>',()=>read('candidate.css')+'</style>')
assert(!html.includes("fetch('/api/") && html.includes('signInWithPopup') && html.includes('private practice'))
assert(html.includes('function desk(')&&html.includes('function rawMail('))
for(const name of ['login','account','go','details','applyJob','track'])assert.equal(html.split('function '+name+'(').length,2,name)
new Function(html.split('<script>')[1].split('</script>')[0])
mkdirSync('dist/firebase',{recursive:true})
writeFileSync('dist/firebase/index.html',html)
