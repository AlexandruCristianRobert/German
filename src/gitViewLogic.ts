import type { GitCommit, Repo, Snapshot } from './gitTypes'

type Edge={from:number;to:number;part:'in'|'out'|'through'}
export type HistoryRow={commit:GitCommit;lane:number;branches:string[];edges:Edge[]}

// Each lane carries an edge down to a specific parent ID, even across
// unrelated rows. Lane zero stays on HEAD's first-parent history.
export function gitHistory(repo:Repo){
  const commits=new Map(repo.commits.map(c=>[c.id,c]))
  const head=commits.get(repo.branches[repo.branch])!
  const mainline=new Set<string>()
  for(let c:GitCommit|undefined=head;c&&!mainline.has(c.id);c=commits.get(c.parents[0]))mainline.add(c.id)
  const names=[repo.branch,...Object.keys(repo.branches).filter(name=>name!==repo.branch)]
  const pending:(string|undefined)[]=[undefined]
  function freeLane(){
    const index=pending.findIndex((id,i)=>i>0&&id===undefined)
    return index<0?pending.length:index
  }
  const rows:HistoryRow[]=[]
  for(const commit of [...repo.commits].reverse()){
    const waiting=pending.indexOf(commit.id)
    const lane=mainline.has(commit.id)?0:waiting>=0?waiting:freeLane()
    const edges:Edge[]=[]
    pending.forEach((id,from)=>{
      if(id===commit.id){
        edges.push({from,to:lane,part:'in'})
        pending[from]=undefined
      }else if(id!==undefined)edges.push({from,to:from,part:'through'})
    })
    commit.parents.forEach((parent,i)=>{
      const existing=pending.indexOf(parent)
      const to=i===0?lane:existing>=0?existing:freeLane()
      pending[to]=parent
      edges.push({from:lane,to,part:'out'})
    })
    rows.push({commit,lane,edges,branches:names.filter(name=>repo.branches[name]===commit.id)})
  }
  return {head,rows,columns:Math.max(pending.length,...rows.map(row=>row.lane+1))}
}

export function commitChanges(current:Snapshot,prior:Snapshot={}){
  return Object.keys(current).filter(name=>current[name]!==prior[name])
    .map(name=>({name,before:prior[name],after:current[name]}))
}

export function trackedFiles(repo:Repo,head:GitCommit){
  return Object.keys(head.files).map(name=>{
    const saved=head.files[name]
    const staged=repo.index[name]
    const work=repo.work[name]
    return {name,saved,staged,work,inIndex:saved!==staged,inWork:staged!==work}
  })
}
