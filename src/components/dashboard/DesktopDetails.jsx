/* eslint-disable react/prop-types */
import { FaUniversity } from "react-icons/fa";
import { useLanguage } from "../../i18n/LanguageContext";
import { display, present, profileLabel } from "./profileDisplay";

export function ProfileSummary({ person, name, idLabel, identifier, status, children }) {
  const { tr } = useLanguage();
  const tone = status === "Active" ? "bg-emerald-100 text-emerald-800"
    : status === "In-Active" ? "bg-rose-100 text-rose-800" : "bg-slate-100 text-slate-700";
  return (
    <header className="flex items-center gap-5 rounded-xl border border-teal-100 bg-gradient-to-r from-teal-50 to-white p-5 shadow-sm">
      {person ? (
        <img alt="" src={person.profileImage || "/avatar.png"}
          onError={event => {
            if (event.currentTarget.getAttribute("src") !== "/avatar.png") event.currentTarget.src = "/avatar.png";
          }}
          className="size-24 shrink-0 rounded-xl border-2 border-white bg-white object-cover shadow-sm" />
      ) : (
        <span className="grid size-16 shrink-0 place-items-center rounded-xl bg-teal-700 text-2xl text-white">
          <FaUniversity aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="font-medium text-teal-800">{tr(idLabel)} <bdi className="ms-1 font-bold">{display(identifier)}</bdi></span>
          {status !== undefined && (
            <span className={"inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold " + tone}>
              <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
              <span className="sr-only">{tr("Status")}: </span>{present(status) ? tr(status) : "—"}
            </span>
          )}
        </div>
        <h3 className="mt-1 text-xl font-bold leading-snug text-slate-900"><bdi>{display(name)}</bdi></h3>
        {children && <div className="mt-1 text-sm leading-relaxed text-slate-600">{children}</div>}
      </div>
    </header>
  );
}

export function DetailsSection({ title, icon: Icon, children }) {
  const { tr } = useLanguage();
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <h3 className="flex items-center gap-2 border-b border-slate-100 px-5 py-3 text-sm font-bold text-teal-800">
        <Icon className="shrink-0 text-teal-600" aria-hidden="true" />{tr(title)}
      </h3>
      {children}
    </section>
  );
}

export function DetailGrid({ fields }) {
  const { language, tr } = useLanguage();
  return (
    <dl className="grid grid-cols-3 gap-x-5 gap-y-4 px-5 py-4 [overflow-wrap:anywhere]">
      {fields.map(([label, value, span, rtl]) => (
        <div key={label} className={span === 3 ? "col-span-3" : span === 2 ? "col-span-2" : "min-w-0"}>
          <dt className="text-xs font-medium leading-relaxed text-slate-500">{profileLabel(label, language, tr)}</dt>
          <dd className={"mt-0.5 whitespace-pre-wrap font-semibold leading-relaxed text-slate-900 " +
            (rtl ? 'text-lg font-["Noto_Naskh_Arabic"]' : "text-sm")} dir={rtl ? "rtl" : undefined}>
            <bdi dir={rtl ? "rtl" : "auto"}>{display(value)}</bdi>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function DetailTable({ headings, rows }) {
  const { language, tr } = useLanguage();
  return (
    <table className="w-full table-fixed text-start text-sm [overflow-wrap:anywhere]">
      <thead className="bg-slate-50 text-xs text-slate-600">
        <tr>{headings.map(label => <th key={label} scope="col" className="px-5 py-2 text-start font-medium">
          {profileLabel(label, language, tr)}
        </th>)}</tr>
      </thead>
      <tbody className="divide-y divide-slate-100 text-slate-800">
        {rows.map(([key, ...values]) => (
          <tr key={key}>
            <th scope="row" className="px-5 py-3 text-start font-semibold text-teal-800">{key}</th>
            {values.map((value, index) => (
              <td key={headings[index + 1]} className="whitespace-pre-wrap px-5 py-3 text-start"><bdi>{display(value)}</bdi></td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
