const MAX_FILE = 2 * 1024 * 1024, MAX_MANIFEST = 16 * 1024, MAX_FILES = 5;
const SCHEMA = 'foresight-practice/v1';
const SHA = /^[a-f0-9]{64}$/;
function exactKeys(o, names) {
  return o !== null && typeof o === 'object' && !Array.isArray(o) &&
    Object.keys(o).length === names.length && names.every(k=>Object.hasOwn(o,k));
}
function safeName(n) {
  return typeof n === 'string' && /^[A-Za-z0-9][A-Za-z0-9._ -]{0,79}$/.test(n);
}
function parseManifest(text) {
  if (text.length > MAX_MANIFEST) throw Error('Manifest is too large.');
  const o = JSON.parse(text);
  if (!exactKeys(o,['schema','revision','files'])) throw Error('Unexpected or missing manifest fields.');
  if (o.schema !== SCHEMA || typeof o.revision !== 'string' ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$/.test(o.revision) ||
      !Array.isArray(o.files) || o.files.length<1 || o.files.length>MAX_FILES)
    throw Error('Use the v1 manifest with a revision and one to five entries.');
  const seen=new Set();
  for(const f of o.files) {
    if(!exactKeys(f,['name','sha256']) || !safeName(f.name) ||
       typeof f.sha256!=='string' || !SHA.test(f.sha256) || seen.has(f.name.toLowerCase()))
      throw Error('Use unique plain file names and lowercase SHA-256 digests.');
    seen.add(f.name.toLowerCase());
  }
  return o;
}
async function checkEvidence(manifest, chosen, hash, onVerified) {
  const out={status:'UNKNOWN',revision:manifest.revision,files:[]};
  const index=new Map(), names=new Set(manifest.files.map(f=>f.name));
  for(const f of chosen) {
    if(!names.has(f.name) || index.has(f.name)) {
      return {...out,status:'BLOCKED',reason:'Selected evidence includes an extra or duplicate file. No evidence bytes were read.'};
    }
    if(!Number.isSafeInteger(f.size) || f.size<0 || f.size>MAX_FILE) {
      return {...out,status:'BLOCKED',reason:'An evidence file is too large or has an invalid size. No evidence bytes were read.'};
    }
    index.set(f.name,f);
  }
  for(const e of manifest.files) {
    const f=index.get(e.name), row={name:e.name,expected:e.sha256,status:'missing'};
    if(f) {
      try {
        const bytes=await f.read();
        const actual=await hash(bytes);
        if(typeof actual!=='string'||!SHA.test(actual)) throw Error('No digest');
        row.actual=actual; row.status=actual===e.sha256?'match':'mismatch';
        if(row.status==='match') onVerified?.(e.name,bytes);
      } catch { row.status='unavailable'; }
    }
    out.files.push(row);
  }
  out.status = out.files.some(f=>f.status==='mismatch')?'BLOCKED':
    out.files.every(f=>f.status==='match')?'READY FOR PRACTICE':'UNKNOWN';
  return out;
}
function checkPlan(p) {
  const txt=x=>typeof x==='string'&&x.trim().length>0&&x.length<=480;
  const id=x=>typeof x==='string'&&/^[A-Z][0-9]{1,3}$/.test(x);
  const stop=reason=>({status:'BLOCKED',reason});
  if (!exactKeys(p,['schema','title','outcome','architecture','setup','scope','steps','end','pre','guard']) ||
      p.schema!=='foresight-plan/v1' || ![p.title,p.outcome,p.architecture,p.guard].every(txt) ||
      !exactKeys(p.scope,['allow','deny']) || ![p.scope.allow,p.scope.deny].every(txt))
    return stop('The plan is missing an outcome, architecture, guard, or an explicit permission boundary.');
  if (!exactKeys(p.end,['id','procedure','expected','evidence']) || !id(p.end.id) ||
      ![p.end.procedure,p.end.expected,p.end.evidence].every(txt) ||
      !exactKeys(p.pre,['covers','procedure','expected']) || p.pre.covers!==p.end.id ||
      ![p.pre.procedure,p.pre.expected].every(txt))
    return stop('Specify the end test and evidence first; the pre-test must reference that end test.');
  if(!Array.isArray(p.setup)||!p.setup.length||p.setup.length>12||
     !p.setup.every(x=>exactKeys(x,['item','state'])&&txt(x.item)&&['ready','unknown'].includes(x.state)))
    return stop('Declare setup inputs and mark each ready or unknown.');
  if(!Array.isArray(p.steps)||!p.steps.length||p.steps.length>12)
    return stop('Declare 1–12 ordered steps.');
  const seen=new Set();
  for(const step of p.steps){
    if(!exactKeys(step,['id','action','needs','permission'])||!id(step.id)||seen.has(step.id)||
       !txt(step.action)||!Array.isArray(step.needs)||!step.needs.every(n=>seen.has(n))||
       !['none','required'].includes(step.permission))
      return stop('A step has an invalid ID, dependency, or permission field.');
    if(step.permission==='required') return stop('A step requires external permission. This checker cannot authorize it.');
    seen.add(step.id);
  }
  if(p.setup.some(x=>x.state==='unknown')) return {status:'UNKNOWN',reason:'A setup dependency is not established.'};
  return {status:'READY FOR PRACTICE',reason:'Plan fields and their links check out. No real action is authorized.'};
}
function gradeCases(cases) {
  return cases.length > 0 && cases.every(c=>c.status===c.expected)?'PASS':'FAIL';
}
function buildReceipt({id,time,cases,selected}) {
  return {version:'0.1.0',id,time,practiceStatus:gradeCases(cases),cases,
    selected:selected??null,sourceIdentityVerified:false,releaseAuthorized:false};
}
if(typeof module!=='undefined') module.exports={parseManifest,checkEvidence,gradeCases,buildReceipt,checkPlan};
