import { gitLimits, type GitCommit, type GitResult, type Repo, type Snapshot } from './gitTypes'

// All "files" are single lines in a closed simulation. Names are literal keys,
// never operating system paths. Commands do not go to a shell or Git.
const maxCommits = 128
const maxBranches = 64
const maxFiles = 64
const controls = /[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u
const commands = 'Hier kannst du status, log, branch, diff, add, restore, switch, commit, merge, revert und cherry-pick üben.'

function validName(name: string, branch: boolean) {
  if (!name || name.length > 64 || name.includes('..') || (branch && name === 'HEAD')) return false
  return name.split('/').every(part =>
    /^[a-zA-Z0-9_.][a-zA-Z0-9_.-]*$/.test(part) && !part.endsWith('.') &&
    !(branch && (part.startsWith('.') || part.endsWith('.lock'))) &&
    !Object.hasOwn(Object.prototype, part) && part !== 'prototype')
}

function record(obj: unknown): obj is Record<string, unknown> {
  return !!obj && typeof obj === 'object' && !Array.isArray(obj) &&
    (Object.getPrototypeOf(obj) === Object.prototype || Object.getPrototypeOf(obj) === null)
}

function inspect(repo: Repo) {
  if (!repo || !Array.isArray(repo.commits) || repo.commits.length > maxCommits ||
    !record(repo.branches) || typeof repo.branch !== 'string' || !Object.hasOwn(repo.branches, repo.branch) ||
    !record(repo.index)) return
  const files = Object.keys(repo.index).sort()
  const branches = Object.keys(repo.branches).sort()
  if (!files.length || files.length > maxFiles || !files.every(f => validName(f, false)) ||
    branches.length > maxBranches || !branches.every(b => validName(b, true))) return
  const validFiles = (snapshot: Snapshot) => record(snapshot) && Object.keys(snapshot).length === files.length &&
    files.every(f => Object.hasOwn(snapshot, f) && typeof snapshot[f] === 'string' &&
      snapshot[f].length <= 500 && !/[\n\r]/.test(snapshot[f]))
  if (!validFiles(repo.work) || !validFiles(repo.index)) return
  const graph = new Map<string, GitCommit>()
  for (const c of repo.commits) {
    if (!c || typeof c.id !== 'string' || !/^[0-9a-f]{7}$/.test(c.id) || graph.has(c.id) ||
      typeof c.message !== 'string' || c.message.length > 256 || controls.test(c.message) ||
      !Array.isArray(c.parents) || c.parents.length > 2 || new Set(c.parents).size !== c.parents.length ||
      !c.parents.every(p => graph.has(p)) || !validFiles(c.files)) return
    // Requiring parents to precede children also rules out ancestry cycles.
    graph.set(c.id, c)
  }
  if (!branches.every(b => graph.has(repo.branches[b]))) return
  return { graph, files, branches, head: graph.get(repo.branches[repo.branch])! }
}

function ancestors(graph: Map<string, GitCommit>, tips: string[]) {
  const seen = new Set<string>()
  const stack = [...tips]
  while (stack.length) {
    const id = stack.pop()!
    if (seen.has(id)) continue
    seen.add(id)
    stack.push(...graph.get(id)!.parents)
  }
  return seen
}

function log(repo: Repo, graph: Map<string, GitCommit>, branches: string[], flags: string[]) {
  const refs = flags.includes('--all') ? branches : [repo.branch]
  const reachable = ancestors(graph, refs.map(b => repo.branches[b]))
  const compact = flags.includes('--oneline')
  const tree = flags.includes('--graph')
  return [...repo.commits].reverse().filter(c => reachable.has(c.id)).map(c => {
    const labels = branches.filter(b => repo.branches[b] === c.id)
      .map(b => b === repo.branch ? 'HEAD -> ' + b : b)
    const names = labels.length ? ' (' + labels.join(', ') + ')' : ''
    const title = compact ? c.id + names + ' ' + c.message : 'Commit ' + c.id + names + '\n    ' + c.message
    if (!tree) return title
    // Show exact edges even for non-adjacent parents in a branched history.
    const edges = c.parents.map((id, i) => (i === c.parents.length - 1 ? '└─ ' : '├─ ') + id)
    return ['* ' + title, ...edges].join('\n')
  }).join(compact ? '\n' : '\n\n')
}

// A line changes only when the incoming side differs from the base. Two
// independent edits to the same line are safe only if they agree exactly.
function combine(base: Snapshot, ours: Snapshot, theirs: Snapshot) {
  const merged = { ...ours }
  const conflicts: string[] = []
  for (const file of Object.keys(ours)) {
    if (theirs[file] === base[file] || theirs[file] === ours[file]) continue
    if (ours[file] !== base[file]) conflicts.push(file)
    else merged[file] = theirs[file]
  }
  return { merged, conflicts }
}

export function runGit(repo: Repo, line: string): GitResult {
  const fail = (output: string): GitResult => ({ ok: false, repo, output })
  const pass = (output: string, next = repo): GitResult => ({ ok: true, repo: next, output })
  if (typeof line !== 'string' || line.length > gitLimits.command) {
    return fail('Verwende höchstens ' + gitLimits.command + ' Zeichen pro Befehl.')
  }
  if (controls.test(line) || /[;&|<>$`\\]/.test(line)) {
    return fail('Gib nur einen Befehl ohne Steuerzeichen oder Shell-Sonderzeichen ein.')
  }
  const input = line.trim()
  const [prefix, verb, ...args] = input.split(/ +/)
  if (prefix !== 'git' || !verb) return fail('Beginne mit „git“ und einem Befehl. ' + commands)
  const info = inspect(repo)
  if (!info) return fail('Der Übungsstand ist ungültig oder zu groß. Starte die Aufgabe neu.')
  const { graph, files, branches, head } = info
  const { branch, work, index } = repo
  const changed = (a: Snapshot, b: Snapshot) => files.filter(f => a[f] !== b[f])
  const staged = changed(head.files, index)
  const unstaged = changed(index, work)
  const dirty = staged.length || unstaged.length
  const known = (name: string) => Object.hasOwn(repo.branches, name)
  const usage = (syntax: string) => fail('Verwende hier „git ' + syntax + '“.')
  const missingBranch = 'Diesen Branch gibt es nicht. „git branch“ zeigt alle verfügbaren Namen.'
  const cleanFirst = 'Für diesen Befehl müssen Index und Arbeitskopie in der Übung sauber sein. Prüfe mit „git status“, ob der Befehl zum Auftrag passt.'

  function commit(message: string, snapshot: Snapshot, kind: NonNullable<GitCommit['kind']>,
    parents: string[], source?: string): GitResult {
    if (repo.commits.length >= maxCommits) return fail('Die Übung hat die maximale Zahl an Commits erreicht.')
    // Replays, including undo, must produce stable IDs. These are labels, not hashes.
    let counter = 0xe000000 + repo.commits.length
    while (graph.has(counter.toString(16))) counter++
    const id = counter.toString(16)
    const entry: GitCommit = { id, message, kind, parents, files: { ...snapshot }, ...(source ? { source } : {}) }
    return pass('[' + branch + ' ' + id + '] ' + message, {
      ...repo, commits: [...repo.commits, entry], branches: { ...repo.branches, [branch]: id },
      index: { ...snapshot }, work: kind === 'commit' ? work : { ...snapshot },
    })
  }

  function conflict(paths: string[]) {
    return fail('Konflikt in ' + paths.join(', ') +
      '. Die Übung kann unterschiedliche Änderungen derselben Zeile nicht auflösen. Alles bleibt unverändert.')
  }

  switch (verb) {
    case 'status': {
      if (args.length) return usage('status')
      const lines = ['Auf Branch ' + branch]
      if (staged.length) lines.push('Für den Commit vorgemerkt', ...staged.map(f => '  ' + f))
      if (unstaged.length) lines.push('Noch nicht vorgemerkt', ...unstaged.map(f => '  ' + f))
      if (!dirty) lines.push('Keine Änderungen. Das Arbeitsverzeichnis ist sauber.')
      return pass(lines.join('\n'))
    }
    case 'branch':
      if (args.length) return usage('branch')
      return pass(branches.map(b => (b === branch ? '* ' : '  ') + b).join('\n'))
    case 'log':
      if (new Set(args).size !== args.length || args.some(flag => !['--graph', '--all', '--oneline'].includes(flag))) {
        return usage('log [--oneline] [--all] [--graph]')
      }
      return pass(log(repo, graph, branches, args))
    case 'diff': {
      if (args.length && (args.length !== 1 || args[0] !== '--staged')) return usage('diff [--staged]')
      const [before, after] = args.length ? [head.files, index] : [index, work]
      const diff = changed(before, after).map(f => f + '\n- ' + before[f] + '\n+ ' + after[f])
      return pass(diff.join('\n\n') || 'Keine Unterschiede.')
    }
    case 'add':
    case 'restore': {
      const add = verb === 'add'
      if (add && args.length !== 1) return usage('add <Datei>“ oder „git add .')
      if (!add && (args.length !== 2 || args[0] !== '--staged')) return usage('restore --staged <Datei>')
      const file = args[add ? 0 : 1]
      const selected = add && file === '.' ? files : [file]
      if (!selected.every(f => files.includes(f))) return fail('Wähle eine bereits erfasste Datei aus der Übung.')
      const from = add ? work : head.files
      const updates = selected.filter(f => index[f] !== from[f])
      if (!updates.length) return pass('Der Index bleibt unverändert.')
      const next = { ...index }
      for (const f of updates) next[f] = from[f]
      return pass(updates.join(', ') + (add ? ' für den Commit vorgemerkt.' : ' aus der Vormerkung entfernt.'),
        { ...repo, index: next })
    }
    case 'switch': {
      const create = args[0] === '-c'
      if (args.length !== (create ? 2 : 1)) return usage('switch [-c] <Branch>')
      const name = args[create ? 1 : 0]
      if (!validName(name, true)) return fail('Verwende einen einfachen Branchnamen mit höchstens 64 Zeichen.')
      if (create) {
        if (known(name)) return fail('Dieser Branch existiert bereits. Wechsle mit „git switch ' + name + '“ dorthin.')
        if (branches.some(b => name.startsWith(b + '/') || b.startsWith(name + '/'))) {
          return fail('Der Name überschneidet sich mit einem vorhandenen Branchnamen.')
        }
        if (branches.length >= maxBranches) return fail('Die Übung hat die maximale Zahl an Branches erreicht.')
        return pass('Neuen Branch „' + name + '“ angelegt und dorthin gewechselt.',
          { ...repo, branch: name, branches: { ...repo.branches, [name]: head.id } })
      }
      if (!known(name)) return fail(missingBranch)
      if (name === branch) return pass('Du bist bereits auf „' + name + '“.')
      const target = graph.get(repo.branches[name])!.files
      const nextIndex = { ...index }
      const nextWork = { ...work }
      for (const f of changed(head.files, target)) {
        if (index[f] === target[f]) continue
        if (index[f] !== head.files[f] || work[f] !== index[f]) {
          return fail('Der Wechsel würde Änderungen an „' + f + '“ überschreiben. Sichere sie zuerst.')
        }
        nextIndex[f] = nextWork[f] = target[f]
      }
      return pass('Zu „' + name + '“ gewechselt.', { ...repo, branch: name, index: nextIndex, work: nextWork })
    }
    case 'commit': {
      const message = /^git +commit +-m +"([^"]+)"$/.exec(input)?.[1].trim()
      if (!message) return usage('commit -m "Kurze Beschreibung"')
      if (!staged.length) return fail('Nichts vorgemerkt. Wähle die Änderungen zuerst mit „git add“ aus.')
      return commit(message, index, 'commit', [head.id])
    }
    case 'merge': {
      const option = args.length === 2 ? args[0] : ''
      if (args.length !== 1 && (args.length !== 2 || !['--ff-only', '--no-ff'].includes(option))) {
        return usage('merge [--ff-only|--no-ff] <Branch>')
      }
      const name = args.at(-1)!
      if (!known(name)) return fail(missingBranch)
      if (dirty) return fail(cleanFirst)
      const incoming = graph.get(repo.branches[name])!
      const ours = ancestors(graph, [head.id])
      if (ours.has(incoming.id)) return pass('Alle Commits von „' + name + '“ sind bereits enthalten.')
      const theirs = ancestors(graph, [incoming.id])
      if (theirs.has(head.id) && option !== '--no-ff') {
        return pass('Fast-Forward von ' + head.id + ' auf ' + incoming.id + '. Kein zusätzlicher Commit.', {
          ...repo, branches: { ...repo.branches, [branch]: incoming.id },
          index: { ...incoming.files }, work: { ...incoming.files },
        })
      }
      if (option === '--ff-only') return fail('Kein Fast-Forward möglich. Der aktuelle Branch hat eigene Commits.')
      // The common ancestors without a common child are the best merge bases.
      const common = [...ours].filter(id => theirs.has(id))
      if (!common.length) return fail('Die Branches haben keine gemeinsame Vorgeschichte.')
      const older = new Set(common.flatMap(id => graph.get(id)!.parents))
      const bases = common.filter(id => !older.has(id))
      if (bases.length !== 1) return fail('Mehrere gemeinsame Ausgangspunkte sind in dieser Übung nicht unterstützt.')
      const { merged, conflicts } = combine(graph.get(bases[0])!.files, head.files, incoming.files)
      if (conflicts.length) return conflict(conflicts)
      return commit('„' + name + '“ in „' + branch + '“ zusammenführen', merged, 'merge', [head.id, incoming.id])
    }
    case 'revert':
    case 'cherry-pick': {
      if (args.length !== 1) return usage(verb + ' <ID>')
      const source = args[0] === 'HEAD' ? head : graph.get(args[0])
      if (!source) return fail('Unbekannte Commit-ID. Nutze eine siebenstellige ID aus „git log --all“ oder HEAD.')
      if (source.parents.length !== 1) return fail('Wähle in dieser Übung einen Commit mit genau einem Vorgänger.')
      if (dirty) return fail(cleanFirst)
      const parent = graph.get(source.parents[0])!
      const undo = verb === 'revert'
      const [base, target] = undo ? [source, parent] : [parent, source]
      const { merged, conflicts } = combine(base.files, head.files, target.files)
      if (conflicts.length) return conflict(conflicts)
      if (!changed(head.files, merged).length) return fail('Das Ergebnis entspricht bereits dem aktuellen Stand. Kein neuer Commit.')
      return commit(undo ? 'Rücknahme von ' + source.id : source.message, merged, verb, [head.id], source.id)
    }
    default:
      return fail('Dieser Befehl ist nicht Teil der Übung. ' + commands)
  }
}
