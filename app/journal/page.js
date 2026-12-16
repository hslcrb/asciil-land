import fs from 'node:fs'
import {marked} from 'marked'
export const metadata={title:'제작 일지 · ASCII LAND'}
function entries(){
 const sections=fs.readFileSync('DEVLOG.md','utf8').replace(/^# .*\n/,'').split(/^## /m).filter(s=>s.trim())
 return sections.map((s,i)=>{
   const [heading,...body]=s.split('\n')
   const [,date,title]=heading.match(/^(?:(\d{4}\.\d{2}\.\d{2}) — )?(.+)$/)
   const md=body.join('\n')
   for(const [,img] of md.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g))
     if(!img.startsWith('/docs/')||!fs.existsSync('public'+img))throw Error('Missing journal figure '+img)
   const html=marked.parse(md,{renderer:new marked.Renderer()})
   if(/<script|javascript:|\son\w+=/i.test(html))throw Error('Unsafe journal markup')
   return {number:String(i+1).padStart(2,'0'),title,date,html}
 }).reverse()
}
export default function Journal(){
 const list=entries()
 return <div className="journal">
 <div className="mast"><div>ASCII LAND　 /　 EDITORIAL JOURNAL</div><h1>제작 일지<span>.</span></h1>
 <p>한 장의 사진이 움직이는 문자 풍경이 되기까지</p></div>
 <div className="reader"><nav aria-label="제작 일지 목차"><strong>CONTENTS　{list.length}</strong>
 {list.map(e=><a key={e.number} href={'#entry-'+e.number}><small>{e.number}</small>{e.title}</a>)}</nav>
 <div>{list.map(e=><section key={e.number} id={'entry-'+e.number}>
 <small>NO. {e.number}　 /　 {e.date||'STUDIO NOTES'}</small>
 <h2>{e.title}</h2><div dangerouslySetInnerHTML={{__html:e.html}}/>
 <a href="#top">목차로 ↑</a></section>)}</div></div></div>
}
