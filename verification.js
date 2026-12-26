// Employer verification for administrators. Signals help the reviewer. They never approve anyone.
const approvalChecks={phone:'I spoke to the business on an independent phone number',exists:'I confirmed that the business exists',address:'I checked the address and branch',person:'I confirmed that this person may hire for the business'}
const freeMail=/@(gmail|yahoo|outlook|hotmail|rediffmail|icloud|proton|live)\./i
function businessSignals(o,twins,flagged){
 const mail=String(o.email||'').split('@')[1]?.toLowerCase()||'',host=o.site?new URL(o.site).hostname.replace(/^www\./,''):''
 const rows=[['Email','ok','Confirmed when the employer signed in.'],['Mobile','warn','Not confirmed by SMS. Call '+(o.mobile||'the business')+' to check it.']]
 rows.push(host&&(mail===host||mail.endsWith('.'+host))?['Website','ok','The work email matches '+host+'.']:['Website','warn',!host?'No website given.':freeMail.test(o.email)?'The email is a personal type, so it does not prove a link to '+host+'.':'The email does not match '+host+'.'])
 rows.push(o.gstin||o.cin||o.registration?['Registration','warn','Check it on the official government site: '+[o.gstin&&'GSTIN '+o.gstin,o.cin&&'CIN '+o.cin,o.registration].filter(Boolean).join(', ')+'.']:['Registration','warn','None given. Use the other proof and call the business.'])
 rows.push(twins.length?['Duplicates','bad','Same '+twins.map(t=>t.why+' as '+t.company).join('; same ')+'.']:['Duplicates','ok','No other employer uses the same name, mobile, GSTIN or CIN.'])
 rows.push(flagged?['Job reports','bad',flagged+' report'+(flagged===1?'':'s')+' about this employer’s jobs.']:['Job reports','ok','None.'])
 return rows
}
async function checkBusiness(i){
 const o=team[i],{f}=cloud
 if(!o||!db.isOwner||page!==4)return
 pop('Checks and history','<div id=bizChecks>'+skeleton(1)+'</div>')
 try{
  const keys={company:'name',mobile:'mobile',gstin:'GSTIN',cin:'CIN'}
  const [history,reported,...found]=await Promise.all([
   f.getDocs(f.query(table('auditLogs'),f.where('action','==','employer.review'),f.where('target','==',o.id),f.limit(100))),
   f.getDocs(f.query(table('jobReports'),f.where('employer','==',o.id),f.limit(100))),
   ...Object.keys(keys).map(k=>o[k]?f.getDocs(f.query(table('employers'),f.where(k,'==',o[k]),f.limit(6))):{docs:[]})])
  if(!$('bizChecks'))return
  const twins=found.flatMap((s,n)=>docs(s).filter(x=>x.id!==o.id).map(x=>({company:x.company,why:Object.values(keys)[n]})))
  const past=docs(history).sort((a,b)=>(b.at?.toMillis?.()||0)-(a.at?.toMillis?.()||0))
  $('bizChecks').innerHTML='<div class=stack><b>'+esc(o.company)+'</b><ul class=checkList>'+businessSignals(o,twins,reported.docs.length).map(([name,tone,text])=>'<li><span class="badge '+tone+'">'+({ok:'OK',warn:'Check',bad:'Warning'})[tone]+'</span><div><b>'+name+'</b><p>'+esc(text)+'</p></div></li>').join('')+'</ul><h3>Previous decisions</h3>'+
   (past.map(e=>'<div class=pastLine><b>'+esc(orgStatus(e.from))+' to '+esc(orgStatus(e.to))+'</b><small>'+staffDate(e.at)+' · '+esc(e.actorEmail)+'</small>'+(e.reason?'<p>'+esc(e.reason)+'</p>':'')+'</div>').join('')||'<p>None yet.</p>')+'</div>'
 }catch(e){if($('bizChecks'))$('bizChecks').innerHTML='<p>Could not load the checks. Close this and try again.</p>'}
}
async function businessFile(i){
 const o=team[i]
 if(!o||!db.isOwner)return
 try{
  const snap=await cloud.f.getDoc(record('employers',o.id,'files','proof'))
  if(!snap.exists())return note('The document is no longer available.')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([snap.data().pdf.toUint8Array()],{type:'application/octet-stream'}))
  a.download='Business-document.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }catch(e){taskError(e)}
}
