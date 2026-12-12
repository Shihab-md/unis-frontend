import { supportProps } from "./propValidators";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../i18n/LanguageContext";
import { PERMISSIONS } from "../../auth/permissions";
import { supportServicesText, documentLanguageName } from "../../i18n/supportServicesText";
import { formsDocumentRequest, formsDocumentError, documentBlob, saveDocumentBlob } from "../../api/formsDocumentApi";
import { SupportBackLink } from "./SupportServices";
import DocumentForm from "./DocumentForm";
const defaults = { search: "", language: "", fileKind: "", status: "Active" };
const field = "mt-1 w-full rounded border border-slate-300 bg-white p-2 text-sm";
const cachedFilters = (key) => { try { const value = JSON.parse(sessionStorage.getItem(key)); return Object.fromEntries(Object.keys(defaults).map((name) => [name, typeof value?.[name] === "string" ? value[name] : defaults[name]])); } catch { return { ...defaults }; } };
function DocumentList({ identity, canView, canManage, canDownload }) {
  const { language, tr, direction, fontFamily } = useLanguage(), t = (key) => supportServicesText(key, language, tr);
  const storageKey = `unis:forms-documents:v1:${identity}`;
  const [filters, setFilters] = useState(() => cachedFilters(storageKey)), [draft, setDraft] = useState(() => cachedFilters(storageKey)), [page, setPage] = useState(1), [refresh, setRefresh] = useState(0);
  const [meta, setMeta] = useState(null), [data, setData] = useState(null), [loading, setLoading] = useState(true), [error, setError] = useState(""), [message, setMessage] = useState("");
  const [editor, setEditor] = useState(null), [editing, setEditing] = useState(false), [downloading, setDownloading] = useState("");
  const alive = useRef(true), editAbort = useRef(null), downloadAbort = useRef(null), downloadingRef = useRef(false);
  const manage = canManage && meta?.access?.manage, download = canDownload && meta?.access?.download;
  useEffect(() => { alive.current = true; return () => { alive.current = false; editAbort.current?.abort(); downloadAbort.current?.abort(); }; }, []);
  useEffect(() => { if (!manage) setEditor(null); }, [manage]);
  useEffect(() => {
    const controller = new AbortController(); setMeta(null); setError("");
    if (!canView) return () => controller.abort();
    (async () => {
      try { const result = await formsDocumentRequest("GET", "/meta", undefined, { signal: controller.signal });
        if (!result?.success || !Array.isArray(result.roles) || !Array.isArray(result.languages) || !result.access) throw new Error("Invalid metadata");
        if (!controller.signal.aborted) setMeta(result);
      } catch (failure) { if (!controller.signal.aborted) setError(formsDocumentError(failure)); }
    })(); return () => controller.abort();
  }, [canView, refresh]);
  useEffect(() => {
    const controller = new AbortController(); setData(null); setLoading(true);
    if (!canView || !meta) { setLoading(false); return () => controller.abort(); }
    (async () => {
      try { const result = await formsDocumentRequest("GET", "", undefined, { signal: controller.signal, params: { ...filters, status: manage ? filters.status : "Active", page: String(page), limit: "20" } });
        if (!result?.success || !Array.isArray(result.rows) || !result.pagination) throw new Error("Invalid list");
        if (!controller.signal.aborted) { setData(result); setError(""); }
      } catch (failure) { if (!controller.signal.aborted) setError(formsDocumentError(failure)); }
      finally { if (!controller.signal.aborted) setLoading(false); }
    })(); return () => controller.abort();
  }, [canView, meta, filters, page, manage]);
  const apply = (values) => { setDraft({ ...values }); setFilters({ ...values }); setPage(1); setMessage(""); try { sessionStorage.setItem(storageKey, JSON.stringify(values)); } catch { /* Optional storage. */ } };
  const edit = async (row) => {
    editAbort.current?.abort(); const controller = new AbortController(); editAbort.current = controller; setEditing(true); setError("");
    try { const result = await formsDocumentRequest("GET", `/${row._id}`, undefined, { signal: controller.signal }); if (!result?.success || !result.document?._id) throw new Error("Invalid document"); if (!controller.signal.aborted) setEditor({ current: result.document }); }
    catch (failure) { if (!controller.signal.aborted) setError(formsDocumentError(failure)); }
    finally { if (!controller.signal.aborted) setEditing(false); }
  };
  const downloadFile = async (row) => {
    if (downloadingRef.current || !download) return;
    downloadingRef.current = true; setDownloading(row._id); setError(""); const controller = new AbortController(); downloadAbort.current = controller;
    try { const result = await formsDocumentRequest("GET", `/${row._id}`, undefined, { signal: controller.signal }); if (!result?.success || !result.document?._id) throw new Error("Invalid document"); const doc = result.document;
      const blob = await documentBlob(doc, "download", { signal: controller.signal }); if (!controller.signal.aborted && alive.current) saveDocumentBlob(blob, doc.original.originalFileName);
    } catch (failure) { if (!controller.signal.aborted && alive.current) setError(formsDocumentError(failure)); }
    finally { downloadingRef.current = false; if (alive.current) setDownloading(""); }
  };
  if (!canView) return <p className="p-5" role="alert" dir={direction}>{t("FD_FORBIDDEN")}</p>;
  return <section className="mx-auto max-w-7xl p-3 md:p-6" dir={direction} style={{ fontFamily }}>
    <SupportBackLink /><header className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-teal-800 p-5 text-white"><h1 className="text-2xl font-bold">{t("Forms & Documents")}</h1>{manage && <button className="rounded border border-white px-4 py-2 font-semibold" onClick={() => setEditor({ current: null })}>{t("Add Document")}</button>}</header>
    <form className="my-4 grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-2 lg:grid-cols-5" onSubmit={(event) => { event.preventDefault(); apply(draft); }}>
      <label>{tr("Search")}<input className={field} maxLength={100} value={draft.search} onChange={(event) => setDraft((value) => ({ ...value, search: event.target.value }))} /></label>
      <label>{t("Document Language")}<select className={field} value={draft.language} disabled={!meta} onChange={(event) => setDraft((value) => ({ ...value, language: event.target.value }))}><option value="">{tr("All")}</option>{meta?.languages.map((value) => <option key={value} value={value}>{t(documentLanguageName(value))}</option>)}</select></label>
      <label>{tr("File Type")}<select className={field} value={draft.fileKind} onChange={(event) => setDraft((value) => ({ ...value, fileKind: event.target.value }))}><option value="">{tr("All")}</option>{["PDF", "IMAGE", "WORD", "EXCEL"].map((value) => <option key={value}>{value}</option>)}</select></label>
      {manage && <label>{tr("Status")}<select className={field} value={draft.status} onChange={(event) => setDraft((value) => ({ ...value, status: event.target.value }))}>{["Active", "In-Active", "ALL"].map((value) => <option key={value} value={value}>{tr(value)}</option>)}</select></label>}
      <div className="flex flex-wrap items-end gap-2"><button disabled={!meta} className="rounded bg-teal-700 px-3 py-2 text-white disabled:opacity-40" type="submit">{tr("Apply")}</button><button disabled={!meta} className="rounded border px-3 py-2" type="button" onClick={() => apply(defaults)}>{tr("Reset Filters")}</button><button className="rounded border px-3 py-2" type="button" onClick={() => { setError(""); setRefresh((value) => value + 1); }}>{tr("Refresh")}</button></div>
    </form>
    {error && <p role="alert" className="mb-3 rounded bg-rose-50 p-3 text-rose-800">{t(error)}</p>}{message && <p role="status" className="mb-3 rounded bg-green-50 p-3 text-green-800">{t(message)}</p>}
    {loading || !meta && !error ? <p role="status" className="p-6">{tr("Loading...")}</p> : data && <div className="overflow-x-auto rounded-xl border bg-white"><table className="w-full text-start text-sm"><thead className="bg-slate-100"><tr>{["Title", "Description", "Document Language", "File Type", ...(manage ? ["Status"] : []), "Action"].map((title) => <th className="p-3 text-start" key={title}>{t(title)}</th>)}</tr></thead><tbody>{data.rows.length ? data.rows.map((doc) => <tr key={doc._id} className="border-t align-middle"><td className="max-w-xs p-3"><b className="break-words" dir="auto">{doc.title}</b><p className="break-all text-xs text-slate-500">{doc.original.originalFileName}</p></td><td className="max-w-md whitespace-pre-wrap break-words p-3" dir="auto">{doc.description || "-"}</td><td className="p-3">{t(documentLanguageName(doc.language))}</td><td className="p-3">{doc.original.fileKind}<p className="text-xs">{(doc.original.fileSize / 1024 / 1024).toFixed(2)} MB</p></td>{manage && <td className="p-3">{tr(doc.status)}</td>}<td className="p-3"><div className="flex flex-wrap gap-2"><Link className="rounded border border-sky-300 px-3 py-2 text-sky-800" to={`/dashboard/support-services/forms-documents/${doc._id}/view`}>{tr("View")}</Link>{download && <button className="rounded border border-teal-300 px-3 py-2 text-teal-800 disabled:opacity-40" disabled={Boolean(downloading)} onClick={() => downloadFile(doc)}>{tr(downloading === doc._id ? "Downloading..." : "Download")}</button>}{manage && <button className="rounded border px-3 py-2 disabled:opacity-40" disabled={editing} onClick={() => edit(doc)}>{tr("Edit")}</button>}</div></td></tr>) : <tr><td className="p-8 text-center" colSpan={manage ? 6 : 5}>{t("No documents are available.")}</td></tr>}</tbody></table></div>}
    {data && !loading && <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><span>{tr("Total Records")}: {data.pagination.total}</span><div className="flex items-center gap-3"><button className="rounded border p-2 disabled:opacity-40" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>{tr("Previous")}</button><span>{page} / {data.pagination.pages}</span><button className="rounded border p-2 disabled:opacity-40" disabled={page >= data.pagination.pages} onClick={() => setPage((value) => value + 1)}>{tr("Next")}</button></div></div>}
    {editor && manage && <DocumentForm key={editor.current?._id || "new"} current={editor.current} meta={meta} onClose={() => setEditor(null)} onSaved={() => { setEditor(null); setMessage("Document saved successfully."); setPage(1); setRefresh((value) => value + 1); }} />}
  </section>;
}
export default function FormsDocuments() {
  const { user, can } = useAuth(), role = String(user?.role || "").toLowerCase();
  const identity = `${user?._id || user?.id || ""}:${role}`;
  return <DocumentList key={identity} identity={identity} canView={can(PERMISSIONS.FORMS_DOCUMENT_VIEW)} canDownload={can(PERMISSIONS.FORMS_DOCUMENT_DOWNLOAD)} canManage={["superadmin", "hqadmin"].includes(role) && can(PERMISSIONS.FORMS_DOCUMENT_MANAGE)} />;
}

DocumentList.propTypes = { identity: supportProps.string, canView: supportProps.bool, canManage: supportProps.bool, canDownload: supportProps.bool };
