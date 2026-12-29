import axios from "axios";
import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useDesktopProfile } from "../dashboard/profileDisplay";
import { NiswanDesktop } from "../dashboard/DesktopProfiles";
import ViewCard from "../dashboard/ViewCard";
import { FaRegTimesCircle, FaPrint } from "react-icons/fa";
import {
  getBaseUrl,
  handleRightClickAndFullScreen,
  getSpinner,
  checkAuth,
  getFormattedDate,
  showSwalAlert,
} from "../../utils/CommonHelper";
import NiswanProfilePrint from "../../components/report/NiswanProfilePrint";
import { AutoText, useLanguage } from "../../i18n/LanguageContext";

const View = () => {
  const desktop = useDesktopProfile();
  const { tr, direction, fontFamily } = useLanguage();
  useEffect(() => {
    handleRightClickAndFullScreen();
  }, []);

  const { id } = useParams();
  const [school, setSchool] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (checkAuth("schoolView") === "NO") {
      showSwalAlert("Error!", "User Authorization Failed!", "error");
      navigate("/login");
      return;
    }

    const fetchSchool = async () => {
      try {
        const response = await axios.get(
          `${(await getBaseUrl()).toString()}school/${id}`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );

        if (response?.data?.success) {
          setSchool(response.data.school);
        }
      } catch (error) {
        if (error.response && !error.response.data.success) {
          showSwalAlert("Error!", error.response.data.error, "error");
          navigate("/dashboard/schools/");
        } else {
          showSwalAlert("Error!", "Failed to load Niswan details.", "error");
          navigate("/dashboard/schools/");
        }
      }
    };

    fetchSchool();
  }, [id, navigate]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      {school ? (
        <>
          {/* SCREEN VIEW */}
          <div dir={direction} style={{ fontFamily }} className="no-print max-w-3xl lg:max-w-4xl mx-auto mt-2 p-5 shadow-lg border">
            <div className="flex py-2 px-4 items-center justify-between bg-teal-700 text-white rounded-lg shadow-lg">
              <AutoText as="h2" text={tr("Niswan Details")} variant="button" className="font-semibold" />

              <div className="flex items-center gap-3 text-xs lg:text-lg">
                <button
                  onClick={handlePrint}
                  className="flex items-center gap-2 px-3 py-1 rounded-lg shadow-md bg-emerald-600 hover:bg-emerald-700"
                >
                  <FaPrint />
                  <AutoText text={tr("Print / Save PDF")} variant="button" />
                </button>

                <Link to="/dashboard/schools">
                  <FaRegTimesCircle className="text-2xl text-red-700 bg-gray-200 rounded-xl shadow-md" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-1 gap-6">
              <div className="py-2 px-4 border mt-5 mb-1 items-center justify-center rounded-lg shadow-lg bg-white lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
                {desktop ? (
                  <NiswanDesktop school={school} />
                ) : (
                  <>
                    <div>
                      <div className="flex space-x-3 mb-5" />

                      <ViewCard type="title" text="Code" />
                      <ViewCard type="data" text={school?.code} />

                      <ViewCard type="title" text="Date of Establishment" />
                      <ViewCard type="data" text={getFormattedDate(school?.doe)} />

                      <ViewCard type="title" text="Status" />
                      <ViewCard type="data" text={school?.active} />

                      <div className="flex space-x-3 mb-5" />

                      <ViewCard type="title" text="Name in English" />
                      <ViewCard type="data" text={school?.nameEnglish} />

                      <ViewCard type="title" text="Name in Arabic" />
                      <ViewCard type="dataArabic" text={school?.nameArabic} />

                      <ViewCard type="title" text="Name in Native" />
                      <ViewCard type="data" text={school?.nameNative} />

                      <div className="flex space-x-3 mb-5" />

                      <ViewCard type="title" text="Contact Number" />
                      <ViewCard type="data" text={school?.contactNumber} />

                      <ViewCard type="title" text="Email" />
                      <ViewCard type="data" text={school?.email} />

                      <div className="flex space-x-3 mb-5" />

                      <ViewCard type="title" text="Door No. & Street" />
                      <ViewCard type="data" text={school?.address} />

                      <ViewCard type="title" text="Area & Town / City" />
                      <ViewCard type="data" text={school?.city} />

                      <ViewCard type="title" text="Landmark" />
                      <ViewCard type="data" text={school?.landmark} />

                      <ViewCard type="title" text="Pincode" />
                      <ViewCard type="data" text={school?.pincode} />

                      <ViewCard type="title" text="State & District" />
                      <ViewCard
                        type="data"
                        text={
                          school?.districtStateId
                            ? `${school.districtStateId?.district || ""}, ${school.districtStateId?.state || ""}`
                            : ""
                        }
                      />

                      <div className="flex space-x-3 mb-5" />

                      <ViewCard type="title" text="Supervisor" />
                      <ViewCard
                        type="data"
                        text={
                          school?.supervisorId
                            ? `${school.supervisorId?.supervisorId || ""} : ${school.supervisorId?.userId?.name || ""}`
                            : ""
                        }
                      />

                      <div className="flex space-x-3 mb-5" />

                      <ViewCard type="title" text="Incharge-1 Name" />
                      <ViewCard type="data" text={school?.incharge1} />
                      <ViewCard type="title" text="Mobile Number" />
                      <ViewCard type="data" text={school?.incharge1Number} />
                      <ViewCard type="title" text="Designation" />
                      <ViewCard type="data" text={school?.designation1} />

                      <div className="flex space-x-3 mb-5" />

                      <ViewCard type="title" text="Incharge-2 Name" />
                      <ViewCard type="data" text={school?.incharge2} />
                      <ViewCard type="title" text="Mobile Number" />
                      <ViewCard type="data" text={school?.incharge2Number} />
                      <ViewCard type="title" text="Designation" />
                      <ViewCard type="data" text={school?.designation2} />

                      <div className="flex space-x-3 mb-5" />

                      <ViewCard type="title" text="Incharge-3 Name" />
                      <ViewCard type="data" text={school?.incharge3} />
                      <ViewCard type="title" text="Mobile Number" />
                      <ViewCard type="data" text={school?.incharge3Number} />
                      <ViewCard type="title" text="Designation" />
                      <ViewCard type="data" text={school?.designation3} />

                      <div className="flex space-x-3 mb-5" />

                      <ViewCard type="title" text="Incharge-4 Name" />
                      <ViewCard type="data" text={school?.incharge4} />
                      <ViewCard type="title" text="Mobile Number" />
                      <ViewCard type="data" text={school?.incharge4Number} />
                      <ViewCard type="title" text="Designation" />
                      <ViewCard type="data" text={school?.designation4} />

                      <div className="flex space-x-3 mb-5" />

                      <ViewCard type="title" text="Incharge-5 Name" />
                      <ViewCard type="data" text={school?.incharge5} />
                      <ViewCard type="title" text="Mobile Number" />
                      <ViewCard type="data" text={school?.incharge5Number} />
                      <ViewCard type="title" text="Designation" />
                      <ViewCard type="data" text={school?.designation5} />

                      <div className="flex space-x-3 mb-5" />

                      <ViewCard type="title" text="Incharge-6 Name" />
                      <ViewCard type="data" text={school?.incharge6} />
                      <ViewCard type="title" text="Mobile Number" />
                      <ViewCard type="data" text={school?.incharge6Number} />
                      <ViewCard type="title" text="Designation" />
                      <ViewCard type="data" text={school?.designation6} />

                      <div className="flex space-x-3 mb-5" />

                      <ViewCard type="title" text="Incharge-7 Name" />
                      <ViewCard type="data" text={school?.incharge7} />
                      <ViewCard type="title" text="Mobile Number" />
                      <ViewCard type="data" text={school?.incharge7Number} />
                      <ViewCard type="title" text="Designation" />
                      <ViewCard type="data" text={school?.designation7} />

                      <div className="flex space-x-3 mb-5" />
                    </div>
                  </>
                )}
              </div>
            </div>

            <button
              className="w-full mt-5 mb-3 bg-teal-600 hover:bg-teal-700 text-white font-bold py-2 px-4 rounded-lg shadow-lg hover:-translate-y-0.5"
              onClick={() => navigate("/dashboard/schools")}
            >
              Back
            </button>
          </div>

          {/* PRINT VIEW */}
          <div className="print-root hidden print:block">
            <NiswanProfilePrint school={school} />
          </div>
        </>
      ) : (
        getSpinner()
      )}
    </>
  );
};

export default View;