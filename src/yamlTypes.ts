export interface Assignment{
  id:string
  title:string
  lesson:string
  mission:string
  starter:string
  solution:string
  hint:string
  why:string
  source:string
  german:{
    prompt:string
    parts:string[]
    why:string
    followUp:string
    model:string
  }
}
export type PushCase={branch:string;files:string[];expected:boolean}
export type JobCase={minutes:Record<string,number>;fail?:string;watch:string;expected:number|null}
export type TriggerTask=Assignment&{kind:'trigger';script:string;cases:PushCase[]}
export type JobsTask=Assignment&{kind:'jobs';jobs:Record<string,string>;cases:JobCase[]}
export type YamlTask=TriggerTask|JobsTask

export type Filter={include?:string[];exclude?:string[]}
export type TriggerConfig={kind:'trigger';trigger:'none'|{branches?:Filter;paths?:Filter}}
export type JobConfig={job:string;dependsOn:string[];condition:'succeeded()'|'always()'|'failed()'}
export type JobsConfig={kind:'jobs';jobs:JobConfig[]}
export type Config=TriggerConfig|JobsConfig
export type Diagnostic={message:string;line?:number;column?:number}
export type Parsed={ok:true;config:Config}|{ok:false;issue:Diagnostic}
export type Evidence={label:string;expected:string;actual:string;reason:string;pass:boolean}
export const yamlLimit=4000
// Keep lesson navigation available without loading the editor or the full tasks.
const yamlLinks:Pick<Assignment,'id'|'lesson'|'title'>[]=[
  {id:'branch-filter',lesson:'azure-01',title:'Vor der Inventur'},
  {id:'path-filter',lesson:'azure-01',title:'Die digitale Ausstellung'},
  {id:'mixed-push',lesson:'azure-01',title:'Fahrplan und Hilfe'},
  {id:'parallel',lesson:'azure-05',title:'Barrierefreie Vorschau'},
  {id:'chain',lesson:'azure-05',title:'Umzug des Bibliothekskatalogs'},
  {id:'diagnostics',lesson:'azure-06',title:'Ein Alarm zu viel'},
]
export const yamlIds=yamlLinks.map(item=>item.id)
export const relatedYaml=(lesson:string)=>yamlLinks.filter(item=>item.lesson===lesson)
export const answerLimit=700
export type YamlDraft={source:string;comment?:string;day?:string}
