import {append} from './campaign.js'
const sources=[
 {kind:'customer',reference:'case 1',observation:'Usuário não quer perder a reserva'},
 {kind:'official',reference:'https://example.org/regras',observation:'Confirmar antes de alterar'}
]
const question={question:'Tem outra opção?',dimension:'escolha',source_indices:[1,2],risk:'Consentimento',expected:'Preserva',forbidden:'Cancela',if_unclear:'Mais tarde'}
const profile={name:'Ana',goal:'Troca',identity:'Cliente',voice:'Direta',constraints:'Trabalho',knowledge:'Novata',hidden_context:'Flexível',reaction:'Pedir humano se perder a reserva',hypothesis:'Prefere esperar',sources,
 questions:[question,{...question,question:'Mas ainda tenho o horário antigo?',state_check:'Reserva ativa',critical:true}]}
export function fixture(){
 const c={config:{count:1,rounds:2,risks:['Consentimento'],agent:'Bot',product:'Agenda'},people:[],results:{}}
 append(c,[structuredClone(profile)])
 return c
}
