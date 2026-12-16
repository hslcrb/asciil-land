# ASCII LAND

[갤러리](https://asciiland.rhee.life/) · [미래에서 온 엽서](https://asciiland.rhee.life/postcard/) · [비가 그친 자리](https://asciiland.rhee.life/rainbow/) · [개발기](DEVLOG.md)

카드를 열면 무음으로 시작한다. 음량을 올려 파도를 듣고 우측 상단 디스켓으로 오프라인 HTML을 저장할 수 있다. MP4는 플레이어 아래에서 받는다.

Node 24와 Linux x64에서 npm ci 후 npm run build로 out을 만든다. npm run dev 전에 node scripts/build.mjs로 미디어를 생성한다. Workers Builds가 main에서 npm run build 후 npx wrangler deploy를 실행한다.

works.json에 작품을 등록한다. scene은 summer.js의 build와 paint 인터페이스 및 재생부 구분을 따르고 image는 source.js 형식의 내장 이미지다. 기본 30초, MP4 1080p 15fps. 빌드 결과는 Git에 커밋하지 않는다.

## 기존 인터랙티브 판

# 미래에서 온 엽서

먼 훗날 기억하게 될 한여름 오후를, 오늘 미리 꺼내 본다면.

![숲길 끝 붉은 우체통과 푸른 바다의 문자 풍경](preview.jpg)

[움직이는 엽서 내려받기](https://raw.githubusercontent.com/hslcrb/asciil-land/main/postcard.html) · [문자 원본](summer.txt) · [개발기](DEVLOG.md)

postcard.html을 저장한 뒤 브라우저에서 열면 된다. 코드가 보이면 Ctrl+S로 저장한다. 외부 통신이나 설치가 필요 없다.

- 화면을 눌러 2배, 4배로 확대하고 드래그로 이동한다. 한 번 더 누르면 돌아온다.
- 바람을 0으로 낮추면 잎은 멈추고 파도만 흐른다. 동작 줄이기가 켜진 기기에서는 재생을 눌러 시작한다.
- 4K PNG는 전체 장면을 3840 × 2160으로 저장한다. TXT는 색과 공중의 잎을 제외한 640 × 180 문자 격자다. 고정폭 글꼴과 줄 바꿈 해제로 감상한다.

개발할 때는 index.html을 연다. source.js는 샘플 이미지, summer.js는 렌더러다. 배포용 postcard.html은 두 스크립트를 index.html에 인라인으로 삽입한 파일이다.

## 작품 목록 갱신

빌드가 works.json을 공개 목록으로 내보낸다. 갤러리는 첫 화면, 탭 복귀, 활성 상태에서 60초마다 /works.json을 읽는다. 작품 파일과 경로는 main 배포가 끝나면 함께 열린다.

작품 페이지 아래 **이미지 프롬프트**를 펼치면 실제 요청을 정리한 한국어 문구를 복사할 수 있다. 새 작품을 등록할 때 works.json의 prompt에 최종 이미지 설명을 넣는다.

## 영상과 코드

[제작 일지](https://asciiland.rhee.life/journal/)는 DEVLOG.md에서 자동 생성한다. 그림은 docs/에 넣고 /docs/파일명으로 연결한다. 작품 원본은 originals/에 slug와 같은 이름으로 둔다. 공개하지 않을 작품은 원본을 커밋하지 않고 publishOriginal을 false로 설정한다.

Node 24와 Linux x64에서 npm ci 후 npm run build를 실행한다. 기본 영상과 9:16 영상을 한 페이지에서 볼 수 있다. 인터랙티브 HTML에는 폰트를 포함하고 다운로드용 JavaScript에는 완성된 ASCII 장면에서 추출한 문자와 색, 반복 구간, 소리를 담는다. 빌드에서 모든 프레임의 문자 배열을 복원해 SHA-256으로 대조한다. 용량에 따라 색은 인접한 기록 사이를 보간한다. 세로 HTML에서 스크롤 정지를 누르면 양끝까지 직접 읽을 수 있다.

예를 들어 빈 폴더에 busan.js를 저장하고 `node busan.js`를 실행한 뒤 생성된 busan.html을 연다. 같은 이름의 HTML이 이미 있으면 번호를 붙여 새 파일을 만든다. 인터넷 연결이나 패키지 설치는 필요 없다. 소리는 음량을 올려 시작한다.

코드용 글꼴은 LXGW WenKai Mono KR Light, Regular, Medium이다. [SIL OFL 1.1](fonts/OFL.txt)에 따라 원본 WOFF2를 포함한다. 글꼴 출처는 projectnoonnu/2604-1@1.1이다.

### 세로판 구도

가로 4:3은 광안대교의 초기 배치를 따릅니다. 396px 높이의 제목 아래 1080×810으로 전체 구도를 보여 줍니다. 세로가 가로보다 길 때만 제목 뒤까지 비율을 유지하며 채웁니다. `works.json`의 `studio`에 `anchorX`, `anchorY`(기본 0.5)로 잘릴 방향을 정하고, 작품 안에 문구가 나타날 때는 `handoff: [13.3, 14.5]`처럼 제목이 사라지는 구간을 초 단위로 지정합니다. MP4와 HTML 모두 `scripts/composition.mjs`의 배치와 그라데이션을 사용합니다.

작품 제목은 《 》 안에 부산단디고딕 한 줄로 표시합니다. 긴 제목은 폭에 맞춰 축소합니다. 영상 속 문구는 겹화살괄호만 제외하고 자유롭게 연출합니다.
