import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { PublicLayout } from './layouts/PublicLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Loading } from './components/CommonStates';
import { HomePage } from './pages/HomePage';
import { ActivitiesPage } from './pages/ActivitiesPage';
import { ActivityDetailPage } from './pages/ActivityDetailPage';
import { MeetingsPage } from './pages/MeetingsPage';
import { MeetingDetailPage } from './pages/MeetingDetailPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';

// Route-level code splitting — manji inicijalni bundle i ušteda free Hosting bandwidth-a
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const SavedPage = lazy(() =>
  import('./pages/SavedPage').then((m) => ({ default: m.SavedPage }))
);
const CreateActivityPage = lazy(() =>
  import('./pages/CreateActivityPage').then((m) => ({ default: m.CreateActivityPage }))
);
const EditActivityPage = lazy(() =>
  import('./pages/EditActivityPage').then((m) => ({ default: m.EditActivityPage }))
);
const CreateMeetingPage = lazy(() =>
  import('./pages/CreateMeetingPage').then((m) => ({ default: m.CreateMeetingPage }))
);
const EditMeetingPage = lazy(() =>
  import('./pages/EditMeetingPage').then((m) => ({ default: m.EditMeetingPage }))
);
const AdminDashboard = lazy(() =>
  import('./pages/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const AdminActivities = lazy(() =>
  import('./pages/admin/AdminActivities').then((m) => ({ default: m.AdminActivities }))
);
const AdminMeetings = lazy(() =>
  import('./pages/admin/AdminMeetings').then((m) => ({ default: m.AdminMeetings }))
);
const AdminUsers = lazy(() =>
  import('./pages/admin/AdminUsers').then((m) => ({ default: m.AdminUsers }))
);

export default function App() {
  return (
    <PublicLayout>
      <Suspense fallback={<Loading message="Otvaram stranicu..." />}>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/activities" element={<ActivitiesPage />} />
          <Route path="/activities/:id" element={<ActivityDetailPage />} />
          <Route path="/meetings" element={<MeetingsPage />} />
          <Route path="/meetings/:id" element={<MeetingDetailPage />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Protected routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/activities/new"
            element={
              <ProtectedRoute>
                <CreateActivityPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/activities/:id/edit"
            element={
              <ProtectedRoute>
                <EditActivityPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/meetings/new"
            element={
              <ProtectedRoute>
                <CreateMeetingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/meetings/:id/edit"
            element={
              <ProtectedRoute>
                <EditMeetingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/saved"
            element={
              <ProtectedRoute>
                <SavedPage />
              </ProtectedRoute>
            }
          />

          {/* Admin routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute adminOnly>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/activities"
            element={
              <ProtectedRoute adminOnly>
                <AdminActivities />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/meetings"
            element={
              <ProtectedRoute adminOnly>
                <AdminMeetings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute adminOnly>
                <AdminUsers />
              </ProtectedRoute>
            }
          />

          {/* 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </PublicLayout>
  );
}
