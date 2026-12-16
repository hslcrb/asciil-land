import {readFileSync} from 'node:fs'
import {parse,tokenizer} from 'acorn'
import {format} from 'prettier'
import {createCanvas,GlobalFonts} from '@napi-rs/canvas'
const font='LxgwMunhaeMono'
for(const weight of ['Light','Regular','Medium']){
 if(!GlobalFonts.registerFromPath('fonts/'+weight+'.woff2',font))throw Error('Missing '+weight)
}
const notes={
 clearance:'지붕과 외벽에서 얼마나 떨어진 하늘인지 계산합니다.',
 sample:'이웃한 네 칸의 색을 섞어 구름이 한 칸보다 작게 움직여도 부드럽게 보입니다.',
 draw:'글자 모양에 해당하는 농도만큼 각 색을 밝힙니다.',
 stamp:'글자 하나가 차지하는 여섯 열과 열두 행을 채웁니다.',
 powerCar:'앞 유리와 전조등, 차체의 색을 문자로 읽을 단면에 그립니다.',
 walker:'걸음마다 발이 땅에 닿는 동안 무릎을 굽히고 팔을 반대로 흔듭니다.',
 stroke:'두 관절 사이에 놓인 문자 중 난간에 가리지 않은 칸만 바꿉니다.',
 surface:'작은 작업용 캔버스에서 글자와 열차의 모양을 미리 계산합니다.',
 cell:'한 칸의 바탕색과 글자의 밝기를 따로 정합니다.',
 breeze:'속도가 다른 두 바람을 겹쳐 잎마다 다른 궤적을 만듭니다.',
 gust:'세 번의 돌풍이 지나가는 순간을 머리카락과 풀잎에 공유합니다.',
 skyline:'언덕의 높이를 따라 하늘과 풀밭을 나눕니다.',
 arc:'무지개 가까이에서는 구름의 이동량을 줄입니다.',
 tail:'꼬리가 크게 흔들리는 두 순간 사이에는 움직임을 작게 유지합니다.',
 drift:'높이에 따라 바람을 다르게 적용합니다.',
 mix:'처음과 끝이 이어지도록 시간차를 둔 두 흐름을 섞습니다.',
 nose:'남은 거리를 줄여 열차가 정차할 때 속도가 서서히 낮아집니다.',
 glint:'열차 위로 천장 조명이 스치는 위치를 계산합니다.',
 sparkle:'파도의 위상과 반사광이 겹치는 칸에서만 윤슬을 밝힙니다.',
 wave:'주기가 다른 두 물결이 겹치며 수면의 높이를 바꿉니다.',
 post:'우체통에 해당하는 구역은 바람이 불어도 흔들리지 않습니다.',
 roof:'선로의 원근에 맞춰 차체 위쪽의 위치를 정합니다.',
 build:'재생 전에 한 번만 입력 자료를 읽고 문자 모양을 준비합니다.',
 paint:'시작 후 지난 시간을 초 단위로 받아 한 장면을 그립니다.'
}
const options={ecmaVersion:'latest'}
function explain(source){
 const additions=[]
 function visit(node){
  if(!node||typeof node!=='object')return
  const fn=node.type==='FunctionDeclaration',decl=node.type==='VariableDeclaration'
  if(fn||decl){
   const name=fn?node.id.name:node.declarations[0].id.name
   const indent=source.slice(source.lastIndexOf('\n',node.start-1)+1,node.start)
   if(notes[name]&&/^\s*$/.test(indent)&&!(name==='roof'&&decl&&node.declarations[0].init?.type==='ArrayExpression'))
     additions.push([node.start,'// '+notes[name]+'\n'+indent])
  }
  for(const child of Object.values(node))if(child&&typeof child==='object')visit(child)
 }
 visit(parse(source,options))
 for(const [at,note] of additions.reverse())source=source.slice(0,at)+note+source.slice(at)
 return source
}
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
export async function prepare(work,live,audio){
 const raw=readFileSync(work.scene,'utf8').split('let playing=')[0]
 const [width,height]=live.match(/<canvas width="(\d+)" height="(\d+)"/).slice(1)
 const config={TITLE:work.title,SLUG:work.slug,W:width,H:height,SECONDS:work.seconds??30,FPS:work.fps??15,SCENE:raw}
 const template=readFileSync('scripts/standalone.js','utf8').replace(/__([A-Z]+)__/g,(m,key)=>config[key]??m)
 const layout=await format(template,{parser:'babel',printWidth:55,semi:false,singleQuote:true})
 const explained=explain(layout)
 const image=readFileSync(work.image,'utf8').split('source=')[1].trim().slice(0,-1)
 const js=explained.replace('__IMAGE__',()=>image).replace(/['"]__AUDIO__['"]/,()=>JSON.stringify('data:audio/mp4;base64,'+audio))
 parse(js,options)
 if(js.includes('__AUDIO__')||js.includes('__IMAGE__')||/<\/script/i.test(js))throw Error('Incomplete bundle '+work.slug)
 // Preserve every line number. Only the binary payloads get a short legend.
 const display=explained.trimEnd().replace('__IMAGE__','"… 이미지 데이터 …"').replace('__AUDIO__','… 음향 데이터 …')
 const lines=highlight(display)
 const numbered=lines.filter(row=>row.num)
 if(numbered.length!==js.trimEnd().split('\n').length||numbered.some((row,i)=>row.num!==i+1))throw Error('Missing code lines '+work.slug)
 console.log(work.slug,numbered.length,'source lines /',lines.length,'display rows')
 return {js,source:explain(raw),lines,height,width}
}
