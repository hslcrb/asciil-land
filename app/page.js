'use client'
import WorkTitle from './WorkTitle'
import {useEffect,useState} from 'react'
import Credits from './Credits'
import initial from '../works.json'

export default function Gallery(){
 const [works,setWorks]=useState(initial)
 useEffect(()=>{
   const controller=new AbortController()
   async function refresh(){
     if(document.hidden)return
     try{
       const response=await fetch('/works.json',{cache:'no-store',signal:controller.signal})
       if(!response.ok)return
       const next=await response.json()
       if(Array.isArray(next)&&next.every(w=>/^[a-z0-9-]+$/.test(w.slug)&&w.title&&w.cover))setWorks(next)
     }catch{/* Retain the last complete catalog when offline. */}
   }
   refresh()
   const interval=setInterval(refresh,60000)
   document.addEventListener('visibilitychange',refresh)
   return ()=>{controller.abort();clearInterval(interval);document.removeEventListener('visibilitychange',refresh)}
 },[])
 return <div className="gallery">{works.map(w=><a className={'card '+(w.layout||'')} href={'/'+w.slug+'/'} key={w.slug}>
 <img src={'/'+w.cover} alt={w.alt||''}/><div className="caption"><div><WorkTitle name={w.title}/><p>{w.line}</p></div>
 <span className="start">▶　{w.seconds??30}초</span></div><Credits work={w} compact/></a>)}</div>
}
