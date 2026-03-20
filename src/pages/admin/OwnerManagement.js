import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import {
    Users,
    LogOut,
    Plus,
    Search,
    Check,
    X,
    Shield,
    Loader2,
    RefreshCw,
    Lock
} from 'lucide-react';

// UI Components
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogDescription
} from '../../components/ui/dialog';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';

const AdminLayout = ({ children }) => {
    const { logout, user } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-slate-50 flex">
            {/* Sidebar */}
            <div className="w-64 bg-slate-900 text-white flex flex-col fixed h-full inset-y-0 z-10">
                <div className="p-6 border-b border-slate-800">
                    <div className="flex items-center gap-3">
                        <div className="bg-blue-600 p-2 rounded-lg">
                            <Shield className="h-6 w-6 text-white" />
                        </div>
                        <div>
                            <h1 className="font-bold text-lg">HuiPro Admin</h1>
                            <p className="text-xs text-slate-400">System Management</p>
                        </div>
                    </div>
                </div>

                <nav className="flex-1 p-4 space-y-1">
                    <Button
                        variant="ghost"
                        className="w-full justify-start text-white hover:bg-slate-800 hover:text-white bg-slate-800"
                    >
                        <Users className="h-5 w-5 mr-3" />
                        Quản lý Chủ hụi
                    </Button>
                </nav>

                <div className="p-4 border-t border-slate-800">
                    <div className="flex items-center mb-4 px-2">
                        <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center mr-3">
                            <span className="font-bold">A</span>
                        </div>
                        <div className="truncate">
                            <p className="text-sm font-medium">{user?.name || 'Admin'}</p>
                            <p className="text-xs text-slate-400 truncate">{user?.phone}</p>
                        </div>
                    </div>
                    <Button
                        variant="outline"
                        className="w-full border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white"
                        onClick={handleLogout}
                    >
                        <LogOut className="h-4 w-4 mr-2" />
                        Đăng xuất
                    </Button>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 ml-64 p-8">
                {children}
            </div>
        </div>
    );
};

const OwnerManagement = () => {
    const [owners, setOwners] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');

    // Create Modal State
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const [newOwner, setNewOwner] = useState({ phone: '', name: '', password: '', email: '' });
    const [submitting, setSubmitting] = useState(false);

    // Reset Password State
    const [resetModalOpen, setResetModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [newPassword, setNewPassword] = useState('');
    const [resetting, setResetting] = useState(false);

    useEffect(() => {
        fetchOwners();
    }, []);

    const fetchOwners = async () => {
        setLoading(true);
        try {
            const response = await api.get('/admin/owners');
            setOwners(response.data);
        } catch (error) {
            console.error('Error fetching owners:', error);
            toast.error('Không thể tải danh sách chủ hụi');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateOwner = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await api.post('/admin/owners', newOwner);
            toast.success('Đã tạo tài khoản Chủ hụi thành công');
            setCreateModalOpen(false);
            setNewOwner({ phone: '', name: '', password: '', email: '' });
            fetchOwners();
        } catch (error) {
            toast.error(error.response?.data?.detail || 'Lỗi khi tạo chủ hụi');
        } finally {
            setSubmitting(false);
        }
    };

    const toggleStatus = async (user_id, currentStatus) => {
        try {
            await api.put(`/admin/owners/${user_id}/status`, { active: !currentStatus });
            toast.success(`Đã ${!currentStatus ? 'kích hoạt' : 'vô hiệu hóa'} tài khoản`);
            fetchOwners();
        } catch (error) {
            toast.error('Không thể cập nhật trạng thái');
        }
    };

    const handleResetPassword = async () => {
        if (!newPassword) return;
        setResetting(true);
        try {
            await api.put(`/admin/owners/${selectedUser.id}/reset-password`, { new_password: newPassword });
            toast.success('Đã đổi mật khẩu thành công');
            setResetModalOpen(false);
            setNewPassword('');
            setSelectedUser(null);
        } catch (error) {
            toast.error('Không thể đổi mật khẩu');
        } finally {
            setResetting(false);
        }
    };

    const filteredOwners = owners.filter(owner =>
        owner.name.toLowerCase().includes(search.toLowerCase()) ||
        owner.phone.includes(search)
    );

    return (
        <AdminLayout>
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Quản lý Chủ hụi</h1>
                    <p className="text-slate-500 mt-1">Quản lý các tài khoản Owner trong hệ thống</p>
                </div>
                <Button onClick={() => setCreateModalOpen(true)} className="bg-blue-600 hover:bg-blue-700">
                    <Plus className="h-4 w-4 mr-2" />
                    Thêm Chủ hụi
                </Button>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                {/* Toolbar */}
                <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex gap-4">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input
                            placeholder="Tìm theo tên hoặc số điện thoại..."
                            className="pl-9 bg-white"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <Button variant="outline" onClick={fetchOwners} title="Làm mới">
                        <RefreshCw className="h-4 w-4" />
                    </Button>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-4">Chủ hụi</th>
                                <th className="px-6 py-4">Số điện thoại</th>
                                <th className="px-6 py-4">Ngày tạo</th>
                                <th className="px-6 py-4 text-center">Trạng thái</th>
                                <th className="px-6 py-4 text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-12 text-center text-slate-500">
                                        <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                                        Đang tải dữ liệu...
                                    </td>
                                </tr>
                            ) : filteredOwners.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-12 text-center text-slate-500">
                                        Không tìm thấy chủ hụi nào
                                    </td>
                                </tr>
                            ) : (
                                filteredOwners.map((owner) => (
                                    <tr key={owner.id} className="hover:bg-slate-50/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                                                    {owner.name.charAt(0)}
                                                </div>
                                                <span className="font-medium text-slate-900">{owner.name}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 font-mono text-slate-600">
                                            {owner.phone}
                                        </td>
                                        <td className="px-6 py-4 text-slate-500">
                                            {new Date(owner.created_at).toLocaleDateString('vi-VN')}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <Badge
                                                variant="secondary"
                                                className={owner.is_active
                                                    ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100"
                                                    : "bg-slate-100 text-slate-500 hover:bg-slate-100"
                                                }
                                            >
                                                {owner.is_active ? 'Hoạt động' : 'Đã khóa'}
                                            </Badge>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className="h-8 w-8 p-0 text-slate-500 hover:text-slate-900"
                                                    title="Đổi mật khẩu"
                                                    onClick={() => {
                                                        setSelectedUser(owner);
                                                        setResetModalOpen(true);
                                                    }}
                                                >
                                                    <Lock className="h-4 w-4" />
                                                </Button>

                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className={`h-8 w-8 p-0 ${owner.is_active ? 'text-emerald-600' : 'text-slate-400'}`}
                                                    title={owner.is_active ? 'Khóa tài khoản' : 'Mở khóa'}
                                                    onClick={() => toggleStatus(owner.id, owner.is_active)}
                                                >
                                                    {owner.is_active ? (
                                                        <Check className="h-4 w-4" />
                                                    ) : (
                                                        <X className="h-4 w-4" />
                                                    )}
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Create Modal */}
            <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Tạo tài khoản Chủ hụi</DialogTitle>
                        <DialogDescription>
                            Tạo tài khoản mới cho chủ hụi. Họ sẽ dùng SĐT và mật khẩu này để đăng nhập.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateOwner} className="space-y-4 py-2">
                        <div className="space-y-2">
                            <Label>Họ và tên</Label>
                            <Input
                                required
                                placeholder="Nguyễn Văn A"
                                value={newOwner.name}
                                onChange={(e) => setNewOwner({ ...newOwner, name: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Số điện thoại (Tên đăng nhập)</Label>
                            <Input
                                required
                                placeholder="0912345678"
                                value={newOwner.phone}
                                onChange={(e) => setNewOwner({ ...newOwner, phone: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Mật khẩu</Label>
                            <Input
                                required
                                type="password"
                                placeholder="••••••"
                                value={newOwner.password}
                                onChange={(e) => setNewOwner({ ...newOwner, password: e.target.value })}
                            />
                        </div>

                        <DialogFooter className="mt-4">
                            <Button type="button" variant="outline" onClick={() => setCreateModalOpen(false)}>Hủy</Button>
                            <Button type="submit" disabled={submitting} className="bg-blue-600">
                                {submitting ? 'Đang tạo...' : 'Tạo tài khoản'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Reset Password Modal */}
            <Dialog open={resetModalOpen} onOpenChange={setResetModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Đổi mật khẩu</DialogTitle>
                        <DialogDescription>
                            Đặt lại mật khẩu mới cho chủ hụi <b>{selectedUser?.name}</b>
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div className="space-y-2">
                            <Label>Mật khẩu mới</Label>
                            <Input
                                required
                                type="password"
                                placeholder="Nhập mật khẩu mới"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setResetModalOpen(false)}>Hủy</Button>
                        <Button
                            onClick={handleResetPassword}
                            disabled={resetting || !newPassword}
                            className="bg-blue-600"
                        >
                            {resetting ? 'Đang lưu...' : 'Lưu thay đổi'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AdminLayout>
    );
};

export default OwnerManagement;
