import './style.css'
export const metadata={title:'ASCII LAND · 움직이는 엽서',description:'문자로 그린 풍경과 소리'}
export default function Layout({children}){
 return <html lang="ko"><body><main id="top"><header><a href="/" className="brand"><b>⁂</b> ASCII LAND</a><a href="/journal/">제작 일지 ↗</a></header>{children}</main></body></html>
}
