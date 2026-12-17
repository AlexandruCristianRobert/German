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
export const yamlIds=['branch-filter','path-filter','mixed-push','parallel','chain','diagnostics']
export const answerLimit=700
export type YamlDraft={source:string;comment?:string;day?:string}
