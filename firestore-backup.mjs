// Backs up every Firestore document to one private file. Reads only: it never writes to production.
// Usage: node firestore-backup.mjs <project-id> [output-folder]
// Needs the Firebase CLI signed in as a project owner. Restore works on the local emulator only.
import {mkdirSync,writeFileSync} from 'node:fs'
import {execSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {homedir} from 'node:os'
import {join,resolve,sep} from 'node:path'
import {pathToFileURL} from 'node:url'

const LIVE='https://firestore.googleapis.com/v1/'
async function call(target,path,body){
 const reply=await fetch(target.base+path,{method:body?'POST':'GET',
  headers:{Authorization:'Bearer '+target.token,'Content-Type':'application/json'},body:body&&JSON.stringify(body)})
 if(!reply.ok)throw Error('Firestore request failed with status '+reply.status)
 return reply.json()
}
const rootOf=project=>'projects/'+project+'/databases/(default)/documents'
export function emulator(project){
 const host=process.env.FIRESTORE_EMULATOR_HOST
 if(!/^(127\.0\.0\.1|localhost):\d+$/.test(host||''))throw Error('Start the local Firestore emulator first.')
 return {base:'http://'+host+'/v1/',token:'owner',project}
}
export async function backup(target){
 const documents=[],root=rootOf(target.project)
 async function visit(parent){
  let page=''
  const names=[]
  do{
   const found=await call(target,parent+':listCollectionIds',{pageSize:100,...(page&&{pageToken:page})})
   names.push(...found.collectionIds||[]);page=found.nextPageToken
  }while(page)
  for(const name of names){
   let next=''
   do{
    // showMissing finds records stored under a parent that has no document of its own.
    const found=await call(target,parent+'/'+encodeURIComponent(name)+'?pageSize=100&showMissing=true'+(next?'&pageToken='+encodeURIComponent(next):''))
    for(const doc of found.documents||[]){
     const path=doc.name.slice(root.length+1)
     if(doc.createTime)documents.push({path,fields:doc.fields||{}})
     await visit(root+'/'+path.split('/').map(encodeURIComponent).join('/'))
    }
    next=found.nextPageToken
   }while(next)
  }
 }
 await visit(root)
 return {project:target.project,taken:new Date().toISOString(),count:documents.length,documents}
}
export async function restore(file,project){
 const target=emulator(project),root=rootOf(project)
 if(file.documents.length!==file.count)throw Error('The backup is incomplete.')
 for(let i=0;i<file.count;i+=10)await call(target,root+':commit',{writes:file.documents.slice(i,i+10)
  .map(d=>({update:{name:root+'/'+d.path,fields:d.fields}}))})
}
async function signedIn(){
 const require=createRequire(join(execSync('npm root -g').toString().trim(),'firebase-tools','package.json'))
 const auth=require('./lib/auth'),{requireAuth}=require('./lib/requireAuth'),options={}
 const account=auth.getGlobalDefaultAccount()
 if(!account)throw Error('Run "firebase login" first.')
 auth.setActiveAccount(options,account);await requireAuth(options)
 return (await auth.getAccessToken(account.tokens.refresh_token,[])).access_token
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [project,folder=join(homedir(),'mokha-backups')]=process.argv.slice(2)
 if(!/^[a-z][a-z0-9-]{4,}$/.test(project||''))throw Error('Usage: node firestore-backup.mjs <project-id> [output-folder]')
 // The file holds personal data, so it must stay out of the repository and synced folders.
 const out=resolve(folder)
 if((out+sep).startsWith(process.cwd()+sep)||/onedrive|dropbox|google drive/i.test(out))throw Error('Choose a folder outside the repository and outside cloud-synced folders.')
 const file=await backup({base:LIVE,token:await signedIn(),project})
 mkdirSync(out,{recursive:true})
 const name=join(out,project+'-'+file.taken.replaceAll(':','-')+'.json')
 writeFileSync(name,JSON.stringify(file),{flag:'wx',mode:0o600})
 console.log('Saved '+file.count+' documents to '+name)
}