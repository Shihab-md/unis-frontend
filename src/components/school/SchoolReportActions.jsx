import {useEffect,useRef,useState} from 'react';
import {FaFilePdf,FaPrint,FaSpinner} from 'react-icons/fa';
import {useAuth} from '../../context/AuthContext';
import {useLanguage} from '../../i18n/LanguageContext';
import {PERMISSIONS} from '../../auth/permissions';
import {fetchSchoolListReport} from '../../api/schoolReportApi';
import {schoolReportText} from '../../i18n/schoolReportTranslations';
// Filter shape is validated by the report API; this component only forwards it.
// eslint-disable-next-line react/prop-types
export default function SchoolReportActions({filters,loading=false}) {
  const {user,can}=useAuth(),{language,direction}=useLanguage();
  const [busy,setBusy]=useState(''),[error,setError]=useState(''),[progress,setProgress]=useState('');
  const controller=useRef(null),working=useRef(false),alive=useRef(true);
  const tr=key=>schoolReportText(key,language);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;controller.current?.abort();};},[]);
  const allowed=['superadmin','hqadmin','supervisor'].includes(String(user?.role||'').toLowerCase())&&can(PERMISSIONS.NISWAN_VIEW);
  // eslint-disable-next-line react/prop-types
  const supervisorFilter=String(filters?.supervisorId ?? '').trim();
  const groupBySupervisor=['superadmin','hqadmin'].includes(String(user?.role||'').toLowerCase())&&['','null','undefined'].includes(supervisorFilter);
  const exportReport=async mode=>{
    if(working.current||loading)return;
    working.current=true;setBusy(mode);setError('');setProgress('');controller.current=new AbortController();
    try {
      const report=await fetchSchoolListReport(filters,{signal:controller.current.signal});
      if(controller.current.signal.aborted)return;
      const {outputSchoolReport}=await import('../../reports/schoolListReport');
      await outputSchoolReport(report,{mode,groupBySupervisor,language,tr,signal:controller.current.signal,onProgress:(page,total)=>{if(alive.current)setProgress(`${page} / ${total}`);}});
    } catch(e) {
      if(alive.current&&!controller.current.signal.aborted){const code=e?.response?.data?.code||e.message;setError(code?.startsWith('NR_')?code:'NR_UNAVAILABLE');}
    } finally {working.current=false;if(alive.current){setBusy('');setProgress('');}}
  };
  if(!allowed)return null;
  const actionButton = (mode, label, Icon, color) => (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-busy={busy === mode}
      disabled={Boolean(busy) || loading}
      onClick={() => exportReport(mode)}
      className={`me-3 inline-flex h-[1em] w-[1em] shrink-0 items-center justify-center rounded border-2 bg-white p-1 text-3xl shadow-lg enabled:hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 lg:p-1.5 lg:text-4xl ${color}`}
    >
      {busy === mode
        ? <FaSpinner aria-hidden="true" className="h-full w-full animate-spin" />
        : <Icon aria-hidden="true" className="h-full w-full" />}
    </button>
  );
  return (
    <>
      <div className="contents print:hidden" dir={direction}>
        {actionButton('download', tr(groupBySupervisor ? 'Download Supervisor PDFs (ZIP)' : 'Download PDF'), FaFilePdf, 'border-rose-700 text-rose-700')}
        {actionButton('print', tr('Print'), FaPrint, 'border-blue-800 text-blue-800')}
      </div>
      {busy && <p role="status" className="order-last basis-full text-end text-sm text-slate-600 print:hidden">{tr('Preparing report...')} {progress}</p>}
      {error && <p role="alert" className="order-last basis-full rounded border border-red-200 bg-red-50 p-2 text-sm text-red-800 print:hidden">{tr(error)}</p>}
    </>
  );
}
