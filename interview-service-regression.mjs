// Unit/regression tests for trusted interview scheduling. No real users or Firebase writes.
import assert from 'node:assert/strict';
import { InterviewService } from './interview-service.mjs';

function fakeDb({owner='employer-1',status='shortlisted',failed=false}={}) {
  const records=new Map([['jobApplications/app-1',{applicationId:'app-1',employerId:owner,candidateId:'candidate-1',jobId:'job-1',status}]]);
  let counter=0;
  const db={
    records,
    collection(name){
      return {doc(id){
        const key=name+'/'+(id||'new-'+(++counter));
        return {id:key.split('/').at(-1),key,async get(){
          return {exists:records.has(key),data(){return records.get(key)}};
        }};
      }};
    },
    async runTransaction(fn){
      const changes=[];
      const tx={
        async get(ref){return {exists:records.has(ref.key),data(){return records.get(ref.key)}}},
        set(ref,doc){changes.push(()=>records.set(ref.key,doc))},
        update(ref,fields){changes.push(()=>records.set(ref.key,{...records.get(ref.key),...fields}))},
      };
      const result=await fn(tx);
      if(failed)throw Error('Simulated Firestore transaction failure');
      for(const change of changes)change();
      return result;
    }
  };
  return db;
}
const good={scheduledAt:new Date(Date.now()+86400000).toISOString(),type:'technical',round:1,duration:60,meetingLink:'https://meet.google.com/abc-def-ghi'};
let checks=0;
async function rejects(label,opts,details,error){
  const db=fakeDb(opts);
  await assert.rejects(()=>new InterviewService(db).scheduleInterview('app-1','employer-1',{...good,...details}),error,label);
  assert.equal(db.records.size,1,label+' modified the database');
  checks++;
}
await rejects('invalid date',{}, {scheduledAt:'invalid'},/valid future date/);
await rejects('past date',{}, {scheduledAt:'2020-01-01'},/valid future date/);
await rejects('zero duration',{}, {duration:0},/duration/);
await rejects('negative duration',{}, {duration:-20},/duration/);
await rejects('fractional duration',{}, {duration:22.5},/duration/);
await rejects('invalid round',{}, {round:0},/round/);
await rejects('bad meeting link',{}, {meetingLink:'javascript:alert(1)'},/HTTPS/);
await rejects('not shortlisted',{status:'withdrawn'}, {},/not eligible/);
await rejects('unauthorized',{owner:'employer-2'}, {},/Unauthorized/);
await rejects('interrupted transaction',{failed:true}, {},/Simulated Firestore/);
const success=fakeDb();
const outcome=await new InterviewService(success).scheduleInterview('app-1','employer-1',good);
assert.equal(outcome.status,'scheduled');
assert.equal(success.records.size,2);
assert.equal(success.records.get('jobApplications/app-1').status,'interview');
assert.equal(success.records.get('interviews/'+outcome.interviewId).candidateId,'candidate-1');
checks++;
console.log(checks+' interview service regression tests passed (simulated transaction backend).');
