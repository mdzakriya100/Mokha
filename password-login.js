// Email and password accounts. Firebase stores the passwords. Mokha never sees or saves them.
// An account can do nothing until its email is confirmed. firestore.rules enforces the same.
let pendingConfirm=null
const authProblems={
 'auth/invalid-credential':'The email or password is not correct.','auth/wrong-password':'The email or password is not correct.','auth/user-not-found':'The email or password is not correct.',
 'auth/email-already-in-use':'This email already has an account. Sign in instead, with Google if you used it before. You can also choose Forgot password.',
 'auth/invalid-email':'Enter a valid email address.','auth/weak-password':'Choose a longer password.','auth/too-many-requests':'Too many attempts. Wait a few minutes and try again.',
 'auth/user-disabled':'This account is disabled.','auth/network-request-failed':'Check your internet connection and try again.',
 'auth/operation-not-allowed':'Email sign-in is not available yet. Use Google.','auth/popup-closed-by-user':'Google sign-in was cancelled.','auth/cancelled-popup-request':'Google sign-in was cancelled.','auth/popup-blocked':'Your browser blocked the Google window. Allow pop-ups for Mokha and try again, or use your email.',
 'auth/unauthorized-domain':'Google sign-in does not work on this address. Open mokha.web.app.','auth/configuration-not-found':'Google sign-in is not available yet. Use your email.','auth/web-storage-unsupported':'Turn on cookies and site data for Mokha, then try again.',
 unavailable:'Check your internet connection and try again.',
 'auth/credential-already-in-use':'That Google account already has its own Mokha account.','auth/account-exists-with-different-credential':'This email uses a password. Sign in with it below, then connect Google from your account.'}
function signInProblem(e){
 return e?.code==='mokha/suspended'?e.message:authProblems[e?.code]||'Sign-in failed. Please try again.'
}
// Google refuses to sign people in inside other apps' built-in browsers.
const insideApp=()=>/FBAN|FBAV|Instagram|Line\/|MicroMessenger|; wv\)/.test(navigator.userAgent||'')
const googleHint=()=>insideApp()?'Google sign-in may not work inside this app. Open mokha.web.app in Chrome or Safari, or use your email.':'Google shares your name, email and profile photo with Mokha.'
function signInHelp(){
 const rows=[['I forgot my password','Choose Forgot password and open the link we email you. This works only if your account has a password.'],
  ['I cannot get into my Google account','Only Google can restore it. <a href="https://accounts.google.com/signin/recovery" target=_blank rel=noopener>Open Google account recovery</a>'],
  ['My profile or applications are missing','You may have used another email. Sign out, then choose the account you registered with.'],
  ['The Google window does not open','Allow pop-ups for Mokha, or open mokha.web.app in Chrome or Safari instead of inside another app.'],
  ['I was signed out','You sign in again every '+sessionDays+' days to protect your account. Administrators sign in every '+staffDays+' days.']]
 pop('Trouble signing in?','<div class="stack helpList">'+rows.map(([a,b])=>'<div><h3>'+a+'</h3><p>'+b+'</p></div>').join('')+btn('Back to sign in',employerRoute()?'modal.close()':'login()','primary')+'</div>')
}
async function authTry(run){
 try{return await run()}
 catch(e){throw String(e.code||'').startsWith('auth/')?Error(authProblems[e.code]||'That did not work. Please try again.'):e}
}
const emailField=()=>input('Email address','email','email','','maxlength=254 autocomplete=username')
function passwordField(label,name='password',fresh=false){
 return '<label>'+label+'<span class=passBox><input required type=password name='+name+' maxlength=128 '+(fresh?'minlength=8 autocomplete=new-password':'autocomplete=current-password')+'><button type=button aria-label="Show password" aria-pressed=false onclick="showPassword(this)">Show</button></span></label>'
}
function showPassword(button){
 const box=button.previousElementSibling,on=box.type==='password'
 box.type=on?'text':'password';button.textContent=on?'Hide':'Show'
 button.setAttribute('aria-pressed',on)
}
function newPassword(value){
 if(String(value||'').length<8)throw Error('Use at least 8 characters for the password.')
 return value
}
const emailSignIn=()=>'<div class=orLine>or use your email</div><form id=emailForm class=stack>'+emailField()+passwordField('Password')+'<p class=error id=emailError role=alert></p><button class=outline id=emailSubmit disabled>Sign in with email</button></form><div class=orgLinks>'+btn('Forgot password?','forgotPassword()','orgLink')+btn('Trouble signing in?','signInHelp()','orgLink')+'</div>'
function wireEmailForm(role,done){
 $('emailSubmit').disabled=false
 $('emailForm').onsubmit=async event=>{
  event.preventDefault()
  if(loginBusy)return
  const d=Object.fromEntries(new FormData(event.target)),error=$('emailError'),button=$('emailSubmit')
  error.textContent='';button.disabled=true;loginBusy=true
  try{
   const {sdk,auth}=firebaseSession
   const result=await authTry(()=>sdk.signInWithEmailAndPassword(auth,d.email.trim(),d.password))
   if(!result.user.emailVerified)return showConfirm(role,done)
   await finishSignIn(result,role,done)
  }catch(e){error.textContent=e.code&&e.code!=='mokha/suspended'?'Sign-in failed. Please try again.':e.message}
  finally{loginBusy=false;button.disabled=false}
 }
}
function createAccount(role='Applicant',done=pendingLogin){
 const waiting=firebaseSession?.auth.currentUser
 if(waiting&&!waiting.emailVerified)return showConfirm(role,done)
 form('Create your account',emailField()+passwordField('New password','password',true)+'<small>Use at least 8 characters that you do not use on another site. We will send a link to confirm your email. Mokha is for people aged 18 and over.</small>','Create account',async d=>{
  newPassword(d.password)
  await startAuth()
  if(loginBusy)return
  loginBusy=true
  try{
   const {sdk,auth}=firebaseSession
   const {user:identity}=await authTry(()=>sdk.createUserWithEmailAndPassword(auth,d.email.trim(),d.password))
   const sent=await sendConfirmation(identity,role).then(()=>true,()=>false)
   showConfirm(role,done,sent)
  }finally{loginBusy=false}
 })
}
function sendConfirmation(identity,role){
 return authTry(()=>firebaseSession.sdk.sendEmailVerification(identity,{url:window.location.origin+(role==='Employer'?'/#employer':'/')}))
}
function showConfirm(role,done,sent=true){
 pendingConfirm={role,done}
 const email=firebaseSession.auth.currentUser.email
 pop('Confirm your email','<div class=stack id=confirmPanel><p>Open the link we sent to <b>'+esc(email)+'</b>, then come back here.</p><small>The email can take a few minutes. Check your spam folder too.</small>'+btn('I have confirmed my email','checkConfirmed()','primary')+btn('Send the link again','resendConfirmation(this)','outline')+btn('Use a different account','signOut()')+'<p id=confirmState role=status>'+(sent?'':'The email could not be sent. Select Send the link again.')+'</p></div>')
}
async function resendConfirmation(button){
 button.disabled=true
 try{await sendConfirmation(firebaseSession.auth.currentUser,pendingConfirm?.role);$('confirmState').textContent='Link sent. Use the newest email.'}
 catch(e){$('confirmState').textContent=e.message}
 finally{button.disabled=false}
}
async function checkConfirmed(quiet=false){
 const waiting=pendingConfirm,identity=firebaseSession?.auth.currentUser
 if(!waiting||!identity||loginBusy)return
 const say=text=>{if($('confirmState'))$('confirmState').textContent=text}
 loginBusy=true
 try{
  await identity.reload()
  if(!identity.emailVerified){if(!quiet)say('This email is not confirmed yet. Open the link in the email first.');return}
  await identity.getIdToken(true)
  pendingConfirm=null
  watchAccess(identity);recordActivity(true)
  await finishSignIn({user:identity},waiting.role,waiting.done)
 }catch(e){if(e.code!=='mokha/suspended'){pendingConfirm=waiting;say('Could not check your email status. Please try again.')}}
 finally{loginBusy=false}
}
// The link usually opens in another tab, so check again when the person returns.
window.addEventListener('focus',()=>{if(modal.open&&$('confirmPanel'))checkConfirmed(true)})
// A session saved before the email was confirmed still carries the old, refused token.
async function freshClaims(identity){
 if(identity?.emailVerified&&!(await identity.getIdTokenResult()).claims.email_verified)await identity.getIdToken(true)
}
function forgotPassword(){
 form('Reset your password','<p>Enter your account email. We will send a link to choose a new password.</p>'+emailField(),'Send reset link',async d=>{
  await startAuth()
  const {sdk,auth}=firebaseSession
  await authTry(()=>sdk.sendPasswordResetEmail(auth,d.email.trim()).catch(e=>{if(e.code!=='auth/user-not-found')throw e}))
  // The same answer for every address, so nobody can test which emails have accounts.
  pop('Check your email','<div class=stack><p>If an account uses this address, a reset link is on its way. Check your spam folder too.</p>'+btn('Close','modal.close()','primary')+'</div>')
 })
}
// Sensitive changes need a fresh sign-in: Google where it is connected, otherwise the password.
const confirmField=()=>user.hasGoogle?'':passwordField('Your password','confirmation')
const confirmLabel=()=>user.hasGoogle?'Confirm with Google':'Confirm'
function passwordForm(){
 if(!user||db.isOwner)return
 const had=user.hasPassword
 form(had?'Change password':'Add a password','<p>'+(had?'You stay signed in here. Other devices may need to sign in again.':'After this you can sign in with Google or with '+esc(user.email)+' and this password.')+'</p>'+(had?passwordField('Current password','current'):'')+passwordField('New password','next',true)+'<small>Use at least 8 characters.</small>',had?'Save password':'Confirm with Google',async d=>{
  newPassword(d.next)
  const {sdk,auth}=firebaseSession,identity=auth.currentUser
  await authTry(async()=>{
   if(had){
    await sdk.reauthenticateWithCredential(identity,sdk.EmailAuthProvider.credential(identity.email,d.current))
    await sdk.updatePassword(identity,d.next)
   }else{
    await recheckAccount()
    await sdk.linkWithCredential(identity,sdk.EmailAuthProvider.credential(identity.email,d.next))
   }
  })
  modal.close();await refresh();note(had?'Password changed':'Password added','ok')
 })
}
async function addGoogle(){
 const {sdk,auth}=firebaseSession,identity=auth.currentUser
 try{
  await authTry(()=>sdk.linkWithPopup(identity,googleChooser()))
  const google=identity.providerData.find(p=>p.providerId==='google.com')
  if(google?.email?.toLowerCase()!==identity.email.toLowerCase()){
   await sdk.unlink(identity,'google.com')
   throw Error('Choose the Google account that uses '+identity.email+'.')
  }
  modal.close();await refresh();note('Google connected','ok')
 }catch(e){note(e.message,'error')}
}
