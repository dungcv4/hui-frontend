import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  LayoutDashboard,
  Users,
  Wallet,
  TrendingUp,
  Settings,
  LogOut,
  Menu,
  X,
  Clock,
  CalendarDays,
  ArrowDownLeft,
  Package,
  ArrowDownToLine,
  AlertTriangle,
} from 'lucide-react';
import { Button } from '../ui/button';
import NotificationBell from '../NotificationBell';

// Clock component
const HeaderClock = () => {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatDate = (date) => {
    const days = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
    const day = days[date.getDay()];
    return `${day}, ${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()}`;
  };

  const formatTime = (date) => {
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}:${date.getSeconds().toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex items-center gap-4 text-slate-600">
      <div className="flex items-center gap-2">
        <CalendarDays className="h-4 w-4 text-sky-500" />
        <span className="text-sm font-medium">{formatDate(now)}</span>
      </div>
      <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-lg">
        <Clock className="h-4 w-4 text-emerald-500" />
        <span className="text-sm font-mono font-bold text-slate-900">{formatTime(now)}</span>
      </div>
    </div>
  );
};

const DashboardLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const menuItems = [
    {
      label: 'Tổng quan',
      icon: LayoutDashboard,
      path: '/dashboard',
    },
    {
      label: 'Dây hụi',
      icon: Users,
      path: '/hui-groups',
    },
    {
      label: 'Thành viên',
      icon: Users,
      path: '/members',
    },
    {
      label: 'Thu chi',
      icon: Wallet,
      path: '/payments',
    },
    {
      label: 'Thanh toán',
      icon: Package,
      path: '/bill-management',
    },
    {
      label: 'Chi tiền',
      icon: ArrowDownToLine,
      path: '/payouts',
    },
    {
      label: 'Giao dịch',
      icon: ArrowDownLeft,
      path: '/transactions',
    },
    {
      label: 'Báo cáo',
      icon: TrendingUp,
      path: '/reports',
    },
    {
      label: 'Quản lý nợ',
      icon: AlertTriangle,
      path: '/debt',
    },
    {
      label: 'Cài đặt',
      icon: Settings,
      path: '/settings',
    },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:fixed md:inset-y-0 md:flex md:w-64 md:flex-col">
        <div className="flex flex-col flex-grow border-r border-slate-200 bg-white sidebar-texture">
          {/* Logo */}
          <div className="flex items-center flex-shrink-0 px-6 h-16 border-b border-slate-200">
            <h1 className="text-xl font-heading font-bold text-slate-900 tracking-tight">
              HuiManager <span className="text-sky-500">Pro</span>
            </h1>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  data-testid={`sidebar-${item.label.toLowerCase()}`}
                  className={
                    `flex items-center px-3 py-2.5 text-sm font-medium rounded-md transition-colors ${
                      isActive
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`
                  }
                >
                  <Icon className="mr-3 h-5 w-5" strokeWidth={1.5} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* User info */}
          <div className="flex-shrink-0 border-t border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">
                  {user?.name || user?.phone}
                </p>
                <p className="text-xs text-slate-500 truncate">{user?.role}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                data-testid="logout-button"
                className="ml-2"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-64 bg-white border-r border-slate-200 sidebar-texture">
            {/* Same content as desktop sidebar */}
            <div className="flex items-center justify-between px-6 h-16 border-b border-slate-200">
              <h1 className="text-xl font-heading font-bold text-slate-900">
                HuiManager <span className="text-sky-500">Pro</span>
              </h1>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <nav className="px-3 py-4 space-y-1">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={
                      `flex items-center px-3 py-2.5 text-sm font-medium rounded-md ${
                        isActive
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`
                    }
                  >
                    <Icon className="mr-3 h-5 w-5" strokeWidth={1.5} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="md:pl-64 flex flex-col flex-1">
        {/* Top bar */}
        <header className="sticky top-0 z-10 flex items-center h-16 px-4 border-b border-slate-200 bg-white/80 backdrop-blur-md">
          <Button
            variant="ghost"
            size="sm"
            className="md:hidden mr-2"
            onClick={() => setSidebarOpen(true)}
            data-testid="mobile-menu-button"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div className="flex-1" />
          <div className="flex items-center gap-4">
            <NotificationBell />
            <HeaderClock />
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;