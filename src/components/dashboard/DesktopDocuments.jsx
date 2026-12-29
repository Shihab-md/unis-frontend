/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaArrowLeft, FaAward, FaClipboardList, FaDownload, FaExpand, FaFileAlt, FaPaperclip,
  FaPrint, FaTimes, FaUniversity, FaUserGraduate, FaUserTie,
} from "react-icons/fa";
import { useLanguage } from "../../i18n/LanguageContext";
import { getFormattedDate } from "../../utils/CommonHelper";
import { DetailsSection } from "./DesktopDetails";
import { display, joinParts, present } from "./profileDisplay";

const columns = ["ta", "ur", "ar", "ml", "kn", "te"];
const certificateLabels = {
  "Certificate Details": ["சான்றிதழ் விவரங்கள்", "سند کی تفصیلات", "تفاصيل الشهادة", "സർട്ടിഫിക്കറ്റ് വിവരങ്ങൾ", "ಪ್ರಮಾಣಪತ್ರದ ವಿವರಗಳು", "ధ్రువపత్ర వివరాలు"],
  "Sanadh Number": ["ஸனது எண்", "سند نمبر", "رقم الشهادة", "സനദ് നമ്പർ", "ಸನದ್ ಸಂಖ್ಯೆ", "సనద్ సంఖ్య"],
  "Sanadh Name": ["ஸனது பெயர்", "سند کا نام", "اسم الشهادة", "സനദിന്റെ പേര്", "ಸನದ್ ಹೆಸರು", "సనద్ పేరు"],
  "Father / Mother / Guardian Name": ["தந்தை / தாய் / பாதுகாவலர் பெயர்", "والد / والدہ / سرپرست کا نام", "اسم الأب / الأم / ولي الأمر", "അച്ഛന്റെ / അമ്മയുടെ / രക്ഷിതാവിന്റെ പേര്", "ತಂದೆ / ತಾಯಿ / ಪೋಷಕರ ಹೆಸರು", "తండ్రి / తల్లి / సంరక్షకుని పేరు"],
  "Preview unavailable": ["முன்னோட்டம் கிடைக்கவில்லை", "پیش نظارہ دستیاب نہیں", "المعاينة غير متاحة", "പ്രിവ്യൂ ലഭ്യമല്ല", "ಮುನ್ನೋಟ ಲಭ್ಯವಿಲ್ಲ", "ప్రివ్యూ అందుబాటులో లేదు"],
};

function DocumentPage({ title, icon: Icon, to, onPrint, children }) {
  const { tr, direction, fontFamily } = useLanguage();
  return (
    <div dir={direction} style={{ fontFamily }}
      className="no-print mx-auto max-w-4xl space-y-4 px-5 py-6 [overflow-wrap:anywhere]">
      <header className="flex items-center gap-3 rounded-xl bg-teal-700 px-5 py-3 text-white shadow-sm">
        <Icon aria-hidden="true" className="shrink-0 text-xl" />
        <h2 className="min-w-0 flex-1 text-lg font-semibold">{title}</h2>
        {onPrint && (
          <button type="button" onClick={onPrint}
            className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50">
            <FaPrint aria-hidden="true" />{tr("Print / Save PDF")}
          </button>
        )}
        <Link to={to} aria-label={tr("Close")} title={tr("Close")} className="rounded-lg border border-white/40 p-2 hover:bg-teal-800">
          <FaTimes aria-hidden="true" />
        </Link>
      </header>
      {children}
      <Link to={to} className="inline-flex items-center gap-2 rounded-lg border border-teal-700 bg-white px-4 py-2 text-sm font-semibold text-teal-800 shadow-sm hover:bg-teal-50">
        <FaArrowLeft aria-hidden="true" className={direction === "rtl" ? "rotate-180" : ""} />{tr("Back")}
      </Link>
    </div>
  );
}

function Field({ label, value, wide = false, arabic = false }) {
  return (
    <div className={wide ? "col-span-2 min-w-0" : "min-w-0"}>
      <dt className="text-xs font-medium leading-relaxed text-slate-500">{label}</dt>
      <dd className={"mt-1 font-semibold leading-relaxed text-slate-900 " +
        (arabic ? 'text-lg font-["Noto_Naskh_Arabic"]' : "text-sm")}>
        <bdi dir={arabic ? "rtl" : "auto"}>{display(value)}</bdi>
      </dd>
    </div>
  );
}

function CertificateZoom({ src, onClose }) {
  const { tr } = useLanguage();
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={tr("Preview")} onCancel={onClose}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      className="m-auto max-h-[95vh] max-w-[95vw] rounded-xl bg-white p-3 shadow-xl backdrop:bg-black/70">
      <button type="button" onClick={onClose} className="mb-2 ms-auto flex items-center gap-2 rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white">
        <FaTimes aria-hidden="true" />{tr("Close")}
      </button>
      <img src={src} alt={tr("Certificate")} onError={onClose} className="mx-auto max-h-[80vh] max-w-[90vw] object-contain" />
    </dialog>
  );
}

export function CertificateDesktop({ certificate, guardian, src, show, onPreview, onClose, onDownload }) {
  const { tr, language } = useLanguage();
  const t = key => certificateLabels[key]?.[columns.indexOf(language)] ?? tr(key);
  const [failed, setFailed] = useState(false);
  const preview = present(src) && !failed;
  const school = certificate.schoolId;
  const canDownload = present(certificate.certificateDriveDownloadUrl || certificate.certificate);

  return (
    <DocumentPage title={t("Certificate Details")} icon={FaAward} to="/dashboard/certificates">
      <div className="grid grid-cols-[minmax(0,1fr)_16rem] items-start gap-4">
        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-4 rounded-xl border border-teal-100 bg-gradient-to-r from-teal-50 to-white px-5 py-4 shadow-sm">
            <Field label={t("Sanadh Number")} value={certificate.code} />
            <Field label={t("Sanadh Name")} value={certificate.courseId?.name} />
          </dl>
          <DetailsSection title="Student Details" icon={FaUserGraduate}>
            <dl className="grid grid-cols-2 gap-4 px-5 py-4">
              <Field label={tr("Student Name")} value={certificate.userId?.name} />
              <Field label={tr("Roll Number")} value={certificate.studentId?.rollNumber} />
              <Field wide label={t("Father / Mother / Guardian Name")} value={guardian} />
              <Field wide label={tr("Niswan Name")} value={joinParts([school?.code, school?.nameEnglish], " : ")} />
            </dl>
          </DetailsSection>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          {preview ? (
            <button type="button" onClick={onPreview}
              className="grid w-full cursor-zoom-in justify-items-center gap-3 rounded-lg border bg-slate-50 p-3 text-sm font-semibold text-teal-800 hover:bg-teal-50">
              <img src={src} alt="" onError={() => setFailed(true)} className="h-48 w-full object-contain" />
              <span className="inline-flex items-center gap-2"><FaExpand aria-hidden="true" />{tr("Preview")}</span>
            </button>
          ) : (
            <p className="rounded-lg bg-slate-50 p-5 text-center text-sm text-slate-600">{t("Preview unavailable")}</p>
          )}
          {canDownload && (
            <button type="button" onClick={onDownload}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-3 py-2.5 text-sm font-semibold text-white hover:bg-teal-800">
              <FaDownload aria-hidden="true" />{tr("Download")}
            </button>
          )}
        </div>
      </div>
      {show && preview && <CertificateZoom src={src} onClose={onClose} />}
    </DocumentPage>
  );
}

export function InspectionDesktop({ report, onPrint, content, attachments }) {
  const { tr } = useLanguage();
  const school = report.schoolId;
  const location = school?.districtStateId;
  return (
    <DocumentPage title={tr("Inspection Details")} icon={FaClipboardList} to="/dashboard/inspection-reports" onPrint={onPrint}>
      <div className="flex items-center justify-between gap-5 rounded-xl border border-teal-100 bg-gradient-to-r from-teal-50 to-white px-5 py-4 shadow-sm">
        <h3 className="min-w-0 text-lg font-bold text-slate-900">
          <span className="sr-only">{tr("Title")}: </span><bdi>{display(report.title)}</bdi>
        </h3>
        <dl className="shrink-0 text-end">
          <Field label={tr("Report Date")} value={getFormattedDate(report.reportDate)} />
        </dl>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <DetailsSection title="Supervisor" icon={FaUserTie}>
          <dl className="grid grid-cols-2 gap-4 px-5 py-4">
            <Field wide label={tr("Name")} value={report.userId?.name} />
            <Field label={tr("Supervisor ID")} value={report.supervisorId} />
            <Field label={tr("Contact Number")} value={report.contactNumber} />
            <Field wide label={tr("Route")} value={report.routeName} />
          </dl>
        </DetailsSection>
        <DetailsSection title="Niswan" icon={FaUniversity}>
          <dl className="grid grid-cols-2 gap-4 px-5 py-4">
            <Field wide label={tr("Niswan Name")} value={joinParts([school?.code, school?.nameEnglish], " : ")} />
            <Field label={tr("Name in Native")} value={school?.nameNative} />
            <Field arabic label={tr("Name in Arabic")} value={school?.nameArabic} />
            <Field wide label={tr("State & District")} value={joinParts([location?.state, location?.district])} />
          </dl>
        </DetailsSection>
      </div>
      <DetailsSection title="Report Content" icon={FaFileAlt}>
        <div className="max-w-full overflow-x-auto px-5 py-4">{content}</div>
      </DetailsSection>
      <DetailsSection title="Attachments" icon={FaPaperclip}>
        <div className="px-5 py-4">{attachments}</div>
      </DetailsSection>
    </DocumentPage>
  );
}
