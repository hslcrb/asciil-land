// __TITLE__
// 실행 방법: node __SLUG__.js 를 실행하고 생성된 HTML을 브라우저에서 엽니다.
// 빈 HTML에서 이 파일을 일반 script로 불러와도 됩니다. 인터넷은 필요 없습니다.
;(async function playScene(){
  if(typeof document === "undefined"){
    const fs = await import("node:fs")
    const script = fs.readFileSync(process.argv[1], "utf8")
    const page = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body><script>' + script + '</scr' + 'ipt>'
    let filename="__SLUG__.html"
    for(let copy=2;fs.existsSync(filename);copy++){
      filename="__SLUG__-"+copy+".html"
    }
    fs.writeFileSync(filename,page,{flag:"wx"})
    console.log(filename)
    return
  }

  if(!document.body)await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}))
  document.title = "__TITLE__"
  document.body.style.cssText="margin:0;background:#09090a;color:#ddd;display:grid;place-items:center;min-height:100svh"
  document.body.innerHTML='<main><canvas width="__W__" height="__H__" style="display:block;max-width:100vw;max-height:calc(100svh - 65px);width:auto;height:auto"></canvas><div style="display:flex;gap:12px;padding:10px"><button>정지</button><input type="range" aria-label="재생 위치" min="0" max="__SECONDS__" value="0" step="0.01" style="flex:1;min-width:0"><input type="range" aria-label="음량" min="0" max="1" value="0" step="0.01" style="width:20%"></div><audio loop muted></audio></main>'

  __SCENE__

  // 음향을 재생 시계로 사용하면 탐색 막대를 움직여도 화면이 맞춰집니다.
  const player = document.querySelector("audio")
  player.src = embeddedSound()
  player.volume = 0
  const input=embeddedImage()
  if(typeof input==='string' && input.startsWith('data:')){
    const photo = new Image()
    photo.src=input
    await photo.decode()
    build(photo)
  }else{
    build(input)
  }
  let lastFrame = -1
  const [seek,volume]=document.querySelectorAll("input")
  const pauseButton=document.querySelector("button")
  let active=true
  let clockStart=performance.now()
  let seconds=0

  function syncSound(){
    clockStart=performance.now()-seconds*1000
    if(player.readyState)player.currentTime=seconds
    if(active && player.volume>0)player.play().catch(()=>{})
    else player.pause()
  }
  seek.oninput=()=>{seconds=Number(seek.value);syncSound()}
  volume.oninput=()=>{
    player.volume=Number(volume.value)
    player.muted=player.volume===0
    syncSound()
  }
  pauseButton.onclick=()=>{
    active=!active
    pauseButton.textContent=active?'정지':'재생'
    syncSound()
  }

  // 소리가 꺼져 있어도 브라우저의 재생 제한과 무관하게 화면은 움직입니다.
  function refresh(){
    if(active){
      const clock=player.paused?(performance.now()-clockStart)/1000:player.currentTime
      seconds=clock%__SECONDS__
      seek.value=seconds
    }
    const frameIndex=Math.floor(seconds*__FPS__)
    if(frameIndex!==lastFrame){
      const moment=frameIndex/__FPS__
      paint(moment,moment,1)
      lastFrame=frameIndex
    }
    requestAnimationFrame(refresh)
  }
  refresh()

})()

// 아래는 원본을 읽어 만든 입력 자료와 소리입니다. 장면 편집은 위에서 합니다.
function embeddedImage(){return __IMAGE__}
function embeddedSound(){return "__AUDIO__"}
