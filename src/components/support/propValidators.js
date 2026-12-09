// Runtime prop checks without adding a package dependency to the production app.
const check = (test, required = false) => (props, name, component) => {
  const value = props[name];
  if (value == null && !required) return null;
  return test(value) ? null : new Error(`Invalid ${name} supplied to ${component}.`);
};
export const supportProps = {
  string: check((value) => typeof value === "string"), bool: check((value) => typeof value === "boolean"),
  object: check((value) => typeof value === "object" && !Array.isArray(value)),
  requiredObject: check((value) => Boolean(value) && typeof value === "object" && !Array.isArray(value), true),
  func: check((value) => typeof value === "function", true),
};
