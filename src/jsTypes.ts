export const jsLessons={
  porto:'code-01',doppelt:'code-07',seite:'code-09',status:'code-11',rabatt:'code-12',
  tests:'azure-06',pakete:'azure-07',quote:'azure-14',
} as const
export type JsId=keyof typeof jsLessons
export const jsIds=Object.keys(jsLessons) as JsId[]
export const relatedJs=(lesson:string)=>jsIds.find(id=>jsLessons[id]===lesson)
export const jsLimits={source:3000,note:700,gap:100,input:900,output:1000}
type Scalar=string|number|boolean|null
export type JsValue=Scalar|JsValue[]|{[key:string]:JsValue}
export type JsCase={label:string;input:JsValue;expected:Scalar|Scalar[]}
export type JsTask={
  id:JsId
  entry:string
  title:string
  skill:string
  mission:string
  starter:string
  solution:string
  hint:string
  why:string
  cases:JsCase[]
  language:{
    sentence:string
    answers:string[]
    cue:string
    why:string
    task:string
    starter:string
    model:string
    checklist:[string,string]
  }
}
export type JsDraft={source:string;note:string;gap:string;day?:string}
export type JsJob={source:string;entry:string;inputs:JsValue[]}
// Output is JSON, preserving the distinction between e.g. 2 and "2".
export type JsRun={output?:string;error?:string;logs:string[]}
