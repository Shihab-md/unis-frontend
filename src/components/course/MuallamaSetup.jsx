import React,{useState,useEffect} from "react";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../i18n/LanguageContext";
import { pathwayText } from "../../i18n/muallama";
import { getBaseUrl } from "../../utils/CommonHelper";
import { getAcademicYearsFromCache } from "../../utils/AcademicYearHelper";
import { getCoursesFromCache } from "../../utils/CourseHelper";

export default function MuallamaSetup({course,id}) {
  const {user}=useAuth();
  const {language,tr}=useLanguage();
  const [move,exit,,,enable]=pathwayText(language);
  const [active,setActive]=useState(null);
  const [choices,setChoices]=useState([]);
  const [destination,choose]=useState("");
  const [confirm,type]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const allowed=user?.role==="superadmin" && course.name?.trim().toLowerCase()==="muallama" &&
    course.type==="Deeniyath Education" && Number(course.years)===3;
  useEffect(()=>{
    if (!allowed) return;
    let live=true;
    Promise.all([getCoursesFromCache(),getAcademicYearsFromCache()]).then(([cs,ys])=>{
      if (!live) return;
      const years=(ys||[]).filter(y=>y.active==="Active");
      setActive(years.length===1 ? years[0] : null);
      setChoices((cs||[]).filter(c=>c.name?.trim().toLowerCase()==="muballiga" &&
        c.type==="Deeniyath Education" && c.years===3 && !c.muallamaSource));
    }).catch(()=>{if(live)setError("Reload course settings.");});
    return ()=>{live=false;};
  },[allowed,id]);
  if (!allowed) return null;
  const apply=async()=>{
    if (busy || !destination || !active || confirm!=="MUALLAMA-9") return;
    setBusy(true);
    try {
      const {data}=await axios.post(String(await getBaseUrl())+"course/"+id+"/muallama",
        {destination,effectiveYear:active._id,confirm},
        {headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
      if (!data.success) throw new Error(data.error);
      window.location.reload();
    } catch(e) {setError(e.response?.data?.error||e.message); setBusy(false);}
  };
  return <details className="rounded border bg-white p-3 mb-4">
    <summary className="cursor-pointer font-semibold">{enable} · Muallama 3 → 9</summary>
    <p>{tr("Academic Year")}: {active?.acYear || "—"} · Muallama 3 / 6 / 9 ≡ Muballiga 1 / 2 / 3</p>
    <p>{move}: 3 → 2, 6 → 3 · {exit}: 3, 6</p>
    <p>One-time change for new and unfinished active students. Prior completions stay closed.
    Review the audit and certificate template first. Unsaved edits will be lost.</p>
    <label>Muballiga <select value={destination} onChange={e=>{choose(e.target.value);type("");}}>
      <option value="">—</option>{choices.map(c=><option key={c._id} value={c._id}>{c.code} · {c.name} · ₹{c.fees}</option>)}
    </select></label>
    <label className="block my-2">Type MUALLAMA-9 <input className="border p-1" value={confirm} onChange={e=>type(e.target.value)} /></label>
    {error && <div role="alert">{error}</div>}
    <button type="button" onClick={apply} disabled={busy || !active || !destination || confirm!=="MUALLAMA-9"}
      className="rounded bg-teal-800 text-white p-2 disabled:opacity-50">{enable}</button>
  </details>;
}
