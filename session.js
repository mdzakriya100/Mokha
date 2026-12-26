// Session-scoped UI state must be purged before resolving a different identity.
let stopSuspension=()=>{},sessionUid=null
// Days a sign-in lasts. firestore.rules enforces the same limits.
const sessionDays=30,staffDays=7
const staffKey='mokha:staff'
function rememberStaff(uid){try{localStorage.setItem(staffKey,uid)}catch{}}
// Uses the times in the sign-in token, so a wrong device clock does not matter.
async function sessionEnded(identity){
 if(!identity)return ''
 const {authTime,issuedAtTime}=await identity.getIdTokenResult(),age=(Date.parse(issuedAtTime)-Date.parse(authTime))/864e5
 let staff=false
 try{staff=localStorage.getItem(staffKey)===identity.uid}catch{}
 return staff&&age>=staffDays?'Administrator sessions end after '+staffDays+' days. Please sign in again.':age>=sessionDays?'Sessions end after '+sessionDays+' days. Please sign in again.':''
}
function googleChooser(){
 const provider=new firebaseSession.sdk.GoogleAuthProvider()
 provider.setCustomParameters({prompt:'select_account'})
 return provider
}
function clearSession(){
 clearOrganization()
 verifiedUid=null;accessVersion++;loadVersion++;deskVersion++
 stopSuspension();stopSuspension=()=>{};sessionUid=null
 stopMatches();watchKey=''
 user=null;mode='Guest';employerOnly=false;selectedJob=null;page=0
 directoryRows=[];staffTab=0;pipelineRows=[];team=[];roles=[];reports=[]
 pendingLogin=pendingConfirm=null;afterJoin=null;joining=false;fitOnly=false;stageFilter='';homeTab=0;jobLimit=rowLimit=PAGE
 db={jobs:[],profiles:{},apps:[],saved:[],isOwner:false,rootAdmin:false}
 modal.close();modal.innerHTML='';main.innerHTML='';head.innerHTML='';toast.hidden=true
}
async function invalidateSession(message){
 clearSession()
 suppressSuggestion()
 try{await firebaseSession.sdk.signOut(firebaseSession.auth)}
 catch{note('Could not end your session. Close this browser and try again.');return}
 await logout()
 note(message)
}
async function checkAccess(identity){
 const uid=identity.uid
 const ref=record('suspensions',uid)
 const snapshot=await cloud.f.getDocFromServer(ref)
 if(firebaseSession.auth.currentUser?.uid!==uid)throw Error('Account changed. Try again.')
 if(snapshot.exists()){
  const message='This account is suspended. Contact Mokha support.'
  await invalidateSession(message)
  throw Object.assign(Error(message),{code:'mokha/suspended'})
 }
}
function watchAccess(identity){
 stopSuspension();stopSuspension=()=>{}
 sessionUid=identity?.uid||null
 if(!memberProfile(identity))return
 const uid=identity.uid
 const current=()=>sessionUid===uid&&firebaseSession.auth.currentUser?.uid===uid
 stopSuspension=cloud.f.onSnapshot(record('suspensions',uid),snapshot=>{
  if(current()&&snapshot.exists())invalidateSession('This account is suspended.')
 },()=>{if(current())invalidateSession('Please sign in again to verify access.')})
}
async function recheckAccount(password){
 const {auth,sdk}=firebaseSession,identity=auth.currentUser
 if(!identity||identity.uid!==user?.uid)throw Error('Sign in again.')
 const result=await authTry(()=>user.hasGoogle?sdk.reauthenticateWithPopup(identity,googleChooser()):
  sdk.reauthenticateWithCredential(identity,sdk.EmailAuthProvider.credential(identity.email,password||'')))
 if(result.user.uid!==identity.uid||auth.currentUser?.uid!==identity.uid||!memberProfile(result.user))throw Error('Use the same account.')
 await result.user.getIdToken(true)
 await checkAccess(identity)
 return identity.uid
}
function requestClosure(){
 form('Request account deletion','<p>This sends a request for review. Your account and applications remain until deletion is processed.</p>'+confirmField(),confirmLabel(),async d=>{
  const uid=await recheckAccount(d.confirmation)
  const {f}=cloud,ref=record('deletionRequests',uid)
  await f.runTransaction(cloud.store,async tx=>{
   if(!(await tx.get(ref)).exists())tx.set(ref,{requested:f.serverTimestamp()})
  })
  modal.close();note('Deletion requested. Your account has not yet been deleted.');if(page===8)render()
 })
}
async function showClosure(box=modal){
 const uid=user.uid,asked=(await cloud.f.getDoc(record('deletionRequests',uid))).data()?.requested,line=box.querySelector?.('.closureState')
 if(!asked?.toDate||user?.uid!==uid||!line)return
 line.textContent='You asked to delete this account on '+shortDate(asked)+'. Mokha is reviewing it.'
 box.querySelector('.closureButton').hidden=true
}
