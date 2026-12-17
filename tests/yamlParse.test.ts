import test from 'node:test'
import assert from 'node:assert/strict'
import { parsePipeline } from '../src/yamlParse'
import { yamlLimit, type Assignment, type JobsTask, type TriggerTask, type YamlTask } from '../src/yamlTypes'

const base: Assignment = {
  id: 'test', title: '', lesson: '', mission: '', starter: '', solution: '', hint: '', why: '', source: '',
  german: { prompt: '', parts: [], why: '', followUp: '', model: '' },
}
const push: TriggerTask = { ...base, kind: 'trigger', script: 'echo bereit', cases: [] }
const jobs: JobsTask = {
  ...base, kind: 'jobs', cases: [], jobs: { Build: 'echo bauen', Test: 'echo testen', Ship: 'echo liefern' },
}
const pushYaml = (trigger: string) => 'trigger: ' + trigger + '\nsteps:\n  - script: echo bereit'
const jobYaml = (name: string, extra = '') =>
  '  - job: ' + name + '\n    steps: [{script: ' + jobs.jobs[name] + '}]' + (extra ? '\n    ' + extra : '')
const pipeline = (a = '', b = '', c = '') =>
  ['jobs:', jobYaml('Build', a), jobYaml('Test', b), jobYaml('Ship', c)].join('\n')

function read(task: YamlTask, yaml: string) {
  const result = parsePipeline(task, yaml)
  if (!result.ok) assert.fail(JSON.stringify(result.issue))
  return result.config
}

function reject(task: YamlTask, yaml: string, expected?: RegExp) {
  const result = parsePipeline(task, yaml)
  if (result.ok) assert.fail('Unexpected success: ' + yaml.slice(0, 100))
  const { issue } = result
  assert.ok(issue.line && issue.line > 0 && issue.column && issue.column > 0)
  assert.ok(issue.message.trim())
  if (expected) assert.match(issue.message, expected)
  return issue
}

test('Azure requires the job name as the first field',()=>{
  reject(jobs,pipeline().replace('- job: Ship','- dependsOn: Test\n    job: Ship'),/Beginne jeden/)
})

test('disabled and shorthand triggers normalize quoted stars, exact names and trailing branch wildcards', () => {
  assert.deepEqual(read(push, pushYaml('none')), { kind: 'trigger', trigger: 'none' })
  for (const star of ["'*'", '"*"']) {
    assert.deepEqual(read(push, pushYaml('[main, release/*, fix/Hot-1.2, ' + star + ']')), {
      kind: 'trigger', trigger: { branches: { include: ['main', 'release/*', 'fix/Hot-1.2', '*'] } },
    })
  }
  assert.deepEqual(read(push, "steps: [{script: 'echo bereit'}]\ntrigger:\n  - main # Kommentar"), {
    kind: 'trigger', trigger: { branches: { include: ['main'] } },
  })
})

test('filters preserve case and exclusions, with omitted include or filter groups left implicit', () => {
  const text = pushYaml('\n  branches:\n    exclude: [wip/*]\n  paths:\n    include: [src/**, App.Tests.cs, build/pipeline.yml]\n    exclude: [src/Docs/**]')
  assert.deepEqual(read(push, text), {
    kind: 'trigger', trigger: {
      branches: { exclude: ['wip/*'] },
      paths: { include: ['src/**', 'App.Tests.cs', 'build/pipeline.yml'], exclude: ['src/Docs/**'] },
    },
  })
  assert.deepEqual(read(push, pushYaml('{paths: {exclude: [docs/**]}}')), {
    kind: 'trigger', trigger: { paths: { exclude: ['docs/**'] } },
  })
})

test('empty filters, unsupported field types and ambiguous scalar values are rejected', () => {
  for (const trigger of [
    '', 'main', 'null', '[]', '{}', 'true', "['']", '[false]', '[5]', '[{}]', '[main, null]',
    '{branches: []}', '{branches: {}}', '{paths: {include: []}}', '{paths: {exclude: src/**}}',
    '{branches: {include: [main], exclude: []}}', "{paths: {include: ['  ']}}", '{paths: {exclude}}',
  ]) reject(push, pushYaml(trigger))
})

test('rejects unsupported globs, invalid paths and explicit re-inclusion under excluded patterns', () => {
  reject(push, pushYaml('[*]'), /Anführungszeichen/)
  for (const branch of ['release/*/hotfix', 'feat*', '/main', 'dev/**', 'user name', 'ümlaut', 'a//b', '../main', 'main?', '.foo']) {
    reject(push, pushYaml("['" + branch + "']"), /Zweig/)
  }
  for (const path of ['*', '**', 'docs', 'docs/*', 'src/**/*.ts', '/main.ts', 'docs/', '../doc.md', 'a//b.ts', 'a file.md']) {
    reject(push, pushYaml("{paths: {include: ['" + path + "']}}"), /Datei/)
  }
  reject(push, pushYaml('{paths: {exclude: [docs/**], include: [docs/guide.md]}}'), /wieder ein/)
  reject(push, pushYaml('{paths: {include: [docs/api/**], exclude: [docs/**]}}'), /wieder ein/)
  reject(push, pushYaml('{branches: {include: [release/fix], exclude: [release/*]}}'), /wieder ein/)
})

test('unknown keys and duplicate keys point to the offending key even with comments and Windows newlines', () => {
  const misspelled = reject(push, pushYaml('\r\n  branches:\r\n    incldue: [main]'), /include/)
  assert.equal(misspelled.line, 3)
  assert.equal(misspelled.column, 5)
  const repeated = reject(push, '# Filter\r\ntrigger: none\r\n' + pushYaml('[main]'), /doppelt/)
  assert.equal(repeated.line, 3)
  assert.equal(repeated.column, 1)
  reject(push, pushYaml('{paths: {include: [a.ts], "include": [b.ts]}}'), /doppelt/)
  reject(push, pushYaml('none') + '\npool: linux', /Unbekannt/)
  reject(push, pushYaml('none') + '\n    displayName: Test', /Unbekannt/)
  reject(push, pushYaml('none') + '\n__proto__: {}', /Unbekannt/)
  reject(jobs, pipeline('condition: always()\n    condition: failed()'), /doppelt/)
  reject(jobs, pipeline('pool: linux'), /Unbekannt/)
  reject(jobs, pipeline() + '\ntrigger: none', /Unbekannt/)
})

test('fixed steps require exactly one unchanged script and no additional step fields', () => {
  reject(push, 'trigger: none', /steps/)
  reject(push, 'steps: [{script: echo bereit}]', /trigger/)
  reject(push, 'trigger: none\nsteps: []', /leer/)
  reject(push, pushYaml('none') + '\n  - script: echo bereit', /Schritt/)
  reject(push, pushYaml('none') + ' && echo mehr', /unverändert/)
  reject(push, pushYaml('none').replace('script:', 'task:'))
  reject(jobs, pipeline().replace('echo bauen', 'echo testen'), /unverändert/)
  reject(jobs, pipeline().replace('echo testen', 'echo testen, env: {}'), /Unbekannt/)
  reject(jobs, pipeline().replace('script: echo liefern', 'script: echo liefern, script: echo liefern'), /doppelt/)
})

test('anchors, aliases, tags, directives and Azure expressions cannot be used to replace fixed values', () => {
  for (const input of ['&disabled none', '*missing', '!!str none', '! none', '!custom none', '[&a main, *a]', '&self [*self]']) {
    reject(push, pushYaml(input), /Anker|Aliase|Tag/)
  }
  reject(push, '%YAML 1.1\n---\n' + pushYaml('none'), /Direktiven/)
  reject(push, pushYaml('none').replace('steps:', '!!str steps:'), /Tag/)
  for (const expression of ['${{ variables.branch }}', '$(Branch)', '$[variables.ref]']) {
    reject(push, pushYaml("['" + expression + "']"), /Ausdrücke/)
    reject(jobs, pipeline("condition: '" + expression + "'"), /Ausdrücke/)
  }
  read(push, pushYaml('none') + ' # $(Ausdruck) und *alias sind Kommentare')
})

test('size, empty input, extra documents, deep nesting and syntax errors yield bounded German diagnostics', () => {
  const text = pushYaml('none') + '\n# '
  const limit = text.padEnd(yamlLimit, 'x')
  read(push, limit)
  reject(push, limit + 'x', /4000/)
  reject(push, '  \n')
  reject(push, '# Kommentar\n')
  reject(push, pushYaml('none') + '\n---\n' + pushYaml('[main]'), /Dokument/)
  reject(push, pushYaml('['.repeat(1500) + ']'.repeat(1500)))
  reject(push, pushYaml('[main'), /Einrückung|Klammern/)
  const tab = reject(push, 'trigger: none\nsteps:\n\t- script: echo bereit', /Leerzeichen/)
  assert.equal(tab.line, 3)
  assert.equal(tab.column, 1)
})

test('normalizes independent jobs, forward references, fan-in, explicit empty dependencies and all three supported conditions', () => {
  const source = ['jobs:', jobYaml('Ship', 'dependsOn: [Build, Test]\n    condition: failed()'),
    jobYaml('Build', 'dependsOn: []'), jobYaml('Test', 'dependsOn: Build\n    condition: always()')].join('\n')
  assert.deepEqual(read(jobs, source), { kind: 'jobs', jobs: [
    { job: 'Ship', dependsOn: ['Build', 'Test'], condition: 'failed()' },
    { job: 'Build', dependsOn: [], condition: 'succeeded()' },
    { job: 'Test', dependsOn: ['Build'], condition: 'always()' },
  ] })
  assert.deepEqual(read(jobs, pipeline('condition: succeeded()')), {
    kind: 'jobs', jobs: Object.keys(jobs.jobs).map(job => ({ job, dependsOn: [], condition: 'succeeded()' })),
  })
})

test('jobs and dependencies are unique and case sensitive, and conditions must use the exact supported syntax', () => {
  reject(jobs, 'jobs: []')
  reject(jobs, 'jobs:\n' + jobYaml('Build'), /Test.*fehlt/)
  reject(jobs, pipeline() + '\n' + jobYaml('Test'), /doppelt/)
  reject(jobs, pipeline().replace('job: Test', 'job: test'), /Großschreibung/)
  for (const dep of ['build', 'constructor', 'Missing', "''", 'null', '{}', '[Test, Test]', '[Build, 1]']) {
    reject(jobs, pipeline('', '', 'dependsOn: ' + dep))
  }
  for (const condition of ['always', 'Failed()', 'always( )', 'succeededOrFailed()', 'false', '[]']) {
    reject(jobs, pipeline('condition: ' + condition), /condition/)
  }
})

test('self-dependencies and indirect cycles point to the dependency that closes the loop', () => {
  reject(jobs, pipeline('dependsOn: Build'), /Kreis/)
  const cycle = reject(jobs, pipeline('dependsOn: Ship', 'dependsOn: Build', 'dependsOn: Test'), /Kreis/)
  assert.equal(cycle.line, 7)
  assert.equal(cycle.column, 16)
})
