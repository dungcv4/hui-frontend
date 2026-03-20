import React, { useEffect, useState } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import api from '../services/api';
import { formatDate, getRiskLevelColor } from '../utils/formatters';
import { Plus, UserPlus, Phone, Mail, MapPin, CreditCard, Search, Pencil, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

const Members = () => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [formData, setFormData] = useState({
    phone: '',
    name: '',
    email: '',
    cccd: '',
    address: '',
    guarantor_name: '',
    guarantor_phone: '',
    notes: ''
  });
  const navigate = useNavigate();

  useEffect(() => {
    fetchMembers();
  }, []);

  const fetchMembers = async () => {
    try {
      // Get all members (new endpoint)
      const response = await api.get('/members');
      setMembers(response.data || []);
    } catch (error) {
      console.error('Error fetching members:', error);
      toast.error('Không thể tải danh sách thành viên');
      setMembers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    try {
      await api.post('/members', formData);
      toast.success('Thêm thành viên thành công!');
      setAddDialogOpen(false);
      setFormData({
        phone: '',
        name: '',
        email: '',
        cccd: '',
        address: '',
        guarantor_name: '',
        guarantor_phone: '',
        notes: ''
      });
      fetchMembers();
    } catch (error) {
      console.error('Error adding member:', error);
      toast.error(error.response?.data?.detail || 'Thêm thành viên thất bại');
    }
  };

  const handleEditMember = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/members/${selectedMember.id}`, formData);
      toast.success('Cập nhật thành viên thành công!');
      setEditDialogOpen(false);
      setSelectedMember(null);
      fetchMembers();
    } catch (error) {
      console.error('Error updating member:', error);
      toast.error(error.response?.data?.detail || 'Cập nhật thất bại');
    }
  };

  const handleDeleteMember = async () => {
    try {
      await api.delete(`/members/${selectedMember.id}`);
      toast.success('Xóa thành viên thành công!');
      setDeleteDialogOpen(false);
      setSelectedMember(null);
      fetchMembers();
    } catch (error) {
      console.error('Error deleting member:', error);
      toast.error(error.response?.data?.detail || 'Xóa thất bại');
    }
  };

  const openEditDialog = (member, e) => {
    e.stopPropagation();
    setSelectedMember(member);
    setFormData({
      phone: member.phone || '',
      name: member.name || '',
      email: member.email || '',
      cccd: '',
      address: '',
      guarantor_name: '',
      guarantor_phone: '',
      notes: ''
    });
    setEditDialogOpen(true);
  };

  const openDeleteDialog = (member, e) => {
    e.stopPropagation();
    setSelectedMember(member);
    setDeleteDialogOpen(true);
  };

  const filteredMembers = members.filter(member =>
    member.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    member.phone?.includes(searchTerm)
  );

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin h-8 w-8 border-4 border-sky-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-slate-600">Đang tải...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-slate-900 tracking-tight">
              Thành viên
            </h1>
            <p className="text-slate-600 mt-1">Quản lý tất cả thành viên tham gia hụi</p>
          </div>
          <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
            <DialogTrigger asChild>
              <Button
                className="bg-sky-500 hover:bg-sky-600"
                data-testid="add-member-button"
              >
                <Plus className="h-4 w-4 mr-2" />
                Thêm thành viên
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle className="font-heading">Thêm thành viên mới</DialogTitle>
                <DialogDescription>
                  Nhập thông tin chi tiết của thành viên
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleAddMember} className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="phone">Số điện thoại *</Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="0123456789"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      required
                      className="font-mono"
                    />
                  </div>
                  <div>
                    <Label htmlFor="name">Họ và tên *</Label>
                    <Input
                      id="name"
                      placeholder="Nguyễn Văn A"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="email@example.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="cccd">CCCD/CMND</Label>
                    <Input
                      id="cccd"
                      placeholder="001234567890"
                      value={formData.cccd}
                      onChange={(e) => setFormData({ ...formData, cccd: e.target.value })}
                      className="font-mono"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="address">Địa chỉ</Label>
                  <Input
                    id="address"
                    placeholder="123 Đường ABC, Quận XYZ, TP.HCM"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="guarantor_name">Người bảo lãnh</Label>
                    <Input
                      id="guarantor_name"
                      placeholder="Tên người bảo lãnh"
                      value={formData.guarantor_name}
                      onChange={(e) => setFormData({ ...formData, guarantor_name: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="guarantor_phone">SĐT bảo lãnh</Label>
                    <Input
                      id="guarantor_phone"
                      type="tel"
                      placeholder="0123456789"
                      value={formData.guarantor_phone}
                      onChange={(e) => setFormData({ ...formData, guarantor_phone: e.target.value })}
                      className="font-mono"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="notes">Ghi chú</Label>
                  <Textarea
                    id="notes"
                    placeholder="Thông tin bổ sung về thành viên"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={3}
                  />
                </div>

                <div className="flex gap-2 justify-end pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setAddDialogOpen(false)}
                  >
                    Hủy
                  </Button>
                  <Button type="submit" className="bg-sky-500 hover:bg-sky-600">
                    Thêm thành viên
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Search */}
        <Card className="border-slate-200">
          <CardContent className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Tìm kiếm theo tên hoặc số điện thoại..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Members Grid */}
        {filteredMembers.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMembers.map((member) => (
              <Card
                key={member.id}
                className="border-slate-200 hover:shadow-lg transition-all cursor-pointer"
                onClick={() => navigate(`/members/${member.id}`)}
                data-testid={`member-card-${member.id}`}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="font-heading text-lg mb-1">
                        {member.name}
                      </CardTitle>
                      <div className="flex items-center text-sm text-slate-600 mt-1">
                        <Phone className="h-3 w-3 mr-1" />
                        <span className="font-mono">{member.phone}</span>
                      </div>
                    </div>
                    <span
                      className={
                        `inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold border ${member.role === 'owner'
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : member.role === 'staff'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`
                      }
                    >
                      {member.role === 'owner' ? 'Chủ hụi' : member.role === 'staff' ? 'Nhân viên' : 'Thành viên'}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {member.email && (
                    <div className="flex items-center text-sm text-slate-600">
                      <Mail className="h-3 w-3 mr-2 text-slate-400" />
                      <span className="truncate">{member.email}</span>
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-200">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Tham gia</span>
                      <span>{formatDate(member.created_at)}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div
                      className={
                        `inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold border ${member.is_active
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-gray-50 text-gray-700 border-gray-200'
                        }`
                      }
                    >
                      {member.is_active ? 'Hoạt động' : 'Tạm khóa'}
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => openEditDialog(member, e)}
                        className="h-8 w-8 p-0 text-slate-500 hover:text-sky-600"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => openDeleteDialog(member, e)}
                        className="h-8 w-8 p-0 text-slate-500 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-slate-200">
            <CardContent className="py-16">
              <div className="text-center">
                <UserPlus className="h-16 w-16 mx-auto mb-4 text-slate-300" />
                <h3 className="text-lg font-heading font-semibold text-slate-900 mb-2">
                  {searchTerm ? 'Không tìm thấy thành viên' : 'Chưa có thành viên nào'}
                </h3>
                <p className="text-slate-600 mb-6">
                  {searchTerm
                    ? 'Thử tìm kiếm với từ khóa khác'
                    : 'Thêm thành viên đầu tiên để bắt đầu quản lý'}
                </p>
                {!searchTerm && (
                  <Button
                    onClick={() => setAddDialogOpen(true)}
                    className="bg-sky-500 hover:bg-sky-600"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Thêm thành viên
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Edit Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="font-heading">Sửa thông tin thành viên</DialogTitle>
              <DialogDescription>
                Cập nhật thông tin của {selectedMember?.name}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleEditMember} className="space-y-4 mt-4">
              <div>
                <Label htmlFor="edit-phone">Số điện thoại *</Label>
                <Input
                  id="edit-phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                  className="font-mono"
                />
              </div>
              <div>
                <Label htmlFor="edit-name">Họ và tên *</Label>
                <Input
                  id="edit-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="edit-email">Email</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
              <div className="flex gap-2 justify-end pt-4">
                <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                  Hủy
                </Button>
                <Button type="submit" className="bg-sky-500 hover:bg-sky-600">
                  Cập nhật
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="font-heading text-red-600">Xóa thành viên</DialogTitle>
              <DialogDescription>
                Bạn có chắc chắn muốn xóa <strong>{selectedMember?.name}</strong>?
              </DialogDescription>
            </DialogHeader>
            <div className="p-4 bg-red-50 rounded-lg border border-red-200 mt-4">
              <p className="text-sm text-red-800">
                ⚠️ Thành viên sẽ bị vô hiệu hóa và không thể tham gia các dây hụi mới.
                Nếu thành viên đang tham gia dây hụi, bạn không thể xóa.
              </p>
            </div>
            <div className="flex gap-2 justify-end pt-4">
              <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                Hủy
              </Button>
              <Button
                onClick={handleDeleteMember}
                className="bg-red-500 hover:bg-red-600"
              >
                Xóa
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default Members;