import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
export default function DocumentDialog({ title, onClose, busy, closeLabel, children, direction, fontFamily }) {
  const ref = useRef(null), closing = useRef({ busy, onClose }); closing.current = { busy, onClose };
  useEffect(() => {
    const focused = document.activeElement, overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden"; ref.current?.querySelector("button,input,textarea,select")?.focus();
    const keys = (event) => {
      if (event.key === "Escape" && !closing.current.busy) { event.preventDefault(); closing.current.onClose(); }
      if (event.key !== "Tab") return;
      const nodes = [...(ref.current?.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href]') || [])];
      const first = nodes[0], last = nodes.at(-1); if (!first) return event.preventDefault();
      if (event.shiftKey && (document.activeElement === first || !ref.current.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && (document.activeElement === last || !ref.current.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", keys);
    return () => { document.body.style.overflow = overflow; document.removeEventListener("keydown", keys); if (focused?.isConnected) focused.focus(); };
  }, []);
  return createPortal(<div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/60 p-3" onClick={() => !busy && onClose()}><section ref={ref} role="dialog" aria-modal="true" aria-label={title} dir={direction} style={{ fontFamily }} className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl" onClick={(event) => event.stopPropagation()}><header className="mb-4 flex items-center justify-between gap-3"><h2 className="text-xl font-bold">{title}</h2><button className="rounded border px-3 py-2 disabled:opacity-40" type="button" disabled={busy} onClick={onClose}>{closeLabel}</button></header>{children}</section></div>, document.body);
}
