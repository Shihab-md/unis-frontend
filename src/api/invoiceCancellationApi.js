import axios from "axios";
import { getBaseUrl } from "../utils/CommonHelper";
export async function invoiceCancellationRequest(method, path = "", data, { signal, params } = {}) {
  const base = await getBaseUrl();
  return (await axios({ method, url: `${base}hq/fees/invoice-cancellations${path}`, data, params, signal,
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } })).data;
}
