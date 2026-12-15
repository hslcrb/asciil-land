import works from '../works.json'
export default function Gallery(){
 return <div className="gallery">{works.map(w=><a className="card" href={'/'+w.slug+'/'} key={w.slug}>
 <img src={'/'+w.cover} alt=""/><div className="caption"><div><h1>{w.title}</h1><p>{w.line}</p></div>
 <span className="start">▶　{w.seconds??30}초</span></div></a>)}</div>
}
