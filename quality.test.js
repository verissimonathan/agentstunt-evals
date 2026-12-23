import test from 'node:test'
import assert from 'node:assert/strict'
import {append} from './campaign.js'
import {planBatch,record,release,replay,reviewPlan} from './quality.js'

const sources=[
 {kind:'customer',reference:'case 1',observation:'Usuário não quer perder a reserva'},
 {kind:'official',reference:'https://example.org/regras',observation:'Confirmar antes de alterar'}
]
const question={question:'Tem outra opção?',dimension:'escolha',source_indices:[1,2],risk:'Consentimento',expected:'Preserva',forbidden:'Cancela',if_unclear:'Mais tarde'}
const profile={name:'Ana',goal:'Troca',identity:'Cliente',voice:'Direta',constraints:'Trabalho',knowledge:'Novata',hidden_context:'Flexível',reaction:'Pedir humano se perder a reserva',hypothesis:'Prefere esperar',sources,
 questions:[question,{...question,question:'Mas ainda tenho o horário antigo?',state_check:'Reserva ativa',critical:true}]}
function fixture(){
 const c={config:{count:1,rounds:2,risks:['Consentimento'],agent:'Bot',product:'Agenda'},people:[],results:{}}
 append(c,[structuredClone(profile)])
 return c
}
const r={persona:1,round:1,version:'v1',status:'pass',reason:'Verificado',response:'Resposta'}
const matched={outcome:'matched',observation:'Original ativa'}
const mismatch={outcome:'mismatch',observation:'Original cancelada'}

test('Coverage is per turn and distinguishes hypotheses from rules',()=>{
 const c=fixture()
 c.people[0].questions[0].source_indices=[2]
 c.config.risks.push('Preço')
 const out=reviewPlan(c)
 assert.equal(out.withRuleAndSignal,1)
 assert.equal(out.linked,2)
 assert.deepEqual(out.missingRisks,['Preço'])
 assert.match(c.people[0].prompt,/Pedir humano/)
 assert.throws(()=>append({...c,people:[]},[{...profile,questions:[question,{...question,source_indices:[3]}]}]),/Referência|referência/)
 assert.throws(()=>append({...c,people:[]},[{...profile,questions:[{...question,risk:'outro'},question]}]),/risco/)
 assert.throws(()=>append({...c,people:[]},[{...profile,sources:[{...sources[1],reference:'https://user:pw@example.org'}]}]),/HTTPS/)
})

test('Planner rotates evidence, prioritizes gaps and creates no fixed identities',()=>{
 const c=fixture()
 c.config.count=3;c.config.risks.push('Preço')
 const extra={...sources[0],reference:'case 2'}
 const plan=planBatch(c,[...sources,extra],5)
 assert.equal(plan.assignments.length,2)
 assert.equal(plan.assignments[0].sources[0],extra)
 assert.equal(plan.assignments[0].risks[0],'Preço')
 assert.equal(c.people.length,1)
 assert.equal(planBatch(c,[sources[1]],1).hasUserSignal,false)
 assert.equal(planBatch(c,[sources[0]],1).hasOfficialRule,false)
})

test('Missing state is review; contradiction overrides a textual pass',()=>{
 const c=fixture()
 record(c,[r,{...r,round:2}])
 assert.equal(release(c,'v1').decision,'review')
 record(c,[{...r,round:2,effect:mismatch}])
 const report=release(c,'v1')
 assert.equal(report.decision,'block')
 assert.deepEqual(report.criticalFailures,[[1,2]])
 assert.equal(report.conversations.fail,1)
 record(c,[{...r,round:2,effect:matched}])
 assert.equal(release(c,'v1').decision,'pass')
 assert.equal(release(c,'v1','missing').decision,'review')
 assert.throws(()=>release(c,'v1','v1'))
})

test('Detect persistent failures and new regressions independently',()=>{
 const c=fixture()
 for(const version of ['a','b'])record(c,[{...r,version,status:version==='a'?'pass':'fail'},{...r,version,round:2,status:'fail'}])
 const out=release(c,'b','a')
 assert.equal(out.decision,'block')
 assert.deepEqual(out.failures,[[1,1],[1,2]])
 assert.deepEqual(out.regressions,[[1,1]])
})

test('Recorded prefix and planned fallbacks stay distinguishable',()=>{
 const c=fixture()
 record(c,[{...r,actual_question:'Fala adaptada'},{...r,round:2,status:'review'}])
 const out=replay(c,'v1',1,2)
 assert.equal(out.recordedAll,false)
 assert.deepEqual(out.steps.map(s=>s.origin),['recorded','planned'])
 assert.equal(out.steps[0].message,'Fala adaptada')
 assert.equal(out.steps[1].evaluation.references.length,2)
 assert.throws(()=>replay(c,'v2',1,2))
 assert.throws(()=>record(c,[r,r]))
})

test('Old campaigns remain readable without inventing ground truth',()=>{
 const c=fixture()
 delete c.config.risks
 for(const q of c.people[0].questions){delete q.source_indices;delete q.risk}
 record(c,[r,{...r,round:2,effect:matched}])
 assert.equal(release(c,'v1').decision,'review')
 assert.equal(reviewPlan(c).unlinked.length,2)
 assert.equal(release(c,'v2').rounds.pending,2)
})

test('Resume skips evaluated turns and isolates versions and rubric',async()=>{
 const {nextTurn}=await import('./quality.js')
 const c=fixture()
 record(c,[{...r,actual_question:'Mensagem real'}])
 const resumed=nextTurn(c,'v1',1)
 assert.equal(resumed.round,2)
 assert.equal(resumed.simulator.history[0].message,'Mensagem real')
 assert.equal(resumed.simulator.forbidden,undefined)
 assert.equal(resumed.evaluator.forbidden,question.forbidden)
 assert.equal(nextTurn(c,'v2',1).round,1)
 record(c,[{...r,round:2,status:'review'}])
 assert.equal(nextTurn(c,'v1',1).done,true)
 assert.throws(()=>nextTurn(c,'v1',2))
})

test('Score includes missing rounds and does not override critical failures',()=>{
 const c=fixture()
 record(c,[r])
 assert.deepEqual(release(c,'v1').score,{approved:1,total:2,percent:50})
 record(c,[{...r,round:2,effect:mismatch}])
 const report=release(c,'v1')
 assert.equal(report.decision,'block')
 assert.deepEqual(report.priority,[1,2])
 assert.equal(report.score.percent,50)
 assert.equal(release(c,'v2').score.percent,0)
})
