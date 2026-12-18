import { createContext, useCallback, useContext, useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { storageKey, type State } from './learning'
import { StudyPersistence } from './persistence'

const Store = createContext<{
  state: State
  error: boolean
  recovery: string | null
  set: Dispatch<SetStateAction<State>>
  now: Date
  restore: (data: State, expected?: State) => boolean
} | null>(null)
export function Provider({children}: {children: ReactNode}) {
  const [profile] = useState(() => new StudyPersistence(() => window.localStorage))
  const [{state, problem, recovery}, display] = useState(profile.snapshot)
  const [now,tick] = useState(() => new Date())
  const set = useCallback((action: SetStateAction<State>) => {
    profile.update(action)
    display(profile.snapshot)
  }, [profile])
  useEffect(() => {
    function sync(event?: StorageEvent) {
      if (event && event.key !== storageKey && event.key !== null) return
      profile.sync()
      display(profile.snapshot)
    }
    function onFocus() { sync(); tick(new Date()) }
    window.addEventListener('storage',sync)
    window.addEventListener('focus',onFocus)
    window.addEventListener('pageshow',onFocus)
    profile.connect()
    display(profile.snapshot)
    const id = setInterval(() => tick(new Date()), 30000)
    return () => {
      clearInterval(id)
      window.removeEventListener('storage',sync)
      window.removeEventListener('focus',onFocus)
      window.removeEventListener('pageshow',onFocus)
    }
  },[profile])
  function restore(data: State, expected = state) {
    const saved = profile.restore(data, expected)
    display(profile.snapshot)
    return saved
  }
  return <Store.Provider value={{state,set,now,restore,error:!!problem,recovery}}>
    {problem && <div role="alert" className="warning">
      {recovery !== null ? <>Der gespeicherte Lernstand ist nicht lesbar. In den <a href="#settings">Einstellungen</a> kannst du die Originaldaten retten und eine Sicherung einlesen. Neue Eingaben bleiben vorerst in diesem Tab.</> :
        problem === 'conflict' ? <>Der Lernstand hat sich in einem anderen Tab geändert. Sichere deine Eingaben in den <a href="#settings">Einstellungen</a> und lade die Seite neu.</> :
        <>Lokales Speichern nicht möglich. Sichere deinen Stand vor dem Schließen über die <a href="#settings">Einstellungen</a>.</>}
    </div>}
    {children}
  </Store.Provider>
}
export function useStudy() {
  const result = useContext(Store)
  if (!result) throw new Error('Missing study provider')
  return result
}
