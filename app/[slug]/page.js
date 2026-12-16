import Prompt from '../Prompt'
import works from '../../works.json'
export function generateStaticParams(){return works.map(({slug})=>({slug}))}
export default async function Work({params}){
 const {slug}=await params
 const work=works.find(w=>w.slug===slug)
 return <article className={work.layout||''}>
 <div className="bar"><a href="/">← 목록</a><h1>{work.title}</h1>
 <a className="save" href={'/downloads/'+slug+'.html'} download={slug+'.html'} aria-label="독립 HTML 저장" title="독립 HTML 저장">
 <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M3 3h14l4 4v14H3zM7 3v6h9V3M7 21v-8h10v8M13 5v2"/></svg></a></div>
 <iframe src={'/frames/'+slug+'/'} title={work.title} allow="autoplay; fullscreen" allowFullScreen/>
 <footer><a href={'/live/'+slug+'/'}>{work.layout==='portrait'?'세로':'4K'} 인터랙티브 원본 ↗</a><a download href={'/'+slug+'.mp4'}>↓ MP4 저장</a></footer>
 <div className="credits">{work.origin&&<p>{work.origin} · 3840 × 2880</p>}<p>작가 제공 크레딧 · {work.credit}</p></div>
 <Prompt text={work.prompt} photo={!!work.origin}/>
 </article>
}
