import { supportProps } from "./propValidators";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../../i18n/LanguageContext";
import { supportServicesText, documentLanguageName } from "../../i18n/supportServicesText";
import { formsDocumentRequest, formsDocumentError, uploadDocumentFile } from "../../api/formsDocumentApi";
import DocumentDialog from "./DocumentDialog";
const field = "mt-1 block w-full rounded border border-slate-300 bg-white p-2";
const fileKind = (file, current) => file ? /\.(docx?|xlsx?)$/i.test(file.name) ? "OFFICE" : "OTHER" : ["WORD", "EXCEL"].includes(current?.original?.fileKind) ? "OFFICE" : "OTHER";
export default function DocumentForm({ current, meta, onClose, onSaved }) {
  const { language, tr, direction, fontFamily } = useLanguage(), t = (key) => supportServicesText(key, language, tr);
  const [form, setForm] = useState({ title: current?.title || "", description: current?.description || "", language: current?.language || "en", status: current?.status || "Active", visibleRoles: current?.visibleRoles || [...meta.roles] });
  const [fileGeneration, setFileGeneration] = useState(0), [original, setOriginal] = useState(null), [preview, setPreview] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(""), [progress, setProgress] = useState("");
  const [locked, setLocked] = useState(false), [stale, setStale] = useState(false);
  const controller = useRef(null), alive = useRef(true), working = useRef(false), cached = useRef({}), pending = useRef(null), requestKey = useRef(window.crypto.randomUUID());
  useEffect(() => { alive.current = true; return () => { alive.current = false; controller.current?.abort(); }; }, []);
  const office = fileKind(original, current) === "OFFICE", disabled = busy || locked;
  const change = (key, value) => { if (disabled) return; setForm((previous) => ({ ...previous, [key]: value })); setError(""); };
  const choose = (event, slot) => {
    const file = event.target.files?.[0] || null;
    const invalid = file && (!file.size || file.size > 20 * 1024 * 1024) ? "FD_SIZE"
      : file && !(slot === "preview" ? /\.pdf$/i : /\.(pdf|png|jpe?g|docx?|xlsx?)$/i).test(file.name) ? "FD_FILE" : "";
    if (invalid) {
      event.target.value = ""; cached.current[slot] = null;
      if (slot === "original") { setOriginal(null); setPreview(null); setFileGeneration((value) => value + 1); cached.current.preview = null; }
      else setPreview(null);
      setError(invalid); return;
    }
    cached.current[slot] = null; setError("");
    if (slot === "original") { setOriginal(file); setFileGeneration((value) => value + 1); setPreview(null); cached.current.preview = null; } else setPreview(file);
  };
  const submit = async (event) => {
    event.preventDefault(); if (working.current || stale) return;
    if (!pending.current && (!form.title.trim() || !form.visibleRoles.length)) return setError("FD_FIELDS");
    if (!pending.current && !current && !original) return setError("FD_FILE");
    if (!pending.current && office && (!current || original) && !preview) return setError("FD_PREVIEW");
    working.current = true; setBusy(true); setError(""); controller.current = new AbortController();
    try {
      if (!pending.current) {
        for (const [slot, file] of [["original", original], ["preview", office ? preview : null]]) {
          if (!file || cached.current[slot]) continue;
          const uploadId = await uploadDocumentFile(file, slot, { documentId: current?._id || null, signal: controller.current.signal,
            onProgress: (loaded, total) => { if (alive.current) setProgress(`${t("Uploading")}: ${file.name} ${Math.round(loaded / total * 100)}%`); } });
          cached.current[slot] = uploadId;
        }
        pending.current = { ...form, title: form.title.trim(), description: form.description.trim(), requestKey: requestKey.current,
          ...(current ? { expectedRevision: current.revision || 0 } : {}),
          ...(cached.current.original ? { originalUploadId: cached.current.original } : {}), ...(office && cached.current.preview ? { previewUploadId: cached.current.preview } : {}) };
        setLocked(true);
      }
      setProgress(tr("Saving..."));
      const result = await formsDocumentRequest(current ? "PUT" : "POST", current ? `/${current._id}` : "", pending.current, { signal: controller.current.signal });
      if (!result?.success || !result.document?._id) throw new Error("Invalid save response");
      if (alive.current) onSaved(result.document);
    } catch (failure) {
      if (alive.current && !controller.current.signal.aborted) {
        const code = formsDocumentError(failure); setError(code);
        if (code === "FD_STALE" || code === "FD_UPLOAD" || code === "FD_FORBIDDEN") setStale(true);
        if (["FD_FIELDS", "FD_PREVIEW", "FD_FILE"].includes(code)) { pending.current = null; setLocked(false); }
      }
    } finally { working.current = false; if (alive.current) { setBusy(false); setProgress(""); } }
  };
  return <DocumentDialog title={t(current ? "Edit Document" : "Add Document")} onClose={onClose} busy={busy} closeLabel={tr("Close")} direction={direction} fontFamily={fontFamily}>
    <form onSubmit={submit} className="space-y-4">
      {error && <p role="alert" className="rounded bg-rose-50 p-3 text-rose-800">{t(error)}</p>}
      <label className="block">{tr("Title")}<input className={field} value={form.title} maxLength={160} required disabled={disabled} onChange={(event) => change("title", event.target.value)} dir="auto" /></label>
      <label className="block">{tr("Description")}<textarea className={field} value={form.description} maxLength={3000} disabled={disabled} onChange={(event) => change("description", event.target.value)} dir="auto" /></label>
      <div className="grid gap-4 md:grid-cols-2"><label>{t("Document Language")}<select className={field} value={form.language} disabled={disabled} onChange={(event) => change("language", event.target.value)}>{meta.languages.map((value) => <option key={value} value={value}>{t(documentLanguageName(value))}</option>)}</select></label><label>{tr("Status")}<select className={field} value={form.status} disabled={disabled} onChange={(event) => change("status", event.target.value)}>{["Active", "In-Active"].map((value) => <option key={value} value={value}>{tr(value)}</option>)}</select></label></div>
      <p className="text-sm text-slate-600">{t("Inactive documents are hidden from readers.")}</p>
      <fieldset disabled={disabled} className="rounded border p-3"><legend className="px-1 font-semibold">{t("Visible To")}</legend><div className="mb-3 flex gap-3 text-sm"><button type="button" className="rounded border px-2 py-1" onClick={() => change("visibleRoles", [...meta.roles])}>{t("Select All Roles")}</button><button type="button" className="rounded border px-2 py-1" onClick={() => change("visibleRoles", [])}>{t("Clear Roles")}</button></div><div className="grid gap-2 sm:grid-cols-3">{meta.roles.map((role) => <label key={role} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.visibleRoles.includes(role)} onChange={(event) => change("visibleRoles", event.target.checked ? [...form.visibleRoles, role] : form.visibleRoles.filter((value) => value !== role))} /><span>{tr(({ hqadmin: "HQ Admin", accountant: "Accountant", hquser: "HQ User", hqstaff: "HQ Staff", supervisor: "Supervisor", admin: "Niswan Admin", employee: "Employee", teacher: "Teacher", usthadh: "Usthadh", student: "Student", parent: "Parent", warden: "Warden", staff: "Staff", guest: "Guest" })[role] || role)}</span></label>)}</div></fieldset>
      <p className="text-sm text-slate-600">{t("Supported files: PDF, JPG, PNG, Word and Excel. Maximum 20 MB per file.")}</p>
      {current && <p className="text-sm">{t("Leave files empty to keep the current files.")}</p>}
      <label className="block">{t("Original File")}<input className={field} type="file" accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx" disabled={disabled} onChange={(event) => choose(event, "original")} />{current && <span className="text-xs">{current.original.originalFileName}</span>}</label>
      {office && <label className="block">{t("PDF Preview")}<input key={fileGeneration} className={field} type="file" accept=".pdf" disabled={disabled} onChange={(event) => choose(event, "preview")} /><span className="text-sm">{t("Upload a PDF preview for Word or Excel files.")}</span>{current?.preview && !original && <p className="text-xs">{current.preview.originalFileName}</p>}</label>}
      {progress && <p role="status" className="break-words text-sm">{progress}</p>}
      <button type="submit" disabled={busy || stale} className="rounded bg-teal-700 px-4 py-2 font-semibold text-white disabled:opacity-40">{t(locked ? "Retry Save" : "Save")}</button>
    </form>
  </DocumentDialog>;
}

DocumentForm.propTypes = { current: supportProps.object, meta: supportProps.requiredObject, onClose: supportProps.func, onSaved: supportProps.func };
