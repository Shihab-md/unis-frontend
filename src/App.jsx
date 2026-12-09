import SupportServices from "./components/support/SupportServices";
import FormsDocuments from "./components/support/FormsDocuments";
import DocumentViewer from "./components/support/DocumentViewer";
import CancelInvoices from "./components/fees/CancelInvoices";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import HomePage from "./pages/HomePage";
import Login from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";
import GoToTopButton from "./utils/GoToTopButton";

import PrivateRoutes from "./utils/PrivateRoutes";
import AdminSummary from "./components/dashboard/AdminSummary";
import Masters from "./components/dashboard/Masters";
import DatabaseBackup from "./components/databaseBackup/DatabaseBackup";
import ChangePassword from "./components/dashboard/ChangePassword";
import ResetPassword from "./components/dashboard/ResetPassword";
import ProfilePage from "./components/dashboard/ProfilePage";

import SupervisorList from "./components/supervisor/List";
import SupervisorAdd from "./components/supervisor/Add";
import SupervisorView from "./components/supervisor/View";
import SupervisorEdit from "./components/supervisor/Edit";
import InspectionReportList from "./components/supervisor/InspectionReportList";
import InspectionReportAdd from "./components/supervisor/InspectionReportAdd";
import InspectionReportView from "./components/supervisor/InspectionReportView";

import SchoolList from "./components/school/List";
import SchoolAdd from "./components/school/Add";
import SchoolView from "./components/school/View";
import SchoolEdit from "./components/school/Edit";

import List from "./components/employee/List";
import Add from "./components/employee/Add";
import View from "./components/employee/View";
import Edit from "./components/employee/Edit";

import StudentList from "./components/student/List";
import StudentAdd from "./components/student/Add";
import StudentView from "./components/student/View";
import StudentEdit from "./components/student/Edit";
import StudentCourseChange from "./components/student/CourseChange";
import StudentPromote from "./components/student/Promote";
import StudentBulkPromote from "./components/student/BulkPromote";

import InstituteList from "./components/institute/List";
import InstituteAdd from "./components/institute/Add";
import InstituteView from "./components/institute/View";
import InstituteEdit from "./components/institute/Edit";

import CourseList from "./components/course/List";
import CourseAdd from "./components/course/Add";
import CourseView from "./components/course/View";
import CourseEdit from "./components/course/Edit";

import AcademicYearList from "./components/academicYear/List";
import AcademicYearAdd from "./components/academicYear/Add";
import AcademicYearView from "./components/academicYear/View";
import AcademicYearEdit from "./components/academicYear/Edit";

import TemplateList from "./components/template/List";
import TemplateAdd from "./components/template/Add";
import TemplateView from "./components/template/View";
import TemplateEdit from "./components/template/Edit";

import CertificateList from "./components/certificate/List";
import CertificateAdd from "./components/certificate/Add";
import CertificateView from "./components/certificate/View";
import ReprintCertificate from "./components/certificate/ReprintCertificate";
import DuplicatePrintCertificate from "./components/certificate/DuplicatePrintCertificate";

import DistrictStateList from "./components/districtstate/List";
import DistrictStateAdd from "./components/districtstate/Add";
import DistrictStateView from "./components/districtstate/View";
import DistrictStateEdit from "./components/districtstate/Edit";

import GradeList from "./components/grade/List";
import GradeAdd from "./components/grade/Add";
import GradeView from "./components/grade/View";
import GradeEdit from "./components/grade/Edit";

import ReportsHome from "./components/report/ReportsHome";
import StudentYearEndReport from "./components/report/StudentYearEndReport";

import AccountsPage from "./components/dashboard/AccountsPage";
import BatchApprovals from "./components/fees/BatchApprovals";
import BulkPaymentCreate from "./components/fees/BulkPaymentCreate";
import PaymentBatchesList from "./components/fees/PaymentBatchesList";
import PendingInvoicesNotSentHQ from "./components/fees/PendingInvoicesNotSentHQ";

import ConnectDriveHidden from "./components/admin/ConnectDriveHidden";
import RolePermissionsPage from "./components/admin/RolePermissionsPage";

import MigrationBatchesFromInvoicesAll from "./components/fees/MigrationBatchesFromInvoicesAll";

import BulkIhsExcel from "./components/certificate/BulkIhsExcel";
import TempSchoolMarksheets from "./components/marksheet/TempSchoolMarksheets";
import NotificationsPage from "./components/notification/NotificationsPage";
import HelpDeskPage from "./components/helpdesk/HelpDeskPage";
import MarksheetPage from "./components/marksheet/MarksheetPage";
import ExamsHome from "./components/exam/ExamsHome";
import QuestionPapersPage from "./components/exam/QuestionPapersPage";
import AccountsFinancePage from "./components/accounts/AccountsFinancePage";
import AttendancePage from "./components/attendance/AttendancePage";
import DemoTutorialList from "./components/demoTutorial/List";
import DemoTutorialForm from "./components/demoTutorial/Form";
import DemoTutorialViewer from "./components/demoTutorial/Viewer";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* <Route path="/" element={<Navigate to="/dashboard" />}></Route>
        <Route path="/" element={<HomePage />}></Route>
        <Route path="/login" element={<Login />}></Route>*/}

        <Route path="/" element={<Navigate to="/login" />}></Route>
        <Route path="/login" element={<Login />}></Route>

        <Route path="/dashboard"
          element={
            <PrivateRoutes>
              <AdminDashboard />
            </PrivateRoutes>
          }
        >
          <Route index element={<AdminSummary />}></Route>

          <Route path="/dashboard/supervisors" element={<SupervisorList />}></Route>
          <Route path="/dashboard/add-supervisor" element={<SupervisorAdd />}></Route>
          <Route path="/dashboard/supervisors/:id" element={<SupervisorView />}></Route>
          <Route path="/dashboard/supervisors/edit/:id" element={<SupervisorEdit />}></Route>
          <Route path="/dashboard/inspection-reports" element={<InspectionReportList />} />
          <Route path="/dashboard/add-inspection-report" element={<InspectionReportAdd />} />
          <Route path="/dashboard/inspection-report/:id" element={<InspectionReportView />} />

          <Route path="/dashboard/schools" element={<SchoolList />}></Route>
          <Route path="/dashboard/add-school" element={<SchoolAdd />}></Route>
          <Route path="/dashboard/schools/:id" element={<SchoolView />}></Route>
          <Route path="/dashboard/schools/edit/:id" element={<SchoolEdit />}></Route>

          <Route path="/dashboard/employees" element={<List />}></Route>
          <Route path="/dashboard/add-employee" element={<Add />}></Route>
          <Route path="/dashboard/employees/:id" element={<View />}></Route>
          <Route path="/dashboard/employees/edit/:id" element={<Edit />}></Route>

          <Route path="/dashboard/students" element={<StudentList />}></Route>
          <Route path="/dashboard/add-student" element={<StudentAdd />}></Route>
          <Route path="/dashboard/students/:id" element={<StudentView />}></Route>
          <Route path="/dashboard/students/course-change/:id" element={<StudentCourseChange />}></Route>
          <Route path="/dashboard/students/edit/:id" element={<StudentEdit />}></Route>
          <Route path="/dashboard/students/promote/:id" element={<StudentPromote />}></Route>
          <Route path="/dashboard/students/bulkpromote" element={<StudentBulkPromote />}></Route>

          <Route path="/dashboard/institutes" element={<InstituteList />}></Route>
          <Route path="/dashboard/add-institute" element={<InstituteAdd />}></Route>
          <Route path="/dashboard/institutes/:id" element={<InstituteView />}></Route>
          <Route path="/dashboard/institutes/edit/:id" element={<InstituteEdit />}></Route>

          <Route path="/dashboard/courses" element={<CourseList />}></Route>
          <Route path="/dashboard/add-course" element={<CourseAdd />}></Route>
          <Route path="/dashboard/courses/:id" element={<CourseView />}></Route>
          <Route path="/dashboard/courses/edit/:id" element={<CourseEdit />}></Route>

          <Route path="/dashboard/templates" element={<TemplateList />}></Route>
          <Route path="/dashboard/add-template" element={<TemplateAdd />}></Route>
          <Route path="/dashboard/templates/:id" element={<TemplateView />}></Route>
          <Route path="/dashboard/templates/edit/:id" element={<TemplateEdit />}></Route>

          <Route path="/dashboard/certificates" element={<CertificateList />}></Route>
          <Route path="/dashboard/add-certificate" element={<CertificateAdd />}></Route>
          <Route path="/dashboard/certificates/:id" element={<CertificateView />}></Route>
          <Route path="/dashboard/certificates/reprint/:id" element={<ReprintCertificate />} />
          <Route path="/dashboard/certificates/duplicate-print/:id" element={<DuplicatePrintCertificate />} />

          <Route path="/dashboard/certificate-bulk-ihs" element={<BulkIhsExcel />}></Route>
          <Route path="/dashboard/temp-school-marksheets" element={<TempSchoolMarksheets />}></Route>

          <Route path="/dashboard/academicYears" element={<AcademicYearList />}></Route>
          <Route path="/dashboard/add-academicYear" element={<AcademicYearAdd />}></Route>
          <Route path="/dashboard/academicYears/:id" element={<AcademicYearView />}></Route>
          <Route path="/dashboard/academicYears/edit/:id" element={<AcademicYearEdit />}></Route>

          <Route path="/dashboard/districtStates" element={<DistrictStateList />}></Route>
          <Route path="/dashboard/add-districtState" element={<DistrictStateAdd />}></Route>
          <Route path="/dashboard/districtStates/:id" element={<DistrictStateView />}></Route>
          <Route path="/dashboard/districtStates/edit/:id" element={<DistrictStateEdit />}></Route>

          <Route path="/dashboard/grades" element={<GradeList />}></Route>
          <Route path="/dashboard/add-grade" element={<GradeAdd />}></Route>
          <Route path="/dashboard/grades/:id" element={<GradeView />}></Route>
          <Route path="/dashboard/grades/edit/:id" element={<GradeEdit />}></Route>

          <Route path="/dashboard/masters" element={<Masters />}></Route>
          <Route path="/dashboard/database-backup" element={<DatabaseBackup />} />
          <Route path="/dashboard/profile" element={<ProfilePage />}></Route>
          <Route path="/dashboard/notifications" element={<NotificationsPage />}></Route>
          <Route path="/dashboard/support-services" element={<SupportServices />} />
          <Route path="/dashboard/support-services/forms-documents" element={<FormsDocuments />} />
          <Route path="/dashboard/support-services/forms-documents/:id/view" element={<DocumentViewer />} />
          <Route path="/dashboard/help-desk" element={<HelpDeskPage />}></Route>
          <Route path="/dashboard/demo-tutorial" element={<DemoTutorialList />}></Route>
          <Route path="/dashboard/demo-tutorial/add" element={<DemoTutorialForm />}></Route>
          <Route path="/dashboard/demo-tutorial/edit/:id" element={<DemoTutorialForm />}></Route>
          <Route path="/dashboard/demo-tutorial/view/:id" element={<DemoTutorialViewer />}></Route>
          <Route path="/dashboard/attendance" element={<AttendancePage />}></Route>
          <Route path="/dashboard/exams" element={<ExamsHome />}></Route>
          <Route path="/dashboard/exams/questions" element={<QuestionPapersPage />}></Route>
          <Route path="/dashboard/exams/results" element={<MarksheetPage />}></Route>
          <Route path="/dashboard/changePassword" element={<ChangePassword />}></Route>
          <Route path="/dashboard/reset-password" element={<ResetPassword />} />

          <Route path="/dashboard/reports" element={<ReportsHome />}></Route>
          <Route path="/dashboard/reports/:category" element={<ReportsHome />} />
          <Route path="/dashboard/reports/:category/:reportId" element={<ReportsHome />} />
          <Route path="/dashboard/reports/student-year-end" element={<StudentYearEndReport />} />

          <Route path="/dashboard/accounts/cancel-invoices" element={<CancelInvoices />} />
          <Route path="/dashboard/accountsPage" element={<AccountsPage />}></Route>
          <Route path="/dashboard/accounts/payroll" element={<AccountsFinancePage key="accounts-payroll" section="payroll" />} />
          <Route path="/dashboard/accounts/ta-approvals" element={<AccountsFinancePage key="accounts-ta" section="ta-approvals" />} />
          <Route path="/dashboard/hq/fees" element={<BatchApprovals />}></Route>
          <Route path="/dashboard/fees" element={<BulkPaymentCreate />}></Route>
          <Route path="/dashboard/fees/sent-to-hq" element={<PaymentBatchesList />}></Route>
          <Route path="/dashboard/hq/pending-invoices" element={<PendingInvoicesNotSentHQ />}></Route>
          <Route path="/dashboard/hq/fees/migration" element={<MigrationBatchesFromInvoicesAll />}></Route>

          <Route path="/dashboard/admin/connect-drive" element={<ConnectDriveHidden />} />
          <Route path="/dashboard/role-permissions" element={<RolePermissionsPage />} />

        </Route>

        {/* <Route
          path="/employee-dashboard"
          element={ 
            <PrivateRoutes>
              <RoleBaseRoutes requiredRole={["admin", "employee"]}>
                <EmployeeDashboard />
              </RoleBaseRoutes>
            </PrivateRoutes>
          }
        >
          <Route index element={<Summary />}></Route>

          <Route path="/employee-dashboard/profile/:id" element={<View />}></Route>
          <Route path="/employee-dashboard/leaves/:id" element={<LeaveList />}></Route>
          <Route path="/employee-dashboard/add-leave" element={<AddLeave />}></Route>
          <Route path="/employee-dashboard/salary/:id" element={<ViewSalary />}></Route>

        </Route> */}
      </Routes>

      <GoToTopButton />

    </BrowserRouter>
  );
}

export default App;
