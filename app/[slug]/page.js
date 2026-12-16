import WorkTitle from '../WorkTitle'
import Credits from '../Credits'
import Prompt from '../Prompt'
import works from '../../public/works.json'
export function generateStaticParams(){return works.map(({slug})=>({slug}))}
export default async function Work({params}){
 const {slug}=await params
 const work=works.find(w=>w.slug===slug)
 const asset=work.asset
 return <article className={work.layout||''}>
 <div className="bar"><a href="/">← 목록</a><WorkTitle name={work.title}/>
 <a className="save" href={'/downloads/'+slug+'.html'} download={slug+'.html'} aria-label="독립 HTML 저장" title="독립 HTML 저장">
 <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M3 3h14l4 4v14H3zM7 3v6h9V3M7 21v-8h10v8M13 5v2"/></svg></a></div>
 <div className="players">
 <div><iframe src={'/frames/'+slug+'/'} title={work.title} allow="autoplay; fullscreen" allowFullScreen/>
 <footer><a href={'/live/'+slug+'/'}>인터랙티브 원본 ↗</a><a download href={'/'+slug+'.mp4'}>↓ MP4</a></footer></div>
 <div><iframe src={'/frames/'+slug+'-studio/'} title={work.title+' 세로 영상'} allow="autoplay; fullscreen" allowFullScreen/>
 <footer><a href={'/studio/'+slug+'.html'}>인터랙티브 ↗</a><a download href={'/'+slug+'-studio.mp4'}>↓ MP4</a></footer></div>
 </div>
 <Credits work={work}/>
 {work.photoUrl&&<p className="photo-credit"><a href={work.photoUrl}>HL7626 · tjdarmstadt</a> · <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a> · 기체 방향과 조명, 배경을 재구성한 비공식 헌정작</p>}
 {work.sky&&<details className="original"><summary>매직아워 하늘</summary><a download href={work.sky}><img src={work.sky} loading="lazy" alt="금빛 수평선과 짙은 남색 하늘"/>↓ 하늘 PNG 저장</a></details>}
 <section className="editions">
 <div><a download href={'/code/'+slug+'.js'}>↓ JavaScript</a><a download href={'/studio/'+slug+'.html'}>↓ 세로 HTML</a></div>
 <p>파일을 저장한 폴더에서 <code>node {slug}.js</code>를 실행한 뒤 <code>{slug}.html</code>을 열면 오프라인으로 재생됩니다.</p>
 </section>
 {asset&&<details className="original"><summary>원본 이미지와 EXIF</summary>
 <a href={asset.path}><img loading="lazy" src={asset.path} alt={work.title+' 원본'}/></a>
 <p>{asset.width} × {asset.height}　·　{asset.path.split('.').pop().toUpperCase()}　·　{Math.round(asset.size/1024)} KB</p>
 <h3>EXIF</h3>{asset.exif.length?<dl>{asset.exif.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{String(v)}</dd></div>)}</dl>:<p>원본 파일에 EXIF 촬영 정보가 없습니다.</p>}
 <a download href={asset.path}>↓ 원본 저장</a></details>}
 {work.illustration&&<details className="original"><summary>{work.illustrationLabel||'사진을 바탕으로 그린 은하수 원화'}</summary>
 <a href={work.illustration}><img loading="lazy" src={work.illustration} alt={work.alt}/></a>
 <a download href={work.illustration}>↓ {work.illustrationLabel?'재구성 이미지':'생성 원화'} PNG 저장</a></details>}
 <div className="credits">{work.origin&&<p>{work.origin} · {work.layout==='flight'?'2880 × 3840':'3840 × 2880'}</p>}<p>작가 제공 크레딧 · {work.credit}</p></div>
 <Prompt text={work.prompt} photo={!!work.origin}/>
 </article>
}
