import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { DashboardLayout } from './layouts/DashboardLayout';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterOrganizationPage } from './features/auth/RegisterOrganizationPage';
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './features/auth/ResetPasswordPage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { EventsListPage } from './features/events/EventsListPage';
import { EventFormPage } from './features/events/EventFormPage';
import { EventDetailWorkspacePage } from './features/events/EventDetailWorkspacePage';
import { LandingPageBuilderPage } from './features/pageBuilder/LandingPageBuilderPage';
import { FormBuilderPage } from './features/formBuilder/FormBuilderPage';
import { TicketCategoriesPage } from './features/tickets/TicketCategoriesPage';
import { RegistrationsAndAttendeesPage } from './features/registrations/RegistrationsAndAttendeesPage';
import { ReportsPage } from './features/reports/ReportsPage';
import { OrganizationSettingsPage } from './features/settings/OrganizationSettingsPage';
import { PublicEventPage } from './features/public/PublicEventPage';
import { RegistrationConfirmationPage } from './features/public/RegistrationConfirmationPage';
import { AdminPanelPage } from './features/admin/AdminPanelPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
        <Routes>
          {/* Public Auth & Event Landing Routes */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterOrganizationPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          <Route path="/events/:slug" element={<PublicEventPage />} />
          <Route path="/event/:slug" element={<PublicEventPage />} />
          <Route path="/events/:slug/confirmation/:referenceNumber" element={<RegistrationConfirmationPage />} />

          {/* Protected Organization Dashboard */}
          <Route element={<ProtectedRoute requiredRole="OrgAdmin" />}>
            <Route element={<DashboardLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/events" element={<EventsListPage />} />
              <Route path="/events/new" element={<EventFormPage />} />
              <Route path="/events/:id" element={<EventDetailWorkspacePage />} />
              <Route path="/events/:id/edit" element={<EventFormPage />} />
              <Route path="/events/:id/landing-page" element={<LandingPageBuilderPage />} />
              <Route path="/events/:id/form-builder" element={<FormBuilderPage />} />
              <Route path="/events/:id/tickets" element={<TicketCategoriesPage />} />

              {/* Sidebar standalone shortcuts */}
              <Route path="/landing-page-builder" element={<LandingPageBuilderPage />} />
              <Route path="/ticket-categories" element={<TicketCategoriesPage />} />
              <Route
                path="/registrations"
                element={<RegistrationsAndAttendeesPage mode="registrations" />}
              />
              <Route
                path="/attendees"
                element={<RegistrationsAndAttendeesPage mode="attendees" />}
              />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/settings" element={<OrganizationSettingsPage />} />
            </Route>
          </Route>

          {/* Bonus Platform Admin Console */}
          <Route element={<ProtectedRoute requiredRole="PlatformAdmin" />}>
            <Route path="/admin" element={<AdminPanelPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
