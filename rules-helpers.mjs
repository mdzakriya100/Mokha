// Staff changes as the app sends them: the change and its audit entry in one commit.
import {collection,doc,serverTimestamp,writeBatch} from 'firebase/firestore'
export const newId=db=>doc(collection(db,'auditLogs')).id
export const entry=(uid,action,target,label,from,to,reason='',email=uid+'@example.test')=>
 ({actor:uid,actorEmail:email,action,target,label,from,to,reason,at:serverTimestamp()})
export function decide(db,uid,target,from,to,{reason='',label='Example',extra=()=>{}}={}){
 const b=writeBatch(db),audit=newId(db)
 b.update(doc(db,'employers/'+target),{review:to,reason,audit,checkedBy:uid,checkedAt:serverTimestamp()})
 b.set(doc(db,'auditLogs/'+audit),entry(uid,'employer.review',target,label,from,to,reason))
 extra(b,audit)
 return b.commit()
}
export function decideJob(db,uid,id,from,to,label='Shift'){
 const b=writeBatch(db),audit=newId(db)
 b.update(doc(db,'publishedJobs/'+id),{review:to,open:to==='Approved',audit,updated:serverTimestamp()})
 b.set(doc(db,'auditLogs/'+audit),entry(uid,'job.review',String(id),label,from,to))
 return b.commit()
}
const words={reviewers:['admin.grant','member','admin','admin.revoke'],suspensions:['account.suspend','active','suspended','account.restore']}
export function begin(db,uid,kind,target,audit){
 const b=writeBatch(db),email=target+'@example.test',[action,from,to]=words[kind]
 b.set(doc(db,kind+'/'+target),{audit,...(kind==='reviewers'?{email,added:serverTimestamp()}:{at:serverTimestamp()})})
 b.set(doc(db,'auditLogs/'+audit),entry(uid,action,target,email,from,to))
 return b.commit()
}
export function end(db,uid,kind,target,audit){
 const b=writeBatch(db),[,from,to,action]=words[kind]
 b.delete(doc(db,kind+'/'+target))
 b.set(doc(db,'auditLogs/'+audit+'_end'),entry(uid,action,target,target+'@example.test',to,from))
 return b.commit()
}