import { createContext, useContext, useLayoutEffect, type ReactNode, type RefObject } from 'react'
import { ArrowRight } from 'lucide-react'

type Guard=()=>boolean
export const CourseContext=createContext<{href:string;label:string;completed:boolean;guard:RefObject<Guard|null>}|null>(null)

// Keep the strip and the exercise's own finish link in sync while a
// recording or an unsaved transcript belongs to the mounted activity.
export function useCourseGuard(check:Guard){
  const guard=useContext(CourseContext)?.guard
  useLayoutEffect(()=>{
    if(!guard)return
    guard.current=check
    return ()=>{guard.current=null}
  },[guard,check])
}

export function OutsideCourse({children}:{children:ReactNode}){
  return useContext(CourseContext)?null:children
}

export function CourseNext({children}:{children?:ReactNode}){
  const route=useContext(CourseContext)
  if(!route)return children
  if(!route.completed)return null
  return <a className="primary" href={route.href} onClick={e=>{
    if(route.guard.current&&!route.guard.current())e.preventDefault()
  }}>{route.label}<ArrowRight aria-hidden="true"/></a>
}
