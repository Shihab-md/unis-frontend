import axios from "axios";
import { getBaseUrl } from "../utils/CommonHelper";
const headers = (expectedYear, expectedActiveYear) => ({ Authorization: `Bearer ${localStorage.getItem("token")}`,
  ...(expectedYear ? { "X-Expected-Academic-Year": expectedYear } : {}),
  ...(expectedActiveYear ? { "X-Expected-Active-Academic-Year": expectedActiveYear } : {}) });
export async function fetchStudentYearEndReport(filters, { signal } = {}) {
  const base = await getBaseUrl();
  const response = await axios.get(`${base}report/student-year-end`, { params: filters, signal, headers: headers(), timeout: 65000 });
  return response.data.report;
}
export async function fetchStudentYearEndStudents(filters, { signal, expectedYear, expectedActiveYear } = {}) {
  const base = await getBaseUrl();
  const response = await axios.get(`${base}report/student-year-end/students`, { params: filters, signal, headers: headers(expectedYear, expectedActiveYear), timeout: 65000 });
  return response.data;
}
export async function downloadStudentYearEndReport(filters, expectedYear, { signal, expectedActiveYear } = {}) {
  const base = await getBaseUrl();
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
  const response = await axios.get(`${base}report/student-year-end/export`, { params: { ...filters, acYear: expectedYear }, signal,
    headers: headers(expectedYear, expectedActiveYear), responseType: "blob", timeout: 65000 });
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
  if (!response.data?.size || /application\/json/i.test(response.data?.type || response.headers?.["content-type"] || "")) {
    const error = new Error("Unable to export the report."); error.response = { data: response.data }; throw error;
  }
  const url = window.URL.createObjectURL(response.data), anchor = document.createElement("a");
  try {
    anchor.href = url; anchor.download = "Student_Year_End_Report.xlsx";
    document.body.appendChild(anchor); anchor.click();
  } finally { anchor.remove(); window.setTimeout(() => window.URL.revokeObjectURL(url), 1000); }
}
export async function studentYearEndError(error, fallback) {
  let data = error?.response?.data;
  if (typeof Blob !== "undefined" && data instanceof Blob) {
    try { data = JSON.parse(await data.text()); } catch { data = null; }
  }
  return data?.error || fallback;
}
