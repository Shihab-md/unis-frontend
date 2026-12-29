/* eslint-disable react/prop-types */
import {
  FaBed, FaBriefcase, FaIdCard, FaMapMarkerAlt, FaPhoneAlt, FaRegFileAlt, FaUsers,
} from "react-icons/fa";
import { useLanguage } from "../../i18n/LanguageContext";
import { getFormattedDate } from "../../utils/CommonHelper";
import { formatCompactAge, formatCompactDuration } from "../../utils/studentProfileUtils";
import { DetailsSection, DetailGrid, DetailTable, ProfileSummary } from "./DesktopDetails";
import { display, joinParts, profileLabel, rupees } from "./profileDisplay";

function Address({ record, streetLabel }) {
  return (
    <DetailsSection title="Address Details" icon={FaMapMarkerAlt}>
      <DetailGrid fields={[
        [streetLabel, record.address, 2],
        ["Area & Town / City", record.city],
        ["Landmark", record.landmark],
        ["State & District", joinParts([record.districtStateId?.district, record.districtStateId?.state])],
        ["Pincode", record.pincode],
      ]} />
    </DetailsSection>
  );
}

export function StudentDesktop({ student }) {
  const { tr, language } = useLanguage();
  const mark = profileLabel("Identification Mark", language, tr);
  const school = student.schoolId;
  return (
    <div className="mb-6 space-y-4">
      <ProfileSummary person={student.userId || {}} name={student.userId?.name}
        idLabel="Roll Number" identifier={student.rollNumber} status={student.active ?? ""}>
        <span className="sr-only">{tr("Niswan Name (English)")}: </span>
        <bdi>{display(joinParts([school?.code, school?.nameEnglish], " : "))}</bdi>
      </ProfileSummary>
      <DetailsSection title="Admission" icon={FaRegFileAlt}>
        <DetailGrid fields={[
          ["Date of Admission", getFormattedDate(student.doa)],
          ["Admission Duration", formatCompactDuration(student.doa, tr)],
          ["Remarks", student.remarks],
        ]} />
      </DetailsSection>
      <DetailsSection title="Personal Details" icon={FaIdCard}>
        <DetailGrid fields={[
          ["Date of Birth", getFormattedDate(student.dob)],
          ["Age", formatCompactAge(student.dob, tr)],
          ["Gender", tr(student.gender || "")],
          ["Marital Status", tr(student.maritalStatus || "")],
          ["Mother Tongue", student.motherTongue],
          ["Blood Group", student.bloodGroup],
          [mark + " 1", student.idMark1],
          [mark + " 2", student.idMark2],
          ["More details about the Student", student.about],
        ]} />
      </DetailsSection>
      <DetailsSection title="Family / Guardian" icon={FaUsers}>
        <DetailTable headings={["Relationship", "Name", "Contact Number", "Occupation"]} rows={[
          [tr("Father"), student.fatherName, student.fatherNumber, student.fatherOccupation],
          [tr("Mother"), student.motherName, student.motherNumber, student.motherOccupation],
          [tr("Guardian"), student.guardianName, student.guardianNumber, student.guardianOccupation],
        ]} />
        <div className="border-t border-slate-100 px-5 py-2.5 text-sm text-slate-600 [overflow-wrap:anywhere]">
          {tr("Guardian's Relationship")}: <bdi className="font-semibold">{display(student.guardianRelation)}</bdi>
        </div>
      </DetailsSection>
      <Address record={student} streetLabel="Address" />
      <DetailsSection title="Hostel" icon={FaBed}>
        <DetailGrid fields={[
          ["Hostel Admission", student.hostel], ["Hostel Reference", student.hostelRefNumber],
          ["Hostel Monthly Fees", rupees(student.hostelFees)],
        ]} />
      </DetailsSection>
    </div>
  );
}

export function NiswanDesktop({ school }) {
  const { tr } = useLanguage();
  const supervisor = school.supervisorId;
  const contacts = Array.from({ length: 7 }, (_, index) => {
    const n = index + 1;
    return [n, school["incharge" + n], school["incharge" + n + "Number"], school["designation" + n]];
  });
  return (
    <div className="space-y-4">
      <ProfileSummary name={school.nameEnglish} idLabel="Code" identifier={school.code} status={school.active ?? ""}>
        {tr("Supervisor")}: <bdi>{display(joinParts([supervisor?.supervisorId, supervisor?.userId?.name], " : "))}</bdi>
      </ProfileSummary>
      <DetailsSection title="Basic Information" icon={FaIdCard}>
        <DetailGrid fields={[
          ["Name in Native", school.nameNative], ["Name in Arabic", school.nameArabic, 1, true],
          ["Date of Establishment", getFormattedDate(school.doe)],
        ]} />
      </DetailsSection>
      <DetailsSection title="Contact details" icon={FaPhoneAlt}>
        <DetailGrid fields={[["Contact Number", school.contactNumber], ["Email", school.email, 2]]} />
      </DetailsSection>
      <Address record={school} streetLabel="Door No. & Street" />
      <DetailsSection title="Incharge" icon={FaUsers}>
        <DetailTable headings={["#", "Name", "Mobile Number", "Designation"]} rows={contacts} />
      </DetailsSection>
    </div>
  );
}

export function StaffDesktop({ record, isSupervisor = false, showExtended = false, age, experience }) {
  const { tr, language } = useLanguage();
  const headquarters = String(record.organizationType || "").toUpperCase() === "HQ";
  const organization = headquarters
    ? localStorage.getItem("organizationName") || "UNIS Headquarters"
    : record.schoolId?.nameEnglish;
  return (
    <div className="space-y-4">
      <ProfileSummary person={record.userId || {}} name={record.userId?.name}
        idLabel={isSupervisor ? "Supervisor ID" : "Employee ID"}
        identifier={isSupervisor ? record.supervisorId : record.employeeId}>
        {isSupervisor ? (
          <>{tr("Job Type")}: <bdi>{display(tr(record.jobType || ""))}</bdi></>
        ) : (
          <>{profileLabel(headquarters ? "Organization" : "Niswan Name", language, tr)}: <bdi>{display(organization)}</bdi></>
        )}
      </ProfileSummary>
      <DetailsSection title="Contact details" icon={FaPhoneAlt}>
        <DetailGrid fields={[
          ["Contact Number", record.contactNumber], ["Email", record.userId?.email, 2],
          ["Address", record.address, isSupervisor ? 2 : 3],
          ...(isSupervisor ? [["Route", record.routeName]] : []),
        ]} />
      </DetailsSection>
      <DetailsSection title="Personal Details" icon={FaIdCard}>
        <DetailGrid fields={[
          ["Date of Birth", getFormattedDate(record.dob)], ["Age", age], ["Gender", tr(record.gender || "")],
          ["Marital Status", tr(record.maritalStatus || "")],
          ["Father / Guardian Name", record.fatherGuardianName], ["Qualification", record.qualification],
        ]} />
      </DetailsSection>
      <DetailsSection title="Employment Information" icon={FaBriefcase}>
        <DetailGrid fields={[
          ["Date of Joining", getFormattedDate(record.doj)], ["Working Experience", experience],
          ["Hadhiya", rupees(record.salary)],
          ...(showExtended ? [
            ["Other Designation", record.otherDesignation], ["Activities carried out", record.activitiesCarriedOut, 2],
            ["Bank account details", record.bankAccountDetails, isSupervisor ? 1 : 3],
          ] : []),
          ...(isSupervisor ? [["Remarks", record.remarks, 2]] : []),
        ]} />
      </DetailsSection>
    </div>
  );
}
