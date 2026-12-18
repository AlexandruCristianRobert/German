import { CodeEditor } from './CodeEditor'
import { yamlLimit, type Diagnostic } from './yamlTypes'

interface Props{
  source:string
  starter:string
  issue?:Diagnostic
  busy:boolean
  write:(source:string)=>void
  run:()=>void
}

export function YamlEditor(props:Props){
  return <CodeEditor {...props} id="yaml-source" limit={yamlLimit} label="Deine Pipeline" button="YAML prüfen"
    reset="Den YAML-Entwurf durch den Ausgangscode ersetzen?"/>
}
