import {readFileSync} from 'node:fs'
import {parse,tokenizer} from 'acorn'
import {compileArt} from "./postprocess.mjs"
import {createCanvas,GlobalFonts} from '@napi-rs/canvas'
const font='LxgwMunhaeMono'
for(const weight of ['Light','Regular','Medium']){
 if(!GlobalFonts.registerFromPath('fonts/'+weight+'.woff2',font))throw Error('Missing '+weight)
}
const options={ecmaVersion:'latest'}
const colors={base:'#e0e0e6',keyword:'#c5a5f4',string:'#e8c7a2',number:'#adc6ff',comment:'#90909d',function:'#8ccde9',op:'#b3b3c0'}
const measure=createCanvas(1,1).getContext('2d')
measure.font='400 32px '+font
function highlight(source){
 const types=[]
 const tokens=tokenizer(source,{...options,onComment:(_,v,s,e)=>types.push([s,e,'comment'])})
 for(const token of tokens){
   const {type,start,end}=token
   const kind=type.keyword?'keyword':type.label==='num'?'number':type.label==='string'?'string':type.label==='name'?(/^\s*\(/.test(source.slice(end,end+8))?'function':'base'):'op'
   types.push([start,end,kind])
 }
 const ink=Array(source.length).fill(colors.base)
 for(const [s,e,k] of types)ink.fill(colors[k],s,e)
 const lines=[]
 let pos=0
 for(const [i,line] of source.split('\n').entries()){
   let row={num:i+1,spans:[]},x=0
   for(let j=0;j<line.length;j++){
     const ch=line[j],w=measure.measureText(ch).width
     if(x+w>943){lines.push(row);row={num:'',spans:[]};x=0}
     const color=ink[pos+j],last=row.spans.at(-1)
     if(last&&last.color===color)last.text+=ch
     else row.spans.push({text:ch,color,x})
     x+=w
   }
   lines.push(row);pos+=line.length+1
 }
 return lines
}
export function prepare(work,live,audio,art){
 const [width,height]=live.match(/<canvas width="(\d+)" height="(\d+)"/).slice(1)
 const result=compileArt(art,work.slug)
 const {cols,rows,active,count,step,stable,alphabet,packed}=result
 const fps=work.fps??15
 if(count!==fps*(work.seconds??30)||cols*6!=width||rows*12!=height)
   throw Error('Recording dimensions or duration changed: '+work.slug)
 const accents=art.frames.some(frame=>frame.extra.length)
 const config={
   TITLE:work.title.replace(/[\r\n]/g,' '),NAME:JSON.stringify(work.title),
   REPEATS:result.repeats.toLocaleString("ko-KR"),SLUG:work.slug,COLS:cols,ROWS:rows,ACTIVE:active,COUNT:count,FPS:fps,STEP:step,ALPHABET:alphabet,
   SYMBOL_DECODE:stable?'  // 모든 장면에서 글자 위치와 종류가 같습니다.':
     '  expand(symbols, size, 1, (before, change) => before ^ change)',
   LETTER_AT:stable?'    const letterAt = cell => first[cell]':
     `    const shift = size + (frame - 1) * active
    const letterAt = cell =>
      frame ? symbols[shift + offsets[cell]] : first[cell]`,
   COLOR_NOTE:step===1?'매 장면마다 기록한 잉크 색을 읽습니다.':
      step+'장 간격으로 기록한 두 색 사이를 부드럽게 잇습니다.',
   ACCENTS:accents?`    // 격자 사이를 지나는 글자는 기울기와 위치까지 복원합니다.
    pen.save()
    for (const [text, color, alpha, px, ...matrix] of extras[frame]) {
      pen.setTransform(...matrix)
      pen.globalAlpha = alpha / 255
      pen.fillStyle = color
      pen.font = 'bold ' + px + 'px monospace'
      pen.fillText(text, 0, 0)
    }
    pen.restore()`:'',
 }
 const template=(work.attribution?'// '+work.attribution+'\n':'')+readFileSync('scripts/standalone.js','utf8')
 const emit=fields=>template.replace(/__([A-Z_]+)__/g,(_,key)=>{
   if(!(key in fields))throw Error('Missing field '+key)
   return fields[key]
 })
 const js=emit({...config,SCORE:JSON.stringify(packed),AUDIO:JSON.stringify('data:audio/mp4;base64,'+audio)})
 parse(js,options)
 if(/<\/script/i.test(js)||Buffer.byteLength(js)>=25*1024*1024)throw Error('Invalid bundle '+work.slug)
 const display=emit({...config,SCORE:'"… 압축한 문자와 잉크 …"',AUDIO:'"… 음향 …"'})
 const lines=highlight(display.trimEnd())
 const numbered=lines.filter(row=>row.num)
 if(numbered.length!==js.trimEnd().split('\n').length||numbered.some((row,i)=>row.num!==i+1))throw Error('Missing code lines '+work.slug)
 console.log(work.slug,numbered.length,'source lines /',lines.length,'display rows')
 // The studio still exhibits the live original beside the postprocessed listing.
 const source=readFileSync(work.scene,'utf8').split('let playing=')[0]
 return {js,source,lines,height,width}
}
