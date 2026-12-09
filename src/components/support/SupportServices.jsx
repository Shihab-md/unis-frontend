import { Link } from "react-router-dom";
import { FaBookOpen, FaFileAlt, FaHeadset } from "react-icons/fa";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../i18n/LanguageContext";
import { PERMISSIONS } from "../../auth/permissions";
import { supportServicesText } from "../../i18n/supportServicesText";
export function SupportBackLink() {
  const { language, tr } = useLanguage();
  return <Link className="mb-3 inline-flex rounded border border-sky-200 bg-white px-3 py-2 text-sm text-sky-800" to="/dashboard/support-services">{tr("Back")}: {supportServicesText("Support & Services", language, tr)}</Link>;
}
export default function SupportServices() {
  const { can } = useAuth(), { language, tr, direction, fontFamily } = useLanguage();
  const t = (key) => supportServicesText(key, language, tr);
  const items = [
    { to: "/dashboard/demo-tutorial", title: "Demo & Tutorials", icon: FaBookOpen, show: true, color: "bg-sky-700" },
    { to: "/dashboard/support-services/forms-documents", title: "Forms & Documents", icon: FaFileAlt, show: can(PERMISSIONS.FORMS_DOCUMENT_VIEW), color: "bg-teal-700" },
    { to: "/dashboard/help-desk", title: "Help Desk", icon: FaHeadset, show: can(PERMISSIONS.HELP_DESK_VIEW), color: "bg-indigo-700" },
  ];
  return <section className="mx-auto max-w-6xl p-4 md:p-6" dir={direction} style={{ fontFamily }}>
    <Link to="/dashboard" className="text-sm text-sky-800 underline">{tr("Back")}: {tr("Dashboard")}</Link>
    <h1 className="my-6 text-2xl font-bold text-slate-800">{t("Support & Services")}</h1>
    <div className="grid gap-5 md:grid-cols-3">{items.filter((item) => item.show).map(({ to, title, icon: Icon, color }) => <Link key={to} to={to} className={`${color} flex min-h-36 flex-col items-center justify-center gap-4 rounded-xl p-6 text-center text-lg font-semibold text-white shadow-lg hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-700`}><Icon className="text-3xl" aria-hidden="true" /><span>{t(title)}</span></Link>)}</div>
  </section>;
}
