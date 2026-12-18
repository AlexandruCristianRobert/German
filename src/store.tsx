import { createContext, useContext, useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { decode, initial, storageKey, type State } from './learning'

function load() {
  try {
    const saved = localStorage.getItem(storageKey)
    return { data: saved ? decode(saved) : initial(), error: false, saved }
  } catch {
    return { data: initial(), error: true, saved:null }
  }
}

const Store = createContext<{
  state: State
  error: boolean
  set: Dispatch<SetStateAction<State>>
  now: Date
  restore: (s:State)=>void
} | null>(null)
export function Provider({children}: {children: ReactNode}) {
  const [start,restart] = useState(load)
  const [state,set] = useState(start.data)
  const [error,setError] = useState(start.error)
  const [now,tick] = useState(() => new Date())
  const last = useRef(start.saved)
  const conflict = useRef(false)
  useEffect(()=>{
    function sync(event:StorageEvent){
      if(event.key!==storageKey || conflict.current || start.error)return
      const remote=load()
      if(remote.error){conflict.current=true;setError(true);return}
      last.current=remote.saved
      set(remote.data)
    }
    window.addEventListener('storage',sync)
    return ()=>window.removeEventListener('storage',sync)
  },[start])
  useEffect(() => {
    const id = setInterval(() => tick(new Date()), 30000)
    const onFocus = () => tick(new Date())
    window.addEventListener('focus',onFocus)
    return () => {clearInterval(id);window.removeEventListener('focus',onFocus)}
  },[])
  useEffect(() => {
    if (start.error || conflict.current) return
    try {
      if (localStorage.getItem(storageKey)!==last.current) {
        conflict.current=true
        setError(true)
        return
      }
      const snapshot=JSON.stringify(state)
      if(snapshot!==last.current)localStorage.setItem(storageKey,snapshot)
      last.current=snapshot
      setError(false)
    }
    catch { setError(true) }
  },[state,start])
  function restore(data:State){
    try{last.current=localStorage.getItem(storageKey)}catch{setError(true)}
    conflict.current=false
    restart({data,error:false,saved:last.current});set(data)
  }
  return <Store.Provider value={{state,set,now,restore,error}}>
    {error && <div role="alert" className="warning">Lokales Speichern nicht möglich. Sichere deinen Stand vor dem Schließen über die Einstellungen.</div>}
    {children}
  </Store.Provider>
}
export function useStudy() {
  const result = useContext(Store)
  if (!result) throw new Error('Missing study provider')
  return result
}
