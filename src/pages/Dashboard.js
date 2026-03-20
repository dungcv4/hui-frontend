import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Textarea } from '../components/ui/textarea';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs';
import api, { dashboardAPI, paymentAPI } from '../services/api';
import { formatVND } from '../utils/formatters';
import {
  TrendingUp,
  Users,
  Wallet,
  AlertCircle,
  DollarSign,
  Phone,
  Calendar,
  ChevronRight,
  Check,
  AlertTriangle,
  PiggyBank,
  Target,
  Clock,
  Percent,
  Banknote,
  CalendarDays,
  CalendarRange,
  X,
  QrCode,
  ExternalLink,
  Send,
  Loader2,
  ArrowDownToLine,
  Download
} from 'lucide-react';
import { toast } from 'sonner';

const Dashboard = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [overduePayments, setOverduePayments] = useState([]);
  const [pendingPayments, setPendingPayments] = useState([]);
  const [payoutSummary, setPayoutSummary] = useState({ total: 0, completed: 0 });
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('today'); // today, week, month
  
  // Verify payment dialog state
  const [verifyDialog, setVerifyDialog] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [verifyNote, setVerifyNote] = useState('');
  const [verifying, setVerifying] = useState(false);
  
  // Pending members modal
  const [pendingModalOpen, setPendingModalOpen] = useState(false);
  const [loadingPending, setLoadingPending] = useState(false);
  
  // Send all bills state
  const [sendingAllBills, setSendingAllBills] = useState(false);
  const [sendingBillFor, setSendingBillFor] = useState(null); // member_id being sent

  useEffect(() => {
    fetchDashboardData(period);
  }, [period]);

  const fetchDashboardData = async (selectedPeriod) => {
    setLoading(true);
    try {
      const [summaryRes, overdueRes, payoutsRes] = await Promise.all([
        api.get(`/dashboard/summary?period=${selectedPeriod}`),
        dashboardAPI.getOverduePayments(),
        api.get('/payouts/by-date').catch(() => ({ data: { receivers: [] } }))
      ]);
      setSummary(summaryRes.data);
      setOverduePayments(overdueRes.data || []);
      
      // Calculate payout summary
      const receivers = payoutsRes.data?.receivers || [];
      const completedAmount = receivers.reduce((sum, r) => {
        return sum + r.payouts.filter(p => p.is_completed).reduce((s, p) => s + p.payout_amount, 0);
      }, 0);
      const totalAmount = receivers.reduce((sum, r) => sum + r.total_amount, 0);
      setPayoutSummary({
        total: totalAmount,
        completed: completedAmount,
        pending: totalAmount - completedAmount,
        count: receivers.length
      });
    } catch (error) {
      console.error('Error fetching dashboard:', error);
      toast.error('Không thể tải dữ liệu dashboard');
    } finally {
      setLoading(false);
    }
  };
  
  // Fetch pending payments for current period
  const fetchPendingPayments = async () => {
    setLoadingPending(true);
    try {
      const response = await api.get(`/dashboard/pending-payments?period=${period}`);
      setPendingPayments(response.data || []);
      setPendingModalOpen(true);
    } catch (error) {
      console.error('Error fetching pending payments:', error);
      toast.error('Không thể tải danh sách');
    } finally {
      setLoadingPending(false);
    }
  };

  const handleVerifyClick = (payment) => {
    setSelectedPayment(payment);
    setVerifyNote('');
    setVerifyDialog(true);
  };

  const handleVerifyPayment = async () => {
    if (!selectedPayment) return;
    
    setVerifying(true);
    try {
      // If payment_id is null, use the new API that creates and verifies by membership
      if (!selectedPayment.payment_id) {
        await api.post('/payments/verify-by-membership', {
          membership_id: selectedPayment.membership_id,
          schedule_id: selectedPayment.schedule_id,
          note: verifyNote
        });
      } else {
        await paymentAPI.verify(selectedPayment.payment_id, verifyNote);
      }
      
      toast.success('Đã xác nhận thanh toán thành công');
      
      // Close dialog first
      setVerifyDialog(false);
      setSelectedPayment(null);
      setVerifyNote('');
      
      // Reload ALL dashboard data to ensure consistency
      await fetchDashboardData(period);
      
      // Also update pending payments list if the modal is open
      if (pendingModalOpen) {
        const response = await api.get(`/dashboard/pending-payments?period=${period}`);
        setPendingPayments(response.data || []);
      }
      
    } catch (error) {
      console.error('Error verifying payment:', error);
      toast.error(error.response?.data?.detail || 'Không thể xác nhận thanh toán');
    } finally {
      setVerifying(false);
    }
  };

  // Helper function for period labels
  const getPeriodLabel = () => {
    switch (period) {
      case 'week': return 'tuần này';
      case 'month': return 'tháng này';
      default: return 'hôm nay';
    }
  };

  // Send all bills today (smart: single or batch)
  const handleSendAllBills = async () => {
    setSendingAllBills(true);
    try {
      const response = await api.post('/telegram/send-all-bills-today');
      if (response.data.success) {
        const results = response.data.results;
        toast.success(
          `Đã gửi ${results.success}/${results.total} bill (${results.single_bills} đơn, ${results.batch_bills} tổng)`,
          { duration: 5000 }
        );
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      console.error('Error sending all bills:', error);
      toast.error(error.response?.data?.detail || 'Không thể gửi bill');
    } finally {
      setSendingAllBills(false);
    }
  };

  // Send smart bill for a specific member
  const handleSendSmartBill = async (memberId, memberName) => {
    setSendingBillFor(memberId);
    try {
      const response = await api.post(`/telegram/send-smart-bill/${memberId}`);
      if (response.data.success) {
        const billType = response.data.bill_type === 'single' ? 'đơn' : 'tổng';
        toast.success(`Đã gửi bill ${billType} cho ${memberName}`, { duration: 3000 });
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      console.error('Error sending smart bill:', error);
      toast.error(error.response?.data?.detail || 'Không thể gửi bill');
    } finally {
      setSendingBillFor(null);
    }
  };

  const getPeriodLabelShort = () => {
    switch (period) {
      case 'week': return 'tuần';
      case 'month': return 'tháng';
      default: return 'hôm nay';
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin h-8 w-8 border-4 border-sky-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-slate-600">Đang tải dữ liệu...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Stats cho phần Thu chi (theo period đã chọn)
  const periodStats = [
    {
      title: `Đã thu ${getPeriodLabelShort()}`,
      value: summary?.total_collected_today || 0,
      target: summary?.total_due_today || 0,
      icon: DollarSign,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200',
    },
    {
      title: 'Còn thiếu',
      value: summary?.total_pending_today || 0,
      subtitle: `${summary?.members_pending_today || 0} thành viên`,
      subtitleClickable: true,
      onSubtitleClick: fetchPendingPayments,
      icon: Wallet,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
      borderColor: 'border-yellow-200',
    },
    {
      title: 'Quá hạn (tổng)',
      value: summary?.total_overdue || 0,
      subtitle: `${summary?.members_overdue || 0} thành viên`,
      subtitleClickable: true,
      onSubtitleClick: () => {
        // Scroll to overdue section
        const element = document.getElementById('overdue-section');
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      },
      icon: AlertCircle,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200',
      isStatic: true,
    },
    {
      title: `Đã chi ${getPeriodLabelShort()}`,
      value: payoutSummary.completed || 0,
      subtitle: payoutSummary.pending > 0 ? `Còn ${formatVND(payoutSummary.pending)}` : null,
      subtitleClickable: payoutSummary.pending > 0,
      onSubtitleClick: () => navigate('/payouts'),
      icon: ArrowDownToLine,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-200',
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-8" data-testid="dashboard-page">
        {/* Header with Period Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-slate-900 tracking-tight">
              Tổng quan {getPeriodLabel()}
            </h1>
            <p className="text-slate-600 mt-1">
              Theo dõi tình hình thu chi và lợi nhuận
            </p>
          </div>
          
          {/* Period Selector */}
          <Tabs value={period} onValueChange={setPeriod} className="w-auto">
            <TabsList className="bg-slate-100">
              <TabsTrigger value="today" className="gap-2">
                <CalendarDays className="h-4 w-4" />
                Hôm nay
              </TabsTrigger>
              <TabsTrigger value="week" className="gap-2">
                <CalendarRange className="h-4 w-4" />
                Tuần này
              </TabsTrigger>
              <TabsTrigger value="month" className="gap-2">
                <Calendar className="h-4 w-4" />
                Tháng này
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Stats Grid - Thu chi theo period */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {periodStats.map((stat) => {
            const Icon = stat.icon;
            const collectionRate = stat.target > 0 ? (stat.value / stat.target) * 100 : 0;
            
            return (
              <Card key={stat.title} className={`border ${stat.borderColor} hover:shadow-md transition-shadow`}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                      <Icon className={`h-6 w-6 ${stat.color}`} strokeWidth={1.5} />
                    </div>
                  </div>
                  
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-slate-600">{stat.title}</p>
                    <p className={`text-2xl font-mono font-bold tracking-tight ${stat.color}`}>
                      {formatVND(stat.value)}
                    </p>
                    {stat.suffix && (
                      <p className="text-xs text-slate-400 mt-0.5">{stat.suffix}</p>
                    )}
                    {stat.subtitle && (
                      stat.subtitleClickable && stat.onSubtitleClick ? (
                        <button
                          onClick={stat.onSubtitleClick}
                          className={`text-xs ${stat.color} hover:underline cursor-pointer flex items-center gap-1 font-medium`}
                        >
                          {stat.subtitle}
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      ) : (
                        <p className="text-xs text-slate-500">{stat.subtitle}</p>
                      )
                    )}
                    {stat.target > 0 && (
                      <div className="mt-2">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-500">Tiến độ</span>
                          <span className={stat.color}>{Math.round(collectionRate)}%</span>
                        </div>
                        <Progress value={collectionRate} className="h-1.5" />
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Lợi nhuận Chủ hụi Section */}
        <Card className="border-purple-200 bg-gradient-to-r from-purple-50/50 to-pink-50/50">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-purple-900">
              <PiggyBank className="h-5 w-5 text-purple-600" />
              Lợi nhuận Chủ hụi
            </CardTitle>
            <CardDescription>Thống kê lãi từ phí chủ hụi (chỉ tính khi kỳ hoàn thành)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {/* Hôm nay - với progress */}
              <div className="text-center p-4 bg-white rounded-lg border border-purple-100">
                <p className="text-xs text-slate-500 mb-1">Hôm nay</p>
                <p className="text-lg font-mono font-bold text-purple-700">
                  {formatVND(summary?.profit_today || 0)}
                </p>
                {(summary?.profit_today_total || 0) > 0 && (
                  <div className="mt-2">
                    <div className="w-full bg-purple-100 rounded-full h-1.5 mb-1">
                      <div 
                        className="bg-purple-600 h-1.5 rounded-full transition-all"
                        style={{ width: `${(summary?.profit_today_progress / summary?.profit_today_total) * 100}%` }}
                      />
                    </div>
                    <p className="text-xs text-purple-600">
                      {summary?.profit_today_progress}/{summary?.profit_today_total} kỳ xong
                    </p>
                    {(summary?.profit_today_expected || 0) > (summary?.profit_today || 0) && (
                      <p className="text-xs text-slate-400 mt-0.5">
                        (Dự kiến: {formatVND(summary?.profit_today_expected || 0)})
                      </p>
                    )}
                  </div>
                )}
                {(summary?.profit_today_total || 0) === 0 && (
                  <p className="text-xs text-slate-400 mt-1">Chưa có kỳ hôm nay</p>
                )}
              </div>
              
              {/* Tuần này */}
              <div className="text-center p-4 bg-white rounded-lg border border-purple-100">
                <p className="text-xs text-slate-500 mb-1">Tuần này</p>
                <p className="text-lg font-mono font-bold text-purple-700">
                  {formatVND(summary?.profit_this_week || 0)}
                </p>
                {(summary?.profit_week_expected || 0) > (summary?.profit_this_week || 0) && (
                  <p className="text-xs text-slate-400 mt-1">
                    (Dự kiến: {formatVND(summary?.profit_week_expected || 0)})
                  </p>
                )}
              </div>
              
              {/* Tháng này */}
              <div className="text-center p-4 bg-white rounded-lg border border-purple-100">
                <p className="text-xs text-slate-500 mb-1">Tháng này</p>
                <p className="text-lg font-mono font-bold text-purple-700">
                  {formatVND(summary?.profit_this_month || 0)}
                </p>
                {(summary?.profit_month_expected || 0) > (summary?.profit_this_month || 0) && (
                  <p className="text-xs text-slate-400 mt-1">
                    (Dự kiến: {formatVND(summary?.profit_month_expected || 0)})
                  </p>
                )}
              </div>
              
              {/* Tổng đã thu */}
              <div className="text-center p-4 bg-purple-100 rounded-lg border border-purple-200">
                <p className="text-xs text-purple-600 mb-1">Tổng đã thu</p>
                <p className="text-lg font-mono font-bold text-purple-800">
                  {formatVND(summary?.profit_total || 0)}
                </p>
              </div>
              
              {/* Dự kiến khi kết thúc */}
              <div className="text-center p-4 bg-gradient-to-br from-purple-600 to-pink-600 rounded-lg text-white">
                <p className="text-xs opacity-90 mb-1 flex items-center justify-center gap-1">
                  <Target className="h-3 w-3" />
                  Dự kiến tổng
                </p>
                <p className="text-lg font-mono font-bold">
                  {formatVND(summary?.profit_projected || 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tổng quan Dây hụi Section */}
        <Card className="border-sky-200">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sky-900">
              <Banknote className="h-5 w-5 text-sky-600" />
              Tổng quan Dây hụi
            </CardTitle>
            <CardDescription>Thống kê các dây hụi đang quản lý</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {/* Đang hoạt động */}
              <div className="flex items-center gap-3 p-4 bg-sky-50 rounded-lg border border-sky-100">
                <div className="p-2 bg-sky-100 rounded-lg">
                  <Calendar className="h-5 w-5 text-sky-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-sky-700">{summary?.total_active_groups || 0}</p>
                  <p className="text-xs text-sky-600">Dây hụi hoạt động</p>
                </div>
              </div>
              
              {/* Tổng thành viên */}
              <div className="flex items-center gap-3 p-4 bg-emerald-50 rounded-lg border border-emerald-100">
                <div className="p-2 bg-emerald-100 rounded-lg">
                  <Users className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-emerald-700">{summary?.total_active_members || 0}</p>
                  <p className="text-xs text-emerald-600">Thành viên</p>
                </div>
              </div>
              
              {/* Tiến độ trung bình */}
              <div className="flex items-center gap-3 p-4 bg-amber-50 rounded-lg border border-amber-100">
                <div className="p-2 bg-amber-100 rounded-lg">
                  <Percent className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-amber-700">{summary?.average_progress || 0}%</p>
                  <p className="text-xs text-amber-600">Tiến độ TB</p>
                </div>
              </div>
              
              {/* Sắp kết thúc */}
              <div className="flex items-center gap-3 p-4 bg-orange-50 rounded-lg border border-orange-100">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <Clock className="h-5 w-5 text-orange-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-orange-700">{summary?.groups_ending_soon || 0}</p>
                  <p className="text-xs text-orange-600">Sắp kết thúc (30 ngày)</p>
                </div>
              </div>
            </div>
            
            {/* Tổng giá trị */}
            <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Wallet className="h-5 w-5 text-slate-600" />
                  <span className="text-sm text-slate-600">Tổng giá trị hụi đang quản lý:</span>
                </div>
                <span className="text-xl font-mono font-bold text-slate-800">
                  {formatVND(summary?.total_pot_value || 0)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Overdue Payments List */}
        {overduePayments.length > 0 && (
          <Card id="overdue-section" className="border-red-200">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-500" />
                  <CardTitle className="text-red-800">Thanh toán quá hạn</CardTitle>
                </div>
                <Badge variant="destructive" className="bg-red-100 text-red-700 border-red-300">
                  {overduePayments.length} khoản
                </Badge>
              </div>
              <CardDescription>Danh sách các khoản thanh toán cần thu hồi</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-[400px] overflow-y-auto">
                {overduePayments.map((payment) => (
                  <div
                    key={payment.payment_id}
                    className="flex items-center justify-between p-4 bg-red-50/50 rounded-lg border border-red-100 hover:bg-red-50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                        <span className="text-sm font-bold text-red-700">
                          {payment.member_name?.charAt(0) || '?'}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">{payment.member_name}</p>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <Phone className="h-3 w-3" />
                          <span>{payment.member_phone}</span>
                          <span className="text-red-500">• {payment.hui_group_name}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="font-mono font-bold text-red-600">{formatVND(payment.amount)}</p>
                        <p className="text-xs text-slate-500">
                          Quá hạn {payment.days_overdue || 0} ngày
                        </p>
                      </div>
                      
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-300 text-red-600 hover:bg-red-50"
                          onClick={() => window.open(`tel:${payment.member_phone}`)}
                        >
                          <Phone className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          className="bg-emerald-600 hover:bg-emerald-700"
                          onClick={() => handleVerifyClick(payment)}
                        >
                          <Check className="h-4 w-4 mr-1" />
                          Thu
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Empty state khi không có quá hạn */}
        {overduePayments.length === 0 && (
          <Card className="border-emerald-200 bg-emerald-50/30">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-emerald-100 rounded-full flex items-center justify-center">
                <Check className="h-8 w-8 text-emerald-600" />
              </div>
              <h3 className="text-lg font-semibold text-emerald-800 mb-2">
                Không có khoản quá hạn
              </h3>
              <p className="text-emerald-600 text-sm">
                Tất cả thành viên đang thanh toán đúng hạn. Tuyệt vời!
              </p>
            </CardContent>
          </Card>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Button
            variant="outline"
            className="h-auto p-4 justify-start border-slate-200 hover:border-sky-300 hover:bg-sky-50"
            onClick={() => navigate('/hui-groups')}
          >
            <Calendar className="h-5 w-5 mr-3 text-sky-600" />
            <div className="text-left">
              <p className="font-medium">Quản lý dây hụi</p>
              <p className="text-xs text-slate-500">Xem chi tiết các dây hụi</p>
            </div>
            <ChevronRight className="h-5 w-5 ml-auto text-slate-400" />
          </Button>
          
          <Button
            variant="outline"
            className="h-auto p-4 justify-start border-slate-200 hover:border-purple-300 hover:bg-purple-50"
            onClick={() => navigate('/transactions')}
          >
            <Wallet className="h-5 w-5 mr-3 text-purple-600" />
            <div className="text-left">
              <p className="font-medium">Giao dịch</p>
              <p className="text-xs text-slate-500">Đối soát chuyển khoản</p>
            </div>
            <ChevronRight className="h-5 w-5 ml-auto text-slate-400" />
          </Button>
          
          <Button
            variant="outline"
            className="h-auto p-4 justify-start border-slate-200 hover:border-emerald-300 hover:bg-emerald-50"
            onClick={() => navigate('/settings')}
          >
            <Users className="h-5 w-5 mr-3 text-emerald-600" />
            <div className="text-left">
              <p className="font-medium">Cài đặt</p>
              <p className="text-xs text-slate-500">Telegram, Sepay, Profile</p>
            </div>
            <ChevronRight className="h-5 w-5 ml-auto text-slate-400" />
          </Button>
        </div>
      </div>

      {/* Verify Payment Dialog */}
      <Dialog open={verifyDialog} onOpenChange={setVerifyDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Xác nhận thanh toán</DialogTitle>
            <DialogDescription>
              Xác nhận đã thu tiền từ {selectedPayment?.member_name}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="p-4 bg-slate-50 rounded-lg">
              <div className="flex justify-between mb-2">
                <span className="text-slate-600">Số tiền:</span>
                <span className="font-mono font-bold text-emerald-600">
                  {formatVND(selectedPayment?.amount || 0)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Dây hụi:</span>
                <span className="font-medium">{selectedPayment?.hui_group_name}</span>
              </div>
            </div>
            
            <div>
              <label className="text-sm font-medium text-slate-700 mb-2 block">
                Ghi chú (tùy chọn)
              </label>
              <Textarea
                placeholder="Ví dụ: Thu tiền mặt, đã chuyển khoản..."
                value={verifyNote}
                onChange={(e) => setVerifyNote(e.target.value)}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setVerifyDialog(false)}>
              Hủy
            </Button>
            <Button 
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={handleVerifyPayment}
              disabled={verifying}
            >
              {verifying ? 'Đang xử lý...' : 'Xác nhận đã thu'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Pending Payments Modal */}
      <Dialog open={pendingModalOpen} onOpenChange={setPendingModalOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-yellow-600" />
              Danh sách cần thu ({getPeriodLabel()})
            </DialogTitle>
            <DialogDescription>
              {pendingPayments.length} thành viên chưa đóng tiền
            </DialogDescription>
          </DialogHeader>
          
          {/* Quick Actions */}
          {pendingPayments.length > 0 && (
            <div className="flex gap-2 pb-2 border-b">
              <Button
                onClick={handleSendAllBills}
                disabled={sendingAllBills}
                className="bg-sky-600 hover:bg-sky-700"
              >
                {sendingAllBills ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Đang gửi...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Gửi tất cả Bill ({pendingPayments.length})
                  </>
                )}
              </Button>
              <p className="text-xs text-slate-500 self-center ml-2">
                Tự động: 1 hụi = QR đơn, nhiều hụi = QR tổng
              </p>
            </div>
          )}
          
          <div className="space-y-3 py-4 overflow-y-auto flex-1">
            {loadingPending ? (
              <div className="text-center py-8">
                <div className="animate-spin h-8 w-8 border-4 border-yellow-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                <p className="text-slate-600">Đang tải...</p>
              </div>
            ) : pendingPayments.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <Check className="h-12 w-12 mx-auto mb-2 text-emerald-500" />
                <p>Không có khoản cần thu trong khoảng thời gian này</p>
              </div>
            ) : (
              pendingPayments.map((payment) => (
                <div
                  key={payment.payment_id || payment.membership_id}
                  className="flex items-center justify-between p-4 bg-yellow-50/50 rounded-lg border border-yellow-100 hover:bg-yellow-50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center">
                      <span className="text-sm font-bold text-yellow-700">
                        {payment.member_name?.charAt(0) || '?'}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-slate-900">{payment.member_name}</p>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Phone className="h-3 w-3" />
                        <span>{payment.member_phone}</span>
                        <span className="text-yellow-600">• {payment.hui_group_name}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-mono font-bold text-yellow-700">{formatVND(payment.amount)}</p>
                      <p className="text-xs text-slate-500">
                        Hạn: {new Date(payment.due_date).toLocaleDateString('vi-VN')}
                      </p>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-sky-300 text-sky-700 hover:bg-sky-50"
                        onClick={() => handleSendSmartBill(payment.member_id, payment.member_name)}
                        disabled={sendingBillFor === payment.member_id}
                        title="Gửi Bill Telegram"
                      >
                        {sendingBillFor === payment.member_id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-yellow-300 text-yellow-700 hover:bg-yellow-50"
                        onClick={() => window.open(`tel:${payment.member_phone}`)}
                        title="Gọi điện"
                      >
                        <Phone className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700"
                        onClick={() => {
                          setPendingModalOpen(false);
                          setSelectedPayment(payment);
                          setVerifyDialog(true);
                        }}
                        title="Xác nhận đã thu"
                      >
                        <Check className="h-4 w-4 mr-1" />
                        Thu
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingModalOpen(false)}>
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Dashboard;
