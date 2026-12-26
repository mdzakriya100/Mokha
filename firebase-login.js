// Firebase Authentication owns the session. Never store Google access tokens in app data.
let firebaseSession=null, authReady
let employerOnly=false,verifiedUid=null,loginBusy=false,accessVersion=0
async function ensureAccount(identity,employerLogin=false){
 if(!memberProfile(identity)||firebaseSession?.auth.currentUser?.uid!==identity.uid)throw Error('Confirm your email first.')
 const {f,store}=cloud,ref=record('users',identity.uid)
 const active=record=>{if(record.data().status!=='active')throw Object.assign(Error('Your account is not active.'),{code:'mokha/suspended'})}
 const {name,photo}=memberProfile(identity)
 try{await f.runTransaction(store,async tx=>{
  const current=await tx.get(ref)
  if(current.exists())return active(current)
  tx.set(ref,{uid:identity.uid,email:identity.email,displayName:name.slice(0,160),photoUrl:photo.length<=600?photo:'',role:employerLogin?'employer':'candidate',status:'active',emailVerified:true,createdAt:f.serverTimestamp(),lastLoginAt:f.serverTimestamp(),loginCount:1})
 })}catch(e){
  // Two sign-ins at the same moment: the other one created the record first.
  const made=e.code==='mokha/suspended'?null:await f.getDocFromServer(ref).catch(()=>null)
  if(!made?.exists())throw e
  active(made)
 }
}
async function resolveAccess(identity,employerLogin=false){
 const version=++accessVersion
 verifiedUid=null;employerOnly=false
 if(!memberProfile(identity))return 'guest'
 const uid=identity.uid
 await checkAccess(identity)
 await ensureAccount(identity,employerLogin)
 const lookup=(...segments)=>cloud.f.getDocFromServer(record(...segments))
 let destination='candidate'
 if(employerLogin)destination='employer'
 else {
  if(await staffLevel(uid)){destination='admin';rememberStaff(uid)}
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
  note('Could not check your registration. Please sign in again.','error')
 }
}
const sampleJobs=PUBLIC_CATALOG
function memberProfile(identity){
 const via=id=>identity?.providerData?.find(p=>p.providerId===id),google=via('google.com'),password=via('password')
 if(!google&&!password||!identity.emailVerified||!identity.email)return null
 const photo=google?.photoURL||''
 return {uid:identity.uid,hasGoogle:!!google,hasPassword:!!password,name:google?.displayName||identity.displayName||identity.email.split('@')[0],email:identity.email,role:'Applicant',
 photo:/^https:\/\/([a-z0-9-]+\.)*googleusercontent\.com\//i.test(photo)?photo:''}
}
async function api(op,data){
 const version=++loadVersion
 const identity=firebaseSession?.auth.currentUser
 user=identity?.uid===verifiedUid?memberProfile(identity):null
 mode=user?'Applicant':'Guest'
 if(op==='save'&&user){
  await toggleSaved(data.id)
  if(db.user?.uid===user?.uid)return
 }
 const target={jobs:sampleJobs,apps:[],profiles:{},user,isOwner:false,isSigned:!!user,saved:[]}
 if(db.user?.uid!==user?.uid)db=target
 if(cloud)try{await readPortal(target,user?.uid)}catch(e){if(version!==loadVersion)return
 if(user&&['permission-denied','unauthenticated'].includes(e.code))return invalidateSession('Your access changed. Sign in again.')
 target.failed=true
 note('Unable to load your data. Please refresh.','error');if(db.user?.uid===user?.uid&&db.user)return}
 if(version===loadVersion){db=target;watchMatches();migrateSaved().catch(()=>{})}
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
 await freshClaims(auth.currentUser).catch(()=>{})
 const ended=await sessionEnded(auth.currentUser).catch(()=>'')
 if(ended)await sdk.signOut(auth)
 firebaseSession={auth,sdk}
 cloud={f,store}
 if(ended)note(ended)
 sdk.onAuthStateChanged(auth,()=>{
  if((sessionUid&&sessionUid!==auth.currentUser?.uid)||(user&&auth.currentUser?.uid!==user.uid))clearSession()
  watchAccess(auth.currentUser)
  recordActivity(true)
  directoryRows=[];staffTab=0

  restoreAccess(auth.currentUser).then(()=>{if(!auth.currentUser)offerGoogle()})
 })
}
function startAuth(){
 if(!authReady)authReady=connectGoogle().then(()=>{connectionFailed=false}).catch(()=>{
  authReady=null;connectionFailed=true
  if((!page||selectedJob!==null)&&!user&&!joining&&!employerRoute()&&!modal.open)render()
  throw Error('Unable to reach the sign-in service. Check your connection and retry.')
 })
 return authReady
}
async function finishSignIn(result,role,done){
   const {sdk,auth}=firebaseSession
   if(!memberProfile(result.user)){await sdk.signOut(auth);throw Error('Unverified profile')}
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
   // Someone registering stays there until they have a job seeker profile.
   if(joining&&role!=='Employer'){
    if(!profileOf()){pendingLogin=null;afterJoin=done||afterJoin;return render()}
    leaveRegistration()
   }
   note('Signed in successfully. Welcome, '+user.name+'!','ok')
   pendingLogin=null
   if(role==='Employer'&&employerRoute())return
   if(done)await done();else if(route==='admin')openAdmin();else go(route==='employer'?3:6)
}
async function login(role='Applicant',done){
 if(role==='Employer'&&user)return employer()
 if(user)return account()
 cancelSuggestion()
 pendingLogin=done
 if(role!=='Employer')pop('Sign in to Mokha','<div class=stack><button class="primary" id=googleContinue disabled>Continue with Google</button><small id=authStatus role=status>Connecting...</small>'+emailSignIn()+'<div class=signupLine>New to Mokha? <button type=button onclick="registerPage(pendingLogin)">Register for free</button></div></div>')
 const button=$('googleContinue'),status=$('authStatus')
 const registerButton=role==='Employer'?$('employerRegister'):null
 try{await startAuth()}catch(e){
  status.textContent=e.message
  button.textContent='Retry connection';button.disabled=false
  button.onclick=()=>login(role,done)
  return
 }
 const waiting=firebaseSession?.auth.currentUser
 if(waiting&&!waiting.emailVerified)showConfirm(role,done)
 if(!$('emailForm')&&!$('googleContinue'))return
 if($('emailForm'))wireEmailForm(role,done)
 if(registerButton)registerButton.disabled=false
 button.textContent='Continue with Google'
 button.disabled=false;status.textContent=googleHint()
 button.onclick=async()=>{
  if(loginBusy)return
  if(registerButton)registerButton.disabled=true
  button.disabled=true;loginBusy=true;status.textContent='Finish signing in with Google…'
  try{
   const {sdk,auth}=firebaseSession
   const result=await sdk.signInWithPopup(auth,googleChooser())
   await finishSignIn(result,role,done)
  }catch(e){
   button.disabled=false
   status.textContent=signInProblem(e)
  }finally{if(registerButton)registerButton.disabled=false;loginBusy=false}
 }
}
function account(){
 if(!user)return login()
 pop('Your Mokha account','<div class=stack>'+(user.photo?'<img src="'+esc(user.photo)+'" alt="" width=64 height=64 style="border-radius:50%" referrerpolicy=no-referrer>':'')+'<h3>'+esc(user.name)+'</h3><p>'+esc(user.email)+'</p><small>You can sign in with '+[user.hasGoogle&&'Google',user.hasPassword&&'your email and password'].filter(Boolean).join(' or ')+'.</small>'+(db.isOwner?'<small>Administrator access needs Google sign-in.</small>':btn(user.hasPassword?'Change password':'Add a password','passwordForm()','outline'))+(user.hasGoogle?'':btn('Connect Google','addGoogle()','outline'))+btn('Saved jobs','modal.close();go(1)','outline')+'<button type=button class="outline closureButton" onclick="requestClosure()">Request deletion</button><small class=closureState role=status></small>'+btn('Sign out','signOut()','primary')+'</div>')
 if(cloud)showClosure().catch(()=>{})
}
async function signOut(){
 suppressSuggestion()
 const uid=firebaseSession?.auth.currentUser?.uid
 clearDraft('seeker:'+uid);clearDraft('employer:'+uid)
 recordActivity(false);directoryRows=[]
 return invalidateSession('Signed out')
}
startAuth().catch(()=>{})
