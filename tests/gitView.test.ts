import assert from 'node:assert/strict'
import test from 'node:test'
import { gitTasks } from '../src/content/git'
import type { Repo } from '../src/gitTypes'
import { commitChanges, gitHistory, trackedFiles } from '../src/gitViewLogic'

// Follow the same paths the SVG draws. No edge may terminate on a
// chronologically adjacent commit unless it really is the named parent.
function verifyPaths(repo:Repo){
  const {head,columns,rows}=gitHistory(repo)
  assert.equal(head.id,repo.branches[repo.branch])
  assert.deepEqual(rows.map(row=>row.commit.id),repo.commits.map(c=>c.id).reverse())
  for(const [index,row] of rows.entries()){
    assert.ok(row.lane>=0&&row.lane<columns)
    for(const edge of row.edges)assert.ok(edge.from<columns&&edge.to<columns)
    const parents=row.edges.filter(e=>e.part==='out').map(edge=>{
      assert.equal(edge.from,row.lane)
      for(const later of rows.slice(index+1)){
        const path=later.edges.filter(e=>e.part!=='out'&&e.from===edge.to)
        assert.equal(path.length,1)
        if(path[0].part==='in'){
          assert.equal(path[0].to,later.lane)
          return later.commit.id
        }
        assert.equal(path[0].to,edge.to)
      }
      assert.fail('Missing parent of '+row.commit.id)
    })
    assert.deepEqual(parents,row.commit.parents)
    for(const branch of row.branches)assert.equal(repo.branches[branch],row.commit.id)
  }
  assert.equal(rows.find(row=>row.commit===head)!.branches[0],repo.branch)
  assert.deepEqual(rows.flatMap(row=>row.branches).sort(),Object.keys(repo.branches).sort())
}

test('all teaching histories work from any branch, without modifying the input',()=>{
  for(const {initial} of gitTasks){
    const copy=structuredClone(initial)
    for(const branch in initial.branches)verifyPaths({...initial,branch})
    assert.deepEqual(initial,copy)
  }
})

test('a merge shows both parents and permits two different file comparisons',()=>{
  const initial=gitTasks.find(t=>t.id==='vereinen')!.initial
  const [base,main,side]=initial.commits
  const merged={id:'ef032d3',parents:[main.id,side.id],message:'Zweige vereinen',
    files:{...main.files,'import.ini':side.files['import.ini']}}
  const repo={...initial,commits:[...initial.commits,merged],branches:{...initial.branches,main:merged.id}}
  verifyPaths(repo)
  const graph=gitHistory(repo)
  assert.equal(graph.columns,2)
  assert.deepEqual(graph.rows.filter(row=>row.lane===0).map(row=>row.commit.id),[merged.id,main.id,base.id])
  assert.deepEqual(commitChanges(merged.files,main.files).map(c=>c.name),['import.ini'])
  assert.deepEqual(commitChanges(merged.files,side.files).map(c=>c.name),['meldung.txt'])
  assert.ok(commitChanges(base.files).every(c=>c.before===undefined))
  assert.deepEqual(commitChanges(main.files,main.files),[])
})

test('nested merges and a branch behind newer commits keep their true ancestry',()=>{
  const parents=[[],[0],[0],[1],[2],[1],[3,4],[5],[6],[7,4],[8,9],[7],[10],[11],[12,13]]
  const commits=parents.map((p,i)=>({id:String(i),parents:p.map(String),message:'Änderung '+i,files:{}}))
  for(const commit of commits){
    verifyPaths({commits,branches:{main:'14',topic:commit.id},branch:'topic',index:{},work:{}})
  }
})

test('staged and unstaged changes use independent comparisons, even if work matches HEAD again',()=>{
  const saved={clean:'A',staged:'B',local:'C',both:'D',restored:'E'}
  const head={id:'0',message:'Anfang',parents:[],files:saved}
  const index={...saved,staged:'B2',both:'D2',restored:'E2'}
  const work={...index,local:'C2',both:'D3',restored:'E'}
  const repo={commits:[head],branches:{main:'0'},branch:'main',index,work}
  assert.deepEqual(trackedFiles(repo,head).map(f=>[f.name,f.inIndex,f.inWork]),[
    ['clean',false,false],['staged',true,false],['local',false,true],['both',true,true],['restored',true,true],
  ])
})
