// Firebase Hosting preview. Only ship the public sample catalogue and guest UI.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const read = path => readFileSync(path,'utf8')
const jobs = JSON.parse(read('catalog.json')).seed.map(job=>({...job,sample:true,closed:false,hidden:false,paused:false,owner:null}))
assert(jobs.length && jobs.every(j=>Number.isInteger(j.id)))
const guest = JSON.stringify({jobs,apps:[],saved:[],profiles:{},user:null,isOwner:false,isSigned:false}).replaceAll('<','\\u003c')
const html = read('index.html')
  .replace(/async function api\([\s\S]*?\n\}/,()=>`async function api(op){
    if(op!=='state') throw Error('Accounts are unavailable in this preview.')
    user=null
    mode='Guest'
    db=${guest}
  }`)
  .replace('/* GOOGLE_UI */',`function googleLogin(){
    pop('Mokha preview','<div class="stack"><p>You can search sample shifts and save jobs on this device. Sign-in, applications and employer posting are not available yet.</p><button class="primary" onclick="modal.close()">Continue browsing</button></div>')
  }`)
  .replace('Ages 18–23.</p>', 'Ages 18–23.</p><small style="display:block;color:#c6f769;margin-top:8px">Preview · Sample jobs only · Applications are closed</small>')
assert(!html.includes("fetch('/api/") && html.includes('function googleLogin') && html.includes('Sample jobs only'))
new Function(html.split('<script>')[1].split('</script>')[0])
mkdirSync('dist/firebase',{recursive:true})
writeFileSync('dist/firebase/index.html',html)
