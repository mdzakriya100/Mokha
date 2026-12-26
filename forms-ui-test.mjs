// Exercise the compiled Firebase page offline. Google and Firestore are simulated.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const html=readFileSync('dist/development/index.html','utf8')
assert(html.includes('demo-mokha'))
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
const errors=[]
try {
 for(const width of [320,360,390,640,768,1440]){
  const page=await browser.newPage({viewport:{width,height:820}})
  page.setDefaultTimeout(4000)
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({
   contentType:'text/html',body:html.replace('startAuth().catch(()=>{})','authReady=Promise.resolve()')
  }):r.abort())
  const check=async stage=>{
   const spill=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
   assert(spill<=1,width+' '+stage+' overflow '+spill)
  }
  await page.goto('http://localhost:5000/#register')
  const field=name=>page.locator('[name="'+name+'"]')
  const click=label=>page.getByRole('button',{name:label,exact:true}).click()
  await page.locator('#joinForm').waitFor()
  await check('candidate')
  await field('contact').fill('Test Candidate')
  assert.equal(await field('dob').count(),0)
  await field('experience').first().focus()
  await page.keyboard.press('Space')
  assert(await field('experience').first().isChecked())
  await field('Mon').check()
  await page.evaluate(()=>{
   firebaseSession={auth:{currentUser:null},sdk:{GoogleAuthProvider:class{setCustomParameters(){}},
    async signInWithPopup(){throw Object.assign(Error('closed'),{code:'auth/popup-closed-by-user'})}}}
  })
  await page.locator('#joinButton').click()
  assert.match(await page.locator('#joinError').innerText(),/two available days/)
  await field('Tue').check()
  await page.locator('#joinButton').click()
  assert.match(await page.locator('#joinError').innerText(),/cancelled/i)
  assert.equal(await field('contact').inputValue(),'Test Candidate')
  await click('For employers')
  await check('employer login')
  // The offline test cannot call Google's SDK; explicitly resolve simulated Auth readiness.
  await page.evaluate(async()=>{startAuth=async()=>{};await login('Employer')})
  await click('Register as employer')
  assert.match(await page.locator('#authStatus').innerText(),/cancelled/i)
  await page.evaluate(()=>{
   user={uid:'test',name:'Test Employer',email:'a'.repeat(57)+'@example.test'}
   cloud={f:{serverTimestamp:()=>'server time',doc:(...parts)=>parts.join('/'),setDoc:async(_,data)=>{window.savedEmployer=data}}}
   registerCompany()
  })
  await check('basic')
  await field('mobile').fill('123')
  await click('Continue')
  assert(await field('mobile').evaluate(el=>!el.validity.valid))
  await field('mobile').fill('9000000000')
  await click('Continue')
  await check('company')
  await field('company').fill('Example company')
  await field('address').fill('Example registered address')
  await field('area').fill('Example address')
  await click('Back')
  assert.equal(await field('mobile').inputValue(),'9000000000')
  await click('Continue')
  assert.equal(await field('area').inputValue(),'Example address')
  await field('site').fill('http://example.test')
  await click('Submit for review')
  assert.match(await page.locator('#bizError').innerText(),/HTTPS/)
  await field('site').fill('')
  await click('Submit for review')
  const saved=await page.evaluate(()=>window.savedEmployer)
  assert.equal(saved.review,'Pending')
  assert.equal(saved.site,'')
  assert.equal(saved.submitted,'server time')
  await page.close()
  console.log('Passed Chromium registration flows at '+width+' CSS pixels')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
