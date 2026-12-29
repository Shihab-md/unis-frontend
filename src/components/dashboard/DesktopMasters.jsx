/* eslint-disable react/prop-types */
import { Link } from "react-router-dom";
import {
  FaArrowLeft, FaBookOpen, FaCalendarAlt, FaDownload, FaFilePdf, FaFileAlt, FaGraduationCap,
  FaListOl, FaMapMarkerAlt, FaTimes, FaUniversity, FaUsers,
} from "react-icons/fa";
import { useLanguage } from "../../i18n/LanguageContext";
import { DetailGrid, DetailsSection, DetailTable } from "./DesktopDetails";
import { display, present, joinParts, rupees } from "./profileDisplay";
import { useMasterText } from "./masterViewText";

function MasterPage({ title, icon: Icon, list, children }) {
  const { direction, fontFamily } = useLanguage();
  const t = useMasterText();
  const path = "/dashboard/" + list;
  return (
    <div dir={direction} style={{ fontFamily }} className="mx-auto max-w-4xl space-y-4 px-5 py-6 [overflow-wrap:anywhere]">
      <header className="flex items-center gap-3 rounded-xl bg-teal-700 px-5 py-3 text-white shadow-sm">
        <Icon aria-hidden="true" className="shrink-0 text-xl" />
        <h2 className="flex-1 text-lg font-semibold">{t(title)}</h2>
        <Link to={path} aria-label={t("Close")} title={t("Close")}
          className="rounded-lg border border-white/40 p-2 hover:bg-teal-800 focus-visible:outline-white">
          <FaTimes aria-hidden="true" />
        </Link>
      </header>
      {children}
      <Link to={path} className="inline-flex items-center gap-2 rounded-lg border border-teal-700 bg-white px-4 py-2 text-sm font-semibold text-teal-800 shadow-sm hover:bg-teal-50">
        <FaArrowLeft aria-hidden="true" className={direction === "rtl" ? "rotate-180" : ""} />{t("Back")}
      </Link>
    </div>
  );
}

function Record({ name, code, type, children }) {
  const t = useMasterText();
  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="rounded-t-xl border-b border-teal-100 bg-gradient-to-r from-teal-50 to-white px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-md bg-teal-100 px-2.5 py-1 text-sm font-bold text-teal-900">
            <span className="sr-only">{t("Code")}: </span><bdi>{display(code)}</bdi>
          </span>
          <h3 className="text-xl font-bold text-slate-900"><span className="sr-only">{t("Name")}: </span><bdi>{display(name)}</bdi></h3>
        </div>
        <p className="mt-2 text-sm text-slate-600">{t("Education Type")}: <bdi>{display(type)}</bdi></p>
      </div>
      {children}
    </div>
  );
}

export function CourseDesktop({ course }) {
  const t = useMasterText();
  const subjects = Array.from({ length: 10 }, (_, i) => {
    const key = "subject" + (i + 1);
    return [i + 1, course[key + "Code"], course[key], course[key + "MaxMark"], course[key + "PassMark"]];
  }).filter(row => row.slice(1).some(present));

  return (
    <MasterPage title="Course Details" icon={FaGraduationCap} list="courses">
      <Record name={course.name} code={course.code} type={course.type}>
        <DetailGrid fields={[
          ["Fees", rupees(course.fees)], ["Years", course.years], [t("Promotion Order"), course.promotionOrder],
          ["Remarks", course.remarks, 3],
        ]} />
      </Record>
      <DetailsSection title={t("Subjects")} icon={FaBookOpen}>
        <table className="w-full table-fixed text-start text-sm">
          <thead className="bg-slate-50 text-xs text-slate-600">
            <tr>
              <th scope="col" className="w-[8%] py-3">#</th>
              <th scope="col" className="w-1/5 px-3 py-3 text-start">{t("Code")}</th>
              <th scope="col" className="px-3 py-3 text-start">{t("Subject")}</th>
              <th scope="col" className="w-[17%] px-3 py-3">{t("Max Marks")}</th>
              <th scope="col" className="w-[17%] px-3 py-3">{t("Pass Marks")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-800">
            {subjects.map(([number, code, name, max, pass]) => (
              <tr key={number} className="even:bg-slate-50/60">
                <th scope="row" className="py-3 text-teal-800">{number}</th>
                <td className="px-3 py-3"><bdi>{display(code)}</bdi></td>
                <td className="px-3 py-3 font-semibold"><bdi>{display(name)}</bdi></td>
                <td className="px-3 py-3 text-center tabular-nums">{display(max)}</td>
                <td className="px-3 py-3 text-center tabular-nums">{display(pass)}</td>
              </tr>
            ))}
            {!subjects.length && <tr><td colSpan={5} className="py-4 text-center">—</td></tr>}
          </tbody>
        </table>
      </DetailsSection>
    </MasterPage>
  );
}

export function InstituteDesktop({ institute }) {
  const t = useMasterText();
  return (
    <MasterPage title="Institute Details" icon={FaUniversity} list="institutes">
      <Record name={institute.name} code={institute.iCode} type={institute.type}>
        <DetailGrid fields={[
          ["Email", institute.email, 2], ["Contact Number", institute.contactNumber],
          ["Address", institute.address, 2], [t("District"), institute.district],
        ]} />
      </Record>
      <DetailsSection title={t("In-charge")} icon={FaUsers}>
        <DetailTable headings={["#", "Name", "Contact Number"]} rows={[
          [1, institute.incharge1, institute.incharge1Number],
          [2, institute.incharge2, institute.incharge2Number],
        ]} />
      </DetailsSection>
    </MasterPage>
  );
}

function Fields({ fields }) {
  const t = useMasterText();
  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <DetailGrid fields={fields.map(([name, value, span]) => [t(name), value, span])} />
    </div>
  );
}

export function AcademicYearDesktop({ academicYear }) {
  const t = useMasterText();
  return (
    <MasterPage title="Academic Year Details" icon={FaCalendarAlt} list="academicYears">
      <Fields fields={[
        ["Academic Year", academicYear.acYear, 2], ["Status", t(academicYear.active || "")],
        ["Description", academicYear.desc, 3],
      ]} />
    </MasterPage>
  );
}

export function DistrictStateDesktop({ districtState }) {
  const t = useMasterText();
  return (
    <MasterPage title="District and State" icon={FaMapMarkerAlt} list="districtStates">
      <dl className="grid grid-cols-2 divide-x divide-slate-200 rounded-xl border border-slate-200 bg-white py-5 shadow-sm rtl:divide-x-reverse">
        {[["District", districtState.district], ["State", districtState.state]].map(([key, value]) => (
          <div key={key} className="px-5">
            <dt className="text-xs font-medium text-slate-500">{t(key)}</dt>
            <dd className="mt-1 font-semibold text-slate-900"><bdi>{display(value)}</bdi></dd>
          </div>
        ))}
      </dl>
    </MasterPage>
  );
}

const percent = value => present(value) ? String(value) + "%" : "—";

export function GradeDesktop({ grade }) {
  const t = useMasterText();
  return (
    <MasterPage title="Grade Rule Details" icon={FaListOl} list="grades">
      <Fields fields={[
        ["Grade", grade.grade], ["Evaluation Order", grade.displayOrder], ["Status", t(grade.active || "")],
        ["Minimum Mark %", percent(grade.minMarkPercentage)],
        ["Minimum Attendance %", percent(grade.minAttendancePercentage)],
        ["Conduct / Behaviour", grade.conduct || t("Any (not restricted)")],
        ["Remarks", grade.remarks, 3],
      ]} />
    </MasterPage>
  );
}

export function TemplateDesktop({ template, isPdf, fileUrl, rawFileUrl, downloadName, onPreview }) {
  const t = useMasterText();
  const marksheet = template.templateModule === "MARKSHEET";
  const course = template.courseId;
  return (
    <MasterPage title="Template Details" icon={FaFileAlt} list="templates">
      <div className="grid grid-cols-[minmax(0,1fr)_14rem] items-start gap-4">
        <Fields fields={[
          ["Template Module", t(marksheet ? "Marksheet" : "Certificate")],
          marksheet
            ? ["Marksheet Type", t(template.marksheetType === "CONSOLIDATED" ? "Consolidated Marksheet" : "Normal Marksheet"), 2]
            : ["Certificate Fees", rupees(template.certificateFees ?? 0), 2],
          ["Course Name", joinParts([course?.code, course?.name], " - "), 3],
          ["Details", template.details, 3],
        ]} />
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <button type="button" onClick={onPreview} className="grid w-full justify-items-center gap-2 rounded-lg border bg-slate-50 p-3 text-sm font-semibold text-teal-800 hover:bg-teal-50">
            {isPdf ? <FaFilePdf aria-hidden="true" className="my-4 size-16 text-rose-700" /> :
              <img src={fileUrl} alt="" className="h-36 w-full object-contain" />}
            {t("Preview")}{isPdf && " · PDF"}
          </button>
          {rawFileUrl && (
            <a href={rawFileUrl} download={downloadName}
              className="mt-3 flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-3 py-2.5 text-center text-sm font-semibold text-white hover:bg-teal-800">
              <FaDownload className="shrink-0" aria-hidden="true" />
              {t(isPdf ? "Download PDF" : "Download Image")}
            </a>
          )}
        </div>
      </div>
    </MasterPage>
  );
}
