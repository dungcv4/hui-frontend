import React, { useState, useEffect } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Calendar } from '../components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover';
import { Badge } from '../components/ui/badge';
import { huiGroupAPI } from '../services/api';
import { formatVND } from '../utils/formatters';
import { CalendarIcon, ArrowLeft, Save, AlertTriangle, Lock } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';

const EditHuiGroup = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [startDate, setStartDate] = useState(null);
  const [hasCompletedCycles, setHasCompletedCycles] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);

  const [formData, setFormData] = useState({
    name: '',
    amount_per_cycle: '',
    total_members: '',
    cycle_type: 'monthly',
    cycle_interval: 1,
    total_cycles: '',
    fee_type: 'percentage',
    fee_value: '',
    hui_method: 'assigned',
    bank_account_number: '',
    bank_name: '',
    bank_account_name: '',
    late_fee_type: 'none',
    late_fee_value: '',
    late_fee_grace_days: 0,
    late_fee_max_amount: '',
  });

  useEffect(() => {
    fetchHuiGroup();
  }, [id]);

  const fetchHuiGroup = async () => {
    try {
      const response = await huiGroupAPI.get(id);
      const group = response.data;
      
      setFormData({
        name: group.name || '',
        amount_per_cycle: group.amount_per_cycle || '',
        total_members: group.total_members || '',
        cycle_type: group.cycle_type || 'monthly',
        cycle_interval: group.cycle_interval || 1,
        total_cycles: group.total_cycles || '',
        fee_type: group.fee_type || 'percentage',
        fee_value: group.fee_value || '',
        hui_method: group.hui_method || 'assigned',
        bank_account_number: group.bank_account_number || '',
        bank_name: group.bank_name || '',
        bank_account_name: group.bank_account_name || '',
        late_fee_type: group.late_fee_type || 'none',
        late_fee_value: group.late_fee_value || '',
        late_fee_grace_days: group.late_fee_grace_days || 0,
        late_fee_max_amount: group.late_fee_max_amount || '',
      });
      
      if (group.start_date) {
        setStartDate(new Date(group.start_date));
      }
      
      // Check completed cycles
      const schedulesRes = await huiGroupAPI.getSchedules(id);
      const completed = schedulesRes.data?.filter(s => s.is_completed)?.length || 0;
      setCompletedCount(completed);
      setHasCompletedCycles(completed > 0);
      
    } catch (error) {
      console.error('Error fetching hui group:', error);
      toast.error('Không thể tải thông tin dây hụi');
      navigate('/hui-groups');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name) {
      toast.error('Vui lòng nhập tên dây hụi');
      return;
    }

    setSaving(true);
    try {
      const submitData = {
        ...formData,
        amount_per_cycle: parseFloat(formData.amount_per_cycle) || 0,
        total_members: parseInt(formData.total_members) || 0,
        cycle_interval: parseInt(formData.cycle_interval) || 1,
        total_cycles: parseInt(formData.total_cycles) || 0,
        fee_value: parseFloat(formData.fee_value) || 0,
        start_date: startDate ? format(startDate, 'yyyy-MM-dd') : null,
        late_fee_type: formData.late_fee_type,
        late_fee_value: parseFloat(formData.late_fee_value) || 0,
        late_fee_grace_days: parseInt(formData.late_fee_grace_days) || 0,
        late_fee_max_amount: parseFloat(formData.late_fee_max_amount) || 0,
      };

      await huiGroupAPI.update(id, submitData);
      toast.success('Cập nhật dây hụi thành công!');
      navigate(`/hui-groups/${id}`);
    } catch (error) {
      console.error('Error updating hui group:', error);
      const message = error.response?.data?.detail || 'Cập nhật dây hụi thất bại';
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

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
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Quay lại
          </Button>
          <div>
            <h1 className="text-2xl font-heading font-bold text-slate-900">
              Chỉnh sửa dây hụi
            </h1>
            <p className="text-slate-600">Cập nhật thông tin dây hụi</p>
          </div>
        </div>

        {/* Warning if has completed cycles */}
        {hasCompletedCycles && (
          <Card className="border-yellow-300 bg-yellow-50">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                <div>
                  <p className="font-medium text-yellow-800">
                    Dây hụi đã có {completedCount} kỳ hoàn thành
                  </p>
                  <p className="text-sm text-yellow-700 mt-1">
                    Chỉ có thể chỉnh sửa: Tên, Thông tin ngân hàng. Các thông tin khác đã bị khóa.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="font-heading">Thông tin cơ bản</CardTitle>
              <CardDescription>Thông tin chính của dây hụi</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Tên dây hụi *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="VD: Hụi tháng 12"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="amount_per_cycle" className="flex items-center gap-1">
                    Số tiền mỗi kỳ *
                    {hasCompletedCycles && <Lock className="h-3 w-3 text-slate-400" />}
                  </Label>
                  <Input
                    id="amount_per_cycle"
                    type="number"
                    value={formData.amount_per_cycle}
                    onChange={(e) => setFormData({ ...formData, amount_per_cycle: e.target.value })}
                    placeholder="1000000"
                    disabled={hasCompletedCycles}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="total_members" className="flex items-center gap-1">
                    Số thành viên *
                    {hasCompletedCycles && <Lock className="h-3 w-3 text-slate-400" />}
                  </Label>
                  <Input
                    id="total_members"
                    type="number"
                    value={formData.total_members}
                    onChange={(e) => setFormData({ ...formData, total_members: e.target.value })}
                    placeholder="12"
                    disabled={hasCompletedCycles}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="flex items-center gap-1">
                    Loại chu kỳ
                    {hasCompletedCycles && <Lock className="h-3 w-3 text-slate-400" />}
                  </Label>
                  <Select
                    value={formData.cycle_type}
                    onValueChange={(value) => setFormData({ ...formData, cycle_type: value })}
                    disabled={hasCompletedCycles}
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
                <div className="space-y-2">
                  <Label htmlFor="cycle_interval" className="flex items-center gap-1">
                    Khoảng cách
                    {hasCompletedCycles && <Lock className="h-3 w-3 text-slate-400" />}
                  </Label>
                  <Input
                    id="cycle_interval"
                    type="number"
                    min="1"
                    value={formData.cycle_interval}
                    onChange={(e) => setFormData({ ...formData, cycle_interval: e.target.value })}
                    disabled={hasCompletedCycles}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="total_cycles" className="flex items-center gap-1">
                    Tổng số kỳ *
                    {hasCompletedCycles && <Lock className="h-3 w-3 text-slate-400" />}
                  </Label>
                  <Input
                    id="total_cycles"
                    type="number"
                    value={formData.total_cycles}
                    onChange={(e) => setFormData({ ...formData, total_cycles: e.target.value })}
                    placeholder="12"
                    disabled={hasCompletedCycles}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-1">
                  Ngày bắt đầu
                  {hasCompletedCycles && <Lock className="h-3 w-3 text-slate-400" />}
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      disabled={hasCompletedCycles}
                      className={`w-full justify-start text-left font-normal ${
                        !startDate && "text-muted-foreground"
                      }`}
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
                      disabled={hasCompletedCycles}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </CardContent>
          </Card>

          {/* Fee Settings */}
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="font-heading flex items-center gap-2">
                Phí & Phương thức
                {hasCompletedCycles && <Badge variant="outline" className="text-yellow-700 border-yellow-300">Đã khóa</Badge>}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Loại phí</Label>
                  <Select
                    value={formData.fee_type}
                    onValueChange={(value) => setFormData({ ...formData, fee_type: value })}
                    disabled={hasCompletedCycles}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percentage">Phần trăm (%)</SelectItem>
                      <SelectItem value="fixed">Cố định (VND)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fee_value">Giá trị phí</Label>
                  <Input
                    id="fee_value"
                    type="number"
                    value={formData.fee_value}
                    onChange={(e) => setFormData({ ...formData, fee_value: e.target.value })}
                    placeholder={formData.fee_type === 'percentage' ? '2' : '100000'}
                    disabled={hasCompletedCycles}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Phương thức hốt</Label>
                <Select
                  value={formData.hui_method}
                  onValueChange={(value) => setFormData({ ...formData, hui_method: value })}
                  disabled={hasCompletedCycles}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="assigned">Chỉ định</SelectItem>
                    <SelectItem value="random">Bốc thăm</SelectItem>
                    <SelectItem value="auction">Đấu giá</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Late Fee Config - Always editable */}
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="font-heading flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Phạt trễ hạn
              </CardTitle>
              <CardDescription>Cấu hình phạt khi thành viên đóng trễ</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Loại phạt</Label>
                  <Select
                    value={formData.late_fee_type}
                    onValueChange={(value) => setFormData({ ...formData, late_fee_type: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Không phạt</SelectItem>
                      <SelectItem value="percentage">% trên gốc (1 lần)</SelectItem>
                      <SelectItem value="fixed">Cố định (1 lần)</SelectItem>
                      <SelectItem value="daily_percentage">% mỗi ngày</SelectItem>
                      <SelectItem value="daily_fixed">Cố định mỗi ngày</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {formData.late_fee_type !== 'none' && (
                  <div className="space-y-2">
                    <Label htmlFor="late_fee_value">
                      {formData.late_fee_type.includes('percentage') ? 'Phần trăm (%)' : 'Số tiền (VNĐ)'}
                    </Label>
                    <Input
                      id="late_fee_value"
                      type="number"
                      step="0.1"
                      value={formData.late_fee_value}
                      onChange={(e) => setFormData({ ...formData, late_fee_value: e.target.value })}
                      placeholder={formData.late_fee_type.includes('percentage') ? '0.5' : '50000'}
                    />
                  </div>
                )}
              </div>
              {formData.late_fee_type !== 'none' && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="late_fee_grace_days">Số ngày ân hạn</Label>
                    <Input
                      id="late_fee_grace_days"
                      type="number"
                      min="0"
                      value={formData.late_fee_grace_days}
                      onChange={(e) => setFormData({ ...formData, late_fee_grace_days: e.target.value })}
                      placeholder="0"
                    />
                    <p className="text-xs text-slate-500">Số ngày sau hạn mới bắt đầu tính phạt</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="late_fee_max_amount">Phạt tối đa (VNĐ)</Label>
                    <Input
                      id="late_fee_max_amount"
                      type="number"
                      value={formData.late_fee_max_amount}
                      onChange={(e) => setFormData({ ...formData, late_fee_max_amount: e.target.value })}
                      placeholder="0 = không giới hạn"
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Bank Info - Always editable */}
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="font-heading">Thông tin ngân hàng</CardTitle>
              <CardDescription>Tài khoản nhận tiền (có thể chỉnh sửa)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="bank_name">Tên ngân hàng</Label>
                <Input
                  id="bank_name"
                  value={formData.bank_name}
                  onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                  placeholder="VD: Vietcombank"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bank_account_number">Số tài khoản</Label>
                <Input
                  id="bank_account_number"
                  value={formData.bank_account_number}
                  onChange={(e) => setFormData({ ...formData, bank_account_number: e.target.value })}
                  placeholder="VD: 1234567890"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bank_account_name">Tên chủ tài khoản</Label>
                <Input
                  id="bank_account_name"
                  value={formData.bank_account_name}
                  onChange={(e) => setFormData({ ...formData, bank_account_name: e.target.value })}
                  placeholder="VD: NGUYEN VAN A"
                />
              </div>
            </CardContent>
          </Card>

          {/* Submit */}
          <div className="flex justify-end gap-4">
            <Button type="button" variant="outline" onClick={() => navigate(-1)}>
              Hủy
            </Button>
            <Button type="submit" className="bg-sky-500 hover:bg-sky-600" disabled={saving}>
              {saving ? (
                <>
                  <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2" />
                  Đang lưu...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Lưu thay đổi
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default EditHuiGroup;
