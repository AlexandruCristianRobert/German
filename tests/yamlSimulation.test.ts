import test from 'node:test'
import assert from 'node:assert/strict'
import { expectations, simulate } from '../src/yamlSimulation'
import type {
  Assignment, Config, JobCase, JobConfig, JobsTask, PushCase, TriggerConfig, TriggerTask, YamlTask,
} from '../src/yamlTypes'

const base: Assignment = {
  id: 'demo', lesson: 'azure-01', title: '', mission: '', starter: '', solution: '', hint: '', why: '', source: '',
  german: {prompt: '', parts: [], why: '', followUp: '', model: ''},
}

function run(task: YamlTask, config: Config) {
  const snapshot = structuredClone({task, config})
  const preview = expectations(task)
  const rows = simulate(task, config)
  assert.deepEqual(rows.map(({label, expected}) => ({label, expected})), preview)
  assert.equal(rows.length, task.cases.length)
  for (const row of rows) {
    assert.ok(row.label && row.expected && row.actual && row.reason)
    assert.equal(row.pass, row.actual === row.expected, row.label)
  }
  assert.deepEqual({task, config}, snapshot)
  return rows
}

function pushes(trigger: TriggerConfig['trigger'], cases: PushCase[]) {
  const task: TriggerTask = {...base, kind: 'trigger', script: 'echo test', cases}
  return run(task, {kind: 'trigger', trigger})
}

function push(branch: string, expected: boolean, ...files: string[]): PushCase {
  return {branch, expected, files}
}

test('Exact branches, prefix boundaries, explicit exclusions and case are respected', () => {
  const rows = pushes({branches: {include: ['main', 'release/*'], exclude: ['release/old']}}, [
    push('main', true), push('Main', false), push('release', false), push('main-old', false),
    push('release/old', false), push('release/older', true), push('release/1.2', true),
  ])
  assert.ok(rows.every(row => row.pass))
  assert.match(rows[1].reason, /branches\.include/)
  assert.match(rows[4].reason, /release\/old/)
})

test('All branches by wildcard or omitted include, except excluded ones, and explicit CI opt-out', () => {
  const events = [push('main', true), push('feature/login', true), push('archive/old', false)]
  for (const branches of [{exclude: ['archive/*']}, {include: ['*'], exclude: ['archive/*']}]) {
    assert.ok(pushes({branches}, events).every(row => row.pass))
  }
  const disabled = pushes('none', events)
  assert.deepEqual(disabled.map(row => row.pass), [false, false, true])
  assert.ok(disabled.every(row => row.reason.includes('trigger: none')))
})

test('Both filters must pass and one eligible file suffices even after several excluded changes', () => {
  const rows = pushes({
    branches: {include: ['main']},
    paths: {include: ['app/**', 'setup.yml'], exclude: ['app/docs/**', 'app/test.ts']},
  }, [
    push('main', true, 'app/docs/note.md', 'app/test.ts', 'app/v2/code.ts'),
    push('main', false, 'app/docs/note.md', 'app/test.ts', 'readme.md'),
    push('main', false, 'application/test.ts', 'App/test.ts', 'app'),
    push('main', true, 'setup.yml'),
    push('main', false, 'setup.yml.bak'),
    push('main', true, 'app/test.tsx'),
    push('other', false, 'app/test.tsx'),
  ])
  assert.ok(rows.every(row => row.pass))
  assert.match(rows[0].reason, /app\/v2\/code\.ts/)
  assert.match(rows[1].reason, /paths\.exclude/)
  assert.match(rows[2].reason, /paths\.include/)
  assert.match(rows[6].reason, /branches\.include/)
})

test('An exclusion-only path filter covers unlisted files on any existing branch', () => {
  const rows = pushes({paths: {exclude: ['docs/**', 'README.md']}}, [
    push('release/stable', false, 'docs/manual/user.md', 'README.md'),
    push('fix', true, 'docs/manual/user.md', 'readme.md'),
    push('feature/bug', true, 'docs-extra/README.md'),
  ])
  assert.ok(rows.every(row => row.pass))
})

function job(job: string, dependsOn: string[] = [], condition: JobConfig['condition'] = 'succeeded()'): JobConfig {
  return {job, dependsOn, condition}
}
function schedule(jobs: JobConfig[], cases: JobCase[]) {
  const task: JobsTask = {...base, kind: 'jobs', jobs: Object.fromEntries(jobs.map(j => [j.job, 'echo test'])), cases}
  return run(task, {kind: 'jobs', jobs})
}

test('Fan-out and fan-in use the longest path, not the sum or YAML order', () => {
  const jobs = [job('Pack', ['Check', 'Build']), job('Build', ['Setup']), job('Setup'), job('Check', ['Setup'])]
  const minutes = {Setup: 2, Build: 5, Check: 3, Pack: 1}
  const rows = schedule(jobs, [
    {minutes, watch: 'Pack', expected: 7},
    {minutes: {...minutes, Check: 8}, watch: 'Pack', expected: 10},
    {minutes, watch: 'Pack', fail: 'Check', expected: null},
    {minutes, watch: 'Pack', fail: 'Setup', expected: null},
    {minutes, watch: 'Build', fail: 'Check', expected: 2},
    {minutes, watch: 'Pack', fail: 'Pack', expected: 7},
    {minutes, watch: 'Setup', expected: 0},
  ])
  assert.ok(rows.every(row => row.pass))
  assert.match(rows[1].actual, /10/)
  assert.match(rows[2].label, /Check 3 Min\./)
  assert.match(rows[2].reason, /Check.*fehlgeschlagen/)
  assert.match(rows[3].reason, /indirekte.*Setup/)
  assert.match(rows[4].reason, /Check.*nicht/)
  assert.notEqual(rows[6].actual, rows[2].actual)
})

test('An indirect failure survives an always-running intermediary and a successful error handler', () => {
  const jobs = [
    job('Test'), job('Report', ['Test'], 'always()'), job('Alert', ['Report'], 'failed()'),
    job('Package', ['Alert']), job('Audit', ['Alert'], 'failed()'),
  ]
  const minutes = {Test: 3, Report: 4, Alert: 1, Package: 2, Audit: 1}
  const rows = schedule(jobs, [
    {minutes, fail: 'Test', watch: 'Report', expected: 3},
    {minutes, fail: 'Test', watch: 'Alert', expected: 7},
    {minutes, fail: 'Test', watch: 'Package', expected: null},
    {minutes, fail: 'Test', watch: 'Audit', expected: 8},
    {minutes, watch: 'Alert', expected: null},
  ])
  assert.ok(rows.every(row => row.pass))
  assert.match(rows[0].reason, /always\(\)/)
  assert.match(rows[1].reason, /indirekte.*Test/)
  assert.match(rows[2].reason, /succeeded\(\)/)
})

test('An unstarted job cannot fail, report success or add its duration', () => {
  const jobs = [
    job('Build'), job('Alert', ['Build'], 'failed()'), job('Store', ['Alert']),
    job('Retry', ['Alert'], 'failed()'), job('Cleanup', ['Alert'], 'always()'),
    job('Final', ['Cleanup']),
  ]
  const minutes = {Build: 6, Alert: 4, Store: 2, Retry: 3, Cleanup: 1, Final: 3}
  const rows = schedule(jobs, [
    {minutes, fail: 'Alert', watch: 'Alert', expected: null},
    {minutes, fail: 'Alert', watch: 'Store', expected: null},
    {minutes, fail: 'Alert', watch: 'Retry', expected: null},
    {minutes, fail: 'Alert', watch: 'Cleanup', expected: 6},
    {minutes, watch: 'Final', expected: null},
  ])
  assert.ok(rows.every(row => row.pass))
  assert.match(rows[2].reason, /Alert.*übersprungen/)
  assert.match(rows[3].label, /Alert.*falls/)
})

test('Conditions evaluate after all dependencies finish, even if a failure happened earlier', () => {
  const jobs = [
    job('Fast'), job('Slow'), job('Report', ['Fast', 'Slow'], 'failed()'),
    job('Cleanup', ['Fast', 'Slow'], 'always()'), job('Independent', [], 'failed()'),
  ]
  const minutes = {Fast: 2, Slow: 11, Report: 2, Cleanup: 2, Independent: 1}
  const rows = schedule(jobs, [
    {minutes, fail: 'Fast', watch: 'Report', expected: 11},
    {minutes, fail: 'Fast', watch: 'Cleanup', expected: 11},
    {minutes, fail: 'Fast', watch: 'Independent', expected: null},
    {minutes, watch: 'Report', expected: 0},
    {minutes, watch: 'Cleanup', expected: null},
  ])
  assert.deepEqual(rows.map(row => row.pass), [true, true, true, false, false])
  assert.match(rows[3].reason, /failed\(\)/)
  assert.match(rows[4].actual, /11/)
})
