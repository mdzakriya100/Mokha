// Real Firebase SDK, Auth and Firestore emulators. No external network allowed.
import {createServer} from 'node:http'
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const html=readFileSync('dist/development/index.html','utf8')
assert(html.includes('"project":"demo-mokha"'))
assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:8080')
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST,'127.0.0.1:9099')
const sdk=await build({stdin:{contents:"export * as app from 'firebase/app';export * as auth from 'firebase/auth';export * as firestore from 'firebase/firestore'",resolveDir:process.cwd()},format:'esm',bundle:true,write:false})
const local=html.replace(/import\('https:\/\/www.gstatic.com\/firebasejs\/[^/]+\/firebase-(app|auth|firestore).js'\)/g,
 "import('/sdk.js').then(module=>module.$1)")
assert(!local.includes('www.gstatic.com/firebasejs'))
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const errors=[]
const guard=setTimeout(()=>{console.error('Emulator browser check exceeded 100 seconds');process.exit(1)},100000)
const server=createServer((req,res)=>{
 const js=req.url==='/sdk.js'
 res.setHeader('Content-Type',js?'text/javascript':'text/html; charset=utf-8')
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src http://127.0.0.1:8080 http://127.0.0.1:9099")
 res.end(js?sdk.outputFiles[0].text:local)
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const base='http://127.0.0.1:'+server.address().port+'/'
async function open(role){
 const page=await browser.newPage({viewport:{width:390,height:850}})
 page.setDefaultTimeout(12000)
 page.on('pageerror',e=>errors.push(e.name))
 page.on('console',m=>{if(m.type()==='error')console.log('Browser error',m.text().slice(0,260))})

  page.on('response',res=>{if(res.status()>=400){const url=new URL(res.url());console.log('HTTP',res.status(),url.pathname.split('/').slice(0,5).join('/'))}})
 await page.goto(base+role)
 await page.evaluate(()=>startAuth().then(()=>true))
 console.log('Connected development app to emulators')
 return page
}
async function signIn(page,key){
 await page.evaluate(async key=>{
  const {auth,sdk}=firebaseSession
  if(!runtime.local||auth.app.options.projectId!=='demo-mokha')throw Error('Emulator required')
  // Firebase Auth emulator supports a mock Google identity in JSON format.
  const credential=sdk.GoogleAuthProvider.credential(JSON.stringify({
   sub:key,email:key+'@example.test',email_verified:true,name:'Test '+key
  }))
  await sdk.signInWithCredential(auth,credential)
 },key)
 console.log('Submitted synthetic Google identity',key)
}
const submit=(page,name)=>page.getByRole('button',{name,exact:true}).click()
try{
 console.log('Opening development build for candidate')
 const candidate=await open('')
 await signIn(candidate,'candidate')
 await candidate.locator('#joinForm').waitFor()
 await candidate.fill('[name=contact]','Test Candidate')
 await candidate.fill('[name=dob]',(new Date().getFullYear()-20)+'-01-01')
 await candidate.locator('[name=experience]').first().check()
 await candidate.check('[name=Mon]');await candidate.check('[name=Tue]')
 await candidate.click('#joinButton')
 await candidate.waitForTimeout(800)
 console.log('Candidate registration result:',await candidate.locator('#joinError').count()?await candidate.locator('#joinError').textContent():'form closed',await candidate.evaluate(()=>({signedIn:!!firebaseSession?.auth.currentUser,user:!!user,verified:!!verifiedUid,joining,page})))
 await candidate.getByText('Recommended jobs',{exact:true}).first().waitFor()
 await candidate.reload()
 await candidate.waitForFunction(()=>profileOf()?.contact==='Test Candidate')
 await candidate.evaluate(()=>signOut())
 await candidate.waitForFunction(()=>!user&&!firebaseSession.auth.currentUser)
 console.log('Candidate registration, restored profile and logout passed')
 const owner=await open('#employer')
 await signIn(owner,'business')
 await owner.locator('#businessForm').waitFor()
 await owner.fill('[name=mobile]','9000000000')
 await owner.fill('[name=contact]','Test Contact')
 await submit(owner,'Continue')
 await owner.fill('[name=company]','Example Company')
 await owner.fill('[name=address]','Example Street')
 await owner.fill('[name=area]','Primary branch')
 await submit(owner,'Submit for review')
 await owner.getByText('Pending',{exact:true}).first().waitFor()
 const ownerId=await owner.evaluate(()=>user.uid)
 const admin=await open('#admin')
 const {initializeTestEnvironment}=await import('@firebase/rules-unit-testing')
 const {setDoc,doc}=await import('firebase/firestore')
 const env=await initializeTestEnvironment({projectId:'demo-mokha',firestore:{host:'127.0.0.1',port:8080}})
 try{
  await env.withSecurityRulesDisabled(async context=>{
   await setDoc(doc(context.firestore(),'private/admin'),{owner:'staff@example.test'})
  })
 }finally{await env.cleanup()}
 await signIn(admin,'staff')
 await submit(admin,'Reject')
 await admin.fill('dialog [name=reason]','Please confirm the address')
 await submit(admin,'Confirm decision')
 await admin.getByText('Example Company · Rejected',{exact:true}).waitFor()
 await owner.reload()
 await submit(owner,'Correct and resubmit')
 await submit(owner,'Continue')
 assert.equal(await owner.inputValue('[name=address]'),'Example Street')
 await owner.fill('[name=address]','Corrected Street')
 await submit(owner,'Submit for review')
 await owner.getByText('Pending',{exact:true}).first().waitFor()
 await submit(admin,'Refresh')
 await submit(admin,'Start review');await submit(admin,'Confirm decision')
 await admin.getByText('Example Company · Under review',{exact:true}).waitFor()
 await submit(admin,'Approve employer')
 await admin.locator('dialog input[type=checkbox]').check()
 await submit(admin,'Confirm decision')
 await admin.getByText('Example Company · Verified',{exact:true}).waitFor()
 await owner.reload()
 await owner.locator('summary').filter({hasText:'Branches'}).click()
 await submit(owner,'Add branch')
 await owner.fill('dialog [name=label]','East')
 await owner.fill('dialog [name=area]','East Road')
 await submit(owner,'Save branch')
 await owner.locator('summary').filter({hasText:'Branches (2)'}).click()
 await submit(owner,'Post here')
 assert.equal(await owner.inputValue('dialog [name=area]'),'East Road')
 await owner.fill('dialog [name=title]','Sample shift')
 await owner.fill('dialog [name=desc]','Example duties for emulator test')
 await submit(owner,'Submit for review')
 await owner.getByText('Sample shift · Example Company',{exact:true}).waitFor()
 await submit(admin,'Refresh')
 await submit(admin,'Approve and publish')
 await admin.locator('dialog input[type=checkbox]').check()
 await submit(admin,'Confirm')
 await admin.locator('article .badge').filter({hasText:'Approved'}).waitFor()
 await admin.locator('article').filter({hasText:'Example Company · Verified'}).getByRole('button',{name:'Suspend',exact:true}).click()
 await admin.fill('dialog [name=reason]','Example suspension message')
 await submit(admin,'Confirm decision')
 await admin.getByText('Example Company · Suspended',{exact:true}).waitFor()
 await admin.getByText('Hidden',{exact:true}).waitFor()
 await owner.reload()
 await owner.getByText('Suspended',{exact:true}).waitFor()
 assert.equal(await owner.getByRole('button',{name:'Post a job'}).count(),0)
 await submit(admin,'Restore employer')
 await admin.locator('dialog input[type=checkbox]').check()
 await submit(admin,'Confirm decision')
 await admin.getByText('Example Company · Verified',{exact:true}).waitFor()
 console.log('Posting, publication, suspension and restoration passed')
 assert.equal(await owner.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 console.log('Business registration, independent review, approval and branch prefill passed')
 const unrelated=await open('#employer')
 await signIn(unrelated,'unrelated')
 await unrelated.locator('#businessForm').waitFor()
 await submit(unrelated,'Joining as a recruiter?')
 await unrelated.fill('dialog [name=id]',ownerId)
 await submit(unrelated,'Open applicants')
 await unrelated.waitForFunction(()=>document.querySelector('#entry button.primary')?.disabled===false)
 assert(await unrelated.locator('#entry').isVisible())
 assert.equal(await unrelated.locator('#pipeline').count(),0)
 assert.deepEqual(errors,[])
 console.log('Uninvited recruiter denied')
 // The owner uses the signed-in SDK to create a grant in the emulator.
 // Google reauthentication popups remain a staging acceptance check.
 await owner.evaluate(async()=>{
  await cloud.f.setDoc(record('employers',user.uid,'recruiters','unrelated@example.test'),{
   company:'Example Company',added:cloud.f.serverTimestamp()})
 })
 await submit(unrelated,'Open applicants')
 await unrelated.locator('#pipeline').waitFor()
 assert.equal(await unrelated.getByRole('button',{name:'Post a job'}).count(),0)
 await owner.evaluate(()=>cloud.f.deleteDoc(record('employers',user.uid,'recruiters','unrelated@example.test')))
 await unrelated.locator('#businessForm').waitFor()
 assert.equal(await unrelated.locator('#pipeline').count(),0)
 console.log('Authorized recruiter opened dashboard and revocation closed it')
}catch(error){
 for(const browserContext of browser.contexts())for(const p of browserContext.pages()){
  console.log('UI state',await p.evaluate(()=>[document.querySelector('h2')?.textContent,
   document.querySelector('#error')?.textContent?.slice(0,110),document.querySelector('article b')?.textContent]))
 }
 throw error
}finally{await browser.close();server.close();clearTimeout(guard)}
