import { Fragment, useMemo, useState } from 'react'
import { textDiff, type Change } from './textDiff'

function Edit({ part }: { part: Change }) {
  if (part.kind === 'keep') return part.text
  const Tag = part.kind === 'remove' ? 'del' : 'ins'
  const label = part.kind === 'remove' ? 'Entfernt' : 'Ergänzt'
  const spacing = part.text.trim() ? '' : /[\r\n]/.test(part.text) ? 'Zeilenumbruch' :
    part.text.includes('\t') ? 'Tabulator' : part.text.length === 1 ? 'Leerzeichen' : part.text.length + ' Leerzeichen'

  // Screen readers do not consistently announce insertion/deletion markup.
  return <Tag className={'change-' + part.kind}>
    <span className="change-sr"> {label}. </span>
    {spacing && <small>({spacing})</small>}{part.text}
    <span className="change-sr"> Ende der Änderung. </span>
  </Tag>
}

export function ChangeDetails({title,before,after}:{title:string;before:string;after:string}){
  const [expanded,toggle]=useState(false)
  return <details onToggle={e=>toggle(e.currentTarget.open)}>
    <summary>{title}</summary>
    {expanded&&<ChangeView before={before} after={after}/>}
  </details>
}

export function ChangeView({ before, after }: { before: string; after: string }) {
  const { parts, changes } = useMemo(() => textDiff(before, after), [before, after])
  return <figure className="change-view">
    <figcaption className="change-key">
      {changes ? <>
        <strong>{changes === 1 ? 'Eine Änderung' : changes + ' Änderungen'}</strong>
        <del className="change-remove">Entfernt</del>
        <ins className="change-add">Ergänzt</ins>
      </> : 'Beide Fassungen sind gleich.'}
    </figcaption>
    <div className="change-text prewrap">{parts.map((part, i) =>
      <Fragment key={i}>
        {part.kind === 'add' && parts[i - 1]?.kind === 'remove' &&
          <span className="change-arrow" aria-hidden="true"> → </span>}
        <Edit part={part}/>
      </Fragment>
    )}</div>
  </figure>
}
