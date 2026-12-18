import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gitTasks } from '../src/content/git'
import { runGit } from '../src/gitEngine'
import { gitIds, gitLessons, gitLimits, type GitId, type Repo } from '../src/gitTypes'
import { findLesson } from '../src/content'

const task=(id:GitId)=>gitTasks.find(t=>t.id===id)!
const solved=(id:GitId,repo:Repo)=>task(id).check(repo).every(goal=>goal.pass)
const head=(repo:Repo)=>repo.commits.find(c=>c.id===repo.branches[repo.branch])!

// These lines are data for the browser simulator, never OS commands.
function play(id:GitId,lines=task(id).solution) {
  let repo=structuredClone(task(id).initial)
  for(const line of lines){
    const result=runGit(repo,line)
    assert.ok(result.ok,id+' / '+line+' / '+result.output)
    assert.notEqual(result.repo,repo,'Saved steps must change the exercise state')
    repo=result.repo
  }
  return repo
}

test('the six labs have valid histories, lesson links, German transfer and team prompts',()=>{
  assert.deepEqual(gitTasks.map(t=>t.id),gitIds)
  assert.equal(new Set(gitTasks.map(t=>t.title)).size,gitTasks.length)
  for(const t of gitTasks){
    assert.ok(findLesson(gitLessons[t.id])?.lab)
    assert.ok(t.title.length<=43&&t.skill.length<=36)
    assert.match(t.source,/^https:\/\/git-scm\.com\/docs\/git-[a-z-]+$/)
    assert.ok(t.solution.length>0&&t.solution.length<=gitLimits.steps)
    assert.ok(t.solution.every(line=>line.length<=gitLimits.command))
    const {index,work,commits,branches}=t.initial
    const files=Object.keys(index).sort()
    assert.ok(files.length>=2&&files.length<=4&&files.every(f=>/^[\w.-]+$/.test(f)))
    const known=new Set<string>()
    for(const c of commits){
      assert.match(c.id,/^[a-f0-9]{7}$/)
      assert.ok(!known.has(c.id)&&c.parents.every(p=>known.has(p)))
      known.add(c.id)
    }
    assert.ok(head(t.initial)&&Object.values(branches).every(id=>known.has(id)))
    for(const snapshot of [work,index,...commits.map(c=>c.files)]){
      assert.deepEqual(Object.keys(snapshot).sort(),files)
      assert.ok(Object.values(snapshot).every(line=>line.length>0&&line.length<=500&&!/[\n\r]/.test(line)))
    }
    const l=t.language
    assert.equal(l.sentence.match(/___/g)?.length,1)
    assert.ok(l.answers.length&&l.answers.every(a=>a.trim()&&a.length<=100))
    assert.ok(l.model.startsWith(l.starter+' ')&&l.model.length<=gitLimits.note&&l.model.split(/\s+/).length>=8)
    assert.equal(new Set(l.checklist).size,2)
    for(const text of [t.title,t.skill,t.mission,t.hint,t.why,l.sentence,l.cue,l.why,l.task,l.starter,l.model,...l.checklist]){
      assert.ok(text.trim().length>0&&!/[;:]/.test(text),text)
    }
  }
})

for(const t of gitTasks)test(t.id+' requires the complete solution and preserves the starting history',()=>{
  for(let n=0;n<t.solution.length;n++)assert.equal(solved(t.id,play(t.id,t.solution.slice(0,n))),false)
  const repo=play(t.id)
  assert.deepEqual(t.check(repo).filter(g=>!g.pass),[])
  assert.deepEqual(repo.commits.slice(0,t.initial.commits.length),t.initial.commits)
  // Goal checks cannot be fooled by the right branch name with dirty files,
  // an extra branch or a changed earlier snapshot.
  const file=Object.keys(repo.index)[0]
  for(const area of ['work','index'] as const){
    const dirty=structuredClone(repo)
    dirty[area][file]+='!'
    assert.equal(solved(t.id,dirty),false,area)
  }
  const extra=structuredClone(repo)
  extra.branches.probe=head(repo).id
  assert.equal(solved(t.id,extra),false)
  const rewritten=structuredClone(repo)
  rewritten.commits[0].files[file]+='!'
  assert.equal(solved(t.id,rewritten),false)
})

test('equivalent staging orders, messages and merge options are accepted',()=>{
  assert.ok(solved('versand',play('versand',[...task('versand').solution].reverse())))
  assert.ok(solved('ticket',play('ticket',['git add .','git switch -c fix-842','git commit -m "Fristgrenze berichtigen"'])))
  assert.ok(solved('schnell',play('schnell',['git switch main','git merge review'])))
  assert.ok(solved('vereinen',play('vereinen',['git merge --no-ff import-stopp'])))
})

test('shipping notes stay local and ticket files must land together on a separate branch',()=>{
  const ready=play('versand')
  assert.equal(ready.index['notizen.md'],head(ready).files['notizen.md'])
  assert.notEqual(ready.work['notizen.md'],ready.index['notizen.md'])
  assert.equal(ready.index['versand.ts'],'return preis ?? 5')
  assert.equal(solved('versand',play('versand',['git add .'])),false)
  assert.equal(solved('versand',play('versand',[...task('versand').solution,'git commit -m "Versand"'])),false)
  const split=play('ticket',['git switch -c fix-842','git add frist.ts','git commit -m "Frist"',
    'git add faelle.json','git commit -m "Test"'])
  assert.deepEqual(head(split).files,head(play('ticket')).files)
  assert.equal(solved('ticket',split),false)
  const wrong=play('ticket',['git add .','git commit -m "Frist"','git switch -c fix-842'])
  assert.equal(solved('ticket',wrong),false)
})

test('a fast-forward and a true merge require different histories even with identical final files',()=>{
  const forced=play('schnell',['git switch main','git merge --no-ff review'])
  assert.deepEqual(head(forced).files,head(play('schnell')).files)
  assert.equal(solved('schnell',forced),false)
  const incoming=task('vereinen').initial.branches['import-stopp']
  const picked=play('vereinen',['git cherry-pick '+incoming])
  const reversed=play('vereinen',['git switch import-stopp','git merge main','git switch main','git merge import-stopp'])
  for(const other of [picked,reversed]){
    assert.deepEqual(head(other).files,head(play('vereinen')).files)
    assert.equal(solved('vereinen',other),false)
  }
})

test('reverting and picking preserve unrelated work and require the right source and destination',()=>{
  const reverted=play('ruecknahme')
  const prior=task('ruecknahme').initial
  assert.deepEqual(head(reverted).files,{...head(prior).files,'plaetze.ts':'frei += 1'})
  assert.equal(reverted.branches.main,prior.branches.main)
  assert.equal(solved('ruecknahme',play('ruecknahme',['git revert bd78ead'])),false)
  const picked=play('hotfix')
  const before=task('hotfix').initial
  const stable=before.commits.find(c=>c.id===before.branches.stable)!
  assert.deepEqual(head(picked).files,{...stable.files,'status.ini':'fehler = Verbindung unterbrochen'})
  assert.equal(picked.branches.feature,before.branches.feature)
  assert.equal(solved('hotfix',play('hotfix',['git switch stable','git merge feature'])),false)
  for(const id of ['ruecknahme','hotfix'] as const){
    const source=play(id)
    head(source).source=source.commits[0].id
    assert.equal(solved(id,source),false)
    const parent=play(id)
    head(parent).parents=[parent.commits[0].id]
    assert.equal(solved(id,parent),false)
    const moved=play(id)
    moved.branches[id==='ruecknahme'?'main':'feature']=head(moved).id
    assert.equal(solved(id,moved),false)
  }
})
