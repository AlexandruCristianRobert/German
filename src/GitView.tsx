import { useId, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronDown, ChevronRight, FileText, GitBranch, GitMerge } from 'lucide-react'
import { commitChanges, gitHistory, trackedFiles, type HistoryRow } from './gitViewLogic'
import type { GitCommit, Repo } from './gitTypes'
import './gitView.css'

const tone=(lane:number)=>'gitv-tone-'+(lane?1+(lane-1)%3:0)
const x=(lane:number)=>9+18*lane

// Each row can grow with the text. Stretch just the paths and keep the nodes round.
function Rails({row,columns}:{row:HistoryRow;columns:number}){
  return <span className="gitv-rails" style={{width:18*columns}} aria-hidden="true">
    <svg viewBox={'0 0 '+18*columns+' 64'} preserveAspectRatio="none">
      {row.edges.map(({from,to,part},i)=>{
        const start=part==='out'?32:0
        const end=part==='in'?32:64
        const mid=(start+end)/2
        return <path key={i} className={tone(part==='in'?from:to)}
          d={'M '+x(from)+' '+start+' C '+x(from)+' '+mid+' '+x(to)+' '+mid+' '+x(to)+' '+end}/>
      })}
    </svg>
    <span className={'gitv-node '+tone(row.lane)+(row.commit.parents.length>1?' gitv-merge':'')}
      style={{left:(row.lane+.5)*100/columns+'%'}}/>
  </span>
}

function Line({value}:{value:string}){
  return value?<code>{value}</code>:<em>leer</em>
}

function Changes({commit,repo}:{commit:GitCommit;repo:Repo}){
  const [base,compare]=useState(commit.parents[0])
  const parent=repo.commits.find(c=>c.id===base)
  const changes=commitChanges(commit.files,parent?.files)
  return <div className="gitv-inspector">
    <div className="gitv-inspector-head">
      <h3>Commit <code>{commit.id}</code></h3>
      {commit.parents.length>1?<span className="gitv-merge-label"><GitMerge size={15} aria-hidden="true"/>Merge</span>:
        <small>{parent?<>Vorgänger <code>{parent.id}</code></>:'Erster Commit'}</small>}
    </div>
    {commit.parents.length>1&&<div className="gitv-compare" role="group" aria-label="Mit Vorgänger vergleichen">
      <small>Vergleich mit</small>
      {commit.parents.map(id=><button type="button" key={id} aria-pressed={id===base} onClick={()=>compare(id)}>
        <code>{id}</code>
      </button>)}
    </div>}
    {commit.source&&commit.kind==='revert'&&<small>Nimmt die Änderung aus <code>{commit.source}</code> zurück.</small>}
    {commit.source&&commit.kind==='cherry-pick'&&<small>Übernimmt die Änderung aus <code>{commit.source}</code>.</small>}
    <div>
      <span className="gitv-sr">{parent?'Änderungen gegenüber '+parent.id:'Angelegte Dateien'}</span>
      {!changes.length&&<small>Alle Dateien sind wie in <code>{base}</code>.</small>}
      {changes.map(({name,before,after})=><div key={name} className="gitv-diff">
        <code className="gitv-name">{name}</code>
        <span className="gitv-values">
          {before!==undefined&&<>
            <span className="gitv-sr">Vorher </span><del><Line value={before}/></del>
            <ArrowRight aria-hidden="true" size={14}/>
          </>}
          <span className="gitv-sr">{before===undefined?'Angelegt mit ':'Jetzt '}</span><ins><Line value={after}/></ins>
        </span>
      </div>)}
    </div>
  </div>
}

function History({repo,graph}:{repo:Repo;graph:ReturnType<typeof gitHistory>}){
  const {head,columns,rows}=graph
  const [chosen,select]=useState(head.id)
  const commit=repo.commits.find(c=>c.id===chosen)??head
  const inspector=useId()
  const list=useRef<HTMLOListElement>(null)
  const current=useRef<HTMLButtonElement>(null)
  function showHead(){
    const box=list.current
    const node=current.current
    if(box&&node)box.scrollTop=Math.max(0,node.offsetTop-(box.clientHeight-node.offsetHeight)/2)
  }
  useLayoutEffect(showHead,[head.id])
  return <div>
    <div className="gitv-header">
      <h2>Versionsverlauf</h2>
      <button type="button" className="gitv-head" title="Aktuellen Commit anzeigen"
        onClick={()=>{select(head.id);showHead()}}>
        HEAD <ArrowRight aria-hidden="true" size={15}/><code>{repo.branch}</code> · <code>{head.id}</code>
        <span className="gitv-sr">Aktuellen Commit anzeigen</span>
      </button>
    </div>
    <small>Wähle einen Commit, um seine Änderungen zu sehen.</small>
    <ol className="gitv-history" aria-label="Commits, neueste zuerst" ref={list}>
      {rows.map(row=>{
        const {id,parents,message}=row.commit
        const selected=id===commit.id
        const refs=selected?row.branches:row.branches.slice(0,2)
        return <li key={id}>
          <button ref={id===head.id?current:undefined} type="button" className="gitv-row"
            aria-pressed={selected} aria-controls={inspector} onClick={()=>select(id)}>
            <Rails row={row} columns={columns}/>
            <span className="gitv-label">
              <span className="gitv-tags">
                <span className="gitv-sr">Commit </span><code>{id}</code>
                {refs.map(name=><span className={'gitv-ref'+(name===repo.branch?' gitv-current':'')} key={name}>
                  <GitBranch size={13} aria-hidden="true"/>
                  <span className="gitv-sr">{name===repo.branch?'Aktiver Branch HEAD ':'Branch '}</span>
                  <code>{name}</code>
                </span>)}
                {refs.length<row.branches.length&&<small>+{row.branches.length-refs.length}</small>}
              </span>
              <span className="gitv-message">{message}</span>
              <span className="gitv-sr">{parents.length?'Vorgänger '+parents.join(' und '):'Erster Commit'}</span>
            </span>
            <ChevronRight className="gitv-arrow" size={17} aria-hidden="true"/>
          </button>
        </li>
      })}
    </ol>
    <div id={inspector} role="region" aria-label="Commit-Details" aria-live="polite" aria-atomic="true">
      <Changes key={commit.id} repo={repo} commit={commit}/>
    </div>
  </div>
}

function Files({head,repo}:{head:GitCommit;repo:Repo}){
  const files=trackedFiles(repo,head)
  const group=useId()
  const first=files.find(f=>f.inIndex&&f.inWork)??files.find(f=>f.inIndex||f.inWork)??files[0]
  const count=files.filter(f=>f.inIndex).length
  return <div className="gitv-files">
    <div className="gitv-header">
      <h3>Dateistände</h3>
      <small>{count} von {files.length} vorgemerkt</small>
    </div>
    {files.map(({name,saved,staged,work,inIndex,inWork})=>
      <details name={group} key={name} open={name===first?.name}>
        <summary>
          <FileText size={17} aria-hidden="true"/>
          <code>{name}</code>
          <span className={'gitv-state'+(inWork?' gitv-pending':inIndex?' gitv-ready':'')}>
            {inIndex?inWork?'Teilweise vorgemerkt':'Vorgemerkt':inWork?'Nicht vorgemerkt':'Unverändert'}
          </span>
          <ChevronDown size={16} aria-hidden="true"/>
        </summary>
        <dl>
          <div><dt>HEAD · {head.id}</dt><dd><Line value={saved}/></dd></div>
          <div className={inIndex?'gitv-ready':''}><dt>Index</dt><dd><Line value={staged}/></dd></div>
          <div className={inWork?'gitv-pending':''}><dt>Arbeitskopie</dt><dd><Line value={work}/></dd></div>
        </dl>
        <p>{inIndex?inWork?'Beim nächsten Commit wird die Zeile aus dem Index gespeichert. Die Arbeitskopie weicht davon ab.':
          'Die neue Zeile steht im Index und ist für den nächsten Commit vorgemerkt.':
          inWork?'Nur die Arbeitskopie hat sich geändert. Im Index steht noch die Zeile aus HEAD.':
          'Die Zeile im aktuellen Commit (HEAD), im Index und in der Arbeitskopie ist identisch.'}</p>
      </details>)}
  </div>
}

export function GitView({repo}:{repo:Repo}){
  const graph=gitHistory(repo)
  return <div className="gitv">
    <History repo={repo} graph={graph} key={repo.branch+'@'+graph.head.id}/>
    <Files repo={repo} head={graph.head}/>
  </div>
}
