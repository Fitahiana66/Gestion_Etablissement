import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Check, Loader2 } from 'lucide-react';
import { ToastProvider } from './context/ToastContext.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { MetaProvider } from './context/MetaContext.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import AttendancePage from './pages/Attendance.jsx';
import Students from './pages/Students.jsx';
import Staff from './pages/Staff.jsx';
import Trainees from './pages/Trainees.jsx';
import Classes from './pages/Classes.jsx';
import Formations from './pages/Formations.jsx';
import Users from './pages/Users.jsx';
import NotFound from './pages/NotFound.jsx';

function BootScreen() {
  return (
    <div className="boot-screen" role="status">
      <span className="boot-mark">
        <Check size={24} strokeWidth={3.2} />
      </span>
      <span className="boot-text">
        <Loader2 size={16} className="spin" />
        Chargement de votre espace…
      </span>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { user, booting } = useAuth();
  const location = useLocation();
  if (booting) return <BootScreen />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

function PublicOnly({ children }) {
  const { user, booting } = useAuth();
  if (booting) return <BootScreen />;
  if (user) return <Navigate to="/" replace />;
  return children;
}

function AdminOnly({ children }) {
  const { isAdmin } = useAuth();
  if (!isAdmin) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <MetaProvider>
          <Routes>
            <Route
              path="/login"
              element={
                <PublicOnly>
                  <Login />
                </PublicOnly>
              }
            />
            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<Dashboard />} />
              <Route
                path="/presences/eleves"
                element={<AttendancePage key="student" entityType="student" />}
              />
              <Route
                path="/presences/personnel"
                element={<AttendancePage key="staff" entityType="staff" />}
              />
              <Route
                path="/presences/formations"
                element={<AttendancePage key="trainee" entityType="trainee" />}
              />
              <Route path="/eleves" element={<Students />} />
              <Route path="/personnel" element={<Staff />} />
              <Route path="/participants" element={<Trainees />} />
              <Route path="/classes" element={<Classes />} />
              <Route path="/formations" element={<Formations />} />
              <Route
                path="/utilisateurs"
                element={
                  <AdminOnly>
                    <Users />
                  </AdminOnly>
                }
              />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </MetaProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
