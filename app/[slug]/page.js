import Prompt from '../Prompt'
import works from '../../public/works.json'
export function generateStaticParams(){return works.map(({slug})=>({slug}))}
export default async function Work({params}){
 const {slug}=await params
 const work=works.find(w=>w.slug===slug)
 const asset=work.asset
 return <article className={work.layout||''}>
 <div className="bar"><a href="/">← 목록</a><h1>{work.title}</h1>
 <a className="save" href={'/downloads/'+slug+'.html'} download={slug+'.html'} aria-label="독립 HTML 저장" title="독립 HTML 저장">
 <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M3 3h14l4 4v14H3zM7 3v6h9V3M7 21v-8h10v8M13 5v2"/></svg></a></div>
 <iframe src={'/frames/'+slug+'/'} title={work.title} allow="autoplay; fullscreen" allowFullScreen/>
 <footer><a href={'/live/'+slug+'/'}>{work.layout==='portrait'?'세로':'4K'} 인터랙티브 원본 ↗</a><a download href={'/'+slug+'.mp4'}>↓ MP4 저장</a></footer>
 <section className="editions">
 <h2>영상과 코드 <small>9 : 16</small></h2>
 <div><a className="studio" href={'/studio/'+slug+'.html'}>인터랙티브 감상 ↗</a>
 <a href={'/'+slug+'-studio.mp4'}>세로 영상 보기 ↗</a></div>
 <div><a download href={'/'+slug+'-studio.mp4'}>↓ MP4</a><a download href={'/studio/'+slug+'.html'}>↓ HTML</a>
 <a download href={'/code/'+slug+'.js'}>↓ JavaScript</a><a download href={'/code/'+slug+'.py'}>↓ Python</a></div>
 <details><summary>Python 재생 방법</summary><p>Python 3에서 <code>python {slug}.py</code>로 문자 격자를 재생합니다. <code>--check</code>로 전체 프레임을 검증합니다. 색상은 FFmpeg와 기본 MP4를 준비해 <code>--color {slug}.mp4</code>를 추가하세요. 음향과 전체 효과를 재생성하는 <code>--render</code>는 저장소와 Node.js가 필요합니다.</p></details>
 </section>
 {asset&&<details className="original"><summary>원본 이미지와 EXIF</summary>
 <a href={asset.path}><img loading="lazy" src={asset.path} alt={work.title+' 원본'}/></a>
 <p>{asset.width} × {asset.height}　·　{asset.path.split('.').pop().toUpperCase()}　·　{Math.round(asset.size/1024)} KB</p>
 <h3>EXIF</h3>{asset.exif.length?<dl>{asset.exif.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{String(v)}</dd></div>)}</dl>:<p>원본 파일에 EXIF 촬영 정보가 없습니다.</p>}
 <a download href={asset.path}>↓ 원본 저장</a></details>}
 <div className="credits">{work.origin&&<p>{work.origin} · 3840 × 2880</p>}<p>작가 제공 크레딧 · {work.credit}</p></div>
 <Prompt text={work.prompt} photo={!!work.origin}/>
 </article>
}
