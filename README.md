# 미래에서 온 엽서

먼 훗날 기억하게 될 한여름 오후를, 오늘 미리 꺼내 본다면.

![숲길 끝 붉은 우체통과 푸른 바다의 문자 풍경](preview.jpg)

[움직이는 엽서 내려받기](https://raw.githubusercontent.com/hslcrb/asciil-land/main/postcard.html) · [문자 원본](summer.txt) · [개발기](DEVLOG.md)

postcard.html을 저장한 뒤 브라우저에서 열면 된다. 코드가 보이면 Ctrl+S로 저장한다. 외부 통신이나 설치가 필요 없다.

- 화면을 눌러 2배, 4배로 확대하고 드래그로 이동한다. 한 번 더 누르면 돌아온다.
- 바람을 0으로 낮추면 잎은 멈추고 파도만 흐른다. 동작 줄이기가 켜진 기기에서는 재생을 눌러 시작한다.
- 4K PNG는 전체 장면을 3840 × 2160으로 저장한다. TXT는 색과 공중의 잎을 제외한 640 × 180 문자 격자다. 고정폭 글꼴과 줄 바꿈 해제로 감상한다.

개발할 때는 index.html을 연다. source.js는 샘플 이미지, summer.js는 렌더러다. 배포용 postcard.html은 두 스크립트를 index.html에 인라인으로 삽입한 파일이다.
