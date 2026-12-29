import React, {useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import axios from "axios";
import {getBaseUrl} from "../../utils/CommonHelper";
import {useLanguage} from "../../i18n/LanguageContext";
import {MAX,makeProof,proofText,uploadProof,fetchProof,hasProof,viewerHtml,proofFailure} from "./proofClient";

const action="rounded-md border border-teal-700 bg-white px-3 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-60";
const auth=()=>({Authorization:"Bearer "+localStorage.getItem("token")});
export const uploadSelected=(school,file)=>uploadProof(async(path,body)=>{
  const res=await axios.post((await getBaseUrl())+path,body,
    {timeout:120000,headers:{...auth(),"Content-Type":"text/plain"}});
  return res.data;
},school,file);
export function useProofText(){
  const {language}=useLanguage();
  return proofText(language);
}
function Overlay({close,title,children,wide=false}){
  const ref=useRef(null);
  useEffect(()=>{
    const node=ref.current;
    node.showModal();
    return ()=>node.close();
  },[]);
  return createPortal(<dialog ref={ref} aria-label={title}
    onCancel={e=>{e.preventDefault();close();}}
    style={{margin:"auto",width:wide?"100vw":"min(94vw, 650px)",maxWidth:"100vw",height:wide?"100dvh":"auto",maxHeight:wide?"100dvh":"94dvh"}}
    className="rounded-xl bg-white p-4 text-slate-800 shadow-xl backdrop:bg-slate-950/60">
    {children}
  </dialog>,document.body);
}
function Preview({file,batch,close}){
  const t=useProofText();
  const [html,setHtml]=useState(""),[error,setError]=useState(false),[wide,setWide]=useState(false);
  useEffect(()=>{
    let live=true;
    const controller=new AbortController();
    const get=async path=>(await axios.get((await getBaseUrl())+path,
      {headers:auth(),timeout:60000,signal:controller.signal})).data;
    Promise.all([import("./proofRenderer.mjs"),file || fetchProof(get,batch._id)])
      .then(([renderer,selected])=>{if(live)setHtml(viewerHtml(renderer.default,selected,t[14]));})
      .catch(e=>{if(live)setError(proofFailure(e,t,t[4],t[14]))});
    return ()=>{live=false;controller.abort()};
  },[file,batch?._id,t]);
  return <Overlay title={t[1]} close={close} wide={wide}>
    <div className="flex items-center gap-2 mb-3">
      <strong className="flex-1 min-w-0 truncate">{batch?.batchNo || file?.name}</strong>
      <button type="button" className={action} onClick={()=>setWide(!wide)}>{wide?t[8]:t[7]}</button>
      <button type="button" className={action} onClick={close}>{t[6]}</button>
    </div>
    {error?<p role="alert">{error}</p>:html?<iframe title={t[1]} sandbox="allow-scripts" referrerPolicy="no-referrer"
      className="w-full border" style={{height:wide?"calc(100dvh - 92px)":"68dvh"}} srcDoc={html}/>:<p aria-live="polite">…</p>}
  </Overlay>;
}
export function ViewProof({batch,file}){
  const [open,setOpen]=useState(false),t=useProofText();
  if(!file&&!hasProof(batch))return <span className="text-xs text-gray-500">{t[5]}</span>;
  return <>
    <button className={action} type="button" onClick={()=>setOpen(true)}>{file?t[1]:t[4]}</button>
    {open&&<Preview key={batch?._id||file.key} batch={batch} file={file} close={()=>setOpen(false)}/>}
  </>;
}
export function ProofPicker({file,setFile,disabled}){
  const [error,setError]=useState(false),[reading,setReading]=useState(false),t=useProofText();
  const input=useRef(null),live=useRef(true);
  useEffect(()=>{live.current=true;return ()=>{live.current=false}},[]);
  const choose=async e=>{
    const f=e.target.files?.[0];
    e.target.value="";
    if(!f)return;
    setFile(null);setError(false);setReading(true);
    try{
      if(!f.size || f.size>MAX)throw Error();
      const data=await new Promise((resolve,reject)=>{
        const r=new FileReader();
        r.onload=()=>resolve(String(r.result).split(",")[1]);
        r.onerror=r.onabort=reject;r.readAsDataURL(f);
      });
      if(live.current)setFile(makeProof(f.name,f.type,data));
    }catch{setError(true)}finally{setReading(false)}
  };
  return <div className="col-span-12 md:col-span-4 rounded-lg border border-teal-200 bg-white p-4 text-slate-800">
    <div className="mb-2 font-bold">{t[20]} * <small className="font-normal">JPG / PNG / PDF ≤ 5 MB</small></div>
    <input type="file" ref={input} hidden accept="image/jpeg,image/png,application/pdf" disabled={disabled||reading} onChange={choose}/>
    {file&&<div className="mb-2 flex items-center gap-2">
      {file.mime!=="application/pdf"&&<img alt="" className="w-14 h-14 rounded object-contain" src={"data:"+file.mime+";base64,"+file.data}/>}
      <span className="text-xs break-all">{file.name} ({Math.ceil(file.size/1024)} KB)</span>
    </div>}
    <div className="flex flex-wrap gap-2">
      {file&&<ViewProof file={file}/>}
      <button type="button" className={action} onClick={()=>input.current?.click()} disabled={disabled||reading}>{file?t[2]:t[0]}</button>
      {file&&<button type="button" className={action} disabled={disabled} onClick={()=>setFile(null)}>{t[3]}</button>}
    </div>
    {error?<div role="alert" className="text-red-700">{t[13]}</div>:<p className="text-xs mt-2">{reading?"…":t[12]}</p>}
  </div>;
}
export function ConfirmProof({review,busy,uploading,close,confirm}){
  const t=useProofText();
  const {file,school,mode,referenceNo,items,years}=review;
  const total=items.reduce((n,i)=>n+Math.round(i.amount*100),0)/100;
  const values=[school,years,mode,referenceNo||"–",items.length,"₹"+total.toLocaleString("en-IN",{maximumFractionDigits:2}),file.name];
  return <Overlay close={()=>{if(!busy)close()}} title={t[9]}>
    <h2 className="text-xl font-bold mb-3">{t[9]}</h2>
    <dl>{[24,23,22,21,17,18,20].map((n,i)=><div key={n} className="grid grid-cols-3 gap-3 border-b py-2">
      <dt>{t[n]}</dt><dd className="col-span-2 font-semibold break-words">{values[i]}</dd>
    </div>)}</dl>
    <div className="flex flex-wrap gap-2 mt-4">
      <ViewProof file={file}/>
      <button type="button" className={action} disabled={busy} onClick={close}>{t[11]}</button>
      <button type="button" className="rounded-md bg-teal-700 px-4 py-2 font-semibold text-white disabled:opacity-60"
        disabled={busy} onClick={confirm}>{busy?t[uploading?15:16]:t[10]}</button>
    </div>
  </Overlay>;
}
