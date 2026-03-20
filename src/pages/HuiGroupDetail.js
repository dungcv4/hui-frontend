import React, { useEffect, useState } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { huiGroupAPI } from '../services/api';
import api from '../services/api';
import { formatVND, formatDate, getCycleLabel } from '../utils/formatters';
import ScheduleTimeline from '../components/hui/ScheduleTimeline';
import PaymentCollectionCard from '../components/hui/PaymentCollectionCard';
import SlotTransferModal from '../components/hui/SlotTransferModal';
import {
  ArrowLeft,
  Users,
  Calendar,
  DollarSign,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
  Edit,
  Send,
  Copy,
  ExternalLink,
  Unlink,
  MessageCircle,
  FileText,
  Download,
  FileSpreadsheet,
  Loader2,
  ArrowRight
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';

const HuiGroupDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [schedulePayments, setSchedulePayments] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [telegramStatus, setTelegramStatus] = useState(null);
  const [telegramSettings, setTelegramSettings] = useState(null);
  const [customMessage, setCustomMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [membersForBill, setMembersForBill] = useState([]);
  const [potReceiver, setPotReceiver] = useState(null);
  const [selectedMemberForBill, setSelectedMemberForBill] = useState('');
  const [sendingBill, setSendingBill] = useState(false);
  const [requestingQR, setRequestingQR] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(null); // 'members', 'payments', 'report'

  // Slot transfer state
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [selectedMembershipForTransfer, setSelectedMembershipForTransfer] = useState(null);

  useEffect(() => {
    fetchGroupDetail();
    fetchTelegramStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const fetchTelegramStatus = async () => {
    try {
      const [statusRes, settingsRes, membersRes] = await Promise.all([
        api.get(`/hui-groups/${id}/telegram-status`),
        api.get('/telegram/settings'),
        api.get(`/hui-groups/${id}/members-for-bill`)
      ]);
      setTelegramStatus(statusRes.data);
      setTelegramSettings(settingsRes.data);
      setMembersForBill(membersRes.data.members || []);
      setPotReceiver(membersRes.data.pot_receiver || null);
    } catch (error) {
      console.error('Error fetching telegram status:', error);
    }
  };

  const handleRequestQRFromReceiver = async () => {
    setRequestingQR(true);
    try {
      const res = await api.post(`/telegram/request-qr-from-receiver/${id}`);
      if (res.data.success) {
        toast.success(res.data.message);
      } else {
        toast.error(res.data.message || 'Không thể gửi yêu cầu');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.response?.data?.detail || 'Không thể gửi yêu cầu';
      toast.error(errorMsg);
    } finally {
      setRequestingQR(false);
    }
  };

  const handleUnlinkTelegram = async () => {
    if (!window.confirm('Bạn có chắc muốn hủy liên kết group Telegram?')) return;
    try {
      await api.post(`/telegram/unlink-group/${id}`);
      toast.success('Đã hủy liên kết group Telegram');
      fetchTelegramStatus();
    } catch (error) {
      toast.error('Không thể hủy liên kết');
    }
  };

  const handleSendDailySummary = async () => {
    try {
      const res = await api.post(`/telegram/send-daily-summary/${id}`);
      if (res.data.success) {
        toast.success('Đã gửi báo cáo tổng kết vào group');
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      toast.error('Không thể gửi báo cáo');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Đã sao chép!');
  };

  const handleSendCustomMessage = async () => {
    if (!customMessage.trim()) {
      toast.error('Vui lòng nhập nội dung tin nhắn');
      return;
    }
    setSendingMessage(true);
    try {
      const res = await api.post(`/telegram/send-message/${id}`, {
        message: customMessage
      });
      if (res.data.success) {
        toast.success('Đã gửi thông báo vào group Telegram');
        setCustomMessage('');
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      toast.error('Không thể gửi tin nhắn');
    } finally {
      setSendingMessage(false);
    }
  };

  const handleSendBillToGroup = async () => {
    if (!selectedMemberForBill) {
      toast.error('Vui lòng chọn thành viên');
      return;
    }
    setSendingBill(true);
    try {
      const res = await api.post(`/telegram/send-bill-to-group/${id}`, {
        member_id: selectedMemberForBill
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setSelectedMemberForBill('');
      } else {
        toast.error(res.data.message || 'Không thể gửi bill');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.response?.data?.detail || 'Không thể gửi bill';
      toast.error(errorMsg);
    } finally {
      setSendingBill(false);
    }
  };

  // Excel export functions
  const handleExportExcel = async (type) => {
    setExportingExcel(type);
    try {
      let endpoint = '';
      let defaultFilename = '';

      switch (type) {
        case 'members':
          endpoint = `/export/members/${id}`;
          defaultFilename = `ThanhVien_${group?.name || 'DayHui'}.xlsx`;
          break;
        case 'payments':
          endpoint = `/export/payments/${id}`;
          if (selectedSchedule) {
            endpoint += `?cycle_number=${selectedSchedule.cycle_number}`;
          }
          defaultFilename = `ThanhToan_${group?.name || 'DayHui'}.xlsx`;
          break;
        case 'report':
          endpoint = `/export/hui-group/${id}`;
          defaultFilename = `BaoCao_${group?.name || 'DayHui'}.xlsx`;
          break;
        default:
          throw new Error('Invalid export type');
      }

      const response = await api.get(endpoint, {
        responseType: 'blob'
      });

      // Create download link
      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;

      // Extract filename from response headers
      const contentDisposition = response.headers['content-disposition'];
      let filename = defaultFilename;
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
        if (filenameMatch && filenameMatch[1]) {
          filename = filenameMatch[1].replace(/['"]/g, '');
        }
      }

      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success('Xuất Excel thành công!');
    } catch (error) {
      console.error('Error exporting Excel:', error);
      toast.error('Không thể xuất Excel');
    } finally {
      setExportingExcel(null);
    }
  };

  useEffect(() => {
    if (selectedSchedule) {
      fetchSchedulePayments(selectedSchedule.id);
    }
  }, [selectedSchedule]);

  const fetchGroupDetail = async () => {
    try {
      const [groupResponse, membersResponse, schedulesResponse] = await Promise.all([
        huiGroupAPI.get(id),
        huiGroupAPI.getMembers(id),
        api.get(`/hui-groups/${id}/schedules`)
      ]);

      setGroup(groupResponse.data);
      setMembers(membersResponse.data || []);
      setSchedules(schedulesResponse.data || []);

      // Auto select current cycle for payments tab
      const currentCycle = schedulesResponse.data?.find(s => s.cycle_number === groupResponse.data.current_cycle);
      if (currentCycle) {
        setSelectedSchedule(currentCycle);
      }
    } catch (error) {
      console.error('Error fetching group detail:', error);
      toast.error('Không thể tải thông tin dây hụi');
      navigate('/hui-groups');
    } finally {
      setLoading(false);
    }
  };

  const fetchSchedulePayments = async (scheduleId) => {
    setLoadingPayments(true);
    try {
      // First try to get existing payments
      const response = await api.get(`/schedules/${scheduleId}/payments`);
      const existingPayments = response.data || [];

      // If no payments exist, try to create them
      if (existingPayments.length === 0 && members.length > 0) {
        console.log('No payments found, creating payments for schedule:', scheduleId);
        try {
          await api.post(`/schedules/${scheduleId}/bulk-create-payments`);
          // Fetch again after creation
          const newResponse = await api.get(`/schedules/${scheduleId}/payments`);
          setSchedulePayments(newResponse.data || []);
        } catch (createError) {
          console.error('Error creating payments:', createError);
          setSchedulePayments([]);
        }
      } else {
        setSchedulePayments(existingPayments);
      }
    } catch (error) {
      console.error('Error fetching payments:', error);
      setSchedulePayments([]);
    } finally {
      setLoadingPayments(false);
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

  if (!group) {
    return null;
  }

  // Hàm tính tiền đóng cho từng thành viên
  const calculateMemberPayment = (membership) => {
    const baseAmount = group.amount_per_cycle || 0;
    const interestAmount = group.interest_per_cycle || 0;
    const slotCount = membership.slot_count || 1;
    const hasReceived = membership.has_received || (membership.received_count || 0) > 0;

    if (hasReceived) {
      // Đã hốt → đóng gốc + lãi
      return (baseAmount + interestAmount) * slotCount;
    } else {
      // Chưa hốt → đóng gốc
      return baseAmount * slotCount;
    }
  };

  const stats = [
    {
      label: 'Tiến độ',
      value: `Kỳ ${group.current_cycle}/${group.total_cycles}`,
      icon: Calendar,
      color: 'text-sky-600',
      bgColor: 'bg-sky-50',
    },
    {
      label: 'Số tiền gốc/kỳ',
      value: formatVND(group.amount_per_cycle),
      icon: DollarSign,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
    },
    {
      label: 'Lãi/kỳ',
      value: group.interest_per_cycle > 0 ? formatVND(group.interest_per_cycle) : 'Không có',
      icon: TrendingUp,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
    },
    {
      label: 'Thành viên',
      value: `${members.length}/${group.total_members}`,
      icon: Users,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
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
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-3xl font-heading font-bold text-slate-900 tracking-tight">
                  {group.name}
                </h1>
                <Badge variant={group.is_active ? 'success' : 'secondary'}>
                  {group.is_active ? 'Đang hoạt động' : 'Tạm dừng'}
                </Badge>
              </div>
              <p className="text-slate-600">
                {getCycleLabel(group.cycle_type)} • Bắt đầu {formatDate(group.start_date)}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {/* Export dropdown */}
            <Select onValueChange={(value) => handleExportExcel(value)}>
              <SelectTrigger className="w-[160px]" disabled={exportingExcel !== null}>
                {exportingExcel ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Đang xuất...</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="h-4 w-4 text-green-600" />
                    <span>Xuất Excel</span>
                  </div>
                )}
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="members">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    <span>Danh sách thành viên</span>
                  </div>
                </SelectItem>
                <SelectItem value="payments">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4" />
                    <span>Lịch sử thanh toán</span>
                  </div>
                </SelectItem>
                <SelectItem value="report">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    <span>Báo cáo tổng hợp</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={() => navigate(`/hui-groups/${id}/edit`)}>
              <Edit className="h-4 w-4 mr-2" />
              Chỉnh sửa
            </Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.label} className="border-slate-200">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                      <Icon className={`h-5 w-5 ${stat.color}`} strokeWidth={1.5} />
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 mb-1">{stat.label}</p>
                  <p className={`text-xl font-mono font-bold ${stat.color}`}>
                    {stat.value}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Tabs */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList>
            <TabsTrigger value="overview">Tổng quan</TabsTrigger>
            <TabsTrigger value="members">Thành viên ({members.length})</TabsTrigger>
            <TabsTrigger value="schedule">Lịch kỳ</TabsTrigger>
            <TabsTrigger value="payments">Thanh toán</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Configuration */}
              <Card className="border-slate-200">
                <CardHeader>
                  <CardTitle className="font-heading text-lg">Cấu hình dây hụi</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between py-2 border-b border-slate-100">
                    <span className="text-sm text-slate-600">Chu kỳ</span>
                    <span className="text-sm font-medium text-slate-900">
                      {getCycleLabel(group.cycle_type)}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100">
                    <span className="text-sm text-slate-600">Tổng số kỳ</span>
                    <span className="text-sm font-medium text-slate-900">{group.total_cycles} kỳ</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100">
                    <span className="text-sm text-slate-600">Số tiền/kỳ</span>
                    <span className="text-sm font-mono font-bold text-slate-900">
                      {formatVND(group.amount_per_cycle)}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100">
                    <span className="text-sm text-slate-600">Lãi/kỳ (đã hốt)</span>
                    <span className="text-sm font-mono font-bold text-amber-600">
                      {group.interest_per_cycle > 0
                        ? `+${formatVND(group.interest_per_cycle)}`
                        : 'Không có'}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100">
                    <span className="text-sm text-slate-600">Phí chủ hụi</span>
                    <span className="text-sm font-medium text-slate-900">
                      {group.fee_type === 'percentage'
                        ? `${group.fee_value}%`
                        : formatVND(group.fee_value)}
                    </span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-sm text-slate-600">Cách hốt</span>
                    <span className="text-sm font-medium text-slate-900">
                      {group.hui_method === 'assigned' ? 'Chỉ định' :
                        group.hui_method === 'lottery' ? 'Bốc thăm' : 'Đấu giá'}
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Bank Info */}
              <Card className="border-slate-200">
                <CardHeader>
                  <CardTitle className="font-heading text-lg">Tài khoản nhận tiền</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {group.bank_account_number ? (
                    <>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-sm text-slate-600">Ngân hàng</span>
                        <span className="text-sm font-medium text-slate-900">
                          {group.bank_name || '-'}
                        </span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-sm text-slate-600">Số tài khoản</span>
                        <span className="text-sm font-mono font-medium text-slate-900">
                          {group.bank_account_number}
                        </span>
                      </div>
                      <div className="flex justify-between py-2">
                        <span className="text-sm text-slate-600">Chủ tài khoản</span>
                        <span className="text-sm font-medium text-slate-900">
                          {group.bank_account_name || '-'}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-8 text-slate-500">
                      <AlertCircle className="h-12 w-12 mx-auto mb-2 text-slate-300" />
                      <p>Chưa thiết lập tài khoản nhận tiền</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Telegram Group Integration */}
            <Card className="border-blue-200 bg-gradient-to-r from-blue-50/30 to-sky-50/30">
              <CardHeader>
                <CardTitle className="font-heading text-lg flex items-center gap-2">
                  <Send className="h-5 w-5 text-blue-500" />
                  Liên kết Telegram Group
                </CardTitle>
                <CardDescription>
                  Gửi thông báo tự động vào group Telegram của dây hụi
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Mã liên kết */}
                <div className="p-3 bg-white rounded-lg border border-blue-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-blue-600 font-medium mb-1">MÃ DÂY HỤI (dùng để liên kết)</p>
                      <p className="font-mono text-lg font-bold text-slate-900">{id}</p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(id)}
                      className="border-blue-300"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Status */}
                {telegramStatus?.telegram_linked ? (
                  <>
                    <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-5 w-5 text-green-600" />
                          <span className="font-medium text-green-800">Đã liên kết Group Telegram</span>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleUnlinkTelegram}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Unlink className="h-4 w-4 mr-1" />
                          Hủy liên kết
                        </Button>
                      </div>
                      <p className="text-sm text-green-700 mb-3">
                        Group ID: <code className="px-2 py-0.5 bg-green-100 rounded">{telegramStatus.telegram_group_id}</code>
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleSendDailySummary}
                        className="border-green-300 text-green-700 hover:bg-green-100"
                      >
                        <MessageCircle className="h-4 w-4 mr-2" />
                        Gửi báo cáo tổng kết
                      </Button>
                    </div>

                    {/* Pot Receiver Section - Request QR */}
                    {potReceiver && (
                      <div className="p-4 bg-emerald-50 rounded-lg border-2 border-emerald-300">
                        <p className="text-sm font-medium text-emerald-800 mb-2">🎉 Người hốt kỳ này</p>
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold">
                              {potReceiver.name?.charAt(0) || '?'}
                            </div>
                            <div>
                              <p className="font-medium text-emerald-900">{potReceiver.name}</p>
                              <p className="text-xs text-emerald-700 font-mono">{potReceiver.phone || 'N/A'}</p>
                            </div>
                          </div>
                          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300">
                            {potReceiver.slot_count > 1 ? `${potReceiver.slot_count} chân` : '1 chân'}
                          </Badge>
                        </div>
                        <p className="text-xs text-emerald-700 mb-3">
                          💡 Người hốt không cần đóng tiền (tiền đóng được trừ vào tiền nhận)
                        </p>
                        <Button
                          onClick={handleRequestQRFromReceiver}
                          disabled={requestingQR}
                          className="w-full bg-emerald-600 hover:bg-emerald-700"
                          size="sm"
                        >
                          {requestingQR ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Đang gửi...</> : '📲 Yêu cầu QR nhận tiền'}
                        </Button>
                      </div>
                    )}

                    {/* Send Bill to specific member - EXCLUDING pot receiver */}
                    <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                      <p className="text-sm font-medium text-orange-800 mb-2">📋 Gửi Bill + QR vào group</p>
                      <p className="text-xs text-orange-600 mb-3">
                        {potReceiver
                          ? `Cho ${membersForBill.length} thành viên khác (đã loại người hốt)`
                          : 'Cho thành viên chưa đăng ký Telegram'}
                      </p>
                      {membersForBill.length > 0 ? (
                        <div className="flex gap-2">
                          <Select value={selectedMemberForBill} onValueChange={setSelectedMemberForBill}>
                            <SelectTrigger className="flex-1 bg-white">
                              <SelectValue placeholder="Chọn thành viên..." />
                            </SelectTrigger>
                            <SelectContent>
                              {membersForBill.map((m) => (
                                <SelectItem key={m.id} value={m.id}>
                                  {m.name} {m.slot_count > 1 ? `(${m.slot_count} chân)` : ''}
                                  {m.payment_status?.toUpperCase() === 'VERIFIED' ? ' ✅' : ' ⏳'}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            onClick={handleSendBillToGroup}
                            disabled={sendingBill || !selectedMemberForBill}
                            className="bg-orange-600 hover:bg-orange-700"
                            size="sm"
                          >
                            {sendingBill ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                          </Button>
                        </div>
                      ) : (
                        <p className="text-sm text-orange-600 italic">
                          {potReceiver ? 'Chỉ có người hốt trong kỳ này' : 'Không có thành viên nào'}
                        </p>
                      )}
                    </div>

                    {/* Custom Message Box */}
                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <p className="text-sm font-medium text-blue-800 mb-2">📢 Gửi thông báo vào group</p>
                      <textarea
                        className="w-full p-3 border border-blue-300 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-400"
                        rows={2}
                        placeholder="Nhập nội dung thông báo..."
                        value={customMessage}
                        onChange={(e) => setCustomMessage(e.target.value)}
                      />
                      <Button
                        onClick={handleSendCustomMessage}
                        disabled={sendingMessage || !customMessage.trim()}
                        className="mt-2 w-full bg-blue-600 hover:bg-blue-700"
                        size="sm"
                      >
                        {sendingMessage ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : (
                          <Send className="h-4 w-4 mr-2" />
                        )}
                        Gửi thông báo
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                    <div className="flex items-center gap-2 mb-3">
                      <AlertCircle className="h-5 w-5 text-yellow-600" />
                      <span className="font-medium text-yellow-800">Chưa liên kết Group Telegram</span>
                    </div>

                    {/* Instructions */}
                    <div className="space-y-2 text-sm text-yellow-800">
                      <p className="font-medium">Hướng dẫn liên kết:</p>
                      <ol className="list-decimal list-inside space-y-1 ml-2">
                        <li>Tạo Group Telegram cho dây hụi này</li>
                        <li>Thêm bot <strong>@{telegramSettings?.bot_username || 'huihuiai_bot'}</strong> vào group</li>
                        <li>Cấp quyền <strong>Admin</strong> cho bot</li>
                        <li>Trong group, nhắn: <code className="px-2 py-0.5 bg-yellow-100 rounded font-mono">/link {id}</code></li>
                      </ol>
                    </div>

                    {telegramSettings?.bot_username && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-3 border-yellow-300 text-yellow-700 hover:bg-yellow-100"
                        onClick={() => window.open(`https://t.me/${telegramSettings.bot_username}`, '_blank')}
                      >
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Mở Bot Telegram
                      </Button>
                    )}
                  </div>
                )}

                {/* Features after linking */}
                <div className="text-xs text-slate-500 p-3 bg-slate-50 rounded-lg">
                  <p className="font-medium mb-2">Tính năng sau khi liên kết:</p>
                  <ul className="space-y-1">
                    <li>🔔 Thông báo khi có người đóng tiền</li>
                    <li>📊 Báo cáo tổng kết ngày vào group</li>
                    <li>🏆 Thông báo người hốt hụi kỳ mới</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Members Tab */}
          <TabsContent value="members">
            <Card className="border-slate-200">
              <CardHeader>
                <CardTitle className="font-heading">Danh sách thành viên</CardTitle>
                <CardDescription>
                  Thành viên tham gia dây hụi này • Tổng chân: {members.reduce((sum, m) => sum + (m.slot_count || 1), 0)}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {members.length > 0 ? (
                  <div className="space-y-3">
                    {members.map((membership) => {
                      const transferableSlots = (membership.slot_count || 1) - (membership.received_count || 0);
                      return (
                        <div
                          key={membership.id}
                          className="flex items-center justify-between p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                        >
                          <div
                            className="flex items-center gap-4 cursor-pointer flex-1"
                            onClick={() => navigate(`/members/${membership.member_id}`)}
                          >
                            <div className="h-10 w-10 rounded-full bg-sky-100 flex items-center justify-center">
                              <span className="font-heading font-bold text-sky-700">
                                {membership.member?.name?.charAt(0) || 'M'}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium text-slate-900">{membership.member?.name || 'Unknown'}</p>
                              <p className="text-xs text-slate-500 font-mono">{membership.payment_code}</p>
                              {/* Số tiền phải đóng */}
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-sm font-mono font-bold text-emerald-600">
                                  {formatVND(calculateMemberPayment(membership))}
                                </span>
                                {(membership.has_received || (membership.received_count || 0) > 0) && group.interest_per_cycle > 0 && (
                                  <span className="text-xs px-1.5 py-0.5 rounded bg-amber-100 text-amber-700">
                                    +lãi
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            {/* Số chân */}
                            {(membership.slot_count || 1) > 1 && (
                              <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                                {membership.slot_count} chân
                              </Badge>
                            )}
                            {/* Trạng thái hốt */}
                            {membership.received_count > 0 && (
                              <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
                                Đã hốt {membership.received_count}/{membership.slot_count || 1} chân
                              </Badge>
                            )}
                            <Badge
                              variant="outline"
                              className={
                                membership.risk_level === 'low' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                  membership.risk_level === 'medium' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                                    membership.risk_level === 'high' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                                      'bg-red-50 text-red-700 border-red-200'
                              }
                            >
                              Điểm: {membership.credit_score}
                            </Badge>

                            {/* Nút chuyển nhượng */}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedMembershipForTransfer(membership);
                                setTransferModalOpen(true);
                              }}
                              className={`ml-2 ${transferableSlots > 0
                                  ? 'border-sky-300 text-sky-700 hover:bg-sky-50'
                                  : 'border-slate-200 text-slate-400 cursor-not-allowed'
                                }`}
                              disabled={transferableSlots <= 0}
                              title={transferableSlots > 0
                                ? `Có thể chuyển ${transferableSlots} chân`
                                : 'Đã hốt hết, không thể chuyển nhượng'
                              }
                            >
                              <ArrowRight className="h-4 w-4 mr-1" />
                              Chuyển
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-500">
                    <Users className="h-16 w-16 mx-auto mb-4 text-slate-300" />
                    <p>Chưa có thành viên nào</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Slot Transfer Modal */}
            <SlotTransferModal
              open={transferModalOpen}
              onOpenChange={setTransferModalOpen}
              membership={selectedMembershipForTransfer}
              huiGroupId={id}
              members={members}
              amountPerCycle={group?.amount_per_cycle || 0}
              onSuccess={fetchGroupDetail}
            />
          </TabsContent>

          {/* Schedule Tab */}
          <TabsContent value="schedule">
            <Card className="border-slate-200">
              <CardHeader>
                <CardTitle className="font-heading">Lịch các kỳ</CardTitle>
                <CardDescription>Theo dõi tiến độ và chỉ định người hốt từng kỳ</CardDescription>
              </CardHeader>
              <CardContent>
                {schedules.length > 0 ? (
                  <ScheduleTimeline
                    schedules={schedules}
                    members={members}
                    groupId={id}
                    onUpdate={fetchGroupDetail}
                  />
                ) : (
                  <div className="text-center py-12 text-slate-500">
                    <Clock className="h-16 w-16 mx-auto mb-4 text-slate-300" />
                    <p>Chưa có lịch kỳ nào</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments">
            <div className="space-y-4">
              {/* Schedule Selector */}
              <Card className="border-slate-200">
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <label className="text-sm font-medium text-slate-700">Chọn kỳ:</label>
                    <Select
                      value={selectedSchedule?.id}
                      onValueChange={(value) => {
                        const schedule = schedules.find(s => s.id === value);
                        setSelectedSchedule(schedule);
                      }}
                    >
                      <SelectTrigger className="w-64">
                        <SelectValue placeholder="Chọn kỳ..." />
                      </SelectTrigger>
                      <SelectContent>
                        {schedules.map((schedule) => (
                          <SelectItem key={schedule.id} value={schedule.id}>
                            Kỳ {schedule.cycle_number} - {formatDate(schedule.due_date)}
                            {schedule.is_completed && ' ✓'}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>

              {/* Payment Collection */}
              {selectedSchedule && !loadingPayments ? (
                <PaymentCollectionCard
                  schedule={selectedSchedule}
                  payments={schedulePayments}
                  members={members}
                  groupInfo={group}
                  onUpdate={() => {
                    fetchSchedulePayments(selectedSchedule.id);
                    fetchGroupDetail();
                  }}
                />
              ) : loadingPayments ? (
                <Card className="border-slate-200">
                  <CardContent className="py-12">
                    <div className="text-center text-slate-600">Đang tải...</div>
                  </CardContent>
                </Card>
              ) : (
                <Card className="border-slate-200">
                  <CardContent className="py-12">
                    <div className="text-center text-slate-500">
                      <DollarSign className="h-16 w-16 mx-auto mb-4 text-slate-300" />
                      <p>Chọn kỳ để xem thanh toán</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default HuiGroupDetail;
