import type { Config, Evidence, Filter, JobCase, JobConfig, PushCase, TriggerConfig, YamlTask } from './yamlTypes'

const pushOutcome = (run: boolean) => run ? 'Start' : 'Kein Start'
const jobOutcome = (start: number | null) => start === null ? 'Übersprungen' : 'Minute ' + start

function pushExpectation(c: PushCase) {
  const paths = c.files.length ? ' · ' + c.files.join(' + ') : ''
  return {label: 'Push auf ' + c.branch + paths, expected: pushOutcome(c.expected)}
}

function jobExpectation(c: JobCase) {
  const times = Object.entries(c.minutes).map(([job, minutes]) => job + ' ' + minutes + ' Min.')
  const failure = c.fail ? '„' + c.fail + '“ scheitert, falls der Auftrag startet' : 'Kein Fehler'
  return {label: ['Start von „' + c.watch + '“', ...times, failure].join(' · '), expected: jobOutcome(c.expected)}
}

export function expectations(task: YamlTask): {label: string; expected: string}[] {
  return task.kind === 'trigger' ? task.cases.map(pushExpectation) : task.cases.map(jobExpectation)
}

// Only the parser's exact names, '*' and trailing /* (branch) or /** (directory).
// Keep the slash to distinguish app/** from application/** and release/* from release.
function matches(pattern: string, value: string) {
  if (pattern === '*') return true
  if (pattern.endsWith('/**')) return value.startsWith(pattern.slice(0, -2))
  if (pattern.endsWith('/*')) return value.startsWith(pattern.slice(0, -1))
  return pattern === value
}

const exclusion = (filter: Filter | undefined, value: string) =>
  filter?.exclude?.find(pattern => matches(pattern, value))

function push(c: PushCase, trigger: TriggerConfig['trigger']): Evidence {
  const result = (run: boolean, reason: string) =>
    ({...pushExpectation(c), actual: pushOutcome(run), pass: run === c.expected, reason})

  if (trigger === 'none') return result(false, 'Mit „trigger: none“ löst kein Push automatisch einen Lauf aus.')
  const {branches, paths} = trigger
  const matched = branches?.include?.find(pattern => matches(pattern, c.branch))
  if (branches?.include && !matched) {
    return result(false, 'Kein Muster unter „branches.include“ erfasst den Branch „' + c.branch + '“.')
  }
  const blocked = exclusion(branches, c.branch)
  if (blocked) {
    return result(false, 'Das Muster „' + blocked + '“ unter „branches.exclude“ schließt den Branch „' + c.branch + '“ aus.')
  }
  const branch = matched
    ? 'Der Branch „' + c.branch + '“ passt zu „' + matched + '“.'
    : 'Ohne „branches.include“ sind zunächst alle Branches zugelassen.'
  if (!paths) return result(true, branch + ' Ohne Pfadfilter genügt der Push.')

  // A push needs one eligible file. An excluded file cannot veto a sibling change.
  const candidates = c.files.filter(file => !paths.include || paths.include.some(pattern => matches(pattern, file)))
  if (!candidates.length) {
    return result(false, 'Der Branch passt. Keine geänderte Datei passt zu „paths.include“. Prüfe auch die Groß- und Kleinschreibung.')
  }
  const file = candidates.find(path => !exclusion(paths, path))
  if (file) {
    return result(true, branch + ' Die Änderung an „' + file + '“ reicht aus, um den Lauf auszulösen.')
  }
  const example = candidates[0]
  return result(false, '„paths.exclude“ schließt alle passenden Dateien aus. Auf „' + example + '“ trifft das Muster „' + exclusion(paths, example) + '“ zu.')
}

// 'end' is the minute at which a result becomes known, even for skipped jobs.
// Keep earlier failures and skips across successful always() or failed() jobs.
type History = {end: number; failed?: string; skipped?: string}
const germanList = new Intl.ListFormat('de')

function allows(condition: JobConfig['condition'], prior: History) {
  switch (condition) {
    case 'always()': return true
    case 'failed()': return !!prior.failed
    case 'succeeded()': return !prior.failed && !prior.skipped
  }
}

function jobCase(c: JobCase, jobs: Map<string, JobConfig>): Evidence & {start:number|null} {
  const results = new Map<string, History>()

  // The parser guarantees an acyclic graph. Independent paths run in parallel.
  function before(job: JobConfig): History {
    const parents = job.dependsOn.map(finish)
    return {
      end: Math.max(0, ...parents.map(p => p.end)),
      failed: parents.find(p => p.failed)?.failed,
      skipped: parents.find(p => p.skipped)?.skipped,
    }
  }

  function finish(name: string): History {
    const cached = results.get(name)
    if (cached) return cached
    const job = jobs.get(name)!
    const prior = before(job)
    const result = allows(job.condition, prior)
      ? {...prior, end: prior.end + c.minutes[name], failed: c.fail === name ? name : prior.failed}
      : {...prior, skipped: name}
    results.set(name, result)
    return result
  }

  // Only dependencies can affect this start, never the watched job's own outcome.
  const watch = jobs.get(c.watch)!
  const prior = before(watch)
  const start = allows(watch.condition, prior) ? prior.end : null
  const dependencies = watch.dependsOn.map(name => '„' + name + '“ (Minute ' + results.get(name)!.end + ')')
  let reason = dependencies.length
    ? '„' + c.watch + '“ wartet auf die Ergebnisse von ' + germanList.format(dependencies) + '.'
    : 'Ohne „dependsOn“ muss „' + c.watch + '“ auf keinen anderen Auftrag warten.'

  if (prior.failed) {
    const relation = watch.dependsOn.includes(prior.failed) ? 'direkte' : 'indirekte'
    reason += ' Die ' + relation + ' Abhängigkeit „' + prior.failed + '“ ist fehlgeschlagen.'
  } else if (prior.skipped) {
    reason += ' „' + prior.skipped + '“ wurde übersprungen. Das zählt weder als Erfolg noch als Fehler.'
  } else if (c.fail && c.fail !== c.watch && !results.has(c.fail)) {
    reason += ' „' + c.fail + '“ gehört nicht zu den Abhängigkeiten.'
  } else if (watch.dependsOn.length) {
    reason += ' Alle Abhängigkeiten waren erfolgreich.'
  }
  reason += ' „' + watch.condition + '“ ' + (start === null ? 'verhindert' : 'erlaubt') + ' den Start.'
  return {...jobExpectation(c), actual: jobOutcome(start), pass: start === c.expected, reason, start}
}

export function timeline(config:Extract<Config,{kind:'jobs'}>,minutes:Record<string,number>,fail?:string){
  const jobs=new Map(config.jobs.map(job=>[job.job,job]))
  return config.jobs.map(({job})=>{
    const {start,reason}=jobCase({watch:job,minutes,fail,expected:null},jobs)
    return {job,start,end:start===null?null:start+minutes[job],reason,failed:start!==null&&fail===job}
  })
}

export function tryPush(config:TriggerConfig,branch:string,files:string[]){
  const {actual,reason}=push({branch,files,expected:true},config.trigger)
  return {actual,reason}
}

export function simulate(task: YamlTask, config: Config): Evidence[] {
  if (task.kind === 'trigger' && config.kind === 'trigger') {
    return task.cases.map(c => push(c, config.trigger))
  }
  if (task.kind === 'jobs' && config.kind === 'jobs') {
    const jobs = new Map(config.jobs.map(job => [job.job, job]))
    return task.cases.map(c => jobCase(c, jobs))
  }
  throw new Error('Die Konfiguration passt nicht zur Aufgabe.')
}
