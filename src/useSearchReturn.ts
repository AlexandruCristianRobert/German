import { useEffect, useRef, useState, type MouseEvent } from 'react'

type Search={query:string;track?:string;kind?:string;pinnedOnly?:boolean;limit?:number}
type Position={hash:string;search:Search;top:number;destination:string}

function readPosition():Position|undefined{
  const saved=history.state?.results
  if(saved?.hash===location.hash&&typeof saved.search?.query==='string'&&Number.isFinite(saved.top)&&
    typeof saved.destination==='string')return saved
}

// A filter belongs to the results page in browser history. Direct visits stay
// independent, and search terms never appear in copied links or requests.
export function useSearchReturn(){
  const main=useRef<HTMLElement>(null)
  const [saved]=useState(readPosition)
  function remember(search:Search){
    return (event:MouseEvent<HTMLElement>)=>{
      if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
      const link=event.target instanceof Element?event.target.closest<HTMLAnchorElement>('a[href^="#"]'):null
      if(!link||link.hash===location.hash)return
      const results:Position={hash:location.hash,search,top:window.scrollY,destination:link.hash}
      try{history.replaceState({...history.state,results},'')}catch{/* The link still works without history writes. */}
    }
  }
  useEffect(()=>{
    if(!saved)return
    const frame=requestAnimationFrame(()=>{
      if(!main.current||location.hash!==saved.hash)return
      const link=Array.from(main.current.querySelectorAll('a')).find(a=>a.hash===saved.destination)
      window.scrollTo(0,saved.top)
      link?.focus({preventScroll:true})
    })
    return ()=>cancelAnimationFrame(frame)
  },[saved])
  return {main,saved:saved?.search,remember}
}
