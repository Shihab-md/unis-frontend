import axios from "axios";
import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  getBaseUrl,
  handleRightClickAndFullScreen,
  getSpinner,
  checkAuth,
  getFormattedDate,
  showSwalAlert,
} from "../../utils/CommonHelper";
import { useDesktopProfile } from "../dashboard/profileDisplay";
import { StudentDesktop } from "../dashboard/DesktopProfiles";
import ViewCard from "../dashboard/ViewCard";
import { AcademicDetailsCard, columnsSelectForAcademic } from "../../utils/StudentHelper";
import DataTable from "react-data-table-component";
import { FaRegTimesCircle, FaPrint } from "react-icons/fa";
import StudentProfilePrint from "../../components/report/StudentProfilePrint";
import { AutoText, useLanguage } from "../../i18n/LanguageContext";
import { formatCompactAge, formatCompactDuration } from "../../utils/studentProfileUtils";

const View = () => {
  const desktop = useDesktopProfile();
  const { tr, direction, fontFamily } = useLanguage();
  useEffect(() => {
    handleRightClickAndFullScreen();
  }, []);

  const { id } = useParams();
  const [student, setStudent] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (checkAuth("studentView") === "NO") {
      showSwalAlert("Error!", "User Authorization Failed!", "error");
      navigate("/login");
      return;
    }

    const fetchStudent = async () => {
      try {
        const response = await axios.get(
          `${(await getBaseUrl()).toString()}student/${id}`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );

        if (response?.data?.success) {
          setStudent(response.data.student);
        } else {
          showSwalAlert("Error!", "Failed to load student details.", "error");
          navigate("/dashboard/students/");
        }
      } catch (error) {
        console.error("Fetch student error:", error);

        if (error.response && !error.response.data.success) {
          showSwalAlert("Error!", error.response.data.error, "error");
        } else {
          showSwalAlert("Error!", "Failed to load student details.", "error");
        }

        navigate("/dashboard/students/");
      }
    };

    fetchStudent();
  }, [id, navigate]);

  const handlePrint = () => {
    window.print();
  };

  const academicRows = (student?._academics || []).map((row) => ({
    ...row,
    _certificateFeeMap: student?._certificateFeeMap || {},
    _invoices: student?._invoices || [],
  }));

  return (
    <>
      {student ? (
        <>
          {/* SCREEN VIEW */}
          <div dir={direction} style={{ fontFamily }} className="no-print max-w-4xl mx-auto mt-2 p-3 md:p-5 shadow-lg border">
            <div className="flex py-2 px-4 items-center justify-between bg-teal-700 text-white rounded-lg shadow-lg">
              <AutoText as="h2" text={tr("Student Details")} variant="button" className="font-semibold" />

              <div className="flex items-center gap-3 text-xs lg:text-lg">
                <button
                  onClick={handlePrint}
                  className="flex items-center gap-2 px-3 py-1 rounded-lg shadow-md bg-emerald-600 hover:bg-emerald-700"
                >
                  <FaPrint />
                  <AutoText text={tr("Print / Save PDF")} variant="button" />
                </button>

                <Link to="/dashboard/students">
                  <FaRegTimesCircle className="text-2xl text-red-700 bg-gray-200 rounded-xl shadow-md" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-1 gap-6">
              <div className="py-2 px-4 border mt-5 mb-1 items-center justify-center rounded-lg shadow-lg bg-white">
                {!desktop && (
                  <div className="flex mt-2 space-x-3 mb-1 items-center justify-center">
                    <img
                      className="size-40 border mt-3 items-center justify-center rounded-lg shadow-lg hover:-translate-y-0.5"
                      src={
                        student?.userId?.profileImage && student.userId.profileImage !== ""
                          ? `${student.userId.profileImage}?${new Date().getTime()}`
                          : "/avatar.png"
                      }
                      alt="Student"
                    />
                  </div>
                )}

                <div className="md:p-2">
                  {desktop ? <StudentDesktop student={student} /> : (
                    <>
                      <div className="flex space-x-3 mb-5" />

                      <div className="border-2">
                        <ViewCard type="title" text="Niswan Name (English)" />
                        <ViewCard
                          type="data"
                          text={
                            student?.schoolId?.nameEnglish
                              ? `${student.schoolId.code} : ${student.schoolId.nameEnglish}`
                              : ""
                          }
                        />
                      </div>

                      <div className="flex space-x-3 mb-10" />

                      <div className="border-2">
                        <ViewCard type="title" text="Roll Number" />
                        <ViewCard type="data" text={student?.rollNumber} />
                        <ViewCard type="title" text="Name" />
                        <ViewCard type="data" text={student?.userId?.name || ""} />
                        <ViewCard type="title" text="Date of Admission" />
                        <ViewCard type="data" text={getFormattedDate(student?.doa)} />
                        <ViewCard type="title" text="Admission Duration" />
                        <ViewCard type="data" text={formatCompactDuration(student?.doa, tr)} />
                        <ViewCard type="title" text="Date of Birth" />
                        <ViewCard type="data" text={getFormattedDate(student?.dob)} />
                        <ViewCard type="title" text="Age" />
                        <ViewCard type="data" text={formatCompactAge(student?.dob, tr)} />
                      </div>

                      <div className="flex space-x-3 mb-10" />

                      <div className="border-2">
                        <ViewCard type="title" text="Status" />
                        <ViewCard type="data" text={student?.active} />
                        <ViewCard type="title" text="Remarks" />
                        <ViewCard type="data" text={student?.remarks} />
                      </div>

                      <div className="flex space-x-3 mb-10" />

                      <div className="border-2">
                        <ViewCard type="title" text="Gender" />
                        <ViewCard type="data" text={student?.gender} />
                        <ViewCard type="title" text="Marital Status" />
                        <ViewCard type="data" text={student?.maritalStatus} />
                        <ViewCard type="title" text="Mother Tongue" />
                        <ViewCard type="data" text={student?.motherTongue} />
                        <ViewCard type="title" text="Blood Group" />
                        <ViewCard type="data" text={student?.bloodGroup} />
                        <ViewCard type="title" text="Identification Mark 1" />
                        <ViewCard type="data" text={student?.idMark1} />
                        <ViewCard type="title" text="Identification Mark 2" />
                        <ViewCard type="data" text={student?.idMark2} />
                      </div>

                      <div className="flex space-x-3 mb-10" />

                      <div className="border-2">
                        <ViewCard type="title" text="More details about the Student" />
                        <ViewCard type="data" text={student?.about} />
                      </div>

                      <div className="flex space-x-3 mb-10" />

                      <div className="border-2">
                        <ViewCard type="title" text="Father's Name" />
                        <ViewCard type="data" text={student?.fatherName} />
                        <ViewCard type="title" text="Father's Number" />
                        <ViewCard type="data" text={student?.fatherNumber} />
                        <ViewCard type="title" text="Father's Occupation" />
                        <ViewCard type="data" text={student?.fatherOccupation} />
                        <ViewCard type="title" text="Mother's Name" />
                        <ViewCard type="data" text={student?.motherName} />
                        <ViewCard type="title" text="Mother's Number" />
                        <ViewCard type="data" text={student?.motherNumber} />
                        <ViewCard type="title" text="Mother's Occupation" />
                        <ViewCard type="data" text={student?.motherOccupation} />
                        <ViewCard type="title" text="Guardian's Name" />
                        <ViewCard type="data" text={student?.guardianName} />
                        <ViewCard type="title" text="Guardian's Number" />
                        <ViewCard type="data" text={student?.guardianNumber} />
                        <ViewCard type="title" text="Guardian's Occupation" />
                        <ViewCard type="data" text={student?.guardianOccupation} />
                        <ViewCard type="title" text="Guardian's Relationship" />
                        <ViewCard type="data" text={student?.guardianRelation} />
                      </div>

                      <div className="flex space-x-3 mb-10" />

                      <div className="border-2">
                        <ViewCard type="title" text="Address" />
                        <ViewCard type="data" text={student?.address} />
                        <ViewCard type="title" text="Area & Town / City" />
                        <ViewCard type="data" text={student?.city} />
                        <ViewCard type="title" text="Landmark" />
                        <ViewCard type="data" text={student?.landmark} />
                        <ViewCard type="title" text="Pincode" />
                        <ViewCard type="data" text={student?.pincode} />
                        <ViewCard type="title" text="State & District" />
                        <ViewCard
                          type="data"
                          text={
                            student?.districtStateId
                              ? `${student.districtStateId?.district || ""}, ${student.districtStateId?.state || ""}`
                              : ""
                          }
                        />
                      </div>

                      <div className="flex space-x-3 mb-10" />

                      <div className="border-2">
                        <ViewCard type="title" text="Hostel Admission" />
                        <ViewCard type="data" text={student?.hostel} />
                        <ViewCard type="title" text="Hostel Reference" />
                        <ViewCard type="data" text={student?.hostelRefNumber} />
                        <ViewCard type="title" text="Hostel Monthly Fees" />
                        <ViewCard type="data" text={student?.hostelFees} />
                      </div>

                      <div className="flex space-x-3 mb-7" />
                    </>
                  )}

                  <ViewCard type="header" text="Academic Details" />

                  {academicRows.map(row=>row.lateralEntry || row.muallamaCompletion?.year ?
                    <p key={row._id} className="py-2 font-semibold text-teal-800">
                      {row.muallamaCompletion?.year ? "Muallama "+row.muallamaCompletion.year+" ≡ Muballiga "+row.muallamaCompletion.credit :
                        "Muallama "+(row.lateralEntry || row.progressionExit).fromYear+" → Muballiga "+(row.lateralEntry || row.progressionExit).toYear}
                    </p> : null)}
                  {/* Mobile / Tablet */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden mt-3 mb-3">
                    {academicRows.length > 0 ? (
                      academicRows.map((row, index) => (
                        <AcademicDetailsCard
                          key={row?._id || row?.acYear?._id || index}
                          row={row}
                        />
                      ))
                    ) : (
                      <div className="rounded-md border border-slate-100 bg-white p-3 text-xs text-slate-500 shadow-sm">
                        No academic details found.
                      </div>
                    )}
                  </div>

                  {/* Desktop */}
                  <div className="hidden lg:block mb-3 border rounded-md p-0">
                    <DataTable
                      className="p-0"
                      columns={columnsSelectForAcademic}
                      data={academicRows}
                      highlightOnHover
                      striped
                    />
                  </div>

                  <div className="flex space-x-3 mb-3" />
                </div>
              </div>
            </div>

            <button
              className="w-full mt-5 mb-3 bg-teal-600 hover:bg-teal-700 text-white font-bold py-2 px-4 rounded-lg shadow-lg hover:-translate-y-0.5"
              onClick={() => navigate("/dashboard/students")}
            >
              Back
            </button>
          </div>

          {/* PRINT VIEW */}
          <div className="print-root hidden print:block">
            <StudentProfilePrint student={student} />
          </div>
        </>
      ) : (
        getSpinner()
      )}
    </>
  );
};

export default View;