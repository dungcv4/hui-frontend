import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { CustomerAuthProvider, useCustomerAuth } from './contexts/CustomerAuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { Toaster } from './components/ui/sonner';
import './App.css';

// Pages (Admin/Owner)
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import HuiGroups from './pages/HuiGroups';
import CreateHuiGroup from './pages/CreateHuiGroup';
import EditHuiGroup from './pages/EditHuiGroup';
import HuiGroupDetail from './pages/HuiGroupDetail';
import Members from './pages/Members';
import MemberDetail from './pages/MemberDetail';
import Payments from './pages/Payments';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Transactions from './pages/Transactions';
import BatchPayments from './pages/BatchPayments';
import BillManagement from './pages/BillManagement';
import PayoutManagement from './pages/PayoutManagement';
import DebtManagement from './pages/DebtManagement';
import OwnerManagement from './pages/admin/OwnerManagement';
import AdminLogin from './pages/admin/AdminLogin';

// Customer Portal Pages
import CustomerLogin from './pages/customer/CustomerLogin';
import CustomerDashboard from './pages/customer/CustomerDashboard';
import CustomerHuiGroups from './pages/customer/CustomerHuiGroups';
import CustomerHuiDetail from './pages/customer/CustomerHuiDetail';
import CustomerProfile from './pages/customer/CustomerProfile';
import CustomerStatistics from './pages/customer/CustomerStatistics';

// Protected Route Component (Admin/Owner)
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin h-12 w-12 border-4 border-sky-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-slate-600">Đang tải...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

// Admin Route Component
const AdminRoute = ({ children }) => {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin h-12 w-12 border-4 border-sky-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-slate-600">Đang tải...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  if (user?.role !== 'system_admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// Public Route Component (redirect if already authenticated)
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin h-12 w-12 border-4 border-sky-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-slate-600">Đang tải...</p>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// Customer Protected Route
const CustomerProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useCustomerAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin h-12 w-12 border-4 border-sky-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-slate-600">Đang tải...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/customer/login" replace />;
  }

  return children;
};

// Customer Public Route
const CustomerPublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useCustomerAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin h-12 w-12 border-4 border-sky-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-slate-600">Đang tải...</p>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/customer/dashboard" replace />;
  }

  return children;
};

function AppRoutes() {
  return (
    <Routes>
      {/* ==========================================
          ADMIN / OWNER ROUTES
          ========================================== */}
      {/* Public routes */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />

      {/* Protected routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/hui-groups"
        element={
          <ProtectedRoute>
            <HuiGroups />
          </ProtectedRoute>
        }
      />
      <Route
        path="/hui-groups/create"
        element={
          <ProtectedRoute>
            <CreateHuiGroup />
          </ProtectedRoute>
        }
      />
      <Route
        path="/hui-groups/:id/edit"
        element={
          <ProtectedRoute>
            <EditHuiGroup />
          </ProtectedRoute>
        }
      />
      <Route
        path="/hui-groups/:id"
        element={
          <ProtectedRoute>
            <HuiGroupDetail />
          </ProtectedRoute>
        }
      />
      <Route
        path="/members"
        element={
          <ProtectedRoute>
            <Members />
          </ProtectedRoute>
        }
      />
      <Route
        path="/members/:id"
        element={
          <ProtectedRoute>
            <MemberDetail />
          </ProtectedRoute>
        }
      />
      <Route
        path="/payments"
        element={
          <ProtectedRoute>
            <Payments />
          </ProtectedRoute>
        }
      />
      <Route
        path="/reports"
        element={
          <ProtectedRoute>
            <Reports />
          </ProtectedRoute>
        }
      />
      <Route
        path="/debt"
        element={
          <ProtectedRoute>
            <DebtManagement />
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <Settings />
          </ProtectedRoute>
        }
      />
      <Route
        path="/transactions"
        element={
          <ProtectedRoute>
            <Transactions />
          </ProtectedRoute>
        }
      />
      <Route
        path="/batch-payments"
        element={
          <ProtectedRoute>
            <BatchPayments />
          </ProtectedRoute>
        }
      />
      <Route
        path="/bill-management"
        element={
          <ProtectedRoute>
            <BillManagement />
          </ProtectedRoute>
        }
      />
      <Route
        path="/payouts"
        element={
          <ProtectedRoute>
            <PayoutManagement />
          </ProtectedRoute>
        }
      />

      {/* Default route */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      {/* Admin Login */}
      <Route
        path="/admin/login"
        element={
          <AdminLogin />
        }
      />

      {/* Admin Route */}
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <OwnerManagement />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/owners"
        element={
          <AdminRoute>
            <OwnerManagement />
          </AdminRoute>
        }
      />

      {/* ==========================================
          CUSTOMER PORTAL ROUTES
          ========================================== */}
      <Route
        path="/customer/login"
        element={
          <CustomerPublicRoute>
            <CustomerLogin />
          </CustomerPublicRoute>
        }
      />
      <Route
        path="/customer/dashboard"
        element={
          <CustomerProtectedRoute>
            <CustomerDashboard />
          </CustomerProtectedRoute>
        }
      />
      <Route
        path="/customer/hui-groups"
        element={
          <CustomerProtectedRoute>
            <CustomerHuiGroups />
          </CustomerProtectedRoute>
        }
      />
      <Route
        path="/customer/hui/:id"
        element={
          <CustomerProtectedRoute>
            <CustomerHuiDetail />
          </CustomerProtectedRoute>
        }
      />
      <Route
        path="/customer/statistics"
        element={
          <CustomerProtectedRoute>
            <CustomerStatistics />
          </CustomerProtectedRoute>
        }
      />
      <Route
        path="/customer/profile"
        element={
          <CustomerProtectedRoute>
            <CustomerProfile />
          </CustomerProtectedRoute>
        }
      />
      <Route
        path="/customer"
        element={<Navigate to="/customer/dashboard" replace />}
      />

      {/* 404 */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CustomerAuthProvider>
          <NotificationProvider>
            <AppRoutes />
            <Toaster
              position="top-right"
              toastOptions={{
                classNames: {
                  toast: 'bg-white border-slate-200',
                  title: 'text-slate-900 font-medium',
                  description: 'text-slate-600',
                  success: 'border-emerald-200',
                  error: 'border-red-200',
                },
              }}
            />
          </NotificationProvider>
        </CustomerAuthProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

