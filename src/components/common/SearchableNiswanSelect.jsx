/* eslint-disable react/prop-types */
import { Children, Fragment, isValidElement, useEffect, useId, useMemo, useRef, useState } from "react";
import Select from "react-select";
import { useLanguage } from "../../i18n/LanguageContext";

const textOf = (value) => {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (isValidElement(value)) return textOf(value.props.children);
  return Children.toArray(value).map((child) => textOf(child)).join("");
};
const searchableText = (value) => String(value ?? "").normalize("NFKC").toLocaleLowerCase().replace(/\s+/g, " ").trim();
const schoolText = (school) => {
  if (!school || typeof school !== "object") return "";
  const location = school.districtStateId && typeof school.districtStateId === "object" ? school.districtStateId : {};
  return [school.code, school.nameEnglish, school.name, school.address, location.district, location.state, school.district, school.state]
    .filter((part) => typeof part === "string" || typeof part === "number").join(" ");
};

// Keeps the existing native-style value/change contract at the screen boundary.
// Only options supplied by that screen are selectable; school metadata adds search text.
export default function SearchableNiswanSelect({
  children, schools = [], value = "", onChange, name, id, disabled = false, multiple = false,
  required = false, className = "w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs md:text-sm",
  "aria-label": ariaLabel, "aria-labelledby": labelledBy, "aria-describedby": describedBy,
}) {
  const { tr, direction, fontFamily } = useLanguage();
  const generatedId = useId();
  const root = useRef(null);
  const menuOpen = useRef(false);
  const [portalTarget, setPortalTarget] = useState(null);
  useEffect(() => {
    setPortalTarget(root.current?.closest('[role="dialog"]') || document.body);
  }, []);
  const options = useMemo(() => {
    const byId = new Map((Array.isArray(schools) ? schools : []).map((school) => [String(school?._id ?? ""), school]));
    const result = [];
    const collect = (nodes) => Children.forEach(nodes, (child) => {
      if (!isValidElement(child)) return;
      if (child.type === Fragment) { collect(child.props.children); return; }
      if (child.type !== "option") return;
      const label = textOf(child.props.children), optionValue = String(child.props.value ?? label);
      result.push({ value: optionValue, label, isDisabled: Boolean(child.props.disabled),
        searchText: searchableText(`${label} ${schoolText(byId.get(optionValue))}`) });
    });
    collect(children);
    return result;
  }, [children, schools]);
  const selectedIds = new Set((multiple ? (Array.isArray(value) ? value : []) : [value]).map((item) => String(item ?? "")));
  const selected = multiple ? options.filter((option) => selectedIds.has(option.value)) : options.find((option) => option.value !== "" && selectedIds.has(option.value)) || null;
  const change = (selection) => {
    if (disabled) return;
    const selectedOptions = (multiple ? selection || [] : selection ? [selection] : []).map((option) => ({ value: option.value, label: option.label }));
    const target = { name, id, value: selectedOptions[0]?.value || "", selectedOptions, multiple };
    onChange?.({ target, currentTarget: target });
  };

  return <div ref={root} className={className} dir={direction} style={{ fontFamily }}>
    <Select
      inputId={id || `niswan-${generatedId}`} instanceId={`niswan-${generatedId}`} name={name}
      aria-label={ariaLabel || (labelledBy ? undefined : tr("Niswan"))} aria-labelledby={labelledBy} aria-describedby={describedBy}
      options={options} value={selected} onChange={change}
      onMenuOpen={() => { menuOpen.current = true; }} onMenuClose={() => { menuOpen.current = false; }}
      onKeyDown={(event) => { if (event.key === "Escape" && menuOpen.current) event.stopPropagation(); }}
      isSearchable isMulti={multiple} isDisabled={disabled} required={required} isRtl={direction === "rtl"}
      isClearable={multiple} tabSelectsValue={false} closeMenuOnSelect={!multiple} hideSelectedOptions={false}
      filterOption={(option, input) => searchableText(input).split(" ").every((word) => option.data.searchText.includes(word))}
      placeholder={options.find((option) => option.value === "")?.label || tr("Select Niswan")}
      noOptionsMessage={() => tr("No data")} maxMenuHeight={220}
      menuPortalTarget={portalTarget} menuPosition="fixed"
      styles={{
        control: (base, state) => ({ ...base, minHeight: 24, border: 0, borderRadius: 2, backgroundColor: state.isDisabled ? "#f1f5f9" : "transparent", boxShadow: state.isFocused ? "0 0 0 2px #93c5fd" : "none", cursor: state.isDisabled ? "not-allowed" : "pointer" }),
        valueContainer: (base) => ({ ...base, padding: 0 }),
        input: (base) => ({ ...base, margin: 0, padding: 0 }),
        singleValue: (base) => ({ ...base, whiteSpace: "normal", overflowWrap: "anywhere", color: "#0f172a" }),
        multiValueLabel: (base) => ({ ...base, whiteSpace: "normal", overflowWrap: "anywhere" }),
        option: (base) => ({ ...base, whiteSpace: "normal", overflowWrap: "anywhere", textAlign: "start" }),
        menuPortal: (base) => ({ ...base, zIndex: 10050, fontFamily }),
        menu: (base) => ({ ...base, fontSize: "0.875rem" }),
        dropdownIndicator: (base) => ({ ...base, padding: 2 }),
        clearIndicator: (base) => ({ ...base, padding: 2 }),
        indicatorSeparator: () => ({ display: "none" }),
      }}
    />
  </div>;
}
