'use client'
import {useState,useRef} from 'react'

export default function Prompt({text,photo}){
 const [status,setStatus]=useState('')
 const body=useRef(null)
 async function copy(){
   try{
     await navigator.clipboard.writeText(text)
     setStatus('복사했어요')
   }catch{
     const range=document.createRange()
     range.selectNodeContents(body.current)
     const selection=window.getSelection()
     selection.removeAllRanges()
     selection.addRange(range)
     setStatus('선택한 글을 직접 복사해 주세요')
   }
 }
 return <details className="prompt" id="prompt" onToggle={()=>setStatus('')}>
   <summary>{photo?'사진 기반 ASCII 제작 프롬프트':'이미지 프롬프트'}</summary>
   <p ref={body}>{text}</p>
   <div><span role="status">{status}</span><button onClick={copy}>프롬프트 복사</button></div>
 </details>
}
