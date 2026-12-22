// Firebase Authentication owns the session. Never store Google access tokens in app data.
let firebaseSession=null, authReady
let employerOnly=false,verifiedUid=null,loginBusy=false,accessVersion=0
async function ensureAccount(identity,employerLogin=false){
 if(!googleProfile(identity)||firebaseSession?.auth.currentUser?.uid!==identity.uid)throw Error('Verified Google sign-in required.')
 const {f,store}=cloud,ref=record('users',identity.uid)
 await f.runTransaction(store,async tx=>{
  const current=await tx.get(ref)
  if(current.exists()){
   if(current.data().status!=='active')throw Object.assign(Error('Your account is not active.'),{code:'mokha/suspended'})
   return
  }
  tx.set(ref,{uid:identity.uid,email:identity.email,role:employerLogin?'employer':'candidate',status:'active',emailVerified:true,createdAt:f.serverTimestamp(),lastLoginAt:f.serverTimestamp(),loginCount:1})
 })
}
async function resolveAccess(identity,employerLogin=false){
 const version=++accessVersion
 verifiedUid=null;employerOnly=false
 if(!googleProfile(identity))return 'guest'
 const uid=identity.uid
 await checkAccess(identity)
 await ensureAccount(identity,employerLogin)
 const lookup=(...segments)=>cloud.f.getDocFromServer(record(...segments))
 let destination='candidate'
 if(employerLogin)destination='employer'
 else {
  if(await staffLevel(uid))destination='admin'
  else if(window.location?.hash==='#admin')destination='denied'
  else if(!(await lookup('candidates',uid)).exists())destination=(await lookup('employers',uid)).exists()?'employer':'register'
 }
 if(version!==accessVersion||firebaseSession.auth.currentUser?.uid!==uid)return 'guest'
 employerOnly=destination==='employer'
 if(destination!=='register'&&destination!=='denied')verifiedUid=uid
 return destination
}
async function restoreAccess(identity){
 if(loginBusy||joinBusy)return
 try{
  const destination=await resolveAccess(identity,employerRoute())
  if(identity!==firebaseSession.auth.currentUser||loginBusy||joinBusy)return
  if(destination==='register'&&!joining)return registerPage()
  if(destination==='employer'&&!joining&&selectedJob===null)page=3
  await refresh()
 }catch(e){
  if(e.code==='mokha/suspended'||identity!==firebaseSession.auth.currentUser)return
  if(identity)return invalidateSession('Session check failed. Please sign in again.')
  note('Could not check your registration. Please sign in again.')
 }
}
const sampleJobs=PUBLIC_CATALOG
function googleProfile(identity){
 const google=identity?.providerData?.find(p=>p.providerId==='google.com')
 if(!google||!identity.emailVerified||!identity.email)return null
 const photo=google.photoURL||''
 return {uid:identity.uid,googleId:google.uid,name:google.displayName||identity.displayName||identity.email.split('@')[0],email:identity.email,role:'Applicant',
 photo:/^https:\/\/([a-z0-9-]+\.)*googleusercontent\.com\//i.test(photo)?photo:''}
}
function bookmarks(){return 'mokha:saved:'+user.uid}
async function api(op,data){
 const version=++loadVersion
 const identity=firebaseSession?.auth.currentUser
 user=identity?.uid===verifiedUid?googleProfile(identity):null
 mode=user?'Applicant':'Guest'
 const ids=new Set()
 if(user){
  try{for(const id of JSON.parse(localStorage.getItem(bookmarks())||'[]'))if(Number.isInteger(id))ids.add(id)}catch{}
  if(op==='save'){
   if(ids.has(data.id))ids.delete(data.id);else ids.add(data.id)
   localStorage.setItem(bookmarks(),JSON.stringify([...ids]))
  }
 }
 const target={jobs:sampleJobs,apps:[],profiles:{},user,isOwner:false,isSigned:!!user,saved:[...ids].map(id=>({id,user:user.email}))}
 if(op==='save'&&user&&db.user?.uid===user.uid){db.saved=target.saved;return}
 if(db.user?.uid!==user?.uid)db=target
 if(cloud)try{await readPortal(target,user?.uid)}catch(e){if(version!==loadVersion)return
 if(user&&['permission-denied','unauthenticated'].includes(e.code))return invalidateSession('Your access changed. Sign in again.')
 note('Unable to load your data. Please refresh.');if(db.user?.uid===user?.uid&&db.user)return}
 if(version===loadVersion){db=target;watchMatches()}
}
async function connectGoogle(){
 const [config,app,sdk,f]=await Promise.all([
  runtime.local?{projectId:runtime.project,authDomain:'localhost',apiKey:'demo-mokha'}:fetch('/__/firebase/init.json').then(r=>r.json()),
  import('https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js'),
  import('https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js'),
  import('https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js')
 ])
 if(config.projectId!==runtime.project)throw Error('Unexpected Firebase project.')
 const auth=sdk.getAuth(app.initializeApp({...config,appId:runtime.appId}))
 const store=f.getFirestore(auth.app)
 if(runtime.local){
  sdk.connectAuthEmulator(auth,'http://127.0.0.1:9099')
  f.connectFirestoreEmulator(store,'127.0.0.1',8080)
 }
 await auth.authStateReady()
 firebaseSession={auth,sdk}
 cloud={f,store}
 sdk.onAuthStateChanged(auth,()=>{
  if((sessionUid&&sessionUid!==auth.currentUser?.uid)||(user&&auth.currentUser?.uid!==user.uid))clearSession()
  watchAccess(auth.currentUser)
  recordActivity(true)
  directoryRows=[];staffTab=0

  restoreAccess(auth.currentUser).then(()=>{if(!auth.currentUser)offerGoogle()})
 })
}
function startAuth(){
 if(!authReady)authReady=connectGoogle().catch(()=>{authReady=null;throw Error('Unable to reach Google sign-in. Check your connection and retry.')})
 return authReady
}
async function finishGoogle(result,role,done){
   const {sdk,auth}=firebaseSession
   if(!googleProfile(result.user)){await sdk.signOut(auth);throw Error('Unverified profile')}
   const route=await resolveAccess(result.user,role==='Employer')
   if(route==='denied'){modal.close();await refresh();return}
   if(route==='register'){
    pendingLogin=null
    registerPage(done)
    note('Finish registration to continue.')
    return
   }
   if(route==='guest')throw Error('Session changed')
   await refresh()
   if(!user)throw Error('No session')
   modal.close()
   note('Signed in successfully. Welcome, '+user.name+'!')
   pendingLogin=null
   if(role==='Employer'&&employerRoute())return
   if(done)await done();else if(route==='admin')openAdmin();else go(route==='employer'?3:6)
}
async function login(role='Applicant',done){
 if(role==='Employer'&&user)return employer()
 if(user)return account()
 cancelSuggestion()
 pendingLogin=done
 if(role!=='Employer')pop('Sign in to Mokha','<div class=stack><p>Google shares your name, email and profile photo with Mokha. Saved jobs stay on this device.</p><button class="primary" id=googleContinue disabled>Continue with Google</button><small id=authStatus role=status>Connecting...</small><div class=signupLine>New to Mokha? <button type=button onclick="registerPage(pendingLogin)">Register for free</button></div></div>')
 const button=$('googleContinue'),status=$('authStatus')
 const registerButton=role==='Employer'?$('employerRegister'):null
 try{await startAuth()}catch(e){
  status.textContent=e.message
  button.textContent='Retry connection';button.disabled=false
  button.onclick=()=>login(role,done)
  return
 }
 if(registerButton)registerButton.disabled=false
 button.textContent='Continue with Google'
 button.disabled=false;status.textContent='No separate Mokha password needed.'
 button.onclick=async()=>{
  if(loginBusy)return
  if(registerButton)registerButton.disabled=true
  button.disabled=true;loginBusy=true;status.textContent='Finish signing in with Google…'
  try{
   const {sdk,auth}=firebaseSession
   const result=await sdk.signInWithPopup(auth,googleChooser())
   await finishGoogle(result,role,done)
  }catch(e){
   button.disabled=false
   status.textContent=({'unavailable':'Could not check your profile. Please retry.','auth/popup-closed-by-user':'Sign-in cancelled. You can try again.','auth/popup-blocked':'Allow pop-ups for Mokha and retry.','auth/unauthorized-domain':'This website is awaiting Google sign-in authorization.','auth/operation-not-allowed':'Google sign-in is awaiting activation.','auth/configuration-not-found':'Google sign-in is awaiting activation.'})[e.code]||'Sign-in failed. Please try again.'
  }finally{if(registerButton)registerButton.disabled=false;loginBusy=false}
 }
}
function account(){
 if(!user)return login()
 pop('Your Mokha account','<div class=stack>'+(user.photo?'<img src="'+esc(user.photo)+'" alt="" width=64 height=64 style="border-radius:50%" referrerpolicy=no-referrer>':'')+'<h3>'+esc(user.name)+'</h3><p>'+esc(user.email)+'</p><small>Signed in with Google · Saved jobs are stored on this device.</small>'+btn('Saved jobs','modal.close();go(1)','outline')+btn('Request deletion','requestClosure()','outline')+btn('Sign out','signOut()','primary')+'</div>')
}
async function signOut(){
 suppressSuggestion()
 recordActivity(false);directoryRows=[]
 return invalidateSession('Signed out')
}
startAuth().catch(()=>{})
