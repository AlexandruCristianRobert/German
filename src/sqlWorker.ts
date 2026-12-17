import initSqlJs from 'sql.js'
import binary from 'sql.js/dist/sql-wasm-browser.wasm?url'
import { evaluateSql, type SqlRun } from './sqlEngine'
import type { SqlExercise } from './content/sql'

export type Job={item:SqlExercise;query:string}
export type Response={ready:true}|{result:SqlRun}|{error:string}

// Only the bundled WebAssembly module is loaded. Each query has its own worker.
self.onmessage=async({data:{item,query}}:MessageEvent<Job>)=>{
  try{
    const engine=await initSqlJs({locateFile:()=>binary})
    self.postMessage({ready:true})
    const result=evaluateSql(engine,item,query)
    self.postMessage({result})
  }catch(error){
    self.postMessage({error:error instanceof Error?error.message:'Die Abfrage konnte nicht ausgeführt werden.'})
  }
}
