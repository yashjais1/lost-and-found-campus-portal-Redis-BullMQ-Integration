import { Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ReportLostItemPage } from './pages/ReportLostItemPage';
import { MatchResultsPage } from './pages/MatchResultsPage';
import { ClaimPage } from './pages/ClaimPage';
import { SlotSelectionPage } from './pages/SlotSelectionPage';
import { ClaimStatusPage } from './pages/ClaimStatusPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminItemsPage } from './pages/admin/AdminItemsPage';
import { AdminClaimsPage } from './pages/admin/AdminClaimsPage';
import { AdminSlotsPage } from './pages/admin/AdminSlotsPage';
import { AdminHandoverPage } from './pages/admin/AdminHandoverPage';

function HomeRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="page"><div className="state-panel"><p>Loading your workspace...</p></div></div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={user.role === 'USER' ? '/dashboard' : '/admin'} replace />;
}

function AppShell() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute roles={['USER', 'ADMIN', 'SUPER_ADMIN']} />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/report" element={<ReportLostItemPage />} />
            <Route path="/matches/:id" element={<MatchResultsPage />} />
            <Route path="/claim/:itemId" element={<ClaimPage />} />
            <Route path="/slots/:claimId" element={<SlotSelectionPage />} />
            <Route path="/claim-status/:id" element={<ClaimStatusPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={['ADMIN', 'SUPER_ADMIN']} />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/items" element={<AdminItemsPage />} />
            <Route path="/admin/claims" element={<AdminClaimsPage />} />
            <Route path="/admin/slots" element={<AdminSlotsPage />} />
            <Route path="/admin/handover" element={<AdminHandoverPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return <AppShell />;
}
