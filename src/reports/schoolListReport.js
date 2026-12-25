import {schoolSupervisorReports,schoolReportFileName} from './schoolSupervisorReports.js';
// Both actions use these same measured A4 pages. Browser text shaping preserves
// Indic scripts and Arabic/Urdu; each PDF page is captured separately.
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const abort = signal => { if (signal?.aborted) throw new DOMException('Aborted', 'AbortError'); };
const locales = {en:'en-IN',ta:'ta-IN',ur:'ur-IN',ar:'ar',ml:'ml-IN',kn:'kn-IN',te:'te-IN'};
const text = value => `<div dir="auto">${esc(value === '' || value == null ? '—' : value)}</div>`;
const courseItems = row => Array.isArray(row.studentCountsByCourse) ? row.studentCountsByCourse : [];
const roleItems = row => Array.isArray(row.employeeCountsByRole) ? row.employeeCountsByRole : [];
const MAX_REPORT_ROWS_PER_PAGE = 10;
const locationText = (...parts) => parts
  .flatMap(value => String(value ?? '').split(','))
  .map(value => value.trim())
  .filter(value => value && !/^[-–—]+$/.test(value))
  .join(', ');
const breakdownHtml = (items,total,type,tr) => `<table class="breakdown ${type==='Course'?'students':'employees'}" aria-label="${esc(tr(type==='Course'?'Students':'Employees'))}"><colgroup><col><col class="count-column"></colgroup><tbody><tr class="breakdown-total"><th scope="row">${esc(tr('Total'))}</th><td>${esc(total ?? 0)}</td></tr>${items.map(item=>`<tr class="mini-row"><th scope="row" dir="auto">${esc(type==='Course' ? item.courseName || '—' : tr(item.role || '—'))}</th><td dir="ltr">${esc(item.count ?? 0)}</td></tr>`).join('')}</tbody></table>`;
export function reportRowHtml(row,index,tr,{continued=false}={}) {
  const names=[...new Set([row.nameEnglish,row.nameNative].filter(Boolean))];
  const details=`<div class="school-code" dir="auto">${esc(row.code || '—')}</div>${continued?`<div class="continuation">${esc(tr('Continued'))}</div>`:''}${names.map((name,i)=>`<div class="${i===0?'school-name':'native-name'}" dir="auto">${esc(name)}</div>`).join('')}<div class="badge ${row.active==='Active'?'active':'inactive'}">${esc(tr(row.active || '—'))}</div>`;
  const address=locationText(row.address);
  const location=locationText(row.city,row.districtState);
  const placeHeading=[
    address ? `<div class="place-name" dir="auto">${esc(address)}</div>` : '',
    location ? `<div class="${address?'place-locality':'place-name'}" dir="auto">${esc(location)}</div>` : '',
  ].join('');
  const place=`${placeHeading}<div class="incharge-label">${esc(tr('In-charge'))}</div>${text(row.incharge1)}<div class="contact">${esc(tr('Contact'))}: <bdi>${esc(row.incharge1Number || '—')}</bdi></div>`;
  return `<tr data-niswan-index="${index}"><td class="row-number">${index+1}</td><td>${details}</td><td>${place}</td><td class="count-cell">${breakdownHtml(courseItems(row),row.studentCount,'Course',tr)}</td><td class="count-cell">${breakdownHtml(roleItems(row),row.employeeCount,'Role',tr)}</td></tr>`;
}
export function reportDocumentHtml(report, {language='en',tr=x=>x,fontBaseUrl=window.location.origin} = {}) {
  const rtl=['ar','ur'].includes(language);
  const headings=['No.','Niswan Details','Address / In-charge','Students','Employees'];
  const widths=[4,28,30,21,17];
  const generated=new Intl.DateTimeFormat(locales[language]||'en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(new Date(report.generatedAt));
  const filter=report.filters||{};
  const filterText=[report.studentAcademicYear ? tr('Academic Year') + ': ' + report.studentAcademicYear : '',filter.districtStateName?`${tr('District & State')}: ${filter.districtStateName}`:'',`${tr('Status')}: ${tr(filter.status||'All')}`,filter.search?`${tr('Search')}: ${filter.search}`:''].filter(Boolean).join(' · ');
  const supervisor=report.supervisor?`${tr('Supervisor')}: ${report.supervisor.code} · ${report.supervisor.name}${report.supervisor.contact?` · ${tr('Contact')}: ${report.supervisor.contact}`:''}`:tr(report.unassigned?'Unassigned Niswans':'All Supervisors');
  const font=name=>esc(new URL(name,fontBaseUrl.endsWith('/')?fontBaseUrl:fontBaseUrl+'/').href);
  return `<!doctype html><html lang="${esc(language)}" dir="${rtl?'rtl':'ltr'}"><head><meta charset="utf-8"><title>${esc(tr('Niswan List'))}</title><style>
@font-face{font-family:ReportLatin;src:url('${font('arial.ttf')}');font-weight:400;unicode-range:U+0000-024F,U+2000-206F,U+20A0-20CF}
@font-face{font-family:ReportLatin;src:url('${font('arialbd.ttf')}');font-weight:700;unicode-range:U+0000-024F,U+2000-206F,U+20A0-20CF}
@font-face{font-family:ReportIndic;src:url('${font('Nirmalab.ttc')}');font-weight:400;unicode-range:U+0900-0DFF,U+200C-200D}
@font-face{font-family:ReportArabic;src:url('${font('Amiri-Regular.ttf')}');font-weight:400;unicode-range:U+0600-08FF,U+FB50-FDFF,U+FE70-FEFF}
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:#fff;color:#1e293b;font-family:ReportLatin,ReportIndic,ReportArabic,sans-serif;font-size:12px;line-height:1.5}
@page{size:A4 portrait;margin:0}
.report-page{position:relative;width:793px;height:1122px;padding:24px 26px 42px;background:#fff;break-after:page;page-break-after:always;overflow:hidden}
.report-page:last-child{break-after:auto;page-break-after:auto}
.continuation-page .brand{font-size:17px}.continuation-page .title{font-size:14px}
.banner{display:flex;justify-content:space-between;align-items:center;gap:16px;border-bottom:2px solid #164e63;padding-bottom:6px;margin-bottom:7px}
.brand{font-size:18px;font-weight:700;color:#12304a}.title{font-size:15px;font-weight:700;color:#12304a;margin-top:1px}
.meta{font-size:10px;color:#64748b}.filters{overflow-wrap:anywhere;margin-top:3px}.supervisor{font-size:10.5px;font-weight:700;color:#164e63;overflow-wrap:anywhere}
.summary{display:flex;flex-wrap:wrap;gap:6px 24px;background:#f1f5f9;border:1px solid #dbe4ec;padding:5px 8px;margin:7px 0 8px;font-size:10px}.summary b{color:#12304a;font-size:12px}
.report-table{width:100%;table-layout:fixed;border-collapse:collapse}
.report-table>thead>tr>th{background:#173f59;color:#fff;font-size:10px;font-weight:700;text-align:start;vertical-align:middle;padding:6px 5px;overflow-wrap:anywhere}
.report-table>tbody>tr>td{border:1px solid #dce5ec;padding:5px 5px;vertical-align:middle;font-size:10px;line-height:1.3;overflow-wrap:anywhere}
.report-table>tbody>tr:nth-child(even)>td{background:#f8fafc}
.report-table>tbody>tr>td.row-number{padding-inline:2px;text-align:center;vertical-align:middle;font-size:10px;color:#64748b}
.report-table>tbody>tr>td.count-cell{vertical-align:middle}
.school-code{font-size:9px;font-weight:700;color:#0e7490}.school-name{font-size:10.5px;font-weight:700;line-height:1.25;margin-top:2px}.native-name{font-size:10px;line-height:1.35;margin-top:2px}
.badge{font-size:8px;font-weight:700;margin-top:3px}.active{color:#166534}.inactive{color:#9a3412}
.place-name{font-size:10px;font-weight:700}.place-locality{margin-top:1px}.incharge-label{font-size:8px;color:#64748b;margin-top:4px;margin-bottom:1px}.contact{font-size:9px;color:#475569;margin-top:2px}
.breakdown{width:100%;table-layout:fixed;border-collapse:collapse;font-size:10px;line-height:1.25;background:#fff}
.breakdown .count-column{width:30%}
.breakdown th,.breakdown td{border:1px solid #dce5ec;padding:3px 4px;vertical-align:middle;overflow-wrap:anywhere}
.breakdown th{font-size:10px;text-align:start;font-weight:400;background:#fff;color:#334155}
.breakdown td{text-align:center;font-size:10.5px;font-weight:700;background:#fff;color:#173f59}
.breakdown .breakdown-total th,.breakdown .breakdown-total td{background:#edf5fa;color:#12304a;font-weight:700}
.employees .breakdown-total th,.employees .breakdown-total td{background:#eff6f2;color:#166534}
.breakdown .breakdown-total td{font-size:11px}
.continuation{font-size:9px;font-weight:700;color:#9a3412;margin-top:3px}
.report-footer{position:absolute;bottom:16px;left:26px;right:26px;border-top:1px solid #cbd5e1;padding-top:7px;font-size:9px;color:#64748b;display:flex;justify-content:space-between}
.empty{padding:24px!important;text-align:center;color:#64748b}
@media screen{.report-page{margin-bottom:12px}}
@media print{html,body{width:793px}.report-page{margin:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head><body><section class="report-page"><header><div class="banner"><div><div class="brand">UNIS ACADEMY</div><div class="title">${esc(tr('Niswan List'))}</div></div><div class="meta">${esc(tr('Generated'))}<br><bdi>${esc(generated)} IST</bdi></div></div><div class="supervisor" dir="auto">${esc(supervisor)}</div><div class="meta filters" dir="auto">${esc(filterText)}</div><div class="summary"><span>${esc(tr('Total Niswans'))}: <b>${esc(report.totalNiswans)}</b></span><span>${esc(tr('Students'))}: <b>${esc(report.totalStudents)}</b></span><span>${esc(tr('Employees'))}: <b>${esc(report.totalStaff)}</b></span></div></header><table class="report-table"><colgroup>${widths.map(w=>`<col style="width:${w}%">`).join('')}</colgroup><thead><tr>${headings.map(h=>`<th>${esc(tr(h))}</th>`).join('')}</tr></thead><tbody></tbody></table><footer class="report-footer"><span>UNIS ACADEMY</span><span class="page-number"></span></footer></section></body></html>`;
}
export async function paginateSchoolReport(doc, report, {tr=x=>x,signal}={}) {
  abort(signal);
  // Fail visibly on a missing required font rather than producing square glyphs.
  const allText=JSON.stringify(report)+doc.body.textContent;
  const fonts=[['ReportLatin','UNIS'],...(/[\u0900-\u0dff]/.test(allText)?[['ReportIndic','தமிழ்']]:[]),...(/[\u0600-\u08ff]/.test(allText)?[['ReportArabic','العربية']]:[])];
  for(const [family,sample] of fonts) { const faces=await doc.fonts.load(`12px ${family}`,sample); if(!faces.length)throw Error('NR_FONTS'); }
  await doc.fonts.ready; abort(signal);
  const template=doc.querySelector('.report-page').cloneNode(true);let page=doc.querySelector('.report-page');
  const nextPage=()=>{
    page=template.cloneNode(true);
    // Supervisor identity, filters and overall totals belong to the first page
    // of each report, not to every continued page or each Niswan row.
    page.classList.add('continuation-page');
    page.querySelectorAll('header .supervisor,header .filters,header .summary').forEach(node=>node.remove());
    doc.body.appendChild(page);return page;
  };
  const fits=()=>page.querySelector('.report-table').getBoundingClientRect().bottom<=page.querySelector('footer').getBoundingClientRect().top-10;
  if(!report.rows.length)page.querySelector('.report-table > tbody').innerHTML=`<tr><td colspan="5" class="empty">${esc(tr('No matching Niswans to export.'))}</td></tr>`;
  for(const [index,row] of report.rows.entries()) {
    const queue=[{row,continued:false}];
    while(queue.length) {
      abort(signal);
      const fragment=queue.shift();let body=page.querySelector('.report-table > tbody');
      // Keep short entries readable too. Measured height may require fewer rows;
      // never shrink or clip a long entry just to reach the target count.
      if(body.children.length>=MAX_REPORT_ROWS_PER_PAGE){nextPage();body=page.querySelector('.report-table > tbody');}
      body.insertAdjacentHTML('beforeend',reportRowHtml(fragment.row,index,tr,fragment));const element=body.lastElementChild;
      if(!fits()&&body.children.length>1){element.remove();nextPage();page.querySelector('.report-table > tbody').appendChild(element);}
      if(fits())continue;
      element.remove();
      // Split unusually long course/role lists without dropping an entry or
      // turning enrolment counts into a unique-student total. Context repeats.
      const courses=courseItems(fragment.row),roles=roleItems(fragment.row);
      if(courses.length<=1&&roles.length<=1)throw Error('NR_TOO_LONG');
      const courseMid=Math.ceil(courses.length/2),roleMid=Math.ceil(roles.length/2);
      queue.unshift(
        {row:{...fragment.row,studentCountsByCourse:courses.slice(0,courseMid),employeeCountsByRole:roles.slice(0,roleMid)},continued:fragment.continued},
        {row:{...fragment.row,studentCountsByCourse:courses.slice(courseMid),employeeCountsByRole:roles.slice(roleMid)},continued:true},
      );
    }
  }
  const pages=[...doc.querySelectorAll('.report-page')];pages.forEach((p,i)=>p.querySelector('.page-number').textContent=`${tr('Page')} ${i+1} ${tr('of')} ${pages.length}`);
  return pages;
}
let captureFonts;
async function withSchoolReportTextMetrics(render) {
  // html2canvas 1.4.1 measures fonts in the application document, not the report
  // iframe. Tailwind's img { display:block } moves its baseline probe onto a
  // new line and shifts all captured text down. Override only that invisible
  // one-pixel probe; visible application/report images are not affected. Its
  // relative -2px also cancels the renderer's built-in +2 baseline adjustment,
  // so glyphs line up with the native browser text rather than cell borders.
  const metricsStyle=document.createElement('style');
  metricsStyle.setAttribute('data-unis-school-report-metrics','');
  metricsStyle.textContent='body > div[style*="visibility: hidden"] > img[width="1"][height="1"][src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"]{display:inline-block!important;position:relative!important;top:-2px!important}';
  document.head.appendChild(metricsStyle);
  try {return await render();}
  finally {metricsStyle.remove();}
}
async function loadCaptureFonts() {
  // html2canvas creates its canvas and font-metric nodes in the application
  // document, even when capturing an iframe. Load the same faces there too.
  if (!captureFonts) captureFonts=(async()=>{
    const faces=[
      ['ReportLatin','arial.ttf','400','U+0000-024F,U+2000-206F,U+20A0-20CF'],
      ['ReportLatin','arialbd.ttf','700','U+0000-024F,U+2000-206F,U+20A0-20CF'],
      ['ReportIndic','Nirmalab.ttc','400','U+0900-0DFF,U+200C-200D'],
      ['ReportArabic','Amiri-Regular.ttf','400','U+0600-08FF,U+FB50-FDFF,U+FE70-FEFF'],
    ];
    await Promise.all(faces.map(async([family,file,weight,unicodeRange])=>{
      const face=new FontFace(family,`url("${new URL('/'+file,window.location.origin).href}")`,{weight,unicodeRange});
      await face.load();document.fonts.add(face);
    }));
    await document.fonts.ready;
  })().catch(()=>{captureFonts=null;throw Error('NR_FONTS');});
  return captureFonts;
}
async function prepareSchoolReport(report,{language,tr,signal}) {
  abort(signal);const frame=document.createElement('iframe');frame.title=tr('Niswan List');frame.setAttribute('aria-hidden','true');frame.setAttribute('sandbox','allow-same-origin allow-modals');frame.style.cssText='position:fixed;left:-15000px;top:0;width:793px;height:1122px;border:0;';
  let timer;
  try {
    const loaded=new Promise((resolve,reject)=>{frame.onload=resolve;frame.onerror=()=>reject(Error('NR_UNAVAILABLE'));});
    frame.srcdoc=reportDocumentHtml(report,{language,tr});document.body.appendChild(frame);
    const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('NR_FONTS')),25000);});
    await Promise.race([loaded,timeout]);
    const pages=await Promise.race([paginateSchoolReport(frame.contentDocument,report,{tr,signal}),timeout]);abort(signal);
    return {frame,pages};
  } catch(error) {frame.remove();throw error;}
  finally {clearTimeout(timer);}
}
async function schoolReportPdf(report,pages,{tr,signal,onProgress}) {
  let timer;
  try {
    await Promise.race([loadCaptureFonts(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('NR_FONTS')),25000);})]);
  } finally {clearTimeout(timer);}
  abort(signal);
  return withSchoolReportTextMetrics(async()=>{
  const [{default:html2canvas},{jsPDF}]=await Promise.all([import('html2canvas'),import('jspdf')]);
  const pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});
  pdf.setProperties({title:tr('Niswan List'),author:'UNIS Academy',subject:report.supervisor?`${report.supervisor.code} - ${report.supervisor.name}`:tr(report.unassigned?'Unassigned Niswans':'All Supervisors')});
  for(let i=0;i<pages.length;i++) {
    abort(signal);onProgress(i+1,pages.length);
    const canvas=await html2canvas(pages[i],{scale:2,backgroundColor:'#ffffff',logging:false,width:793,height:1122,windowWidth:793,windowHeight:1122,scrollX:0,scrollY:0});
    try {abort(signal);if(i)pdf.addPage('a4','portrait');pdf.addImage(canvas.toDataURL('image/jpeg',0.96),'JPEG',0,0,210,297,undefined,'FAST');}
    finally {canvas.width=0;canvas.height=0;}
    await new Promise(resolve=>setTimeout(resolve,0));
  }
  abort(signal);return pdf;
  });
}
function saveReportBlob(blob,fileName) {
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=fileName;link.style.display='none';document.body.appendChild(link);
  try {link.click();} finally {link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
}
export async function outputSchoolReport(report,{mode='download',groupBySupervisor=false,language='en',tr=x=>x,signal,onProgress=()=>{}}={}) {
  abort(signal);
  // Supervisor accounts always retain their own, server-scoped single report.
  const grouped=groupBySupervisor&&report.showSupervisorDetails===true;
  const reports=grouped?schoolSupervisorReports(report):[report];
  if(!reports.length)throw Error('NR_EMPTY');
  if(mode==='print') {
    let first;
    try {
      for(let i=0;i<reports.length;i++) {
        const prepared=await prepareSchoolReport(reports[i],{language,tr,signal});
        if(!first)first=prepared;
        else {
          try {for(const page of prepared.pages)first.frame.contentDocument.body.appendChild(first.frame.contentDocument.importNode(page,true));}
          finally {prepared.frame.remove();}
        }
        onProgress(i+1,reports.length);
      }
      abort(signal);
      const frame=first.frame,close=()=>frame.remove();frame.contentWindow.addEventListener('afterprint',close,{once:true});
      setTimeout(close,300000);frame.contentWindow.focus();frame.contentWindow.print();first=null;
    } finally {first?.frame.remove();}
    return;
  }
  let zip,chunks,zipError,zipFinished=false,ZipPassThrough;
  try {
    if(grouped) {
      const lib=await import('fflate');ZipPassThrough=lib.ZipPassThrough;chunks=[];
      zip=new lib.Zip((error,data,final)=>{if(error)zipError=error;else chunks.push(data);if(final)zipFinished=true;});
    }
    for(let i=0;i<reports.length;i++) {
      abort(signal);const current=reports[i],prepared=await prepareSchoolReport(current,{language,tr,signal});
      try {
        const pdf=await schoolReportPdf(current,prepared.pages,{tr,signal,onProgress:grouped?()=>{}:onProgress});
        abort(signal);
        if(grouped) {
          const file=new ZipPassThrough(schoolReportFileName(current,i));zip.add(file);
          file.push(new Uint8Array(pdf.output('arraybuffer')),true);if(zipError)throw zipError;
          onProgress(i+1,reports.length);
        } else pdf.save(schoolReportFileName(current));
      } finally {prepared.frame.remove();}
    }
    if(grouped) {
      abort(signal);zip.end();if(zipError||!zipFinished)throw zipError||Error('NR_UNAVAILABLE');
      const stamp=new Date(report.generatedAt).toISOString().slice(0,10);
      saveReportBlob(new Blob(chunks,{type:'application/zip'}),`UNIS-Niswans-By-Supervisor-${stamp}.zip`);
    }
  } finally {zip?.terminate();}
}
