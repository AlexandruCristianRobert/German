export const gitLessons={
  versand:'code-01',
  ticket:'azure-02',
  schnell:'azure-03',
  vereinen:'code-04',
  ruecknahme:'azure-04',
  hotfix:'code-11',
} as const
export type GitId=keyof typeof gitLessons
export const gitIds=Object.keys(gitLessons) as GitId[]
export const gitLimits={steps:16,command:140,note:700}
export type Snapshot=Record<string,string>
export type GitCommit={
  id:string
  parents:string[]
  message:string
  files:Snapshot
  kind?:'commit'|'merge'|'revert'|'cherry-pick'
  source?:string
}
// The examples have a fixed set of tracked files, each represented by one short line.
export type Repo={
  commits:GitCommit[] // chronological order, parents precede their children
  branches:Record<string,string> // name -> commit ID
  branch:string
  index:Snapshot
  work:Snapshot
}
export type GitResult={ok:boolean;repo:Repo;output:string}
export type GitGoal={label:string;pass:boolean}
export type GitScenario={
  id:GitId
  title:string
  skill:string
  mission:string
  initial:Repo
  check:(repo:Repo)=>GitGoal[]
  hint:string
  solution:string[]
  why:string
  source:string
  language:{
    sentence:string
    answers:string[]
    cue:string
    why:string
    task:string
    starter:string
    model:string
    checklist:[string,string]
  }
}
export type GitDraft={commands:string[];note:string;gap?:string;day?:string}

export const relatedGit=(lesson:string)=>gitIds.find(id=>gitLessons[id]===lesson)
