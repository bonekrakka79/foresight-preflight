const {test} = require('node:test');
const a = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {parseManifest, checkEvidence, gradeCases, buildReceipt} = require('../core.cjs');
const bytes = Buffer.from('sample evidence\n');
const hash = async b=>createHash('sha256').update(b).digest('hex');
const digest=createHash('sha256').update(bytes).digest('hex');
const valid=JSON.stringify({schema:'foresight-practice/v1',revision:'r1',files:[{name:'example.txt',sha256:digest}]});
function files(rows) { return rows.map(([name,b])=>({name,size:b.length,read:async()=>b})); }
test('valid selected bytes match', async()=>{ a.equal((await checkEvidence(parseManifest(valid),files([['example.txt',bytes]]),hash)).status,'READY FOR PRACTICE'); });
test('missing evidence stays unknown', async()=>{ a.equal((await checkEvidence(parseManifest(valid),[],hash)).status,'UNKNOWN'); });
test('changed bytes block', async()=>{ a.equal((await checkEvidence(parseManifest(valid),files([['example.txt',Buffer.from('changed')]]),hash)).status,'BLOCKED'); });
test('duplicate selections block', async()=>{ a.equal((await checkEvidence(parseManifest(valid),files([['example.txt',bytes],['example.txt',bytes]]),hash)).status,'BLOCKED'); });
test('unknown input field cannot override results', ()=>{a.throws(()=>parseManifest(valid.replace('"revision":"r1"','"revision":"r1","approved":true')), /Unexpected/);});
test('paths and case-folded duplicates are rejected', ()=>{a.throws(()=>parseManifest(valid.replace('example.txt','../example.txt')));let m=JSON.parse(valid);m.files.push({name:'EXAMPLE.TXT',sha256:digest});a.throws(()=>parseManifest(JSON.stringify(m)));});
test('extra selected file rejected without reading it', async()=>{let read=false;const extra={name:'private.txt',size:1,read:async()=>{read=true;return bytes;}};a.equal((await checkEvidence(parseManifest(valid),[...files([['example.txt',bytes]]),extra],hash)).status,'BLOCKED');a.equal(read,false);});
test('unavailable hash is unknown, not accepted', async()=>{a.equal((await checkEvidence(parseManifest(valid),files([['example.txt',bytes]]),async()=>{throw Error('missing')})).status,'UNKNOWN');});
test('an unexpected actual result fails the practice gate',()=>{a.equal(gradeCases([{expected:'BLOCKED',status:'READY FOR PRACTICE'}]),'FAIL');});
test('receipt avoids file contents and disclaims identity and release',()=>{const r=buildReceipt({id:'demo-1',time:'test',cases:[],selected:{status:'READY FOR PRACTICE',files:[]}});a.equal(r.sourceIdentityVerified,false);a.equal(r.releaseAuthorized,false);a.ok(!JSON.stringify(r).includes('sample evidence'));});
