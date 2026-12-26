import { FaTasks } from "react-icons/fa";


export default function renderLookupFilterButton({ tr, onClick, loading, disabled, className = "mr-3" }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled || loading}
      aria-label={tr("Filter")} title={tr("Filter")} aria-busy={loading}
      className={className + " inline-flex items-center justify-center"}>
      <FaTasks aria-hidden="true" className="text-3xl lg:text-4xl text-fuchsia-500 bg-white rounded shadow-lg border-2 border-fuchsia-700 p-1 lg:p-1.5 hover:-translate-y-0.5" />
      {loading && <span role="status" className="text-xs">{tr("Loading...")}</span>}
    </button>
  );
}
