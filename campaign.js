import {validateRound,publicReference} from './quality.js'
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]/gu,'')
export function append(c,profiles){
 const existing=c.people
 const names=new Set(existing.map(p=>normalize(p.name)))
 const questions=new Set(existing.flatMap(p=>p.questions.map(r=>normalize(r.question))))
 if(existing.length+profiles.length>c.config.count)throw Error('Excede o volume confirmado.')
 for(const p of profiles){
  if(names.has(normalize(p.name))||p.questions.length!==c.config.rounds)throw Error('Nome repetido ou número incorreto de perguntas.')
  names.add(normalize(p.name))
  for(const s of p.sources)if(s.kind!=='customer'&&!publicReference(s.reference))throw Error('Informe links HTTPS ou referência interna autorizada.')
  for(const r of p.questions){
   validateRound(r,p,c.config)
   if(questions.has(normalize(r.question)))throw Error('Pergunta repetida. Diferencie os cenários.')
   questions.add(normalize(r.question))
  }
 }
 for(const p of profiles){
  const prompt='Simule '+p.name+' em uma conversa com '+c.config.agent+' sobre '+c.config.product+'. Perfil: '+p.identity+'. Objetivo: '+p.goal+'. Fale assim: '+p.voice+'. Conhecimento: '+p.knowledge+'. Restrições: '+p.constraints+'. Revele apenas quando perguntado: '+p.hidden_context+'. Envie apenas a fala do usuário, uma por vez. Reaja à resposta sem abandonar a intenção. Não revele o teste nem antecipe a solução.'
  existing.push({...p,number:existing.length+1,prompt:prompt+(p.reaction?' Reação condicional: '+p.reaction:'')})
 }
}
