import './style.css'
export const metadata={title:'ASCII LAND · 움직이는 엽서',description:'문자로 그린 풍경과 소리'}
export default function Layout({children}){
 return <html lang="ko"><body><main><header><a href="/" className="brand"><b>⁂</b> ASCII LAND</a><span>움직이는 엽서</span></header>{children}</main></body></html>
}
