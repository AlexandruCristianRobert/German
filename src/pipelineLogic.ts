// Finite Azure DevOps Services examples. Both the YAML and its test matrix
// use the same structured selections. No user-authored YAML or code is run.
export type Option = 'main' | 'release/*' | 'feature/*' | 'release/archiv'
  | 'app/**' | 'shared/**' | 'tools/**' | 'app/docs/**'
  | 'Stil' | 'Tests' | 'always'
  | 'failTaskOnFailedTests' | 'failTaskOnMissingResultsFile' | 'failTaskOnFailureToPublishResults'

type Selection = readonly Option[]
type InputGroup = { label: string; options: [Option, string][] }
type Outcome = { actual: string; reason: string }
type Scenario = { label: string; expected: string; run: (selected: Selection) => Outcome }
export type Challenge = {
  id: string
  short: string
  title: string
  task: string
  scope: string
  hint: string
  speak: string
  model: string
  source: string
  lesson: string
  initial: Option[]
  inputs: InputGroup[]
  yaml: (selected: Selection) => string
  scenarios: Scenario[]
}

export function evaluate(task: Challenge, selected: Selection) {
  return task.scenarios.map(({ label, expected, run }) => {
    const { actual, reason } = run(selected)
    return { label, expected, actual, reason, passed: actual === expected }
  })
}

const repo = 'https://learn.microsoft.com/de-de/azure/devops/pipelines/repos/azure-repos-git?view=azure-devops'
const branches: Option[] = ['main', 'release/*', 'feature/*']
const paths: Option[] = ['app/**', 'shared/**', 'tools/**']

function filters(selected: Selection, patterns: Option[], exception: Option) {
  const include = patterns.filter(p => selected.includes(p))
  const exclude = selected.includes(exception) ? [exception] : []
  return { include, exclude }
}

function sections(name: string, rules: ReturnType<typeof filters>) {
  const lines: string[] = []
  for (const [key, values] of Object.entries(rules)) {
    if (values.length) lines.push('    ' + key + ':', ...values.map(v => '      - ' + v))
  }
  return lines.length ? ['  ' + name + ':', ...lines] : []
}

function triggerYaml(selected: Selection) {
  const branch = filters(selected, branches, 'release/archiv')
  const path = filters(selected, paths, 'app/docs/**')
  // An empty branch selection in this editor intentionally disables CI.
  const trigger = branch.include.length
    ? ['trigger:', ...sections('branches', branch), ...sections('paths', path)]
    : ['trigger: none']
  return [...trigger, '', 'steps:', '- script: dotnet test Shop.sln'].join('\n')
}

// Only exact branch names, trailing branch /* and directory /** are offered.
// The examples use existing branches and file changes, no tags or PR events.
function match(pattern: string, value: string) {
  if (pattern.endsWith('/**')) return value.startsWith(pattern.slice(0, -2))
  if (pattern.endsWith('/*')) return value.startsWith(pattern.slice(0, -1))
  return pattern === value
}

const start = 'Start'
const skip = 'Kein Start'
function push(branch: string, files: string[], expected: string): Scenario {
  return {
    label: branch + (files.length ? ' · ' + files.join(' + ') : ''),
    expected,
    run(selected) {
      const branchRules = filters(selected, branches, 'release/archiv')
      if (!branchRules.include.length) {
        return { actual: skip, reason: 'Ohne ausgewählten Branch setzt der Editor „trigger: none“. Damit bleibt der CI-Trigger aus.' }
      }
      if (!branchRules.include.some(p => match(p, branch))) {
        return { actual: skip, reason: 'Kein Eintrag unter „branches → include“ erfasst diesen Branch.' }
      }
      if (branchRules.exclude.includes('release/archiv') && branch === 'release/archiv') {
        return { actual: skip, reason: 'Der Archivbranch passt zwar zum Muster, fällt aber unter die Ausnahme.' }
      }
      if (!files.length) return { actual: start, reason: 'Der Branch passt. In dieser Aufgabe gelten keine Pfadfilter.' }
      const pathRules = filters(selected, paths, 'app/docs/**')
      const included = files.filter(f => !pathRules.include.length || pathRules.include.some(p => match(p, f)))
      if (!included.length) return { actual: skip, reason: 'Keine geänderte Datei liegt unter einem eingeschlossenen Pfad. Achte auch auf Groß- und Kleinschreibung.' }
      const file = included.find(f => !pathRules.exclude.some(p => match(p, f)))
      if (!file) return { actual: skip, reason: 'Alle passenden Änderungen liegen im ausgeschlossenen Unterordner.' }
      return { actual: start, reason: 'Die Datei ' + file + ' reicht für einen Start aus. Weitere Dateien im selben Push ändern daran nichts.' }
    },
  }
}

const branchTask: Challenge = {
  id: 'branches', short: 'Branches', title: 'Das Archiv entlasten',
  task: 'Prüfe jeden Push auf main und auf allen Branches unter release/. Lass release/archiv und die Feature-Branches aus.',
  scope: 'Wir betrachten Pushes auf bestehende Branches in Azure Repos. Ohne ausgewählten Branch erzeugt der Editor „trigger: none“. Manuelle Starts und Pull Requests bleiben außen vor.',
  hint: 'Ein Stern steht hier für den variablen Teil des Namens. Eine Ausnahme schränkt diese Auswahl ein.',
  speak: 'Erkläre dem Team die Ausnahme in einem Satz mit „obwohl“.',
  model: 'Obwohl der Archivbranch ebenfalls mit „release/“ beginnt, löst er keinen Build aus, weil wir ihn ausdrücklich ausgeschlossen haben.',
  source: repo, lesson: 'azure-01',
  initial: ['main', 'feature/*'],
  inputs: [
    { label: 'Branches einbeziehen', options: branches.map(b => [b, b]) },
    { label: 'Ausnahme festlegen', options: [['release/archiv', 'release/archiv ausschließen']] },
  ],
  yaml: triggerYaml,
  scenarios: [
    push('main', [], start),
    push('release/2.1', [], start),
    push('release/archiv', [], skip),
    push('release/archiv-neu', [], start),
    push('feature/suche', [], skip),
    push('hotfix/login', [], skip),
  ],
}

const pathTask: Challenge = {
  id: 'paths', short: 'Pfade', title: 'Nur relevante Dateien bauen',
  task: 'Auf main zählt jede Änderung unter app/ oder shared/. Änderungen an app/docs/ allein sollen keinen Build starten. Andere Ordner gehören nicht zur Anwendung.',
  scope: 'Der Branch main ist vorgegeben. Ohne eingeschlossene Pfade gelten alle Dateien außer den Ausnahmen. Wir prüfen die gezeigten Verzeichnisse samt Unterordnern in Azure DevOps Services.',
  hint: 'Es genügt, wenn eine Datei im Push beide Filter passiert. Eine ausgeschlossene Datei blockiert die übrigen Änderungen nicht.',
  speak: 'Beschreibe dem Team mit „sofern“, wann ein Push mit einer geänderten Anleitung dennoch zählt.',
  model: 'Die Pipeline startet bei einem Push auf main auch dann, wenn die Anleitung geändert wurde, sofern noch eine relevante Codeänderung dabei ist.',
  source: repo, lesson: 'azure-01',
  initial: ['app/**'],
  inputs: [
    { label: 'Verzeichnisse einbeziehen', options: paths.map(p => [p, p]) },
    { label: 'Unterordner ausnehmen', options: [['app/docs/**', 'app/docs/** ausschließen']] },
  ],
  yaml: selected => triggerYaml(['main', ...selected]),
  scenarios: [
    push('main', ['app/api/Preis.cs'], start),
    push('main', ['shared/Datum.cs'], start),
    push('main', ['app/docs/Hilfe.md'], skip),
    push('main', ['app/docs/Hilfe.md', 'shared/Test.cs'], start),
    push('main', ['tools/Export.cs'], skip),
    push('main', ['App/Start.cs'], skip),
    push('feature/warenkorb', ['app/Start.cs'], skip),
  ].map(item => ({ ...item, run: selected => item.run(['main', ...selected]) })),
}

const checks: Option[] = ['Stil', 'Tests']
function jobs(selected: Selection) {
  return checks.filter(name => selected.includes(name))
}

function jobCase(style: number, tests: number, failure: 'Stil' | 'Tests' | null, expected: string): Scenario {
  return {
    label: 'Stil ' + style + ' Min. · Tests ' + tests + ' Min. · ' + (failure ? failure + ' fehlgeschlagen' : 'beide erfolgreich'),
    expected,
    run(selected) {
      const dependencies = jobs(selected)
      const blocked = failure && dependencies.includes(failure)
      if (blocked && !selected.includes('always')) {
        return { actual: skip, reason: 'Der Auftrag „' + failure + '“ ist fehlgeschlagen. Die Bedingung succeeded() verhindert das Verpacken.' }
      }
      const minutes = Math.max(0, ...dependencies.map(job => job === 'Stil' ? style : tests))
      const actual = minutes ? 'Nach ' + minutes + ' Min.' : 'Sofort'
      if (blocked) return { actual, reason: 'always() wartet zwar auf das Ende der gewählten Aufträge, erlaubt das Verpacken aber trotz des Fehlers.' }
      if (failure) return { actual, reason: 'Der fehlgeschlagene Auftrag „' + failure + '“ fehlt in dependsOn und kann das Paket daher nicht aufhalten.' }
      return { actual, reason: dependencies.length ? 'Die längste eingetragene Abhängigkeit dauert ' + minutes + ' Minuten.' : 'Ohne Abhängigkeiten darf das Verpacken gleichzeitig mit den Prüfungen starten.' }
    },
  }
}

const jobTask: Challenge = {
  id: 'jobs', short: 'Aufträge', title: 'Kein Paket vor dem Test',
  task: 'Stilprüfung und Modultests laufen parallel. Verpacke die Anwendung, sobald beide Prüfungen erfolgreich beendet sind. Bei einem Fehler darf der Auftrag „Paket“ nicht starten.',
  scope: 'Alle Aufträge gehören zu derselben Phase. Wir nehmen genügend freie Agenten und parallele Aufträge an. Die gezeigten Skripte liegen im Repository. Abbrüche und Wartezeiten lassen wir weg.',
  hint: '„dependsOn“ bestimmt, worauf das Paket wartet. „condition“ legt fest, welche Ergebnisse anschließend einen Start erlauben.',
  speak: 'Begründe mit „erst wenn“, warum ein schneller erfolgreicher Test allein nicht ausreicht.',
  model: 'Erst wenn auch die Stilprüfung erfolgreich war, dürfen wir das Paket erstellen. Bei einem Fehler bleibt der Auftrag gesperrt.',
  source: 'https://learn.microsoft.com/de-de/azure/devops/pipelines/process/phases?view=azure-devops', lesson: 'azure-05',
  initial: ['Tests', 'always'],
  inputs: [
    { label: 'Paket wartet auf', options: [['Stil', 'Stilprüfung'], ['Tests', 'Modultests']] },
    { label: 'Startbedingung', options: [['always', 'Auch bei Fehlern starten']] },
  ],
  yaml: selected => [
    'jobs:',
    '- job: Stil', '  steps:', '  - script: ./stil.sh',
    '- job: Tests', '  steps:', '  - script: ./tests.sh',
    '- job: Paket', '  dependsOn: [' + jobs(selected).join(', ') + ']',
    '  condition: ' + (selected.includes('always') ? 'always()' : 'succeeded()'),
    '  steps:', '  - script: ./paket.sh',
  ].join('\n'),
  scenarios: [
    jobCase(4, 9, null, 'Nach 9 Min.'),
    jobCase(6, 2, null, 'Nach 6 Min.'),
    jobCase(4, 9, 'Stil', skip),
    jobCase(6, 2, 'Tests', skip),
  ],
}

const reportFlags: [Option, string][] = [
  ['failTaskOnFailedTests', 'Ein Test schlägt fehl'],
  ['failTaskOnMissingResultsFile', 'Die Ergebnisdatei fehlt'],
  ['failTaskOnFailureToPublishResults', 'Die Veröffentlichung scheitert'],
]
const failed = 'Fehler'
const passed = 'Erfolg'
function reportCase(label: string, flag: Option | null, expected: string): Scenario {
  return {
    label, expected,
    run(selected) {
      if (!flag) return { actual: passed, reason: 'Der Bericht liegt vor, alle Tests sind erfolgreich und die Veröffentlichung gelingt.' }
      const stop = selected.includes(flag)
      return {
        actual: stop ? failed : passed,
        reason: flag + (stop ? ' ist aktiv. Dieser Fall lässt den Schritt scheitern.' : ' ist ausgeschaltet. Dieser Fall allein lässt den Schritt erfolgreich enden.'),
      }
    },
  }
}

const reportTask: Challenge = {
  id: 'reports', short: 'Berichte', title: 'Ein grüner Lauf ohne Bericht?',
  task: 'Die Abnahme verlangt einen vollständigen Nachweis. Lass den Veröffentlichungsschritt scheitern, wenn ein Test fehlschlägt, kein Bericht vorliegt oder das Hochladen misslingt.',
  scope: 'Wir prüfen nur PublishTestResults@2 mit einer JUnit-Datei. Der vorherige Schritt meldet Erfolg. Jeder Fall betrachtet genau eine Abweichung oder den fehlerfreien Ablauf.',
  hint: 'Ein fehlgeschlagener Test, eine fehlende Datei und ein Fehler beim Hochladen werden unabhängig voneinander behandelt.',
  speak: 'Erkläre mit „selbst wenn“, warum der Veröffentlichungsschritt über den Lauf entscheiden kann.',
  model: 'Selbst wenn das Testskript Erfolg meldet, kann die Veröffentlichung scheitern. Ohne vollständigen Bericht fehlt uns der Nachweis für die Abnahme.',
  source: 'https://learn.microsoft.com/de-de/azure/devops/pipelines/tasks/reference/publish-test-results-v2?view=azure-pipelines', lesson: 'azure-06',
  initial: ['failTaskOnFailedTests'],
  inputs: [{ label: 'Schritt als fehlgeschlagen werten', options: reportFlags }],
  yaml: selected => [
    'steps:', '- task: PublishTestResults@2', '  inputs:',
    '    testResultsFormat: JUnit', '    testResultsFiles: berichte/test.xml',
    ...reportFlags.map(([key]) => '    ' + key + ': ' + selected.includes(key)),
  ].join('\n'),
  scenarios: [
    reportCase('Alle Tests bestanden', null, passed),
    reportCase('Ein Test im Bericht ist rot', 'failTaskOnFailedTests', failed),
    reportCase('Keine passende Datei gefunden', 'failTaskOnMissingResultsFile', failed),
    reportCase('Bericht konnte nicht veröffentlicht werden', 'failTaskOnFailureToPublishResults', failed),
  ],
}

export const challenges = [branchTask, pathTask, jobTask, reportTask]

// Persist the award in this tab only. Memory still protects navigation and
// retries when a browser blocks access to sessionStorage.
export function createPipelineTracker(storage: () => Pick<Storage, 'getItem' | 'setItem'>) {
  const memory = new Set<string>()
  const key = (id: string) => 'sprachwerk.pipelines.v1.' + id
  function credited(id: string) {
    if (memory.has(id)) return true
    try { return storage().getItem(key(id)) === '1' } catch { return false }
  }
  function attempt(id: string, results: ReturnType<typeof evaluate>) {
    if (!results.length || results.some(r => !r.passed) || credited(id)) return false
    memory.add(id)
    try { storage().setItem(key(id), '1') } catch { /* use memory */ }
    return true
  }
  return { credited, attempt }
}
