import { useState } from 'react'
import { timeline, tryPush } from './yamlSimulation'
import type { Config, JobsConfig, JobsTask, TriggerConfig, TriggerTask, YamlTask } from './yamlTypes'

function Push({task,config}:{task:TriggerTask;config:TriggerConfig}){
  const [branch,rename]=useState(task.cases[0].branch)
  const [files,change]=useState(task.cases[0].files.join('\n'))
  const paths=files.split('\n').map(s=>s.trim()).filter(Boolean)
  const valid=paths.length&&paths.every(file=>!file.startsWith('/')&&!file.includes('\\'))&&branch.trim()
  const check=valid?tryPush(config,branch.trim(),paths):null
  return <div className="stack">
    <label>Branchname<input maxLength={100} spellCheck={false} value={branch} onChange={e=>rename(e.target.value)}/></label>
    <label>Geänderte Dateien, ein Pfad pro Zeile
      <textarea maxLength={640} rows={3} value={files} spellCheck={false} onChange={e=>change(e.target.value)}/>
    </label>
    <div role="status">{check?<><strong>{check.actual}</strong><p>{check.reason}</p></>:
      'Gib einen Branch und mindestens einen relativen Dateipfad mit Schrägstrichen an.'}</div>
  </div>
}

function Jobs({task,config}:{task:JobsTask;config:JobsConfig}){
  const [duration,change]=useState(task.cases[0].minutes)
  const [fail,choose]=useState('')
  const rows=timeline(config,duration,fail)
  const total=Math.max(1,...rows.map(row=>row.end??0))
  return <div className="stack">
    <label>Welcher Auftrag scheitert, falls er startet?
      <select value={fail} onChange={e=>choose(e.target.value)}>
        <option value="">Keiner</option>
        {rows.map(({job})=><option key={job}>{job}</option>)}
      </select>
    </label>
    {rows.map(({job})=><label key={job} className="yaml-duration">
      <span>{job} · {duration[job]} Min.</span>
      <input type="range" min="1" max="15" value={duration[job]} aria-label={'Dauer von '+job} aria-valuetext={duration[job]+' Minuten'}
        onChange={e=>change({...duration,[job]:Number(e.target.value)})}/>
    </label>)}
    <div aria-live="polite" className="yaml-chart">
      {rows.map(({job,start,end,failed})=><div key={job}>
        <strong>{job}</strong> · {start===null?'Übersprungen':start+'–'+end+' Min.'}{failed?' · Fehler':''}
        <div aria-hidden="true">{start!==null&&<span className={failed?'failure':''}
          style={{marginLeft:start/total*100+'%',width:duration[job]/total*100+'%'}}/>}</div>
      </div>)}
    </div>
  </div>
}

export function YamlTrial({task,config}:{task:YamlTask;config:Config}){
  return <details className="yaml-trial">
    <summary>{task.kind==='trigger'?'Eigenen Push simulieren':'Laufzeiten und Fehler simulieren'}</summary>
    {task.kind==='trigger'&&config.kind==='trigger'&&<Push task={task} config={config}/>}
    {task.kind==='jobs'&&config.kind==='jobs'&&<Jobs task={task} config={config}/>}
    <small>Die Simulation verwendet dein geprüftes YAML. Die vorgegebenen Testfälle bleiben unverändert.</small>
  </details>
}
