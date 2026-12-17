import type { RefObject } from 'react'

type Field=HTMLInputElement|HTMLTextAreaElement

export function GermanKeys({editor,change}:{editor:RefObject<Field|null>;change:(value:string)=>void}){
  function insert(letter:string){
    const box=editor.current
    if(!box||box.disabled||box.readOnly||box.selectionStart===null||box.selectionEnd===null)return
    if(box.maxLength>=0&&box.value.length>=box.maxLength&&box.selectionStart===box.selectionEnd)return
    box.setRangeText(letter,box.selectionStart,box.selectionEnd,'end')
    change(box.value)
    box.focus()
  }
  return <div className="german-keys" role="group" aria-label="Deutsche Sonderzeichen">
    {[...'äöüßÄÖÜ'].map(letter=><button key={letter} type="button" className="secondary"
      aria-label={letter+' einfügen'} onClick={()=>insert(letter)}>{letter}</button>)}
  </div>
}
