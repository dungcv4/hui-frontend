import React, { useState, useEffect } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Calendar } from '../components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover';
import { Badge } from '../components/ui/badge';
import { huiGroupAPI, membershipAPI } from '../services/api';
import api from '../services/api';
import { formatDate } from '../utils/formatters';
import { CalendarIcon, Plus, UserPlus, ArrowLeft, Users, DollarSign, Edit, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import MemberMultiSelectModal from '../components/hui/MemberMultiSelectModal';

const CreateHuiGroup = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [loadingMembers, setLoadingMembers] = useState(true);
  const [availableMembers, setAvailableMembers] = useState([]);
  const [selectedMembers, setSelectedMembers] = useState([]); // [{id, slot_count}]
  const [addMemberDialogOpen, setAddMemberDialogOpen] = useState(false);
  const [memberSelectModalOpen, setMemberSelectModalOpen] = useState(false);
  const [startDate, setStartDate] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    amount_per_cycle: '',
    total_members: '',
    cycle_type: 'monthly',
    cycle_interval: 1,
    total_cycles: '',
    fee_type: 'percentage',
    fee_value: '',
    interest_per_cycle: '',  // Lãi hụi sống - tiền thành viên đã hốt đóng thêm
    hui_method: 'assigned',
    bank_account_number: '',
    bank_name: '',
    bank_account_name: '',
  });

  const [newMemberData, setNewMemberData] = useState({
    phone: '',
    name: '',
    email: '',
    cccd: '',
    address: '',
  });

  useEffect(() => {
    fetchAvailableMembers();
  }, []);

  const fetchAvailableMembers = async () => {
    try {
      const response = await api.get('/members');
      setAvailableMembers(response.data || []);
    } catch (error) {
      console.error('Error fetching members:', error);
      toast.error('Không thể tải danh sách thành viên');
    } finally {
      setLoadingMembers(false);
    }
  };

  const handleAddNewMember = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post('/members', newMemberData);
      const newMember = response.data;

      setAvailableMembers([...availableMembers, newMember]);
      setSelectedMembers([...selectedMembers, newMember.id]);

      toast.success('Thêm thành viên mới thành công!');
      setAddMemberDialogOpen(false);
      setNewMemberData({
        phone: '',
        name: '',
        email: '',
        cccd: '',
        address: '',
      });
    } catch (error) {
      console.error('Error adding member:', error);
      toast.error(error.response?.data?.detail || 'Thêm thành viên thất bại');
    }
  };

  const toggleMember = (memberId) => {
    const existingIndex = selectedMembers.findIndex(m => m.id === memberId);
    if (existingIndex >= 0) {
      setSelectedMembers(selectedMembers.filter(m => m.id !== memberId));
    } else {
      setSelectedMembers([...selectedMembers, { id: memberId, slot_count: 1 }]);
    }
  };

  const updateMemberSlotCount = (memberId, slotCount) => {
    setSelectedMembers(selectedMembers.map(m =>
      m.id === memberId ? { ...m, slot_count: Math.max(1, slotCount) } : m
    ));
  };

  const isMemberSelected = (memberId) => {
    return selectedMembers.some(m => m.id === memberId);
  };

  const getMemberSlotCount = (memberId) => {
    const member = selectedMembers.find(m => m.id === memberId);
    return member ? member.slot_count : 1;
  };

  const getTotalSlots = () => {
    return selectedMembers.reduce((sum, m) => sum + (m.slot_count || 1), 0);
  };

  const getMemberById = (memberId) => {
    return availableMembers.find(m => m.id === memberId);
  };

  const removeMember = (memberId) => {
    setSelectedMembers(selectedMembers.filter(m => m.id !== memberId));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!startDate) {
      toast.error('Vui lòng chọn ngày bắt đầu');
      return;
    }

    if (selectedMembers.length === 0) {
      toast.error('Vui lòng chọn ít nhất 1 thành viên');
      return;
    }

    // Validate total slots = total_cycles (mỗi chân hốt 1 lần)
    const totalSlots = getTotalSlots();
    const totalCycles = parseInt(formData.total_cycles);

    if (totalSlots !== totalCycles) {
      toast.error(`Tổng số chân (${totalSlots}) phải bằng tổng số kỳ (${totalCycles}). Mỗi chân sẽ hốt 1 lần.`);
      return;
    }

    setLoading(true);

    try {
      // Create hui group
      const huiGroupData = {
        ...formData,
        amount_per_cycle: parseFloat(formData.amount_per_cycle),
        total_members: selectedMembers.length, // Số người thực tế
        total_cycles: parseInt(formData.total_cycles),
        fee_value: parseFloat(formData.fee_value) || 0,
        // Gửi date string YYYY-MM-DD để tránh timezone issues
        start_date: startDate.toLocaleDateString('en-CA'), // Format: YYYY-MM-DD
      };

      const response = await huiGroupAPI.create(huiGroupData);
      const createdGroup = response.data;

      // Add members to hui group with slot_count
      for (const member of selectedMembers) {
        await membershipAPI.add({
          hui_group_id: createdGroup.id,
          member_id: member.id,
          slot_count: member.slot_count || 1,
        });
      }

      toast.success('Tạo dây hụi thành công!');
      navigate(`/hui-groups/${createdGroup.id}`);
    } catch (error) {
      console.error('Error creating hui group:', error);
      toast.error(error.response?.data?.detail || 'Tạo dây hụi thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/hui-groups')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Quay lại
          </Button>
          <div>
            <h1 className="text-3xl font-heading font-bold text-slate-900 tracking-tight">
              Tạo dây hụi mới
            </h1>
            <p className="text-slate-600 mt-1">Thiết lập thông tin dây hụi và chọn thành viên</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="font-heading">Thông tin cơ bản</CardTitle>
              <CardDescription>Cấu hình dây hụi của bạn</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="name">Tên dây hụi *</Label>
                <Input
                  id="name"
                  placeholder="Ví dụ: Hụi nhóm bạn thân 2026"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="amount_per_cycle">Số tiền mỗi kỳ (VNĐ) *</Label>
                  <Input
                    id="amount_per_cycle"
                    type="number"
                    placeholder="1000000"
                    value={formData.amount_per_cycle}
                    onChange={(e) => setFormData({ ...formData, amount_per_cycle: e.target.value })}
                    required
                    className="font-mono"
                  />
                </div>
                <div>
                  <Label htmlFor="interest_per_cycle">Lãi mỗi kỳ (VNĐ)</Label>
                  <Input
                    id="interest_per_cycle"
                    type="number"
                    placeholder="200000"
                    value={formData.interest_per_cycle}
                    onChange={(e) => setFormData({ ...formData, interest_per_cycle: e.target.value })}
                    className="font-mono"
                  />
                  <p className="text-xs text-slate-500 mt-1">Tiền người đã hốt đóng thêm</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="cycle_type">Chu kỳ *</Label>
                  <Select
                    value={formData.cycle_type}
                    onValueChange={(value) => setFormData({ ...formData, cycle_type: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Ngày</SelectItem>
                      <SelectItem value="weekly">Tuần</SelectItem>
                      <SelectItem value="monthly">Tháng</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="cycle_interval">
                    Mỗi {formData.cycle_type === 'daily' ? 'X ngày' : formData.cycle_type === 'weekly' ? 'X tuần' : 'X tháng'}
                  </Label>
                  <Input
                    id="cycle_interval"
                    type="number"
                    min="1"
                    placeholder="1"
                    value={formData.cycle_interval}
                    onChange={(e) => setFormData({ ...formData, cycle_interval: parseInt(e.target.value) || 1 })}
                    required
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    VD: 5 = thu mỗi 5 {formData.cycle_type === 'daily' ? 'ngày' : formData.cycle_type === 'weekly' ? 'tuần' : 'tháng'}
                  </p>
                </div>
                <div>
                  <Label htmlFor="total_cycles">Tổng số kỳ *</Label>
                  <Input
                    id="total_cycles"
                    type="number"
                    placeholder="12"
                    value={formData.total_cycles}
                    onChange={(e) => setFormData({ ...formData, total_cycles: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div>
                <Label>Ngày bắt đầu *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-start text-left font-normal"
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {startDate ? format(startDate, 'dd/MM/yyyy', { locale: vi }) : 'Chọn ngày'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={startDate}
                      onSelect={setStartDate}
                      locale={vi}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </CardContent>
          </Card>

          {/* Fee Configuration */}
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="font-heading flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-sky-500" />
                Phí chủ hụi
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Loại phí</Label>
                  <Select
                    value={formData.fee_type}
                    onValueChange={(value) => setFormData({ ...formData, fee_type: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percentage">Phần trăm (%)</SelectItem>
                      <SelectItem value="fixed">Cố định (VNĐ)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Giá trị phí</Label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder={formData.fee_type === 'percentage' ? '5' : '50000'}
                    value={formData.fee_value}
                    onChange={(e) => setFormData({ ...formData, fee_value: e.target.value })}
                    className="font-mono"
                  />
                </div>
              </div>

              <div>
                <Label>Cách hốt</Label>
                <Select
                  value={formData.hui_method}
                  onValueChange={(value) => setFormData({ ...formData, hui_method: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="assigned">Chỉ định</SelectItem>
                    <SelectItem value="lottery">Bốc thăm</SelectItem>
                    <SelectItem value="auction">Đấu giá</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Bank Information */}
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="font-heading">Thông tin tài khoản nhận tiền</CardTitle>
              <CardDescription>Dùng để tạo QR code thu tiền</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Số tài khoản</Label>
                  <Input
                    placeholder="0123456789"
                    value={formData.bank_account_number}
                    onChange={(e) => setFormData({ ...formData, bank_account_number: e.target.value })}
                    className="font-mono"
                  />
                </div>
                <div>
                  <Label>Ngân hàng</Label>
                  <Input
                    placeholder="Vietcombank, Techcombank..."
                    value={formData.bank_name}
                    onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label>Tên chủ tài khoản</Label>
                <Input
                  placeholder="NGUYEN VAN A"
                  value={formData.bank_account_name}
                  onChange={(e) => setFormData({ ...formData, bank_account_name: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>

          {/* Members Selection */}
          <Card className="border-slate-200">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="font-heading flex items-center gap-2">
                    <Users className="h-5 w-5 text-sky-500" />
                    Chọn thành viên
                  </CardTitle>
                  <CardDescription>
                    Đã chọn: <strong>{selectedMembers.length}</strong> người
                    {' • '}Tổng chân: <strong className={getTotalSlots() === parseInt(formData.total_cycles || 0) ? 'text-emerald-600' : 'text-amber-600'}>{getTotalSlots()}</strong> / {formData.total_cycles || 0} kỳ
                  </CardDescription>
                  <p className="text-xs text-slate-500 mt-1">
                    💡 Mỗi chân = 1 lần hốt. Tổng số chân phải bằng tổng số kỳ.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Dialog open={addMemberDialogOpen} onOpenChange={setAddMemberDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Plus className="h-4 w-4 mr-2" />
                        Thêm mới
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Thêm thành viên mới</DialogTitle>
                        <DialogDescription>
                          Thành viên mới sẽ được thêm vào danh sách và tự động chọn
                        </DialogDescription>
                      </DialogHeader>
                      <form onSubmit={handleAddNewMember} className="space-y-4 mt-4">
                        <div>
                          <Label htmlFor="new_phone">Số điện thoại *</Label>
                          <Input
                            id="new_phone"
                            type="tel"
                            value={newMemberData.phone}
                            onChange={(e) => setNewMemberData({ ...newMemberData, phone: e.target.value })}
                            required
                            className="font-mono"
                          />
                        </div>
                        <div>
                          <Label htmlFor="new_name">Họ và tên *</Label>
                          <Input
                            id="new_name"
                            value={newMemberData.name}
                            onChange={(e) => setNewMemberData({ ...newMemberData, name: e.target.value })}
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="new_email">Email</Label>
                          <Input
                            id="new_email"
                            type="email"
                            value={newMemberData.email}
                            onChange={(e) => setNewMemberData({ ...newMemberData, email: e.target.value })}
                          />
                        </div>
                        <div className="flex gap-2 justify-end pt-4">
                          <Button type="button" variant="outline" onClick={() => setAddMemberDialogOpen(false)}>
                            Hủy
                          </Button>
                          <Button type="submit" className="bg-sky-500 hover:bg-sky-600">
                            Thêm
                          </Button>
                        </div>
                      </form>
                    </DialogContent>
                  </Dialog>
                  <Button
                    type="button"
                    onClick={() => setMemberSelectModalOpen(true)}
                    className="bg-sky-500 hover:bg-sky-600"
                    size="sm"
                    data-testid="open-member-select-modal"
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Chọn thành viên
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {loadingMembers ? (
                <div className="text-center py-8 text-slate-600">Đang tải danh sách thành viên...</div>
              ) : selectedMembers.length > 0 ? (
                <div className="space-y-2">
                  {/* Selected Members List */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {selectedMembers.map((sel) => {
                      const member = getMemberById(sel.id);
                      if (!member) return null;
                      return (
                        <div
                          key={sel.id}
                          className="flex items-center justify-between p-3 bg-sky-50 border border-sky-200 rounded-lg"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="h-8 w-8 rounded-full bg-sky-500 text-white flex items-center justify-center font-bold text-sm shrink-0">
                              {member.name?.charAt(0) || 'M'}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 text-sm truncate">{member.name}</p>
                              <p className="text-xs text-slate-500 font-mono">{member.phone}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Badge variant="outline" className="bg-sky-100 text-sky-700 border-sky-300">
                              {sel.slot_count} chân
                            </Badge>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                              onClick={() => removeMember(sel.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Edit Selection Button */}
                  <div className="pt-2 border-t border-slate-200">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setMemberSelectModalOpen(true)}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Chỉnh sửa danh sách
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <UserPlus className="h-12 w-12 mx-auto mb-2 text-slate-300" />
                  <p className="text-slate-600 mb-4">Chưa chọn thành viên nào</p>
                  <Button
                    type="button"
                    onClick={() => setMemberSelectModalOpen(true)}
                    className="bg-sky-500 hover:bg-sky-600"
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Chọn thành viên
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Member Multi Select Modal */}
          <MemberMultiSelectModal
            open={memberSelectModalOpen}
            onOpenChange={setMemberSelectModalOpen}
            members={availableMembers}
            selectedMembers={selectedMembers}
            onSelectionChange={setSelectedMembers}
            totalCycles={parseInt(formData.total_cycles) || 0}
          />

          {/* Telegram Note */}
          <Card className="border-blue-200 bg-blue-50/50">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <svg className="h-5 w-5 text-blue-600" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                  </svg>
                </div>
                <div>
                  <p className="font-medium text-blue-900 mb-1">💡 Liên kết Telegram Group</p>
                  <p className="text-sm text-blue-800">
                    Sau khi tạo dây hụi, bạn có thể liên kết với group Telegram để nhận thông báo tự động.
                    Xem hướng dẫn chi tiết trong trang <strong>Chi tiết dây hụi</strong> sau khi tạo xong.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Submit */}
          <div className="flex gap-4 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/hui-groups')}
              disabled={loading}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              className="bg-sky-500 hover:bg-sky-600"
              disabled={loading}
            >
              {loading ? 'Đang tạo...' : 'Tạo dây hụi'}
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default CreateHuiGroup;
