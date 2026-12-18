import { spawnSync } from 'node:child_process'
import { broadcasts } from '../src/content/radio'
const [, ,python,male,female]=process.argv
if(!python||!male||!female)throw new Error('Provide Python, Thorsten and Kerstin paths. See README.')
const result=spawnSync(python,['scripts/radio.py',male,female],{
  input:JSON.stringify(broadcasts.map(({id,turns})=>({id,turns}))),stdio:['pipe','inherit','inherit'],
})
if(result.error)throw result.error
process.exitCode=result.status??1
