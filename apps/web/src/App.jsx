import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { PublicLayout, DashboardLayout } from './components/layout';
import ProtectedRoute from './routes/ProtectedRoute';
import RoleRoute from './routes/RoleRoute';
import HomePage from './pages/public/HomePage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import PatientDashboardPage from './pages/patient/PatientDashboardPage';
import DoctorDashboardPage from './pages/doctor/DoctorDashboardPage';
import DoctorDirectoryPage from './pages/patient/DoctorDirectoryPage';
import DoctorProfilePage from './pages/patient/DoctorProfilePage';
import BookAppointmentPage from './pages/patient/BookAppointmentPage';
import AppointmentsPage from './pages/patient/AppointmentsPage';
import MedicalRecordsPage from './pages/patient/MedicalRecordsPage';
import PatientStudiesPage from './pages/patient/PatientStudiesPage';
import DoctorAppointmentsPage from './pages/doctor/DoctorAppointmentsPage';
import DoctorRecordsPage from './pages/doctor/DoctorRecordsPage';
import DoctorPatientRecordsPage from './pages/doctor/DoctorPatientRecordsPage';
import DoctorStudiesPage from './pages/doctor/DoctorStudiesPage';
import CreateRecordPage from './pages/doctor/CreateRecordPage';
import EditRecordPage from './pages/doctor/EditRecordPage';
import AiStudyPage from './pages/doctor/AiStudyPage';
import CreateStudyPlanPage from './pages/doctor/CreateStudyPlanPage';
import StudyPlanDetailPage from './pages/doctor/StudyPlanDetailPage';
import RadiologistStudiesPage from './pages/radiologist/RadiologistStudiesPage';
import RadiologistWorkQueuePage from './pages/radiologist/RadiologistWorkQueuePage';
import AdminStudiesPage from './pages/admin/AdminStudiesPage';
import AdminAssignmentsDashboardPage from './pages/admin/AdminAssignmentsDashboardPage';
import StudyDetailPage from './pages/shared/StudyDetailPage';
import NotFoundPage from './pages/NotFoundPage';
import { ROLES } from './utils/constants';

// Nested routes in React Router let us stack guards and layouts:
// 1. PublicLayout adds a navbar and centers public pages.
// 2. ProtectedRoute checks the user is logged in.
// 3. RoleRoute checks the user's role is allowed.
// 4. DashboardLayout renders the sidebar and header.
// 5. The final Route renders the actual page.
//
// Dynamic routes like /doctors/:doctorId are nested under the patient RoleRoute so
// only patients can browse doctors and book appointments.
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route element={<RoleRoute allowedRoles={[ROLES.PATIENT]} />}>
                <Route path="/patient/dashboard" element={<PatientDashboardPage />} />
                <Route path="/patient/appointments" element={<AppointmentsPage />} />
                <Route path="/patient/records" element={<MedicalRecordsPage />} />
                <Route path="/patient/studies" element={<PatientStudiesPage />} />
                <Route path="/patient/studies/:studyId" element={<StudyDetailPage />} />
                <Route path="/doctors" element={<DoctorDirectoryPage />} />
                <Route path="/doctors/:doctorId" element={<DoctorProfilePage />} />
                <Route path="/doctors/:doctorId/book" element={<BookAppointmentPage />} />
              </Route>

              <Route element={<RoleRoute allowedRoles={[ROLES.DOCTOR]} />}>
                <Route path="/doctor/dashboard" element={<DoctorDashboardPage />} />
                <Route path="/doctor/appointments" element={<DoctorAppointmentsPage />} />
                <Route path="/doctor/records" element={<DoctorRecordsPage />} />
                <Route path="/doctor/records/:patientId" element={<DoctorPatientRecordsPage />} />
                <Route path="/doctor/records/:patientId/new" element={<CreateRecordPage />} />
                <Route path="/doctor/records/:patientId/edit/:recordId" element={<EditRecordPage />} />
                <Route path="/doctor/study" element={<AiStudyPage />} />
                <Route path="/doctor/study/new" element={<CreateStudyPlanPage />} />
                <Route path="/doctor/study/:planId" element={<StudyPlanDetailPage />} />
                <Route path="/doctor/studies" element={<DoctorStudiesPage />} />
                <Route path="/doctor/studies/:studyId" element={<StudyDetailPage />} />
              </Route>

              <Route element={<RoleRoute allowedRoles={[ROLES.RADIOLOGIST]} />}>
                <Route path="/radiologist/studies" element={<RadiologistStudiesPage />} />
                <Route path="/radiologist/studies/:studyId" element={<StudyDetailPage />} />
                <Route path="/radiologist/work-queue" element={<RadiologistWorkQueuePage />} />
              </Route>

              <Route element={<RoleRoute allowedRoles={[ROLES.ADMIN]} />}>
                <Route path="/admin/studies" element={<AdminStudiesPage />} />
                <Route path="/admin/studies/:studyId" element={<StudyDetailPage />} />
                <Route path="/admin/assignments" element={<AdminAssignmentsDashboardPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
