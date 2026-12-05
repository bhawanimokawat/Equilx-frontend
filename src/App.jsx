
import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { Toaster } from "react-hot-toast";

import ProtectedRoute from "./components/ProtectedRoute";

// --------------------------------------------------
// SHARED CHAT
// --------------------------------------------------

import ChatPage from "./pages/chat/Chatpage";

// --------------------------------------------------
// LANDING PAGE
// --------------------------------------------------

import LandingPage from "./pages/LandingPage";

// --------------------------------------------------
// AUTHENTICATION PAGES
// --------------------------------------------------

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import VerifyOTP from "./pages/auth/VerifyOTP";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import VerifyLoginOtp from "./pages/auth/VerifyLoginOtp";
import AcceptInvitation from "./pages/auth/AcceptInvitation";
import AcceptTrainerInvitation from "./pages/auth/AcceptTrainerInvitation";

// --------------------------------------------------
// STUDENT PAGES
// --------------------------------------------------

import Dashboard from "./pages/student/Dashboard";
import PracticePage from "./pages/student/PracticePage";
import MockTestsPage from "./pages/student/MockTestsPage";
import StudyResourcesPage from "./pages/student/StudyResourcesPage";
import MyProgressPage from "./pages/student/MyProgressPage";
import SubscriptionPlansPage from "./pages/student/SubscriptionPlansPage";
import SettingsPage from "./pages/student/SettingsPage";

import ExamPage from "./pages/exam/ExamPage";

// --------------------------------------------------
// INSTITUTE PAGES
// --------------------------------------------------

import InstituteDashboardPage from "./pages/institute/Dashboard";
import Students from "./pages/institute/Students";
import Trainers from "./pages/institute/Trainers";
import Batches from "./pages/institute/Batches";
import Assignments from "./pages/institute/Assignments";
import ReportsAnalytics from "./pages/institute/ReportsAnalytics";
import CRM from "./pages/institute/CRM";
import StudyResources from "./pages/institute/StudyResources";
import Billing from "./pages/institute/Billing";
import InstituteSettings from "./pages/institute/Settings";
import BatchDetails from "./pages/institute/BatchDetails";

// --------------------------------------------------
// SUPER ADMIN PAGES
// --------------------------------------------------

import SuperAdminDashboard from "./pages/superadmin/SuperAdminDashboard";
import StudyMaterialCMS from "./pages/studyMaterial/StudyMaterialCMS";
import UserInstituteManagement from "./pages/superadmin/UserInstituteManagement";
import PlansPaymentsRefunds from "./pages/superadmin/PlansPaymentsRefunds";
import AISettingsUsage from "./pages/superadmin/AISettingsUsage";
import SystemHealth from "./pages/superadmin/SystemHealth";
import AuditLogs from "./pages/superadmin/AuditLogs";
import SuperAdminSettings from "./pages/superadmin/SuperAdminSettings";
import CambridgeContentManager from "./pages/superadmin/cms/CambridgeContentManager";

// --------------------------------------------------
// TRAINER PAGES
// --------------------------------------------------

import TrainerDashboard from "./pages/trainer/TrainerDashboard";
import StudentList from "./pages/trainer/StudentList";
import StudentReports from "./pages/trainer/StudentReports";
import AssignmentsTrainer from "./pages/trainer/Assignments";
import WritingGradingQueue from "./pages/trainer/WritingGradingQueue";
import LiveSpeakingTest from "./pages/trainer/LiveSpeakingTest";
import LeadsCRM from "./pages/trainer/LeadsCRM";

// --------------------------------------------------
// ROLE CONSTANTS
// --------------------------------------------------

const ROLES = {
  STUDENT: "STUDENT",
  TRAINER: "TRAINER",
  INSTITUTE: "INSTITUTE_ADMIN",
  SUPER_ADMIN: "SUPER_ADMIN",
};

// --------------------------------------------------
// LEGACY REDIRECTS
// --------------------------------------------------

const REDIRECTS = [
  ["/student", "/student/dashboard"],
  ["/student/resources", "/student/study-resources"],
  ["/student/my-progress", "/student/progress"],
  ["/student/my-plan", "/student/plan"],

  ["/dashboard", "/student/dashboard"],
  ["/practice", "/student/practice"],
  ["/mock-tests", "/student/mock-tests"],
  ["/study-resources", "/student/study-resources"],
  ["/progress", "/student/progress"],

  ["/chat", "/student/chat"],
  ["/plan", "/student/plan"],
  ["/my-plan", "/student/plan"],
  ["/settings", "/student/settings"],

  ["/institute", "/institute/dashboard"],
  ["/superadmin", "/superadmin/dashboard"],
  ["/trainer", "/trainer/dashboard"],

  // Old trainer messaging URL
  ["/trainer/messaging", "/trainer/chat"],
];

// --------------------------------------------------
// APP
// --------------------------------------------------

export default function App() {
  return (
    <Router>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          error: {
            duration: 5000,
          },
        }}
      />

      <Routes>

        {/* ==========================================
            PUBLIC ROUTES
        ========================================== */}

        <Route path="/" element={<LandingPage />} />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/verify-email" element={<VerifyOTP />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-login-otp" element={<VerifyLoginOtp />} />

        <Route
          path="/accept-invitation"
          element={<AcceptInvitation />}
        />

        <Route
          path="/accept-trainer-invitation"
          element={<AcceptTrainerInvitation />}
        />

        {/* ==========================================
            LEGACY REDIRECTS
        ========================================== */}

        {REDIRECTS.map(([from, to]) => (
          <Route
            key={from}
            path={from}
            element={<Navigate to={to} replace />}
          />
        ))}

        {/* ==========================================
            STUDENT PORTAL
        ========================================== */}

        <Route
          element={
            <ProtectedRoute allowedRoles={[ROLES.STUDENT]} />
          }
        >
          <Route
            path="/student/dashboard"
            element={<Dashboard />}
          />

          <Route
            path="/student/practice"
            element={<PracticePage />}
          />

          <Route
            path="/student/mock-tests"
            element={<MockTestsPage />}
          />

          <Route
            path="/student/study-resources"
            element={<StudyResourcesPage />}
          />

          <Route
            path="/student/progress"
            element={<MyProgressPage />}
          />

          <Route
            path="/student/plan"
            element={<SubscriptionPlansPage />}
          />

          <Route
            path="/student/settings"
            element={<SettingsPage />}
          />

          {/* Shared Chat */}

          <Route
            path="/student/chat"
            element={<ChatPage />}
          />

          {/* Exam Runner */}

          <Route
            path="/practice/attempt/:attemptId"
            element={<ExamPage />}
          />

          <Route
            path="/student/mock-test/attempt/:attemptId"
            element={<ExamPage />}
          />
        </Route>

        {/* ==========================================
            INSTITUTE PORTAL
        ========================================== */}

        <Route
          element={
            <ProtectedRoute allowedRoles={[ROLES.INSTITUTE]} />
          }
        >
          <Route
            path="/institute/dashboard"
            element={<InstituteDashboardPage />}
          />

          <Route
            path="/institute/students"
            element={<Students />}
          />

          <Route
            path="/institute/trainers"
            element={<Trainers />}
          />

          <Route
            path="/institute/batches"
            element={<Batches />}
          />

          <Route
            path="/institute/batches/:batchId"
            element={<BatchDetails />}
          />

          <Route
            path="/institute/assignments"
            element={<Assignments />}
          />

          <Route
            path="/institute/reports"
            element={<ReportsAnalytics />}
          />

          <Route
            path="/institute/crm"
            element={<CRM />}
          />

          <Route
            path="/institute/study-materials"
            element={<StudyMaterialCMS />}
          />
          <Route
            path="/institute/billing"
            element={<Billing />}
          />

          <Route
            path="/institute/settings"
            element={<InstituteSettings />}
          />

          {/* Shared Chat */}

          <Route
            path="/institute/chat"
            element={<ChatPage />}
          />
        </Route>

        {/* ==========================================
            TRAINER PORTAL
        ========================================== */}

        <Route
          element={
            <ProtectedRoute allowedRoles={[ROLES.TRAINER]} />
          }
        >
          <Route
            path="/trainer/dashboard"
            element={<TrainerDashboard />}
          />

          <Route
            path="/trainer/students"
            element={<StudentList />}
          />

          <Route
            path="/trainer/reports"
            element={<StudentReports />}
          />

          <Route
            path="/trainer/student-reports"
            element={<StudentReports />}
          />

          <Route
            path="/trainer/assignments"
            element={<AssignmentsTrainer />}
          />

          <Route
            path="/trainer/writing-grading"
            element={<WritingGradingQueue />}
          />

          <Route
            path="/trainer/live-speaking"
            element={<LiveSpeakingTest />}
          />

          <Route
            path="/trainer/study-materials"
            element={<StudyMaterialCMS />}
          />

          {/* Shared Chat */}

          <Route
            path="/trainer/chat"
            element={<ChatPage />}
          />

          <Route
            path="/trainer/leads"
            element={<LeadsCRM />}
          />
        </Route>

        {/* ==========================================
            SUPER ADMIN PORTAL
        ========================================== */}

        <Route
          element={
            <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]} />
          }
        >
          <Route
            path="/superadmin/dashboard"
            element={<SuperAdminDashboard />}
          />

          <Route
            path="/superadmin/study-materials"
            element={<StudyMaterialCMS />}
          />
          <Route
            path="/superadmin/users-institutes"
            element={<UserInstituteManagement />}
          />

          <Route
            path="/superadmin/plans-payments"
            element={<PlansPaymentsRefunds />}
          />

          <Route
            path="/superadmin/ai-settings"
            element={<AISettingsUsage />}
          />

          <Route
            path="/superadmin/system-health"
            element={<SystemHealth />}
          />

          <Route
            path="/superadmin/audit-logs"
            element={<AuditLogs />}
          />

          <Route
            path="/superadmin/settings"
            element={<SuperAdminSettings />}
          />

          <Route
            path="/superadmin/cambridge-content"
            element={<CambridgeContentManager />}
          />
        </Route>

        {/* ==========================================
            UNKNOWN ROUTES
        ========================================== */}

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </Router>
  );
}
