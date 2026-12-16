import './style.css'
export const metadata={title:'ASCII LAND · 움직이는 엽서',description:'문자로 그린 풍경과 소리'}
export default function Layout({children}){
 return <html lang="ko"><body><main id="top"><header><a href="/" className="brand">작품 목록</a><a href="/journal/">제작 일지</a></header>{children}<div className="typecredit">제목 서체　<a href="https://www.busan.go.kr/bhbusan/view">부산광역시 부산단디고딕</a>　<a href="/fonts/Busan-LICENSE.txt">공공누리 제1유형</a>　<a href="/fonts/Fraunces-OFL.txt">영상 속 문구　Fraunces · SIL OFL 1.1</a></div></main></body></html>
}
