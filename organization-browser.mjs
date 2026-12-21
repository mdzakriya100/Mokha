// Real Firebase SDK, Auth and Firestore emulators. No external network allowed.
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
const base='http://127.0.0.1:5000/'
async function open(role){
 const page=await browser.newPage({viewport:{width:390,height:850}})
 page.setDefaultTimeout(12000)
 page.on('pageerror',e=>errors.push(e.name))
 await page.route('**/*',r=>{
  const url=new URL(r.request().url())
  if(url.hostname!=='127.0.0.1')return r.abort()
  if(url.port==='5000')return url.pathname==='/sdk.js'?
   r.fulfill({contentType:'text/javascript',body:sdk.outputFiles[0].text}):
   r.fulfill({contentType:'text/html',body:local})
  return ['8080','9099'].includes(url.port)?r.continue():r.abort()
 })
 await page.goto(base+role)
 await page.evaluate(()=>startAuth().then(()=>true))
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
}
const submit=(page,name)=>page.getByRole('button',{name,exact:true}).click()
try{
 const candidate=await open('')
 await signIn(candidate,'candidate')
 await candidate.locator('#joinForm').waitFor()
 await candidate.fill('[name=contact]','Test Candidate')
 await candidate.fill('[name=dob]',(new Date().getFullYear()-20)+'-01-01')
 await candidate.locator('[name=experience]').first().check()
 await candidate.check('[name=Mon]');await candidate.check('[name=Tue]')
 await candidate.click('#joinButton')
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
 await submit(admin,'Start review');await submit(admin,'Confirm decision')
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
 await owner.getByRole('button',{name:'Close',exact:true}).click()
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
}finally{await browser.close()}
