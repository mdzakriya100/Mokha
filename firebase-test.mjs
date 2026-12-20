import './firebase-preview.mjs'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const page=readFileSync('dist/firebase/index.html','utf8')
const elements={},el=id=>elements[id]??={innerHTML:'',showModal(){this.open=true},close(){this.open=false}}
const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
const context={window:{addEventListener(){},scrollTo(){}},document:{addEventListener(){},getElementById:el,querySelector:el},localStorage:storage,sessionStorage:storage,setTimeout(){},clearTimeout(){},console}
const script=page.split('<script>')[1].split('</script>')[0].replace('startAuth().catch(()=>{})','')
runInNewContext(script+'\nObject.assign(globalThis,{setup:s=>{firebaseSession=s;authReady=Promise.resolve()},current:()=>user})',context)
await context.refresh()
assert.match(el('jobs').innerHTML,/Crew Member/)
assert.match(el('head').innerHTML,/Companies/)
assert.match(el('cats').innerHTML,/12 roles/)
assert.match(el('roleHints').innerHTML,/Starbucks/)
context.directory()
assert.match(el('modal').innerHTML,/Taj Hotels/)
context.runSearch('barista','Pune')
assert.match(el('jobs').innerHTML,/Starbucks/)
assert.doesNotMatch(el('jobs').innerHTML,/Chennai/)
assert.match(el('chips').innerHTML,/Remove Pune/)
context.removeFilter(1)
assert.match(el('jobs').innerHTML,/Chennai/)
context.runSearch('nothingmatches','Delhi')
assert.match(el('jobs').innerHTML,/No matching jobs/)
context.chooseCompany(0)
assert.match(el('jobs').innerHTML,/Crew Member/)
context.repeatSearch(2)
assert.match(el('jobs').innerHTML,/Starbucks/)
context.clearHistory()
assert.equal(el('recent').innerHTML,'')
context.reset()
assert.doesNotMatch(el('main').innerHTML,/My availability/)
const auth={currentUser:null}
const person={uid:'abc',emailVerified:true,email:'one@example.com',providerData:[{providerId:'google.com',uid:'oauth1',displayName:'Asha Rao'}]}
const sdk={GoogleAuthProvider:class {},async signInWithPopup(){auth.currentUser=person;return {user:person}},async signOut(){auth.currentUser=null}}
context.setup({auth,sdk})
await context.login()
await el('googleContinue').onclick()
assert.equal(context.current().name,'Asha Rao')
assert.match(el('toast').textContent,/Signed in successfully/)
context.account()
assert.match(el('modal').innerHTML,/one@example.com/)
await context.save(1)
assert.equal(store.get('mokha:saved:abc'),'[1]')
await context.signOut()
assert.equal(context.current(),null)
assert.equal(context.googleProfile({...person,emailVerified:false}),null)
sdk.signInWithPopup=async()=>{throw {code:'auth/popup-closed-by-user'}}
await context.login()
await el('googleContinue').onclick()
assert.match(el('authStatus').textContent,/cancelled/)
assert.equal(context.current(),null)
console.log('Firebase preview and simulated sign-in, bookmarks, sign-out and cancellation passed')
