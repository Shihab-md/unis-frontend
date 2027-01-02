import SearchableNiswanSelect from "../common/SearchableNiswanSelect";
import { formatNiswanLabel } from "../../utils/niswanLabel";
import { useEffect, useMemo, useRef, useState } from "react";
import { fetchDueInvoices, createPaymentBatch } from "../../api/feesApi.js";
import { proofFailure } from "./proofClient";
import { ProofPicker, ConfirmProof, useProofText, uploadSelected } from "./PaymentProof";
import { getAcademicYearsFromCache } from "../../utils/AcademicYearHelper";
import { getSchoolsFromCache } from "../../utils/SchoolHelper";
import { showSwalAlert, LinkIcon, getFormattedDate } from "../../utils/CommonHelper";
import { useLanguage } from "../../i18n/LanguageContext";
import { useAuth } from "../../context/AuthContext";
import { PERMISSIONS } from "../../auth/permissions";
import { isHqAccountsRole } from "../../auth/roles";

const yearMessages = {
  en: ["Academic year unavailable. Contact HQ.", "Choose invoices from one academic year per batch."],
  ta: ["கல்வியாண்டு கிடைக்கவில்லை. தலைமையகத்தைத் தொடர்பு கொள்ளவும்.", "ஒரு தொகுப்பிற்கு ஒரே கல்வியாண்டின் விலைப்பட்டியல்களைத் தேர்ந்தெடுக்கவும்."],
  ar: ["العام الدراسي غير متاح. تواصل مع الإدارة.", "اختر فواتير عام دراسي واحد فقط لكل دفعة."],
  ur: ["تعلیمی سال دستیاب نہیں۔ ہیڈ آفس سے رابطہ کریں۔", "ہر بیچ میں صرف ایک تعلیمی سال کے بل منتخب کریں۔"],
  ml: ["അധ്യയന വർഷം ലഭ്യമല്ല. ആസ്ഥാനവുമായി ബന്ധപ്പെടുക.", "ഒരു ബാച്ചിൽ ഒരു അധ്യയന വർഷത്തിലെ ബില്ലുകൾ മാത്രം തിരഞ്ഞെടുക്കുക."],
  kn: ["ಶೈಕ್ಷಣಿಕ ವರ್ಷ ಲಭ್ಯವಿಲ್ಲ. ಕೇಂದ್ರ ಕಚೇರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.", "ಒಂದು ಬ್ಯಾಚ್‌ಗೆ ಒಂದೇ ಶೈಕ್ಷಣಿಕ ವರ್ಷದ ಬಿಲ್‌ಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ."],
  te: ["విద్యా సంవత్సరం అందుబాటులో లేదు. ప్రధాన కార్యాలయాన్ని సంప్రదించండి.", "ఒక బ్యాచ్‌కు ఒకే విద్యా సంవత్సరానికి చెందిన బిల్లులను ఎంచుకోండి."],
};

const refId = value => String(value?._id ?? value ?? "");
const matchesScope = (invoice, schoolId, yearId) =>
  refId(invoice?.schoolId) === schoolId && refId(invoice?.acYear) === yearId;

export default function BulkPaymentCreate() {
  const { language, tr } = useLanguage();
  const [yearUnavailable, oneYearOnly] = yearMessages[language] || yearMessages.en;
  const [yearsLoaded, setYearsLoaded] = useState(false);
  const { user, can } = useAuth();
  const role = String(user?.role || "").toLowerCase();
  const isHqAccounts = isHqAccountsRole(role);
  const fixedSchoolId = localStorage.getItem("schoolId") || "";
  const canViewInvoices = can(PERMISSIONS.ACCOUNTS_SCHOOL_INVOICES_VIEW);
  const canSubmitBatch = can(PERMISSIONS.ACCOUNTS_PAYMENT_BATCH_SUBMIT);

  const [schools, setSchools] = useState([]);
  const [schoolId, setSchoolId] = useState(isHqAccounts ? "" : fixedSchoolId);
  const [academicYears, setAcademicYears] = useState([]);
  const [selectedAcYear, setSelectedAcYear] = useState("");

  const [invoices, setInvoices] = useState([]);
  const [selected, setSelected] = useState({});
  const [mode, setMode] = useState("bank");
  const [referenceNo, setReferenceNo] = useState("");

  const [proof,setProof]=useState(null);
  const [review,setReview]=useState(null);
  const submitting=useRef(false);
  const t=useProofText();
  const [processing, setProcessing] = useState(false);
  const [uploadingProof, setUploadingProof] = useState(false);

  // ✅ Filter popup
  const [showFilterPopup, setShowFilterPopup] = useState(false);

  // ✅ Filters
  const [filterInvoiceNo, setFilterInvoiceNo] = useState("");
  const [filterStudentName, setFilterStudentName] = useState("");
  const [filterCourse, setFilterCourse] = useState("");
  const [filterFeesType, setFilterFeesType] = useState("");
  const [filterRollNumber, setFilterRollNumber] = useState("");

  // ✅ Select-all checkbox ref (for indeterminate UI)
  const selectAllRef = useRef(null);

  // ----------------------------------------------------
  // Load academic years and preselect active one
  // ----------------------------------------------------
  useEffect(() => {
    let alive = true;

    const loadAcademicYears = async () => {
      try {
        const years = await getAcademicYearsFromCache();
        if (!alive) return;

        const list = Array.isArray(years) ? [...years] : [];
        const active = list.filter(y => y.active === "Active");
        if (active.length !== 1 || !active[0]._id) return;
        setAcademicYears(list.sort((a, b) => String(b.acYear).localeCompare(String(a.acYear))));
        setSelectedAcYear(active[0]._id);
      } catch (e) {
        console.log(e);
      } finally {
        if (alive) setYearsLoaded(true);
      }
    };

    loadAcademicYears();

    return () => {
      alive = false;
    };
  }, []);

  // HQ Accounts users no longer carry a fake HQ Niswan schoolId in Phase 5.
  // Let them explicitly choose the real Niswan whose invoices they are working on.
  useEffect(() => {
    let alive = true;

    if (!isHqAccounts) {
      setSchoolId(fixedSchoolId);
      setSchools([]);
      return () => {
        alive = false;
      };
    }

    const loadSchools = async () => {
      try {
        const result = await getSchoolsFromCache();
        if (!alive) return;
        const list = Array.isArray(result) ? result : result?.schools || [];
        setSchools((list || []).filter((school) => String(school?.active) === "Active"));
      } catch (error) {
        console.log(error);
        if (alive) setSchools([]);
      }
    };

    loadSchools();
    return () => {
      alive = false;
    };
  }, [isHqAccounts, fixedSchoolId]);

  // ----------------------------------------------------
  // Load due invoices by school + selected academic year
  // ----------------------------------------------------
  useEffect(() => {
    let alive = true;

    const run = async () => {
      try {
        setProcessing(true);
        const data = await fetchDueInvoices({ schoolId, acYear: selectedAcYear });
        if (!alive) return;
        const rows = Array.isArray(data) ? data : [];
        setInvoices(rows.filter(inv => matchesScope(inv, schoolId, selectedAcYear)));
      } catch (e) {
        console.log(e);
        if (!alive) return;
        setInvoices([]);
        showSwalAlert("Error!", "Failed to load invoices", "error");
      } finally {
        if (alive) setProcessing(false);
      }
    };

    // Neither payment details nor selections belong to the next Niswan/year.
    setInvoices([]);
    setSelected({});
    setReferenceNo("");
    setProof(null);
    setReview(null);
    setShowFilterPopup(false);
    clearFilters();
    if (canViewInvoices && schoolId && selectedAcYear) run();
    else setProcessing(false);

    return () => {
      alive = false;
    };
  }, [schoolId, selectedAcYear, canViewInvoices]);

  // ✅ Filtered invoices
  const filteredInvoices = useMemo(() => {
    const invoiceNo = filterInvoiceNo.trim().toLowerCase();
    const studentName = filterStudentName.trim().toLowerCase();
    const course = filterCourse.trim().toLowerCase();
    const feesType = filterFeesType.trim().toLowerCase();
    const rollNumber = filterRollNumber.trim().toLowerCase();

    return (invoices || []).filter((inv) => {
      const rowInvoiceNo = String(inv.invoiceNo || "").toLowerCase();
      const rowStudentName = String(inv.userId?.name || inv.studentId?.userId?.name || "").toLowerCase();
      const rowCourse = String(inv.courseNamesText || "").toLowerCase();
      const rowFeesType = String(inv.source || "").toLowerCase();
      const rowRollNumber = String(inv.studentId?.rollNumber || "").toLowerCase();

      return (
        (!invoiceNo || rowInvoiceNo.includes(invoiceNo)) &&
        (!studentName || rowStudentName.includes(studentName)) &&
        (!course || rowCourse.includes(course)) &&
        (!feesType || rowFeesType.includes(feesType)) &&
        (!rollNumber || rowRollNumber.includes(rollNumber))
      );
    });
  }, [
    invoices,
    filterInvoiceNo,
    filterStudentName,
    filterCourse,
    filterFeesType,
    filterRollNumber,
  ]);

  const total = useMemo(
    () => Object.values(selected).reduce((s, v) => s + Number(v || 0), 0),
    [selected]
  );

  // ✅ Total invoice count (only those displayed)
  const invoiceCount = filteredInvoices.length;

  // ✅ Selected count only for currently displayed invoices
  const selectedCount = useMemo(() => {
    if (!invoiceCount) return 0;
    const selectedIds = new Set(Object.keys(selected));
    return filteredInvoices.reduce(
      (cnt, inv) => (selectedIds.has(String(inv._id)) ? cnt + 1 : cnt),
      0
    );
  }, [filteredInvoices, selected, invoiceCount]);

  const hasActiveFilters = useMemo(() => {
    return [
      filterInvoiceNo,
      filterStudentName,
      filterCourse,
      filterFeesType,
      filterRollNumber,
    ].some((v) => String(v || "").trim() !== "");
  }, [
    filterInvoiceNo,
    filterStudentName,
    filterCourse,
    filterFeesType,
    filterRollNumber,
  ]);

  // ✅ Select-all states
  const allChecked = invoiceCount > 0 && selectedCount === invoiceCount;
  const noneChecked = selectedCount === 0;
  const isIndeterminate = invoiceCount > 0 && !allChecked && !noneChecked;

  // ✅ Apply indeterminate state to DOM checkbox
  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = isIndeterminate;
    }
  }, [isIndeterminate]);

  const toggle = (inv) => {
    setSelected((prev) => {
      const copy = { ...prev };
      if (copy[inv._id] !== undefined) delete copy[inv._id];
      else copy[inv._id] = Number(inv.balance || 0);
      return copy;
    });
  };

  // ✅ Select All toggle (only visible filtered invoices)
  const toggleSelectAll = () => {
    if (!filteredInvoices.length) return;

    setSelected((prev) => {
      if (allChecked) {
        const next = { ...prev };
        for (const inv of filteredInvoices) {
          delete next[String(inv._id)];
        }
        return next;
      }

      const next = { ...prev };
      for (const inv of filteredInvoices) {
        next[String(inv._id)] = Number(inv.balance || 0);
      }
      return next;
    });
  };

  const changeAmount = (id, val, maxBalance) => {
    const n = Number(val);
    setSelected((prev) => ({
      ...prev,
      [id]: !Number.isFinite(n) ? 0 : Math.max(0, Math.min(n, Number(maxBalance || 0))),
    }));
  };

  const proofAttached = Boolean(proof);

  const clearFilters = () => {
    setFilterInvoiceNo("");
    setFilterStudentName("");
    setFilterCourse("");
    setFilterFeesType("");
    setFilterRollNumber("");
  };

  const submit = async () => {
    if (!canSubmitBatch) {
      showSwalAlert("Error!", "You do not have permission to submit payment batches.", "error");
      return;
    }

    if (!schoolId) {
      showSwalAlert("Info", "Please select Niswan", "info");
      return;
    }

    if (!selectedAcYear) {
      showSwalAlert("Info", "Please select academic year", "info");
      return;
    }

    const selectedYear = academicYears.find(y => y._id === selectedAcYear);
    const byId = new Map(invoices.map(inv => [String(inv._id), inv]));
    const items = [];
    for (const [invoiceId, amount] of Object.entries(selected)) {
      const inv = byId.get(invoiceId);
      if (!selectedYear || !matchesScope(inv, schoolId, selectedAcYear) || !refId(inv.studentId)) {
        showSwalAlert(tr("Error!"), oneYearOnly, "error");
        return;
      }
      if (Number(amount) > 0) items.push({
        invoiceId, studentId: inv.studentId, amount: Number(amount), acYear: selectedAcYear,
      });
    }

    if (items.length === 0) {
      showSwalAlert("Info", "Select at least one invoice with amount", "info");
      return;
    }

    if (!proofAttached) {
      showSwalAlert("Info", "Please attach proof (image/pdf) before submit", "info");
      return;
    }

    const school = schools.find(x=>x._id===schoolId);
    const schoolName = school ? formatNiswanLabel(school, "Niswan")
      : localStorage.getItem("schoolName") || user?.schoolId?.nameEnglish || schoolId;
    const years = selectedYear.acYear;
    setReview({file:proof,school:schoolName,schoolId,acYear:selectedAcYear,years,mode,referenceNo,items});
  };

  const confirmBatch = async () => {
    if(!canSubmitBatch || submitting.current || !review || review.file!==proof ||
       schoolId!==review.schoolId || selectedAcYear!==review.acYear)return;
    submitting.current=true;
    let stage=t[0];
    setProcessing(true);
    try {
      setUploadingProof(true);
      const proofDriveFileId=await uploadSelected(schoolId,review.file);
      setUploadingProof(false);
      const {items,mode,referenceNo,acYear}=review;
      const payload={schoolId,acYear,mode,referenceNo,items,proofDriveFileId};
      stage=t[19];
      const resp = await createPaymentBatch(payload);

      if (!resp?.success) {
        showSwalAlert("Error!", resp?.error || "Failed", "error");
      } else {
        const submittedIds = new Set(items.map((x) => String(x.invoiceId)));

        setInvoices((prev) =>
          (prev || []).filter((inv) => !submittedIds.has(String(inv._id)))
        );
        setSelected({});
        setReferenceNo("");
        setProof(null);

        showSwalAlert("Success!", `Batch created: ${resp.batchNo}`, "success");
      }
    } catch (e) {
      showSwalAlert(tr("Error!"), e?.response?.data?.code === "BATCH_YEAR_MISMATCH"
        ? oneYearOnly : proofFailure(e,t,stage,t[25]), "error");
    } finally {
      submitting.current=false;
      setUploadingProof(false);
      setReview(null);
      setProcessing(false);
    }
  };

  if (!canViewInvoices) {
    return (
      <div className="p-4 max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-5">
          <div>{LinkIcon("/dashboard/accountsPage", "Back")}</div>
          <h3 className="pl-2 text-lg font-semibold text-left">Invoice Payments</h3>
        </div>
        <div className="rounded-md border border-rose-200 bg-rose-50 p-4 text-center text-sm text-rose-700">
          You do not have permission to view invoice payments.
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <div>{LinkIcon("/dashboard/accountsPage", "Back")}</div>
        <h3 className="pl-2 text-lg font-semibold text-left">Bulk Fee Payment (Send to HQ)</h3>
      </div>

      {!canSubmitBatch ? (
        <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Read-only access: you can view due invoices, but you cannot upload proof or submit a payment batch.
        </div>
      ) : null}

      <div className="mb-4 grid items-start gap-4 rounded-md border border-sky-200 bg-sky-50 p-4 md:grid-cols-[14rem_minmax(0,1fr)]">
        <div>
          <label htmlFor="payment-year" className="mb-1 block text-xs font-semibold text-slate-700">{tr("Academic Year")}</label>
          <select id="payment-year" className="w-full rounded border border-slate-300 bg-white p-2 text-sm text-slate-900"
            value={selectedAcYear} disabled={!academicYears.length || Boolean(review)}
            onChange={e => setSelectedAcYear(e.target.value)}>
            {!academicYears.length && <option value="">—</option>}
            {academicYears.map(y => (
              <option key={y._id} value={y._id}>
                {y.acYear}{y.active === "Active" ? " (" + tr("Active") + ")" : ""}
              </option>
            ))}
          </select>
        </div>
        {isHqAccounts && (
          <div className="min-w-0">
            <label htmlFor="fee-niswan-search" className="mb-1 block text-xs font-semibold text-slate-700">Niswan</label>
            <SearchableNiswanSelect id="fee-niswan-search" schools={schools}
              className="w-full rounded border border-slate-300 bg-white p-2 text-sm text-slate-900"
              value={schoolId}
              disabled={Boolean(review)}
              onChange={event => setSchoolId(event.target.value)}
            >
              <option value="">Search by Niswan code, name or address</option>
              {[...(schools || [])]
                .sort((a, b) => String(a?.code || "").localeCompare(String(b?.code || "")))
                .map((school) => (
                  <option key={school._id} value={school._id}>
                    {formatNiswanLabel(school, "Niswan")}
                  </option>
                ))}
            </SearchableNiswanSelect>
            {schoolId && <p className="mt-1 whitespace-normal break-words text-xs text-slate-600">{formatNiswanLabel(schools.find((school) => String(school._id) === String(schoolId)))}</p>}
          </div>
        )}
        <p className="text-xs text-slate-700 md:col-span-2" role="status">
          {yearsLoaded && !selectedAcYear ? yearUnavailable : oneYearOnly}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mb-4">
        {/* Mode card */}
        <div className="col-span-12 md:col-span-4 relative overflow-hidden rounded-md border border-white/80 bg-gradient-to-br from-indigo-500 to-sky-500 p-4 text-white shadow-lg hover:shadow-2xl transition hover:-translate-y-0.5">
          <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-white/25 blur-2xl" />
          <label className="block text-[11px] font-semibold text-white/90 mb-2">
            Payment Mode
          </label>
          <select
            className="w-full rounded border border-white/60 bg-white p-2 text-sm text-slate-900 shadow-sm outline-none focus:ring-2 focus:ring-white/50"
            value={mode}
            disabled={!canSubmitBatch}
            onChange={(e) => setMode(e.target.value)}
          >
            <option className="text-slate-900" value="bank">Bank</option>
            <option className="text-slate-900" value="cash">Cash</option>
            <option className="text-slate-900" value="upi">UPI</option>
          </select>
        </div>

        {/* Reference card */}
        <div className="col-span-12 md:col-span-4 relative overflow-hidden rounded-md border border-white/80 bg-gradient-to-br from-violet-500 to-fuchsia-500 p-4 text-white shadow-lg hover:shadow-2xl transition hover:-translate-y-0.5">
          <div className="pointer-events-none absolute -right-10 -top-10 h-18 md:h-28 w-28 rounded-full bg-white/25 blur-2xl" />
          <label className="block text-[11px] font-semibold text-white/90 mb-2">
            Reference / Details
          </label>

          <input
            className="w-full rounded border border-white/60 bg-white p-2 text-sm text-slate-900 shadow-sm placeholder-slate-400 outline-none focus:ring-2 focus:ring-white/50"
            placeholder="Bank ref / UPI txn / notes"
            value={referenceNo}
            disabled={!canSubmitBatch}
            onChange={(e) => setReferenceNo(e.target.value)}
          />
        </div>

        <ProofPicker key={schoolId+selectedAcYear} file={proof} setFile={setProof}
          disabled={!canSubmitBatch || processing || !schoolId || !selectedAcYear}/>
      </div>
      {review && <ConfirmProof review={review} busy={processing} uploading={uploadingProof}
        close={()=>setReview(null)} confirm={confirmBatch}/>}

      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="font-semibold">
          Total: ₹ {Number(total || 0).toLocaleString("en-IN")}
          <span className="ml-5 text-xs font-normal text-gray-500">
            (Selected {selectedCount}/{invoiceCount})
          </span>
          <span className="ml-3 text-xs font-normal text-gray-500">
            Showing {filteredInvoices.length}/{invoices.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {hasActiveFilters ? (
            <span className="rounded-full bg-blue-100 px-2 py-1 text-[11px] font-semibold text-blue-700">
              Filters Applied
            </span>
          ) : null}

          <button
            type="button"
            onClick={() => setShowFilterPopup(true)}
            className="rounded-lg border bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow hover:bg-slate-50 hover:-translate-y-0.5"
            title="Open Filters"
          >
            Filter
          </button>
        </div>
      </div>

      {!processing ? (
        <div className="border rounded">
          {/* ✅ Mobile Select-All Bar */}
          <div className="md:hidden p-3 bg-gradient-to-r from-slate-50 via-white to-slate-50 border-b">
            <div className="flex items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  ref={selectAllRef}
                  type="checkbox"
                  checked={allChecked}
                  onChange={toggleSelectAll}
                  disabled={!canSubmitBatch || !filteredInvoices.length}
                  title="Select all"
                  className="h-4 w-4"
                />
                Select All
              </label>

              <div className="text-[11px] text-slate-600">
                Selected{" "}
                <span className="font-bold text-slate-900">
                  {selectedCount}/{invoiceCount}
                </span>
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between text-[11px]">
              <div className="text-slate-600">
                {isIndeterminate ? (
                  <span className="font-semibold text-amber-700">Partial selection</span>
                ) : allChecked ? (
                  <span className="font-semibold text-emerald-700">All selected</span>
                ) : (
                  <span className="font-semibold text-slate-500">None selected</span>
                )}
              </div>

              <div className="font-bold text-slate-900">
                Total: ₹ {Number(total || 0).toLocaleString("en-IN")}
              </div>
            </div>
          </div>

          {/* ✅ Desktop header */}
          <div className="hidden md:grid grid-cols-12 p-2 font-bold text-xs bg-gray-100">
            <div className="grid col-span-1 place-items-center">
              <input
                ref={selectAllRef}
                type="checkbox"
                checked={allChecked}
                onChange={toggleSelectAll}
                disabled={!canSubmitBatch || !filteredInvoices.length}
                title="Select all"
              />
            </div>
            <div className="col-span-1">Invoice #</div>
            <div className="col-span-1">Ac Year</div>
            <div className="col-span-2">Roll Number</div>
            <div className="col-span-2">Student Name</div>
            <div className="col-span-2">Course</div>
            <div className="col-span-1">Fees Type</div>
            <div className="col-span-1">Balance</div>
            <div className="col-span-1">Pay</div>
          </div>

          {filteredInvoices.map((inv) => {
            const checked = selected[inv._id] !== undefined;

            return (
              <div key={inv._id} className="border-t">
                {/* ✅ Mobile / Tablet (card layout) */}
                <div className="md:hidden p-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <input type="checkbox" checked={checked} disabled={!canSubmitBatch} onChange={() => toggle(inv)} />
                      <div className="font-bold text-slate-800">{inv.invoiceNo}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="font-bold text-slate-800">{getFormattedDate(inv.createdAt)}</div>
                    </div>
                    <div className="font-bold text-slate-900">
                      ₹ {Number(inv.balance || 0).toLocaleString("en-IN")}
                    </div>
                  </div>

                  <div className="mt-2 grid grid-cols-1 gap-1 text-[11px] text-slate-700">
                    <div>
                      <span className="font-semibold text-slate-500">Roll Number : </span>
                      {String(inv.studentId?.rollNumber || "-")}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-500">Student Name : </span>
                      {String(inv.userId?.name || "-")}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-500">Course : </span>
                      {String(inv.courseNamesText || "-")}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-500">Fees Type : </span>
                      {String(inv.source || "-")}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-500">Academic Year : </span>
                      {String(inv.acYear?.acYear || "-")}
                    </div>
                  </div>

                  <div className="mt-3">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Pay Amount
                    </label>
                    <input
                      disabled
                      readOnly
                      type="number"
                      min="0"
                      className="border p-2 rounded w-full text-sm  cursor-not-allowed [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      value={checked ? selected[inv._id] : ""}
                      onChange={(e) => changeAmount(inv._id, e.target.value, inv.balance)}
                    />
                  </div>
                </div>

                {/* ✅ Desktop (table layout) */}
                <div className="hidden md:grid grid-cols-12 p-2 text-xs items-center">
                  <div className="grid col-span-1 place-items-center">
                    <input type="checkbox" checked={checked} disabled={!canSubmitBatch} onChange={() => toggle(inv)} />
                  </div>
                  <div className="col-span-1">{inv.invoiceNo}</div>
                  <div className="col-span-1">{String(inv.acYear?.acYear || "-")}</div>
                  <div className="col-span-2">{String(inv.studentId?.rollNumber || "-")}</div>
                  <div className="col-span-2">{String(inv.userId?.name || "-")}</div>
                  <div className="col-span-2 mr-2">{String(inv.courseNamesText || "-")}</div>
                  <div className="col-span-1">{String(inv.source || "-")}</div>
                  <div className="col-span-1 text-right mr-4">
                    ₹ {Number(inv.balance || 0).toLocaleString("en-IN")}
                  </div>
                  <div className="col-span-1">
                    <input
                      disabled
                      type="number"
                      min="0"
                      className="border p-1 rounded w-full"
                      value={checked ? selected[inv._id] : ""}
                      onChange={(e) => changeAmount(inv._id, e.target.value, inv.balance)}
                    />
                  </div>
                </div>
              </div>
            );
          })}

          {(!filteredInvoices || filteredInvoices.length === 0) && (
            <div className="p-3 text-xs text-gray-600">No invoices</div>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-center rounded-lg shadow-xl border">
          <img width={250} className="flex items-center justify-center" src="/spinner1.gif" />
        </div>
      )}

      <button
        disabled={!canSubmitBatch || processing || uploadingProof || !proofAttached || !schoolId || !selectedAcYear}
        onClick={submit}
        className={`mt-4 w-full text-white p-2 rounded hover:-translate-y-0.5 ${!canSubmitBatch || processing || uploadingProof || !proofAttached || !schoolId || !selectedAcYear
            ? "bg-gray-400 cursor-not-allowed"
            : "bg-teal-600 hover:bg-teal-700"
          }`}
        title={
          !canSubmitBatch
            ? "You do not have permission to submit payment batches"
            : !schoolId
              ? "Select Niswan"
            : !selectedAcYear
              ? "Select academic year"
            : !proofAttached
              ? "Attach proof to submit"
              : ""
        }
      >
        {uploadingProof ? t[15] : processing ? t[16] : t[19]}
      </button>

      {/* ✅ Filter Popup */}
      {showFilterPopup ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3"
          onClick={() => setShowFilterPopup(false)}
        >
          <div
            className="w-full max-w-4xl rounded-xl bg-[url(/bg_card.png)] bg-cover bg-center p-4 shadow-2xl bacdrop-blur"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-800">Filter Invoices</h3>
              <button
                type="button"
                onClick={() => setShowFilterPopup(false)}
                className="rounded px-2 py-1 text-sm font-semibold text-slate-500 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              <input
                type="text"
                className="w-full rounded border p-2 text-sm"
                placeholder="Invoice No"
                value={filterInvoiceNo}
                onChange={(e) => setFilterInvoiceNo(e.target.value)}
              />

              <input
                type="text"
                className="w-full rounded border p-2 text-sm"
                placeholder="Student Name"
                value={filterStudentName}
                onChange={(e) => setFilterStudentName(e.target.value)}
              />

              <input
                type="text"
                className="w-full rounded border p-2 text-sm"
                placeholder="Course"
                value={filterCourse}
                onChange={(e) => setFilterCourse(e.target.value)}
              />

              <input
                type="text"
                className="w-full rounded border p-2 text-sm"
                placeholder="Fees Type"
                value={filterFeesType}
                onChange={(e) => setFilterFeesType(e.target.value)}
              />

              <input
                type="text"
                className="w-full rounded border p-2 text-sm"
                placeholder="Roll Number"
                value={filterRollNumber}
                onChange={(e) => setFilterRollNumber(e.target.value)}
              />
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={clearFilters}
                className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-300"
              >
                Clear
              </button>

              <button
                type="button"
                onClick={() => setShowFilterPopup(false)}
                className="rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}