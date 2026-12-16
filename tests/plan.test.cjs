const {test}=require('node:test'), a=require('node:assert/strict');
const {checkPlan}=require('../core.cjs');
const good=()=>({schema:'foresight-plan/v1',title:'Sample bracket',outcome:'Fit verified',architecture:'Measure then check',
  setup:[{item:'Bracket sample',state:'ready'}],scope:{allow:'Synthetic read',deny:'Drilling or writes'},
  steps:[{id:'S1',action:'Measure',needs:[],permission:'none'},{id:'S2',action:'Verify',needs:['S1'],permission:'none'}],
  end:{id:'E1',procedure:'Follow the complete sample',expected:'Fit report',evidence:'Receipt'},
  pre:{covers:'E1',procedure:'Try the bad fit',expected:'Bad fit blocked'},guard:'Never pass a missing reading'});
test('a complete, consistent plan is ready for practice only',()=>a.equal(checkPlan(good()).status,'READY FOR PRACTICE'));
test('unknown setup remains visible',()=>{let p=good();p.setup[0].state='unknown';a.equal(checkPlan(p).status,'UNKNOWN');});
test('forward or undeclared dependency is blocked',()=>{let p=good();p.steps[0].needs=['S2'];a.equal(checkPlan(p).status,'BLOCKED');});
test('external permission requirement is never self-authorized',()=>{let p=good();p.steps[0].permission='required';a.equal(checkPlan(p).status,'BLOCKED');});
test('pre-test without actual end-test reference is blocked',()=>{let p=good();p.pre.covers='E2';a.equal(checkPlan(p).status,'BLOCKED');});
test('missing permissions boundaries or final evidence block',()=>{let p=good();p.scope.deny='';delete p.end.evidence;a.equal(checkPlan(p).status,'BLOCKED');});
