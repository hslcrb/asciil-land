// __TITLE__ · node __SLUG__.js 실행 후 생성된 HTML을 엽니다.
// 완성된 __COUNT__장의 문자 그림에서 __ALPHABET__가지 문자를 찾았습니다.
;(async function replay() {
  if (typeof document === 'undefined') {
    const fs = await import('node:fs')
    const code = fs.readFileSync(process.argv[1], 'utf8')
    let file = '__SLUG__.html'
    for (let n = 2; fs.existsSync(file); n++)
      file = '__SLUG__-' + n + '.html'
    const html = '<!doctype html><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<body><script>' + code + '</scr' + 'ipt>'
    fs.writeFileSync(file, html, { flag: 'wx' })
    return console.log(file)
  }

  // 문자판과 재생 막대를 준비합니다.
  if (!document.body) await new Promise(done =>
    document.addEventListener('DOMContentLoaded', done))
  document.title = __NAME__
  document.body.style.cssText =
    'margin:0;background:#09090a;display:grid;place-items:center;min-height:100svh'
  document.body.innerHTML = '<main><canvas></canvas>' +
    '<div style="display:flex;gap:10px;padding:12px">' +
    '<button>정지</button><input type="range" aria-label="시간" style="flex:1;min-width:0">' +
    '<input type="range" aria-label="음량" style="width:22%"></div></main>'
  const canvas = document.querySelector('canvas')
  const pen = canvas.getContext('2d')
  const columns = __COLS__, rows = __ROWS__
  const size = columns * rows
  canvas.width = columns * 6
  canvas.height = rows * 12
  canvas.style.cssText = 'display:block;max-height:calc(100svh - 60px);max-width:100vw'

  // 처음 한 번만 문자, 잉크, 변하는 구간을 풉니다.
  async function unpack(text) {
    const binary = atob(text)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i)
    const stream = new Blob([bytes]).stream()
    const reader = new DecompressionStream('gzip')
    const data = await new Response(stream.pipeThrough(reader)).arrayBuffer()
    return new Uint8Array(data)
  }
  const [symbols, ink, strips, atlas, accents] =
    await Promise.all(score().map(unpack))
  const decode = data => JSON.parse(new TextDecoder().decode(data))
  const moving = decode(strips)
  const extras = decode(accents)
  const frames = __COUNT__, active = __ACTIVE__
  const step = __STEP__, fps = __FPS__
  const picture = pen.createImageData(canvas.width, canvas.height)
  const pixels = new Uint32Array(picture.data.buffer)

  // __ACTIVE__칸을 다시 그립니다. 나머지는 첫 장에서 한 번만 그립니다.
  const first = symbols.subarray(0, size)
  const initial = ink.subarray(0, 3 * size)
  const offsets = new Int32Array(size)
  let offset = 0
  for (const [start, end] of moving)
    for (let cell = start; cell < end; cell++)
      offsets[cell] = offset++

  // 첫 장과 이전 장의 차이로 원하는 시점에 바로 갈 수 있게 합니다.
  function expand(data, base, stride, merge) {
    let index = base
    while (index < data.length) {
      for (let channel = 0; channel < stride; channel++) {
        for (const [start, end] of moving) {
          for (let cell = start; cell < end; cell++) {
            const prev = index < base + stride * active
              ? channel * size + cell : index - stride * active
            data[index] = merge(data[prev], data[index])
            index++
          }
        }
      }
    }
  }
__SYMBOL_DECODE__
  expand(ink, size * 3, 3, (before, change) => before + change)

  // __COLOR_NOTE__
  function tone(cell, channel, frame) {
    if (!frame) return initial[channel * size + cell]
    const key = Math.floor(frame / step)
    const place = channel * active + offsets[cell]
    const next = 3 * (size + key * active) + place
    const left = key ? ink[next - 3 * active] : initial[channel * size + cell]
    if (frame % step === 0) return left
    const span = Math.min(step, frames - 1 - key * step)
    return Math.round(left + (ink[next] - left) * (frame % step) / span)
  }

  // 글자 틀 하나는 가로 6칸, 세로 12칸입니다.
  const glyphArea = 6 * 12
  const palettes = 128 * glyphArea
  const styleMap = palettes + 2 * 65536
  function stamp(cell, stencil, frame) {
    const red = tone(cell, 0, frame)
    const green = tone(cell, 1, frame)
    const blue = tone(cell, 2, frame)
    const row = Math.floor(cell / columns)
    const origin = row * 12 * canvas.width + (cell % columns) * 6
    const style = atlas[styleMap + cell]
    const palette = palettes + style * 65536
    for (let y = 0; y < 12; y++) {
      for (let x = 0; x < 6; x++) {
        const shade = palette + atlas[stencil + 6 * y + x] * 256
        pixels[origin + y * canvas.width + x] = 0xff000000 |
          atlas[shade + red] | atlas[shade + green] << 8 |
          atlas[shade + blue] << 16
      }
    }
  }

  // 같은 글자가 이어지는 __REPEATS__곳에서 틀을 재사용합니다.
  function drawStrip(start, end, frame) {
__LETTER_AT__
    for (let cell = start; cell < end;) {
      const symbol = letterAt(cell)
      const stencil = symbol * glyphArea
      do {
        stamp(cell, stencil, frame)
        cell++
      } while (cell < end && letterAt(cell) === symbol)
    }
  }

  for (let row = 0; row < rows; row++)
    drawStrip(row * columns, (row + 1) * columns, 0)

  function drawFrame(frame) {
    for (const [start, end] of moving)
      drawStrip(start, end, frame)
    pen.putImageData(picture, 0, 0)
__ACCENTS__
  }

  // 음량이 0일 때도 시계는 흐릅니다.
  const [seek, volume] = document.querySelectorAll('input')
  const button = document.querySelector('button')
  const sound = new Audio(soundtrack())
  sound.loop = true
  seek.max = frames / fps
  volume.max = 1
  seek.step = volume.step = 0.01
  seek.value = volume.value = sound.volume = 0
  let playing = true, last = -1, time = 0
  let start = performance.now()
  function sync() {
    start = performance.now() - time * 1000
    if (sound.readyState) sound.currentTime = time
    if (playing && sound.volume) sound.play().catch(() => {})
    else sound.pause()
  }
  seek.oninput = () => { time = Number(seek.value); sync() }
  volume.oninput = () => { sound.volume = Number(volume.value); sync() }
  button.onclick = () => {
    playing = !playing
    button.textContent = playing ? '정지' : '재생'
    sync()
  }
  function tick(now) {
    if (playing) {
      const clock = sound.paused ? Math.max(0, now - start) / 1000 : sound.currentTime
      time = clock % (frames / fps)
      seek.value = time
    }
    const frame = Math.min(frames - 1, Math.floor(time * fps))
    if (last !== frame) drawFrame(frame)
    last = frame
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
})()

// 압축한 문자 악보와 소리
function score() { return __SCORE__ }
function soundtrack() { return __AUDIO__ }
