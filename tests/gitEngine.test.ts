import assert from 'node:assert/strict'
import test from 'node:test'
import { runGit } from '../src/gitEngine'
import { gitLimits, type GitCommit, type Repo, type Snapshot } from '../src/gitTypes'

const root = '0000001'
const left = '00aa002'
const right = '00bb003'
const first: Snapshot = { 'app.ts': 'App 1', 'test.ts': 'Test 1', 'docs/info.md': 'Notiz 1' }
const a = { ...first, 'app.ts': 'App 2' }
const b = { ...first, 'test.ts': 'Test 2' }
const both = { ...a, 'test.ts': 'Test 2' }
function point(id: string, files: Snapshot, ...parents: string[]): GitCommit {
  return { id, files, parents, message: 'Stand ' + id }
}
function fixture(): Repo {
  return {
    branch: 'main', branches: { main: left, tests: right, alt: root },
    commits: [point(root, first), point(left, a, root), point(right, b, root)],
    work: { ...a }, index: { ...a },
  }
}
function apply(repo: Repo, ...commands: string[]) {
  for (const command of commands) {
    const result = runGit(repo, command)
    assert.ok(result.ok, command + ' – ' + result.output)
    assert.notEqual(result.repo, repo, command)
    repo = result.repo
  }
  return repo
}
function unchanged(repo: Repo, line: string, ok: boolean) {
  const result = runGit(repo, line)
  assert.equal(result.ok, ok, line)
  assert.equal(result.repo, repo, line)
  assert.ok(result.output.trim(), line)
  return result.output
}
const reject = (repo: Repo, line: string) => unchanged(repo, line, false)
const query = (repo: Repo, line: string) => unchanged(repo, line, true)
function freeze(value: unknown) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return
  for (const part of Object.values(value)) freeze(part)
  Object.freeze(value)
}

test('queries preserve identity, list reachable commits only and distinguish work, index and HEAD', () => {
  const r = fixture()
  r.commits.push(point('aabc123', both, left))
  r.index['app.ts'] = 'Nur Index'
  r.work['app.ts'] = 'Nur Arbeit'
  freeze(r)
  assert.match(query(r, 'git branch'), /^\* main$/m)
  assert.match(query(r, 'git status'), /app\.ts[\s\S]*app\.ts/)
  assert.match(query(r, 'git diff'), /- Nur Index\n\+ Nur Arbeit/)
  assert.match(query(r, 'git diff --staged'), /- App 2\n\+ Nur Index/)
  assert.doesNotMatch(query(r, 'git log'), /00bb003|aabc123/)
  const one = query(r, 'git log --oneline')
  assert.equal(one.split('\n').length, 2)
  assert.ok(one.indexOf(left) < one.indexOf(root))
  const all = query(r, 'git log --graph --all --oneline')
  assert.match(all, /00bb003/)
  assert.doesNotMatch(all, /aabc123/)
  assert.equal(all, query(r, '  git   log --oneline --graph --all  '))
  assert.match(all, /HEAD -> main/)
})

test('add and restore change only the requested index paths, including partially staged files', () => {
  const r = fixture()
  r.work = { ...both, 'docs/info.md': 'Notiz 2' }
  freeze(r)
  const one = apply(r, 'git add docs/info.md')
  assert.deepEqual(one.index, { ...a, 'docs/info.md': 'Notiz 2' })
  query(one, 'git add docs/info.md')
  const all = apply(one, 'git add .')
  assert.deepEqual(all.index, r.work)
  query(all, 'git add .')
  all.work = { ...r.work, 'test.ts': 'Test 3' }
  const unstaged = apply(all, 'git restore --staged test.ts')
  assert.deepEqual(unstaged.index, one.index)
  assert.equal(unstaged.work['test.ts'], 'Test 3')
  query(unstaged, 'git restore --staged test.ts')
  assert.equal(r.index['docs/info.md'], 'Notiz 1')
})

test('commit captures only the index and moves just the current branch; IDs tolerate fixture collisions', () => {
  const r = fixture()
  r.commits.push(point('e000004', first, root))
  r.index = { ...both }
  r.work = { ...both, 'test.ts': 'Test 3' }
  freeze(r)
  const line = 'git commit -m "Prüfung für Größe ergänzen"'
  const next = apply(r, line)
  assert.deepEqual(next, apply(r, line))
  const tip = next.commits.at(-1)!
  assert.equal(tip.message, 'Prüfung für Größe ergänzen')
  assert.equal(tip.kind, 'commit')
  assert.deepEqual(tip.parents, [left])
  assert.match(tip.id, /^[a-f0-9]{7}$/)
  assert.equal(new Set(next.commits.map(c => c.id)).size, next.commits.length)
  assert.deepEqual(next.branches, { ...r.branches, main: tip.id })
  assert.deepEqual(tip.files, both)
  assert.deepEqual(next.index, both)
  assert.deepEqual(next.work, r.work)
  reject(next, line)
  const again = apply(next, 'git add .', line)
  assert.notEqual(again.branches.main, tip.id)
  assert.deepEqual(tip.files, both)
})

test('fresh branches keep edits at both layers, even when switching back to a branch with the same tip', () => {
  const r = fixture()
  r.index['app.ts'] = 'Bereit'
  r.work['app.ts'] = 'Noch nicht bereit'
  freeze(r)
  const next = apply(r, 'git switch -c fix/versand-42')
  assert.equal(next.branch, 'fix/versand-42')
  assert.equal(next.branches[next.branch], left)
  const back = apply(next, 'git switch main')
  assert.deepEqual(back.work, r.work)
  assert.deepEqual(back.index, r.index)
  query(back, 'git switch main')
  reject(back, 'git switch -c main')
  reject(back, 'git switch -c fix')
  reject(back, 'git switch -c fix/versand-42/unten')
  reject(back, 'git switch Main')
})

test('switch updates clean changed paths, preserves unrelated edits and refuses destructive switches atomically', () => {
  const r = fixture()
  r.index['docs/info.md'] = 'Fassung 2'
  r.work['docs/info.md'] = 'Fassung 3'
  const next = apply(r, 'git switch tests')
  assert.deepEqual(next.index, { ...b, 'docs/info.md': 'Fassung 2' })
  assert.deepEqual(next.work, { ...b, 'docs/info.md': 'Fassung 3' })
  r.work['test.ts'] = 'Eigene Tests'
  const before = structuredClone(r)
  assert.match(reject(r, 'git switch tests'), /test\.ts/)
  assert.deepEqual(r, before)
  r.index['test.ts'] = 'Anderer Test'
  r.work['test.ts'] = 'Anderer Test'
  reject(r, 'git switch tests')
  r.index['test.ts'] = b['test.ts']
  r.work['test.ts'] = 'Noch ein Test'
  assert.equal(apply(r, 'git switch tests').work['test.ts'], 'Noch ein Test')
})

test('fast-forward follows both parents, creates no commit and handles already merged branches', () => {
  const r = fixture()
  const join = 'ccc1111'
  r.commits.push(point(join, both, right, left))
  r.branches.join = join
  freeze(r)
  for (const command of ['git merge join', 'git merge --ff-only join']) {
    const merged = apply(r, command)
    assert.equal(merged.commits.length, r.commits.length)
    assert.equal(merged.branches.main, join)
    assert.deepEqual(merged.work, both)
    assert.deepEqual(merged.index, both)
    assert.match(query(merged, 'git log --oneline'), /00bb003/)
    for (const line of ['git merge tests', 'git merge --no-ff tests', 'git merge --ff-only alt', 'git merge main']) {
      query(merged, line)
    }
  }
})

test('forced and divergent merges record the actual two parents and preserve the incoming tip', () => {
  const r = fixture()
  reject(r, 'git merge --ff-only tests')
  const merged = apply(r, 'git merge tests')
  const tip = merged.commits.at(-1)!
  assert.equal(tip.kind, 'merge')
  assert.deepEqual(tip.parents, [left, right])
  assert.deepEqual(tip.files, both)
  assert.deepEqual(merged.index, both)
  assert.deepEqual(merged.work, both)
  assert.equal(merged.branches.tests, right)
  assert.equal(merged.branches.main, tip.id)
  assert.match(query(merged, 'git log --graph'), /├─ 00aa002\n└─ 00bb003/)
  const forced = apply(r, 'git switch alt', 'git merge --no-ff main')
  assert.deepEqual(forced.commits.at(-1)!.parents, [root, left])
  assert.deepEqual(forced.work, a)
  assert.equal(forced.branch, 'alt')
  assert.notEqual(forced.branches.alt, left)
})

test('merges use the nearest common ancestor and combine equal edits, but refuse conflicting lines', () => {
  const r = fixture()
  r.commits.push(point('abcd123', first, left), point('abcd124', both, left))
  r.branches.a = 'abcd123'
  r.branches.b = 'abcd124'
  const merged = apply(r, 'git switch a', 'git merge b')
  assert.deepEqual(merged.work, b)
  assert.deepEqual(apply(r, 'git merge b').work, both)
  r.commits[2] = point(right, both, root)
  assert.deepEqual(apply(r, 'git merge tests').work, both)
  r.commits[2] = point(right, { ...b, 'app.ts': 'Konflikt' }, root)
  freeze(r)
  assert.match(reject(r, 'git merge tests'), /Konflikt.*app\.ts/)
  assert.match(reject(r, 'git cherry-pick ' + right), /Konflikt/)
})

test('unrelated histories and two incomparable merge bases are not guessed', () => {
  const r = fixture()
  r.commits.push(point('abcd123', first), point('abcd124', both, left, right), point('abcd125', both, right, left))
  Object.assign(r.branches, { other: 'abcd123', x: 'abcd124', y: 'abcd125' })
  reject(r, 'git merge other')
  reject(apply(r, 'git switch x'), 'git merge y')
})

test('cherry-pick applies one delta, revert reverses one delta and both preserve independent later edits', () => {
  const r = fixture()
  r.commits.push(point('abc1000', { ...b, 'docs/info.md': 'Neu' }, right))
  freeze(r)
  const picked = apply(r, 'git cherry-pick abc1000')
  const copy = picked.commits.at(-1)!
  assert.equal(copy.kind, 'cherry-pick')
  assert.equal(copy.source, 'abc1000')
  assert.equal(copy.message, 'Stand abc1000')
  assert.deepEqual(copy.parents, [left])
  assert.deepEqual(picked.work, { ...a, 'docs/info.md': 'Neu' })
  assert.deepEqual(picked.index, picked.work)
  reject(picked, 'git cherry-pick abc1000')
  const undone = apply(picked, 'git revert ' + left)
  assert.equal(undone.commits.at(-1)!.kind, 'revert')
  assert.equal(undone.commits.at(-1)!.source, left)
  assert.deepEqual(undone.commits.at(-1)!.parents, [copy.id])
  assert.deepEqual(undone.work, { ...first, 'docs/info.md': 'Neu' })
  reject(undone, 'git revert ' + left)
  const restored = apply(undone, 'git revert HEAD')
  assert.deepEqual(restored.work, picked.work)
  assert.equal(restored.commits.at(-1)!.source, undone.branches.main)
  reject(r, 'git cherry-pick HEAD')
})

test('revert rejects conflicts, and unsupported root or merge sources never modify the graph', () => {
  const r = fixture()
  r.work['app.ts'] = 'App 3'
  const next = apply(r, 'git add .', 'git commit -m "Weitere Korrektur"')
  assert.match(reject(next, 'git revert ' + left), /Konflikt/)
  const joined = apply(next, 'git merge tests')
  for (const verb of ['revert', 'cherry-pick']) {
    for (const id of [root, 'HEAD', joined.branches.main, '00aa', 'deadbee', 'HEAD~1', 'main']) {
      reject(joined, 'git ' + verb + ' ' + id)
    }
  }
})

test('history operations require a clean index and work tree, including on an unrelated path', () => {
  for (const staged of [false, true]) {
    const r = fixture()
    r.work['docs/info.md'] = 'Entwurf'
    if (staged) r.index = { ...r.work }
    freeze(r)
    for (const op of ['merge tests', 'merge --no-ff alt', 'revert HEAD', 'cherry-pick ' + right]) {
      assert.match(reject(r, 'git ' + op), /Index/)
    }
  }
})

test('only the specified grammar is accepted, with literal names, exact argument counts and one quoted message', () => {
  const r = fixture()
  r.index = { ...both }
  r.work = { ...both }
  freeze(r)
  for (const line of [
    '', 'status', 'git', 'git reset', 'git status now', 'git branch tests', 'git log --oneline --oneline',
    'git log tests', 'git diff --staged tests', 'git diff --cached', 'git add', 'git add app.ts test.ts',
    'git add unknown.ts', 'git add __proto__', 'git add toString', 'git add ../app.ts', 'git add *.ts',
    'git restore app.ts', 'git restore --staged .', 'git restore --staged constructor',
    'git switch -c', 'git switch main tests', 'git switch -b test', 'git merge --ff tests',
    'git merge --no-ff --ff-only tests', 'git revert HEAD HEAD', 'git cherry-pick',
    'git commit', 'git commit -m ""', 'git commit -m "  "', 'git commit -m Test', 'git commit -m "a" "b"',
    'git commit -m "a" --amend', 'git commit -m "Test', 'git commit -m "a\nb"', 'git commit -m "a\u202eb"',
    'git commit -m "$(example)"', 'git commit -m "`example`"', 'git status | example', 'git add . && git status',
    'git log; git status', 'git log > out', 'git status\n', 'git status\x00',
  ]) reject(r, line)
  const make = (n: number) => 'git commit -m "' + 'a'.repeat(n - 'git commit -m ""'.length) + '"'
  apply(r, make(gitLimits.command))
  reject(r, make(gitLimits.command + 1))
})

test('branches require safe literal keys and may not collide with inherited properties', () => {
  const r = fixture()
  for (const name of ['__proto__', 'prototype', 'constructor', 'hasOwnProperty', 'toString', 'nested/__proto__',
    '../a', 'a..b', 'a.lock', 'a//b', '.hidden', 'a/', '-a', 'HEAD', 'a'.repeat(65)]) {
    reject(r, 'git switch -c ' + name)
    reject(r, 'git switch ' + name)
    reject(r, 'git merge ' + name)
  }
  r.branches = Object.assign(Object.create(null), r.branches)
  assert.equal(apply(r, 'git switch tests').branch, 'tests')
})

test('bounded state rejects broken ancestry, inconsistent tracked files and oversized updates without mutating input', () => {
  const r = fixture()
  reject({ ...r, commits: [...r.commits, point('abcdef0', a, 'abcdef0')] }, 'git log')
  reject({ ...r, commits: [...r.commits, r.commits[1]] }, 'git log')
  reject({ ...r, branches: { ...r.branches, main: 'acdc000' } }, 'git status')
  reject({ ...r, index: {} }, 'git add .')
  reject({ ...r, work: { ...a, 'new.ts': 'Unerfasst' } }, 'git add .')
  reject({ ...r, work: { ...a, 'app.ts': 'x'.repeat(501) } }, 'git add .')
  for (let i = 3; i < 64; i++) r.branches['branch' + i] = left
  reject(r, 'git switch -c extra')
  for (let i = 3; i < 128; i++) r.commits.push(point((0xb000000 + i).toString(16), a, left))
  reject(r, 'git merge tests')
  query(r, 'git status')
})
