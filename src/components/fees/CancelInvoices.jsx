import SearchableNiswanSelect from "../common/SearchableNiswanSelect";
import { formatNiswanLabel } from "../../utils/niswanLabel";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../i18n/LanguageContext";
import { PERMISSIONS } from "../../auth/permissions";
import { translateInvoiceBilling } from "../../i18n/invoiceBillingText";
import { invoiceCancellationRequest } from "../../api/invoiceCancellationApi";

const defaults = { schoolId: "", acYear: "", status: "ISSUED", search: "" };
const storedFilters = (key) => { try { const value = JSON.parse(sessionStorage.getItem(key)); if (!value || typeof value !== "object") return null; return Object.fromEntries(Object.keys(defaults).map((field) => [field, typeof value[field] === "string" ? value[field] : defaults[field]])); } catch { return null; } };
const fieldClass = "mt-1 block w-full rounded border border-slate-300 bg-white p-2 text-sm";
export default function CancelInvoices() {
  const { user, can } = useAuth(), { tr, language, direction, fontFamily } = useLanguage();
  const role = String(user?.role || "").trim().toLowerCase(), identity = `${user?._id || user?.id || ""}:${role}`;
  const currentIdentity = useRef(identity); currentIdentity.current = identity;
  const allowed = ["superadmin", "hqadmin"].includes(role) && can(PERMISSIONS.ACCOUNTS_VIEW) && can(PERMISSIONS.ACCOUNTS_INVOICE_CANCEL_VIEW);
  const canCancel = allowed && can(PERMISSIONS.ACCOUNTS_INVOICE_CANCEL);
  const t = (text) => translateInvoiceBilling(text, language, tr);
  const storageKey = `unis:invoice-cancellation:v1:${identity}`;
  const [meta, setMeta] = useState({ schools: [], academicYears: [] }), [ready, setReady] = useState(false), [baselineYear, setBaselineYear] = useState("");
  const [draft, setDraft] = useState(defaults), [filters, setFilters] = useState(defaults), [page, setPage] = useState(1), [refresh, setRefresh] = useState(0), [metaRefresh, setMetaRefresh] = useState(0);
  const [data, setData] = useState(null), [loading, setLoading] = useState(false), [error, setError] = useState(""), [message, setMessage] = useState("");
  const [selected, setSelected] = useState(null), [detail, setDetail] = useState(null), [detailError, setDetailError] = useState(""), [detailBusy, setDetailBusy] = useState(false);
  const [reason, setReason] = useState(""), [saving, setSaving] = useState(false);
  const working = useRef(false), mounted = useRef(true), detailAbort = useRef(null), dialogRef = useRef(null), returnFocus = useRef(null);
  const locale = ({ en: "en-IN", ta: "ta-IN", ur: "ur-IN", ar: "ar", ml: "ml-IN", kn: "kn-IN", te: "te-IN" })[language] || "en-IN";
  const money = (value) => new Intl.NumberFormat(locale, { style: "currency", currency: "INR" }).format(Number(value || 0));
  const date = (value) => value && !Number.isNaN(new Date(value).getTime()) ? new Date(value).toLocaleString(locale) : "-";
  const code = (err) => err?.response?.data?.code || "BILL_UNAVAILABLE";
  const close = () => { if (working.current) return; detailAbort.current?.abort(); setSelected(null); setDetail(null); setReason(""); setDetailError(""); };
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; detailAbort.current?.abort(); }; }, []);
  useEffect(() => {
    const abort = new AbortController();
    setReady(false); setData(null); setSelected(null); setDetail(null); setError(""); setMessage(""); setPage(1); detailAbort.current?.abort();
    if (!allowed) return () => abort.abort();
    (async () => {
      try {
        const result = await invoiceCancellationRequest("GET", "/meta", undefined, { signal: abort.signal });
        if (abort.signal.aborted || currentIdentity.current !== identity) return;
        if (!result.success || !Array.isArray(result.schools) || !Array.isArray(result.academicYears)) throw new Error("Invalid metadata");
        const active = result.academicYears.filter((year) => year.active === "Active"), year = active.length === 1 ? String(active[0]._id) : "";
        const saved = storedFilters(storageKey) || { ...defaults, acYear: year };
        saved.acYear = !saved.acYear || result.academicYears.some((item) => String(item._id) === saved.acYear) ? saved.acYear : year;
        saved.schoolId = result.schools.some((item) => String(item._id) === saved.schoolId) ? saved.schoolId : "";
        if (!["ISSUED", "PARTIAL", "PAID", "CANCELLED", "ALL"].includes(saved.status)) saved.status = "ISSUED";
        setMeta(result); setBaselineYear(year); setDraft(saved); setFilters(saved); setReady(true);
      } catch (err) { if (!abort.signal.aborted && currentIdentity.current === identity) setError(code(err)); }
    })();
    return () => abort.abort();
  }, [allowed, identity, storageKey, metaRefresh]);
  useEffect(() => {
    if (!allowed || !ready) return;
    const abort = new AbortController(); setLoading(true); setData(null); setError("");
    (async () => {
      try {
        const result = await invoiceCancellationRequest("GET", "", undefined, { params: { ...filters, page: String(page), limit: "50" }, signal: abort.signal });
        if (abort.signal.aborted || currentIdentity.current !== identity) return;
        if (!result.success || !Array.isArray(result.rows) || !result.pagination) throw new Error("Invalid invoices");
        setData({ ...result, owner: identity });
      } catch (err) { if (!abort.signal.aborted && currentIdentity.current === identity) setError(code(err)); }
      finally { if (!abort.signal.aborted && currentIdentity.current === identity) setLoading(false); }
    })();
    return () => abort.abort();
  }, [allowed, ready, filters, page, refresh, identity]);
  const dialogOpen = allowed && selected?.owner === identity;
  useEffect(() => {
    if (!dialogOpen) return;
    const oldOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector("button")?.focus();
    const keys = (event) => {
      if (event.key === "Escape" && !working.current) { event.preventDefault(); detailAbort.current?.abort(); setSelected(null); }
      if (event.key === "Tab") {
        const nodes = [...(dialogRef.current?.querySelectorAll('button:not(:disabled),textarea:not(:disabled),input:not(:disabled)') || [])];
        const first = nodes[0], last = nodes.at(-1); if (!first) { event.preventDefault(); return; }
        if (event.shiftKey && (document.activeElement === first || !dialogRef.current.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || !dialogRef.current.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", keys);
    return () => { document.body.style.overflow = oldOverflow; document.removeEventListener("keydown", keys); if (returnFocus.current?.isConnected) returnFocus.current.focus(); };
  }, [dialogOpen]);
  const apply = (next) => { setFilters({ ...next }); setDraft({ ...next }); setPage(1); try { sessionStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Optional cache. */ } };
  const openDetails = async (invoice) => {
    returnFocus.current = document.activeElement; detailAbort.current?.abort(); const abort = new AbortController(); detailAbort.current = abort;
    setSelected({ id: invoice._id, owner: identity }); setDetail(null); setDetailError(""); setDetailBusy(true); setReason("");
    try {
      const result = await invoiceCancellationRequest("GET", `/${invoice._id}`, undefined, { signal: abort.signal });
      if (!abort.signal.aborted && currentIdentity.current === identity) {
        if (!result.success || !result.invoice?._id) throw new Error("Invalid invoice");
        setDetail(result.invoice);
      }
    } catch (err) { if (!abort.signal.aborted && currentIdentity.current === identity) setDetailError(code(err)); }
    finally { if (!abort.signal.aborted && currentIdentity.current === identity) setDetailBusy(false); }
  };
  const submit = async () => {
    if (!canCancel || !detail?.canCancel || !reason.trim() || reason.trim().length > 500 || working.current) return;
    working.current = true; setSaving(true); setDetailError("");
    try {
      const result = await invoiceCancellationRequest("POST", `/${detail._id}/cancel`, { reason: reason.trim(), expectedRevision: detail.revision });
      if (mounted.current && currentIdentity.current === identity) {
        if (!result.success) throw new Error("Invalid cancellation result");
        setSelected(null); setDetail(null); setReason(""); setMessage(`${t("Invoice cancelled successfully.")} ${result.invoiceNo}`); setRefresh((value) => value + 1);
      }
    } catch (err) { if (mounted.current && currentIdentity.current === identity) setDetailError(code(err)); }
    finally { working.current = false; if (mounted.current) setSaving(false); }
  };
  if (!allowed) return <p role="alert" className="p-6" dir={direction}>{t("BILL_FORBIDDEN")}</p>;
  const rows = data?.owner === identity ? data.rows : [], pagination = data?.owner === identity ? data.pagination : null;
  return <section className="min-h-screen bg-slate-50 p-3 md:p-6" dir={direction} style={{ fontFamily }}>
    <header className="rounded-xl bg-gradient-to-r from-sky-800 to-teal-700 p-5 text-white shadow-lg">
      <Link className="text-sm underline" to="/dashboard/accountsPage">{tr("Back to Accounts")}</Link><h1 className="mt-2 text-2xl font-bold">{t("Cancel Invoices")}</h1>
      <p className="mt-2 text-sm">{tr("Review the invoice and payment history before cancellation. A cancellation reason is required.")}</p>
    </header>
    <form className="mt-4 grid gap-3 rounded-xl border bg-white p-4 md:grid-cols-5" onSubmit={(event) => { event.preventDefault(); apply(draft); }}>
      <label className="text-sm">{tr("Academic Year")}<select className={fieldClass} value={draft.acYear} disabled={!ready} onChange={(event) => setDraft((value) => ({ ...value, acYear: event.target.value }))}><option value="">{tr("All")}</option>{meta.academicYears.map((year) => <option key={year._id} value={year._id}>{year.acYear}</option>)}</select></label>
      <label className="text-sm">{tr("Niswan")}<SearchableNiswanSelect schools={meta.schools} className={fieldClass} value={draft.schoolId} disabled={!ready} onChange={(event) => setDraft((value) => ({ ...value, schoolId: event.target.value }))}><option value="">{tr("All")}</option>{meta.schools.map((school) => <option key={school._id} value={school._id}>{formatNiswanLabel(school)}</option>)}</SearchableNiswanSelect>{draft.schoolId && <p className="mt-1 whitespace-normal break-words text-xs text-slate-600">{formatNiswanLabel(meta.schools.find((school) => String(school._id) === String(draft.schoolId)))}</p>}</label>
      <label className="text-sm">{tr("Status")}<select className={fieldClass} value={draft.status} onChange={(event) => setDraft((value) => ({ ...value, status: event.target.value }))}>{["ISSUED", "PARTIAL", "PAID", "CANCELLED", "ALL"].map((status) => <option key={status} value={status}>{status === "CANCELLED" ? t("Cancelled") : tr(status)}</option>)}</select></label>
      <label className="text-sm">{tr("Search")}<input className={fieldClass} maxLength={100} value={draft.search} placeholder={tr("Invoice number, student name or ID")} onChange={(event) => setDraft((value) => ({ ...value, search: event.target.value }))} /></label>
      <div className="flex flex-wrap items-end gap-2"><button type="submit" disabled={!ready} className="rounded bg-blue-700 px-3 py-2 text-sm text-white">{tr("Apply")}</button><button type="button" className="rounded border px-3 py-2 text-sm" disabled={!ready} onClick={() => apply({ ...defaults, acYear: baselineYear })}>{tr("Reset Filters")}</button><button type="button" className="rounded border px-3 py-2 text-sm" onClick={() => ready ? setRefresh((value) => value + 1) : setMetaRefresh((value) => value + 1)}>{tr("Refresh")}</button></div>
    </form>
    {error && <p role="alert" className="mt-3 rounded border border-rose-200 bg-rose-50 p-3 text-rose-800">{t(error)}</p>}
    {message && <p role="status" className="mt-3 rounded bg-green-50 p-3 text-green-800">{message}</p>}
    {loading || !ready && !error ? <p role="status" className="p-8 text-center">{tr("Loading...")}</p> : !error && <div className="mt-4 overflow-x-auto rounded-xl border bg-white">
      <table className="w-full text-left text-sm"><thead className="bg-slate-100"><tr>{["Invoice Number", "Niswan", "Student", "Academic Year", "Course", "Total", "Paid", "Balance", "Status", "Action"].map((label) => <th key={label} className="p-3">{tr(label)}</th>)}</tr></thead>
        <tbody>{!rows.length ? <tr><td colSpan={10} className="p-8 text-center">{tr("No data")}</td></tr> : rows.map((invoice) => <tr key={invoice._id} className="border-t align-middle">
          <td className="p-3 font-semibold">{invoice.invoiceNo}<p className="text-xs font-normal text-slate-500">{date(invoice.createdAt)}</p></td><td className="p-3">{formatNiswanLabel(invoice.school, "-")}</td><td className="p-3">{invoice.user?.name || "-"}<p>{invoice.student?.rollNumber || "-"}</p></td><td className="p-3">{invoice.academicYear?.acYear || "-"}</td><td className="p-3">{invoice.courseNamesText || invoice.course?.name || "-"}<p className="text-xs text-slate-500">{invoice.source}</p></td><td className="p-3">{money(invoice.total)}</td><td className="p-3">{money(invoice.paidTotal)}</td><td className="p-3">{money(invoice.balance)}</td><td className="p-3">{invoice.status === "CANCELLED" ? t("Cancelled") : tr(invoice.status)}</td><td className="p-3"><button type="button" className="rounded border border-sky-300 px-3 py-2 text-sky-800" aria-haspopup="dialog" onClick={() => openDetails(invoice)}>{t("Invoice Details")}</button>{invoice.blockReason && invoice.blockReason !== "BILL_CANCELLED" && <p className="mt-1 max-w-xs text-xs text-slate-600">{t(invoice.blockReason)}</p>}</td>
        </tr>)}</tbody></table>
    </div>}
    {pagination && !loading && <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm"><span>{tr("Total Records")}: {pagination.total}</span><div className="flex items-center gap-3"><button type="button" className="rounded border p-2 disabled:opacity-40" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>{tr("Previous")}</button><span>{page} / {pagination.pages}</span><button type="button" className="rounded border p-2 disabled:opacity-40" disabled={page >= pagination.pages} onClick={() => setPage((value) => value + 1)}>{tr("Next")}</button></div></div>}
    {dialogOpen && createPortal(<div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/50 p-3" onClick={close}><section ref={dialogRef} role="dialog" aria-modal="true" aria-label={t("Invoice Details")} dir={direction} style={{ fontFamily }} className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}>
      <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-bold">{t("Invoice Details")}</h2><button type="button" className="rounded border px-3 py-2 disabled:opacity-40" disabled={saving} onClick={close}>{tr("Close")}</button></div>
      {detailBusy && <p role="status" className="p-5">{tr("Loading...")}</p>}{detailError && <p role="alert" className="mt-3 rounded bg-rose-50 p-3 text-rose-800">{t(detailError)}</p>}
      {detail && <><h3 className="mt-4 font-semibold">{detail.invoiceNo} · {detail.user?.name || "-"}</h3><p>{detail.academicYear?.acYear} · {formatNiswanLabel(detail.school, "-")} · {detail.courseNamesText || detail.course?.name}</p><p className="mt-3">{tr("Total")}: {money(detail.total)} · {tr("Paid")}: {money(detail.paidTotal)} · {tr("Balance")}: {money(detail.balance)}</p>
        <ul className="my-3 divide-y rounded border p-3">{(detail.items || []).map((item, index) => <li className="flex justify-between gap-3 py-2" key={`${item.headCode}:${index}`}><span>{item.headName}</span><span>{money(item.netAmount)}</span></li>)}</ul>
        {(detail.batches || []).map((batch, index) => <p key={`${batch.batchNo}:${index}`} className="text-sm">{batch.batchNo || "-"} · {batch.status} · {batch.itemStatus}</p>)}
        {detail.status === "CANCELLED" ? <div className="mt-3 rounded bg-slate-100 p-3"><p>{t("Cancelled By")}: {detail.cancelledBy?.name || "-"}</p><p>{t("Cancelled At")}: {date(detail.cancelledAt)}</p><p className="whitespace-pre-wrap" dir="auto">{t("Cancellation Reason")}: {detail.cancellationReason}</p></div> : detail.canCancel && canCancel ? <div className="mt-4 space-y-3"><label className="block text-sm font-semibold">{t("Cancellation Reason")}<textarea className={fieldClass} required maxLength={500} value={reason} disabled={saving} dir="auto" onChange={(event) => setReason(event.target.value)} /></label><p className="text-sm text-slate-600">{tr("This cancels the whole unpaid invoice. It does not create a replacement invoice or record a payment.")}</p><button type="button" className="rounded bg-rose-700 px-4 py-2 font-semibold text-white disabled:opacity-40" disabled={saving || !reason.trim()} onClick={submit}>{t("Confirm Cancellation")}</button></div> : <p className="mt-3 rounded bg-amber-50 p-3">{t(detail.blockReason || "BILL_FORBIDDEN")}</p>}
      </>}
    </section></div>, document.body)}
  </section>;
}
