const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'), vm=require('node:vm'), crypto=require('node:crypto');
const page=fs.readFileSync('Foresight-Preflight.html','utf8');
const source=page.match(/<script>([\s\S]*?)<\/script>/)[1];
function runPage() {
  class Element {
    constructor(){this.children=[];this.handlers={};this.files=[];this.hidden=true;}
    set textContent(s){this.text=s;this.children=[];}
    get textContent(){return this.text;}
    addEventListener(n,f){this.handlers[n]=f;}
    appendChild(c){this.children.push(c);}
    click(){this.wasClicked=true;}
  }
  let order = ['input-panel','result-panel'];
  const ids=Object.fromEntries(['run','files','status','tests','practice-summary','details','save','input-panel','result-panel','move','position'].map(n=>[n,new Element()]));
  ids.move.focus=()=>{ ids.move.focused=true; };
  ids['result-panel'].after=(node)=>{assert.equal(node,ids['input-panel']);order=['result-panel','input-panel'];};
  ids['result-panel'].before=(node)=>{assert.equal(node,ids['input-panel']);order=['input-panel','result-panel'];};
  let save;
  vm.runInNewContext(source,{document:{getElementById:n=>ids[n],createElement:()=>new Element()},
    TextEncoder,TextDecoder,Uint8Array,crypto:crypto.webcrypto,Blob,URL:{createObjectURL:b=>{save=b;return 'blob:local';},revokeObjectURL(){}},
    setTimeout(){}});
  return {ids, order:()=>order, receipt:async()=>JSON.parse(await save.text())};
}
const fake=(name,text)=>{const b=Buffer.from(text);return {name,size:b.length,text:async()=>text,arrayBuffer:async()=>b};};
const mk=(text='Sample bracket: bolt head fits.\n')=>[
  fake('foresight-manifest.json',fs.readFileSync('example/foresight-manifest.json','utf8')),
  fake('foresight-plan.json',fs.readFileSync('example/foresight-plan.json','utf8')),
  fake('bracket.txt',text)
];
test('actual delivered script emits visible built-in result and receipt',async()=>{
  const {ids,receipt}=runPage();await ids.run.handlers.click();ids.save.handlers.click();const r=await receipt();
  assert.match(ids.status.textContent,/PASS/);
  assert.deepEqual(r.cases.map(x=>x.status),['READY FOR PRACTICE','UNKNOWN','BLOCKED','READY FOR PRACTICE','UNKNOWN','BLOCKED','BLOCKED']);
  assert.equal(r.selected,null);
});
test('actual delivered script checks selected file bytes from a valid packet',async()=>{
  const {ids,receipt}=runPage();ids.files.files=mk();await ids.run.handlers.click();
  assert.match(ids.status.textContent,/^Selected files: READY FOR PRACTICE\./);ids.save.handlers.click();
  const r=await receipt();assert.equal(r.selected.files[0].status,'match');assert.equal(r.releaseAuthorized,false);
});
test('actual delivered script does not infer valid selected files from a passing demo',async()=>{
  const {ids}=runPage();ids.files.files=mk('modified');await ids.run.handlers.click();
  assert.match(ids.status.textContent,/^Selected files: BLOCKED\./);
  assert.match(ids['practice-summary'].textContent,/^Built-in practice: PASS\./);
});
test('actual delivered script blocks a second click while the first is active',async()=>{
  const {ids,receipt}=runPage();await Promise.all([ids.run.handlers.click(),ids.run.handlers.click()]);
  ids.save.handlers.click();assert.match((await receipt()).id,/-1$/);
});

test('a changed plan cannot pass because its bytes do not match',async()=>{
  const {ids}=runPage();ids.files.files=mk();ids.files.files[1]=fake('foresight-plan.json','{}');
  await ids.run.handlers.click();assert.match(ids.status.textContent,/^Selected files: BLOCKED\./);
});

test('Run box moves below and back above without clearing state or requiring drag',async()=>{
  assert.match(page,/<button id="move" type="button"/);
  const {ids,order}=runPage();ids.files.files=mk();await ids.run.handlers.click();
  const result=ids.status.textContent, selection=ids.files.files;
  ids.move.handlers.click();
  assert.deepEqual(order(),['result-panel','input-panel']);
  assert.match(ids.position.textContent,/below/i);
  assert.equal(ids.status.textContent,result);
  assert.equal(ids.files.files,selection);
  assert.equal(ids.move.focused,true);
  ids.move.handlers.click();
  assert.deepEqual(order(),['input-panel','result-panel']);
  assert.match(ids.position.textContent,/above/i);
});

test('selected verdict is the atomic live result before practice and case details',()=>{
  assert.match(page,/<p id="status" role="status" aria-live="polite" aria-atomic="true">/);
  assert.ok(page.indexOf('id="status"') < page.indexOf('id="practice-summary"'));
  assert.ok(page.indexOf('id="practice-summary"') < page.indexOf('id="tests"'));
});

test('blocked selected evidence is the primary result, not the passing practice',async()=>{
  const {ids}=runPage();ids.files.files=mk('different');await ids.run.handlers.click();
  assert.match(ids.status.textContent,/^Selected files: BLOCKED\./);
  assert.doesNotMatch(ids.status.textContent,/PASS/);
  assert.match(ids['practice-summary'].textContent,/^Built-in practice: PASS\./);
});

test('unknown selected evidence is announced first and clears after deselection',async()=>{
  const {ids}=runPage();ids.files.files=mk().slice(0,2);await ids.run.handlers.click();
  assert.match(ids.status.textContent,/^Selected files: UNKNOWN\./);
  assert.match(ids['practice-summary'].textContent,/^Built-in practice: PASS\./);
  ids.files.files=[];await ids.run.handlers.click();
  assert.match(ids.status.textContent,/^Built-in practice: PASS\./);
  assert.match(ids['practice-summary'].textContent,/^No files selected\./);
});
