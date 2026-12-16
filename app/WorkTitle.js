'use client'
import {useEffect,useRef} from 'react'

export default function WorkTitle({name}){
 const ref=useRef(null)
 useEffect(()=>{
   const h=ref.current
   const fit=()=>{
     h.style.removeProperty('font-size')
     const size=parseFloat(getComputedStyle(h).fontSize)
     if(h.clientWidth && h.scrollWidth>h.clientWidth)
       h.style.fontSize=size*(h.clientWidth-1)/h.scrollWidth+'px'
   }
   const observer=new ResizeObserver(fit)
   observer.observe(h.parentElement)
   fit()
   document.fonts.ready.then(()=>{if(h.isConnected)fit()})
   return ()=>observer.disconnect()
 },[name])
 return <h1 ref={ref}>{'《'+name+'》'}</h1>
}
