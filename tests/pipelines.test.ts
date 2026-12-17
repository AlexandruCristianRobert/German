import test from 'node:test'
import assert from 'node:assert/strict'
import { challenges, createPipelineTracker, evaluate, type Challenge, type Option } from '../src/pipelineLogic'

const [branch, path, job, report] = challenges

function outcome(task: Challenge, selected: Option[], label: string) {
  const match = evaluate(task, selected).find(item => item.label === label)
  assert.ok(match, label)
  return match.actual
}

const solutions: Record<string, Option[]> = {
  branches: ['main', 'release/*', 'release/archiv'],
  paths: ['app/**', 'shared/**', 'app/docs/**'],
  jobs: ['Stil', 'Tests'],
  reports: ['failTaskOnFailedTests', 'failTaskOnMissingResultsFile', 'failTaskOnFailureToPublishResults'],
}

test('Each mission begins with a fault and exactly one of its possible configurations solves every case', () => {
  for (const task of challenges) {
    assert.ok(evaluate(task, task.initial).some(r => !r.passed), task.id)
    const keys = task.inputs.flatMap(group => group.options.map(([key]) => key))
    const winners: Option[][] = []
    for (let mask = 0; mask < 2 ** keys.length; mask++) {
      const selected = keys.filter((_, n) => mask & (1 << n))
      const results = evaluate(task, selected)
      assert.ok(results.length > 0 && results.every(r => r.reason.trim()), task.id)
      assert.doesNotMatch(task.yaml(selected), /undefined|null/)
      if (results.every(r => r.passed)) winners.push(selected)
    }
    assert.deepEqual(winners, [solutions[task.id]], task.id)
  }
})

test('Disabled CI and an exact branch exception are distinct from a wildcard exclusion', () => {
  assert.match(branch.yaml(['release/archiv']), /^trigger: none/)
  assert.ok(evaluate(branch, []).every(result => result.actual === 'Kein Start'))
  const config = solutions.branches
  assert.equal(outcome(branch, ['release/*'], 'release/archiv'), 'Start')
  assert.equal(outcome(branch, config, 'release/archiv'), 'Kein Start')
  assert.equal(outcome(branch, config, 'release/archiv-neu'), 'Start')
  assert.equal(outcome(branch, config, 'feature/suche'), 'Kein Start')
  assert.equal(branch.yaml(config), `trigger:
  branches:
    include:
      - main
      - release/*
    exclude:
      - release/archiv

steps:
- script: dotnet test Shop.sln`)
})

test('Path filters use case-sensitive folder names, enforce the branch and accept mixed pushes', () => {
  const config = solutions.paths
  assert.equal(outcome(path, [], 'main · tools/Export.cs'), 'Start')
  assert.equal(outcome(path, ['app/docs/**'], 'main · tools/Export.cs'), 'Start')
  assert.equal(outcome(path, ['app/docs/**'], 'main · app/docs/Hilfe.md'), 'Kein Start')
  assert.equal(outcome(path, config, 'main · app/docs/Hilfe.md + shared/Test.cs'), 'Start')
  assert.equal(outcome(path, config, 'main · App/Start.cs'), 'Kein Start')
  assert.equal(outcome(path, config, 'feature/warenkorb · app/Start.cs'), 'Kein Start')
  assert.match(path.yaml(config), /- main\n  paths:\n    include:\n      - app\/\*\*\n      - shared\/\*\*\n    exclude:\n      - app\/docs\/\*\*/)
})

test('A job waits only for its dependencies and always() bypasses their failure but not their duration', () => {
  const run = (selected: Option[]) => evaluate(job, selected).map(r => r.actual)
  assert.deepEqual(run([]), ['Sofort', 'Sofort', 'Sofort', 'Sofort'])
  assert.deepEqual(run(['Stil']), ['Nach 4 Min.', 'Nach 6 Min.', 'Kein Start', 'Nach 6 Min.'])
  assert.deepEqual(run(['Tests']), ['Nach 9 Min.', 'Nach 2 Min.', 'Nach 9 Min.', 'Kein Start'])
  assert.deepEqual(run(['Stil', 'Tests', 'always']), ['Nach 9 Min.', 'Nach 6 Min.', 'Nach 9 Min.', 'Nach 6 Min.'])
  assert.match(job.yaml(solutions.jobs), /dependsOn: \[Stil, Tests\]\n  condition: succeeded\(\)/)
  assert.match(job.yaml(['always']), /dependsOn: \[\]\n  condition: always\(\)/)
})

test('Publication policies distinguish failed tests, absent files and publication failures', () => {
  solutions.reports.forEach((flag, i) => {
    const results = evaluate(report, [flag])
    assert.equal(results[0].actual, 'Erfolg')
    assert.deepEqual(results.filter(r => r.actual === 'Fehler'), [results[i + 1]])
    const yaml = report.yaml([flag])
    for (const key of solutions.reports) assert.ok(yaml.includes(key + ': ' + (key === flag)))
  })
})

test('A solved task earns credit once per tab, even after a reset, a new attempt or a reload', () => {
  const values = new Map<string, string>()
  const storage = () => ({
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value) },
  })
  const tracker = createPipelineTracker(storage)
  for (const task of challenges) {
    const solved = evaluate(task, solutions[task.id])
    assert.equal(tracker.attempt(task.id, evaluate(task, task.initial)), false)
    assert.equal(tracker.credited(task.id), false)
    assert.equal(tracker.attempt(task.id, solved), true)
    assert.equal(tracker.credited(task.id), true)
    assert.equal(tracker.attempt(task.id, solved), false)
    assert.equal(createPipelineTracker(storage).attempt(task.id, solved), false)
  }
})

test('The page prevents duplicate credit even when the browser blocks storage', () => {
  const tracker = createPipelineTracker(() => { throw Error('Storage unavailable') })
  const solved = evaluate(job, solutions.jobs)
  assert.equal(tracker.attempt(job.id, solved), true)
  assert.equal(tracker.attempt(job.id, solved), false)
})
