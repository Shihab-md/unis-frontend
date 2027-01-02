import axios from "axios";
import { getBaseUrl } from "../utils/CommonHelper";

const authHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export const createMigrationBatchesFromInvoicesAll = async (payload) => {
  const base = await getBaseUrl();
  const res = await axios.post(
    `${base}hq/fees/payment-batches/migration/from-invoices/all`,
    payload,
    authHeaders()
  );
  return res.data;
};

export const fetchDueInvoices = async ({ schoolId, acYear }) => {
  const url = (await getBaseUrl()).toString() + "fees/invoices/" + schoolId.toString() + "/" + acYear.toString();
  console.log(url)

  const res = await axios.get(url,
    {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    }
  );

  return res.data?.invoices || [];
};

export const createPaymentBatch = async (payload) => {
  const base = await getBaseUrl();
  const res = await axios.post(`${base}fees/payment-batches`, payload, authHeaders());
  return res.data;
};

export const fetchSchoolFeesDashboard = async ({ schoolId, acYear }) => {
  const base = await getBaseUrl();
  const res = await axios.get(
    `${base}fees/dashboard/school?schoolId=${schoolId}&acYear=${acYear}`,
    authHeaders()
  );
  return res.data?.dashboard;
};

// HQ
export const fetchPendingBatchReview = async ({ schoolId, acYear }) => {
  const base = await getBaseUrl();
  const qs = new URLSearchParams({
    status: "PENDING_APPROVAL",
    ...(schoolId ? { schoolId } : {}),
    ...(acYear ? { acYear } : {}),
  });
  const res = await axios.get(`${base}hq/fees/payment-batches?${qs.toString()}`, authHeaders());
  return res.data;
};

export const fetchPendingBatches = async (filters) =>
  (await fetchPendingBatchReview(filters))?.batches || [];

export const fetchBatchDetails = async (batchId) => {
  const base = await getBaseUrl();
  const res = await axios.get(`${base}hq/fees/payment-batches/${batchId}`, authHeaders());
  return res.data; // { batch, items }
};

export const approveBatch = async (batchId, review) => {
  const base = await getBaseUrl();
  const res = await axios.post(`${base}hq/fees/payment-batches/${batchId}/approve`, { review }, authHeaders());
  return res.data;
};

export const rejectBatch = async (batchId, reason, review) => {
  const base = await getBaseUrl();
  const res = await axios.post(
    `${base}hq/fees/payment-batches/${batchId}/reject`,
    { reason, review },
    authHeaders()
  );
  return res.data;
};

export const fetchHQFeesDashboard = async ({ acYear }) => {
  const base = await getBaseUrl();
  const qs = new URLSearchParams(acYear ? { acYear } : {});
  const res = await axios.get(`${base}hq/fees/dashboard?${qs.toString()}`, authHeaders());
  return res.data?.dashboard;
};

export const fetchPendingInvoicesHQNotSent = async ({ acYear, schoolId = "ALL" }) => {
  const base = await getBaseUrl();
  const sid = schoolId || "ALL";
  const res = await axios.get(
    `${base}hq/fees/pending-invoices-not-sent/${acYear}/${sid}`,
    authHeaders()
  );
  return res.data; // { success, invoices }
};