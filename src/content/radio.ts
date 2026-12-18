import { radioAlltag } from './radioAlltag'
import { radioCode } from './radioCode'
import { radioAzure } from './radioAzure'
import { radioLessons, type Broadcast } from '../radioTypes'
import { findLesson } from './index'

export const broadcasts:Broadcast[]=[...radioAlltag,...radioCode,...radioAzure]
export const radioLesson=(b:Broadcast)=>findLesson(radioLessons[b.id])!
export const radioById=(id?:string)=>broadcasts.find(b=>b.id===id)
