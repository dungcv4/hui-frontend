import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useCustomerAuth } from '../../contexts/CustomerAuthContext';
import { LayoutDashboard, Layers, User, LogOut, Menu, X, BarChart3 } from 'lucide-react';

const navItems = [
    { path: '/customer/dashboard', label: 'Tổng quan', icon: LayoutDashboard },
    { path: '/customer/hui-groups', label: 'Dây hụi', icon: Layers },
    { path: '/customer/statistics', label: 'Thống kê', icon: BarChart3 },
    { path: '/customer/profile', label: 'Tài khoản', icon: User },
];

export default function CustomerLayout({ children }) {
    const { member, logout } = useCustomerAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

    const handleLogout = () => {
        logout();
        navigate('/customer/login');
    };

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            {/* Top Header */}
            <header className="sticky top-0 z-50 backdrop-blur-md bg-white/90 border-b border-slate-200/50">
                <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
                    {/* Logo */}
                    <Link to="/customer/dashboard" className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center">
                            <span className="text-white font-bold text-sm">H</span>
                        </div>
                        <span className="font-heading font-bold text-slate-900 hidden sm:inline">HuiPro</span>
                    </Link>

                    {/* Desktop Nav */}
                    <nav className="hidden md:flex items-center gap-1">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
                            return (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${isActive
                                        ? 'bg-sky-50 text-sky-700'
                                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                                        }`}
                                >
                                    <Icon size={16} strokeWidth={1.5} />
                                    {item.label}
                                </Link>
                            );
                        })}
                    </nav>

                    {/* Right section */}
                    <div className="flex items-center gap-3">
                        <span className="text-sm text-slate-600 hidden sm:inline">
                            Xin chào, <strong className="text-slate-900">{member?.name}</strong>
                        </span>
                        <button
                            onClick={handleLogout}
                            className="hidden md:flex items-center gap-1.5 text-sm text-slate-500 hover:text-red-600 transition-colors px-2 py-1.5 rounded-lg hover:bg-red-50"
                        >
                            <LogOut size={14} strokeWidth={1.5} />
                            Thoát
                        </button>
                        {/* Mobile menu button */}
                        <button
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            className="md:hidden p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                        >
                            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
                        </button>
                    </div>
                </div>

                {/* Mobile dropdown menu */}
                {mobileMenuOpen && (
                    <div className="md:hidden border-t border-slate-100 bg-white px-4 pb-3 pt-1">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            const isActive = location.pathname === item.path;
                            return (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${isActive ? 'bg-sky-50 text-sky-700' : 'text-slate-600'
                                        }`}
                                >
                                    <Icon size={18} strokeWidth={1.5} />
                                    {item.label}
                                </Link>
                            );
                        })}
                        <button
                            onClick={handleLogout}
                            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 w-full mt-1"
                        >
                            <LogOut size={18} strokeWidth={1.5} />
                            Đăng xuất
                        </button>
                    </div>
                )}
            </header>

            {/* Main Content */}
            <main className="flex-1">
                <div className="max-w-5xl mx-auto px-4 py-6">
                    {children}
                </div>
            </main>

            {/* Mobile Bottom Nav */}
            <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-40">
                <div className="flex items-center justify-around h-14">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`flex flex-col items-center gap-0.5 px-3 py-1 ${isActive ? 'text-sky-600' : 'text-slate-400'
                                    }`}
                            >
                                <Icon size={20} strokeWidth={isActive ? 2 : 1.5} />
                                <span className="text-[10px] font-medium">{item.label}</span>
                            </Link>
                        );
                    })}
                </div>
            </nav>

            {/* Bottom nav spacer for mobile */}
            <div className="md:hidden h-14" />
        </div>
    );
}
