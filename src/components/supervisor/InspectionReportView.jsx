import { isValidElement, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  handleRightClickAndFullScreen,
  getSpinner,
  checkAuth,
  getFormattedDate,
  showSwalAlert,
} from "../../utils/CommonHelper";
import { FaRegTimesCircle, FaPrint, FaEye, FaDownload } from "react-icons/fa";
import { fetchInspectionReportById } from "../../api/inspectionReportApi";
import ViewCard from "../dashboard/ViewCard";
import { AutoText, useLanguage } from "../../i18n/LanguageContext";

import { useDesktopProfile } from "../dashboard/profileDisplay";
import { InspectionDesktop } from "../dashboard/DesktopDocuments";

const View = () => {
  const desktop = useDesktopProfile();
  const { id } = useParams();
  const navigate = useNavigate();
  const { tr, direction, fontFamily } = useLanguage();
  const [inspectionReport, setInspectionReport] = useState(null);

  useEffect(() => {
    handleRightClickAndFullScreen();
  }, []);

  useEffect(() => {
    if (checkAuth("inspectionReportView") === "NO") {
      showSwalAlert(tr("Error!"), tr("User Authorization Failed!"), "error");
      navigate("/login");
      return;
    }

    const loadInspectionReport = async () => {
      try {
        const res = await fetchInspectionReportById(id);

        if (res?.success) {
          setInspectionReport(res.data);
        } else {
          showSwalAlert(tr("Error!"), tr("Inspection report not found."), "error");
          navigate("/dashboard/inspection-reports");
        }
      } catch (error) {
        showSwalAlert(
          tr("Error!"),
          error?.response?.data?.message ||
          error?.message ||
          tr("Failed to load inspection report."),
          "error"
        );
        navigate("/dashboard/inspection-reports");
      }
    };

    loadInspectionReport();
  }, [id, navigate]);

  const handlePrint = () => {
    window.print();
  };

  if (!inspectionReport) {
    return getSpinner();
  }

  const normalizeInspectionHtml = (html = "") =>
    String(html).replace(/font-size\s*:\s*[^;"]+;?/gi, "");

  const content = (
    <div className={desktop ? "min-w-0 leading-relaxed" : "rounded-lg border bg-slate-50 p-4 shadow-sm min-h-[180px] overflow-hidden break-words"}>
      {inspectionReport?.contentHtml ? (
        <div
          className={desktop
            ? "prose prose-sm max-w-none whitespace-pre-wrap text-sm text-slate-700 [overflow-wrap:anywhere] [&_img]:max-w-full"
            : "prose prose-sm max-w-none text-sm text-slate-700 whitespace-pre-wrap break-all [&_*]:whitespace-pre-wrap [&_*]:break-all"} dir="auto"
          dangerouslySetInnerHTML={{ __html: inspectionReport.contentHtml }}
        />
      ) : (
        <p className="text-sm text-slate-500">{tr("No content available.")}</p>
      )}
    </div>
  );

  const attachments = inspectionReport?.attachments?.length > 0 ? (
    <div className="space-y-3">
      {inspectionReport.attachments.map((file, index) => (
        <div
          key={`${file.driveFileId || file.fileName}-${index}`}
          className="flex flex-col gap-3 rounded-lg border bg-slate-50 px-4 py-3 shadow-sm md:flex-row md:items-center md:justify-between"
        >
          <div className="min-w-0">
            <p className={desktop ? "text-sm font-semibold text-slate-800 [overflow-wrap:anywhere]" : "truncate text-sm font-semibold text-slate-800"} dir="auto">
              {file.fileName || `${tr("Attachment")} ${index + 1}`}
            </p>
            <p className="text-xs text-slate-500">
              {file.mimeType || "-"}
              {file.size ? ` | ${Math.ceil(Number(file.size) / 1024)} KB` : ""}
            </p>
          </div>

          <div className={desktop ? "flex shrink-0 flex-wrap gap-2" : "flex flex-wrap gap-2"}>
            {file.driveViewUrl ? (
              <a
                href={file.driveViewUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-md bg-blue-100 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-200"
              >
                <FaEye />
                {tr("View")}
              </a>
            ) : null}

            {file.driveDownloadUrl ? (
              <a
                href={file.driveDownloadUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-md bg-emerald-100 px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-200"
              >
                <FaDownload />
                {tr("Download")}
              </a>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  ) : (
    <div className="rounded-lg border bg-slate-50 px-4 py-4 text-sm text-slate-500 shadow-sm">
      {tr("No attachments uploaded.")}
    </div>
  );

  return (
    <>
      <style>
        {`
          @media print {
            .no-print {
              display: none !important;
            }

            .print-root {
              display: block !important;
            }

            body {
              background: white !important;
            }
          }
        `}
      </style>

      {desktop ? (
        <InspectionDesktop report={inspectionReport} onPrint={handlePrint}
          content={content} attachments={attachments} />
      ) : (
        <div className="no-print max-w-4xl mx-auto mt-2 p-3" dir={direction} style={{ fontFamily }}>
          <div className="flex py-2 px-4 items-center justify-between bg-teal-700 text-white rounded-lg shadow-lg">
            <AutoText as="h2" text={tr("Inspection Details")} variant="heading" className="font-semibold" />

            <div className="flex items-center gap-3 text-xs lg:text-lg">
              <button
                onClick={handlePrint}
                className="flex items-center gap-2 px-3 py-1 rounded-lg shadow-md bg-emerald-600 hover:bg-emerald-700 text-sm"
              >
                <FaPrint />
                {tr("Print / Save PDF")}
              </button>

              <Link to="/dashboard/inspection-reports">
                <FaRegTimesCircle className="text-2xl text-red-700 bg-gray-200 rounded-xl shadow-md" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-1 gap-6">
            <div className="py-4 px-4 border mt-5 mb-1 items-center justify-center rounded-lg shadow-lg bg-white">
              <div>
                <ViewCard type="title" text="Title" />
                <ViewCard type="data" text={inspectionReport?.title || "-"} />

                <ViewCard type="title" text="Report Date" />
                <ViewCard type="data" text={getFormattedDate(inspectionReport?.reportDate) || "-"} />

                <ViewCard type="title" text="Supervisor" />
                <div className="border p-2 text-sm" dir="auto">
                  <p className="mb-1">{inspectionReport?.supervisorId || "-"}</p>
                  <p className="mb-1">{inspectionReport?.userId?.name || "-"}</p>
                  <p className="mb-1">{inspectionReport?.contactNumber || "-"}</p>
                  <p className="mb-1">{`${tr("Route")} : ${inspectionReport?.routeName || "-"}`}</p>
                </div>

                <ViewCard type="title" text="Niswan" />
                <div className="border p-2 text-sm" dir="auto">
                  <p className="mb-1">{inspectionReport?.schoolId?.code || "-"}</p>
                  <p className="mb-1">{inspectionReport?.schoolId?.nameEnglish || "-"}</p>
                  <p className='mb-1 text-lg font-["Noto_Naskh_Arabic"]'>{inspectionReport?.schoolId?.nameArabic || "-"}</p>
                  <p className="mb-1">{inspectionReport?.schoolId?.nameNative || "-"}</p>
                  <p className="mb-1">{inspectionReport?.schoolId?.districtStateId?.district ?
                    inspectionReport?.schoolId?.districtStateId?.district + ", " + inspectionReport?.schoolId?.districtStateId?.state : "-"}</p>
                </div>

                <div className="mt-4 mb-2">
                  <p className="text-sm font-semibold text-slate-700">{tr("Report Content")}</p>
                </div>
                {content}

                <div className="mt-6 mb-2">
                  <p className="text-sm font-semibold text-slate-700">{tr("Attachments")}</p>
                </div>

                {attachments}
              </div>
            </div>

            <button
              className="w-full mb-3 bg-teal-600 hover:bg-teal-700 text-white font-bold py-2 px-4 rounded-lg shadow-lg hover:-translate-y-0.5"
              onClick={() => navigate("/dashboard/inspection-reports")}
            >
              {tr("Back")}
            </button>
          </div>
        </div>
      )}

      {/* PRINT VIEW */}
      <div className="print-root hidden p-6" dir={direction} style={{ fontFamily }}>
        <div className="max-w-4xl mx-auto">
          <div className="border rounded-md p-6">
            <div className="mb-6 grid grid-cols-5 items-center gap-4 text-sm">
              <div className="col-span-2 flex justify-center">
                <img
                  src="/Logo - UNIS.PNG"
                  alt="UNIS Logo"
                  className="h-20 w-20 object-contain"
                />
              </div>
              <h3 className="col-span-3 text-center text-xl font-bold">
                {tr("UNIS - Inspection Report")}
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
              <PrintInfo label={tr("Title")} value={inspectionReport?.title} />
              <PrintInfo
                label={tr("Report Date")}
                value={getFormattedDate(inspectionReport?.reportDate)}
              />
              <PrintInfo
                label={tr("Supervisor")}
                value={<div className="text-sm" dir="auto">
                  <p className="mb-1">{inspectionReport?.supervisorId || "-"}</p>
                  <p className="mb-1">{inspectionReport?.userId?.name || "-"}</p>
                  <p className="mb-1">{inspectionReport?.contactNumber || "-"}</p>
                  <p className="mb-1">{`${tr("Route")} : ${inspectionReport?.routeName || "-"}`}</p>
                </div>}
              />
              <PrintInfo
                label={tr("Niswan")}
                value={<div className="text-sm" dir="auto">
                  <p className="mb-1">{inspectionReport?.schoolId?.code || "-"}</p>
                  <p className="mb-1">{inspectionReport?.schoolId?.nameEnglish || "-"}</p>
                  <p className='mb-1 text-lg font-["Noto_Naskh_Arabic"]'>{inspectionReport?.schoolId?.nameArabic || "-"}</p>
                  <p className="mb-1">{inspectionReport?.schoolId?.nameNative || "-"}</p>
                  <p className="mb-1">{inspectionReport?.schoolId?.districtStateId?.district ?
                    inspectionReport?.schoolId?.districtStateId?.district + ", " + inspectionReport?.schoolId?.districtStateId?.state : "-"}</p>
                </div>}
              />
            </div>

            <div className="mb-6">
              <p className="font-semibold mb-2">{tr("Report Content")}</p>
              <div
                className="inspection-report-html text-xs border rounded-md p-3" dir="auto"
                dangerouslySetInnerHTML={{
                  __html: normalizeInspectionHtml(inspectionReport?.contentHtml || "-"),
                }}
              />
            </div>

            <div>
              <p className="font-semibold mb-2">{tr("Attachments")}</p>
              {inspectionReport?.attachments?.length > 0 ? (
                <ul className="list-disc pl-5 text-sm">
                  {inspectionReport.attachments.map((file, index) => (
                    <li key={`${file.driveFileId || file.fileName}-${index}`}>
                      {file.fileName || `${tr("Attachment")} ${index + 1}`}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm">{tr("No attachments uploaded.")}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

function PrintInfo({ label, value }) {
  return (
    <div>
      <p className="font-bold">{label}</p>
      <div dir="auto">{value || "-"}</div>
    </div>
  );
}

PrintInfo.propTypes = {
  label: ({ label }) => typeof label === "string" ? null : new Error("PrintInfo requires a text label."),
  value: ({ value }) => value == null || typeof value === "string" || isValidElement(value)
    ? null : new Error("PrintInfo expects text or a formatted value."),
};

export default View;