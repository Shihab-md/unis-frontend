import { supportProps } from "./propValidators";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { PERMISSIONS } from "../../auth/permissions";
import { useLanguage } from "../../i18n/LanguageContext";
import { supportServicesText } from "../../i18n/supportServicesText";
import { formsDocumentRequest, formsDocumentError, documentBlob, saveDocumentBlob } from "../../api/formsDocumentApi";
function Viewer({ id, canView, canDownload }) {
  const { language, tr, direction, fontFamily } = useLanguage(), t = (key) => supportServicesText(key, language, tr);
  const [doc, setDoc] = useState(null), [href, setHref] = useState(""), [error, setError] = useState(""), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [refresh, setRefresh] = useState(0);
  const request = useRef(null), working = useRef(false), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; request.current?.abort(); }; }, []);
  useEffect(() => {
    const controller = new AbortController(); let objectUrl = ""; setDoc(null); setHref(""); setError(""); setLoading(true);
    if (!canView) { setLoading(false); return () => controller.abort(); }
    (async () => {
      try { const result = await formsDocumentRequest("GET", `/${id}`, undefined, { signal: controller.signal }); if (!result?.success || !result.document?._id) throw new Error("Invalid document");
        const blob = await documentBlob(result.document, "view", { signal: controller.signal }); if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob); setDoc(result.document); setHref(objectUrl);
      } catch (failure) { if (!controller.signal.aborted) setError(formsDocumentError(failure)); }
      finally { if (!controller.signal.aborted) setLoading(false); }
    })(); return () => { controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [id, canView, refresh]);
  const download = async () => {
    if (working.current || !doc || !canDownload) return;
    working.current = true; setBusy(true); setError(""); const controller = new AbortController(); request.current = controller;
    try { const blob = await documentBlob(doc, "download", { signal: controller.signal }); if (!controller.signal.aborted && alive.current) saveDocumentBlob(blob, doc.original.originalFileName); }
    catch (failure) { if (!controller.signal.aborted && alive.current) setError(formsDocumentError(failure)); }
    finally { working.current = false; if (alive.current) setBusy(false); }
  };
  if (!canView) return <p role="alert" className="p-6">{t("FD_FORBIDDEN")}</p>;
  const preview = doc?.preview || doc?.original;
  return <section className="mx-auto max-w-7xl p-3 md:p-5" dir={direction} style={{ fontFamily }}>
    <Link className="mb-3 inline-flex rounded border px-3 py-2 text-sky-800" to="/dashboard/support-services/forms-documents">{tr("Back")}: {t("Forms & Documents")}</Link>
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3"><h1 className="text-xl font-bold">{doc?.title || t("Document Preview")}</h1><div className="flex gap-3"><button className="rounded border px-3 py-2 disabled:opacity-40" disabled={loading || busy} onClick={() => setRefresh((value) => value + 1)}>{tr("Refresh")}</button>{canDownload && doc && <button className="rounded bg-teal-700 px-3 py-2 text-white disabled:opacity-40" disabled={busy} onClick={download}>{tr(busy ? "Downloading..." : "Download")}</button>}</div></header>
    {error && <p role="alert" className="mb-3 rounded bg-rose-50 p-3 text-rose-800">{t(error)}</p>}
    {loading && <p role="status" className="p-6">{t("Preparing Preview")}</p>}
    {doc && href && <><p className="mb-3 whitespace-pre-wrap text-sm" dir="auto">{doc.description}</p>{doc.preview && <p className="mb-3 text-sm">{t("PDF Preview")}: {preview.originalFileName}</p>}{preview.fileKind === "IMAGE" ? <img src={href} alt={doc.title} className="mx-auto max-h-[80vh] max-w-full rounded border object-contain" /> : <iframe title={`${t("Document Preview")}: ${doc.title}`} src={href} className="h-[78vh] min-h-[420px] w-full rounded border bg-white" referrerPolicy="no-referrer" />}</>}
  </section>;
}
export default function DocumentViewer() {
  const { id } = useParams(), { user, can } = useAuth();
  return <Viewer key={`${user?._id || user?.id}:${user?.role}:${id}`} id={id} canView={can(PERMISSIONS.FORMS_DOCUMENT_VIEW)} canDownload={can(PERMISSIONS.FORMS_DOCUMENT_DOWNLOAD)} />;
}

Viewer.propTypes = { id: supportProps.string, canView: supportProps.bool, canDownload: supportProps.bool };
