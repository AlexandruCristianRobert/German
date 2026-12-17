import type { Config, Diagnostic, Evidence, YamlTask } from './yamlTypes'
import { parsePipeline } from './yamlParse'
import { simulate } from './yamlSimulation'

export type YamlResult={issue:Diagnostic}|{cases:Evidence[];config:Config}
export type YamlJob={task:YamlTask;source:string}

self.onmessage=({data:{task,source}}:MessageEvent<YamlJob>)=>{
  self.postMessage({ready:true})
  const parsed=parsePipeline(task,source)
  const result:YamlResult=parsed.ok?{cases:simulate(task,parsed.config),config:parsed.config}:{issue:parsed.issue}
  self.postMessage({result})
}
