// Enrich display data only. Never create options from unrelated lookup rows.
export function schoolLookup(schools) {
  const byId = new Map(schools.filter(s => s?._id).map(s => [String(s._id), s]));
  return (record) => {
    const key = typeof record === "string" ? record : record?._id;
    const school = key && byId.get(String(key));
    if (!school) return record;
    if (typeof record === "string") return school;
    const district = record.districtStateId;
    return {
      ...school,
      ...record,
      code: record.code || school.code,
      nameEnglish: record.nameEnglish || record.name || school.nameEnglish,
      address: record.address ?? school.address,
      districtStateId: district && typeof district === "object"
        ? district
        : school.districtStateId,
    };
  };
}
