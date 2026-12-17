// The curriculum itself loads only when opening the lab or local tutor.
export const sqlLessons:Readonly<Record<string,string>>={
  'ticket-filter':'azure-02',
  'versand-preis':'code-01',
  'lauf-summe':'azure-05',
  'kino-belegung':'code-03',
  'archiv-seite':'code-09',
  'build-pruefung':'azure-06',
}
export const relatedSql=(lesson:string)=>Object.keys(sqlLessons).find(id=>sqlLessons[id]===lesson)
