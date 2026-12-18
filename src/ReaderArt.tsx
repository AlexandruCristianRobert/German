import type { Article } from './readerTypes'

const ink='#193849',green='#006454',gold='#ffc95b',snow='#fffef5',blue='#6aaadd',mint='#84d3af',coral='#e97d53'

function Building({x,y,paint}:{x:number;y:number;paint:string}){
  return <g transform={'translate('+x+' '+y+')'}>
    <path d="M0 15h79v113H0z" fill={paint}/>
    <path d="M0 15 13 0h53l13 15z" fill={ink}/>
    {[0,1,2].flatMap(row=>[0,1,2].map(col=><g key={row+'-'+col}>
      <rect x={12+21*col} y={24+row*24} width="12" height="15" rx="1" fill={ink}/>
      <rect x={13+21*col} y={25+row*24} width="4" height="11" fill={snow}/>
    </g>))}
  </g>
}

function Symbols({id}:{id:string}){
  if(id==='hof')return <>
    <circle cx="181" cy="33" r="20" fill={gold}/>
    <Building x={58} y={23} paint={coral}/><Building x={203} y={11} paint={snow}/>
    <path d="M0 98 Q60 72 160 94T340 80V115H0" fill={green}/>
    {[59,158,269].map((x,i)=><g key={x}>
      <circle cx={x} cy={64+i*6} r="23" fill={i===2?green:mint}/>
      <path d={'M'+x+' 107v-42m0 16 10-10'} stroke={ink} strokeWidth="4"/>
    </g>)}
    <path d="M179 83h47v12h-47z" fill={gold}/>
    <path d="M184 94v10m36-10v10" stroke={ink} strokeWidth="5"/>
  </>
  if(id==='nachtzug')return <>
    <path d="M0 0h340v115H0z" fill={ink}/>
    <circle cx="65" cy="37" r="18" fill={gold}/><circle cx="72" cy="31" r="16" fill={ink}/>
    {[28,107,181,245,304].map((x,i)=><circle key={x} cx={x} cy={i%2?34:18} r="2" fill={snow}/>)}
    <path d="M0 83L94 43l55 33 67-47 124 54v32H0z" fill={green}/>
    <path d="M52 93V53h184q23 0 46 23l10 12q4 5-11 5Z" fill={snow}/>
    <path d="M52 84h237v6H52z" fill={coral}/>
    {[67,102,137,172,207].map(x=><rect key={x} x={x} y="61" width="25" height="14" rx="3" fill={gold}/>)}
    <path d="M246 61h16l20 17h-27zM0 98h340v17H0z" fill={ink}/>
    <path d="M0 100h340M55 108h210" stroke={blue} strokeWidth="2"/>
  </>
  if(id==='reparatur')return <g>
    <path d="M66 95h208v12H66z" fill={ink}/>
    <rect x="106" y="33" width="110" height="62" rx="11" fill={coral}/>
    <path d="M129 33V20h64v13" stroke={ink} strokeWidth="8" fill="none"/>
    <circle cx="140" cy="64" r="22" fill={ink}/><circle cx="140" cy="64" r="12" fill={gold}/>
    <path d="M172 52h31m-31 12h31m-31 12h31" stroke={snow} strokeWidth="5"/>
    <g transform="translate(255 42) rotate(25)">
      <path d="M-7 0v55q7 12 14 0V0a19 19 0 0 0 0-35v17H-7v-17A19 19 0 0 0-7 0" fill={green}/>
      <circle cy="50" r="3" fill={snow}/>
    </g>
  </g>
  if(id==='suche')return <>
    <rect x="56" y="30" width="209" height="55" rx="13" fill={snow}/>
    <path d="M74 47h94m-94 15h61" stroke={mint} strokeWidth="7"/>
    <path d="m248 70 29 28" stroke={ink} strokeWidth="15" strokeLinecap="round"/>
    <circle cx="222" cy="49" r="34" fill={gold} stroke={ink} strokeWidth="9"/>
    <path d="M203 49h38m-19-19v38" stroke={snow} strokeWidth="6"/>
  </>
  if(id==='barrierefrei')return <g transform="rotate(-5 170 57)">
    <rect x="68" y="20" width="204" height="75" rx="11" fill={ink}/>
    {[0,1,2].flatMap(y=>Array.from({length:9},(_,x)=>
      <rect key={x+'-'+y} x={79+21*x} y={29+y*21} width="15" height="15" rx="3" fill={y===1&&x===3?gold:snow}/>))}
    <rect x="138" y="46" width="23" height="23" fill="none" stroke={coral} strokeWidth="3" rx="6"/>
    <path d="m237 63 42 21-20 4-5 20z" fill={gold} stroke={ink} strokeWidth="3"/>
  </g>
  if(id==='datenimport')return <>
    <path d="M69 12h58l20 21v66H69z" fill={snow}/>
    <path d="M127 12v22h20" fill={mint}/>
    <path d="M84 49h45M84 63h30M84 77h37" stroke={green} strokeWidth="5"/>
    <path d="M209 29v52a36 13 0 0 0 72 0V29" fill={ink}/>
    {[81,55,29].map(y=><ellipse key={y} cx="245" cy={y} rx="36" ry="12" fill={y===29?blue:ink} stroke={mint} strokeWidth="3"/>)}
    <path d="M136 48h39V33l27 24-27 24V66h-39" fill={coral}/>
  </>
  if(id==='paket')return <>
    <path d="m117 27 53-18 54 18v58l-54 21-53-21z" fill={gold}/>
    <path d="M170 106V47l54-20v58" fill={coral}/>
    <path d="m117 27 53 20 54-20-54-18" fill={snow}/>
    <path d="m142 18 54 21v19" stroke={green} strokeWidth="10" fill="none"/>
    <path d="m73 55 15 12 15-12m139 0 15 12 15-12" fill="none" stroke={ink} strokeWidth="5" transform="rotate(-90 89 60)"/>
    <path d="m244 44 14 14-14 14m22-28 14 14-14 14" stroke={ink} strokeWidth="5" fill="none"/>
  </>
  if(id==='freigabe')return <>
    <rect x="99" y="7" width="89" height="101" rx="7" fill={snow}/>
    <rect x="121" y="4" width="45" height="14" rx="4" fill={ink}/>
    <path d="M115 35h57m-57 14h44m-44 14h50m-50 14h36" stroke={blue} strokeWidth="6"/>
    <circle cx="205" cy="67" r="38" fill={green}/>
    <path d="m185 65 15 15 26-28" stroke={snow} strokeWidth="9" strokeLinejoin="round" fill="none"/>
  </>
  return <>
    <rect x="62" y="13" width="219" height="89" rx="10" fill={ink}/>
    <path d="M84 33h176M84 57h176M84 81h176" stroke="#64788b" strokeWidth="2"/>
    <path d="M84 72 119 48l33 12 35-30 21 55 49-46" fill="none" stroke={mint} strokeWidth="5" strokeLinejoin="round"/>
    <circle cx="187" cy="30" r="8" fill={gold}/><circle cx="208" cy="85" r="7" fill={coral}/>
  </>
}

export function ReaderArt({article}:{article:Article}){
  const color={alltag:'#ffebc8',code:'#d7f2e7',azure:'#dfeeff'}[article.track]
  return <svg viewBox="0 0 340 115" aria-hidden="true" style={{background:color}}>
    <Symbols id={article.id}/>
  </svg>
}
