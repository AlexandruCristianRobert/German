import {missionAlltag} from './content/missionAlltag.ts'
import {missionCode} from './content/missionCode.ts'
import {missionAzure} from './content/missionAzure.ts'

export const missions=[...missionAlltag,...missionCode,...missionAzure]
export const findMission=(id:unknown)=>missions.find(m=>m.id===id)
