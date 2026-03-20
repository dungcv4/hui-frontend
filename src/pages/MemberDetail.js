import React, { useEffect, useState } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import api from '../services/api';
import { formatDate, formatVND, getRiskLevelColor } from '../utils/formatters';
import {
  ArrowLeft,
  Phone,
  Mail,
  CreditCard,
  TrendingUp,
  AlertCircle,
  Users,
  CheckCircle,
  Clock,
  XCircle,
  AlertTriangle,
  Shield,
  FileText,
  History,
  CalendarDays,
  ArrowDownCircle,
  ArrowUpCircle,
  Gift,
  ChevronRight
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';

const MemberDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [member, setMember] = useState(null);

  useEffect(() => {
    fetchMemberDetail();
  }, [id]);

  const fetchMemberDetail = async () => {
    try {
      const response = await api.get(`/members/${id}/detail`);
      setMember(response.data);
    } catch (error) {
      console.error('Error fetching member detail:', error);
      toast.error('Không thể tải thông tin thành viên');
      navigate('/members');
    } finally {
      setLoading(false);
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

  if (!member) {
    return null;
  }

  const getPaymentStatusIcon = (status) => {
    switch (status) {
      case 'verified':
        return <CheckCircle className="h-4 w-4 text-emerald-500" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'overdue':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-slate-400" />;
    }
  };

  const getPaymentStatusText = (status) => {
    switch (status) {
      case 'verified': return 'Đã thanh toán';
      case 'pending': return 'Chờ xác nhận';
      case 'overdue': return 'Quá hạn';
      default: return status;
    }
  };

  const today = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' });
  const todayData = member.today_summary;
  const hasTodayActivity = todayData && (todayData.total_due > 0 || todayData.total_receive > 0);

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/members')}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Quay lại
            </Button>
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-3xl font-heading font-bold text-slate-900 tracking-tight">
                  {member.name}
                </h1>
                <Badge
                  className={member.is_active
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-gray-50 text-gray-700 border-gray-200'
                  }
                >
                  {member.is_active ? 'Hoạt động' : 'Tạm khóa'}
                </Badge>
              </div>
              <p className="text-slate-600">Tham gia từ {formatDate(member.created_at)}</p>
            </div>
          </div>
        </div>

        {/* ====== TODAY SUMMARY ====== */}
        <Card className={`border-2 ${
          hasTodayActivity
            ? todayData.net >= 0 ? 'border-emerald-300 bg-emerald-50/40' : 'border-red-300 bg-red-50/40'
            : 'border-slate-200'
        }`}>
          <CardHeader className="pb-3">
            <CardTitle className="font-heading text-lg flex items-center gap-2">
              <CalendarDays className={`h-5 w-5 ${hasTodayActivity ? (todayData.net >= 0 ? 'text-emerald-600' : 'text-red-500') : 'text-slate-400'}`} />
              Hôm nay — {today}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!hasTodayActivity ? (
              <p className="text-slate-500 text-sm text-center py-2">Không có phát sinh hôm nay</p>
            ) : (
              <>
                {/* Tổng hôm nay */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="p-3 bg-white rounded-lg border border-red-100 text-center">
                    <div className="flex items-center justify-center gap-1 mb-1">
                      <ArrowDownCircle className="h-4 w-4 text-red-500" />
                      <span className="text-xs font-semibold text-slate-500 uppercase">Cần đóng</span>
                    </div>
                    <p className="text-xl font-mono font-bold text-red-600">{formatVND(todayData.total_due)}</p>
                  </div>
                  <div className="p-3 bg-white rounded-lg border border-emerald-100 text-center">
                    <div className="flex items-center justify-center gap-1 mb-1">
                      <ArrowUpCircle className="h-4 w-4 text-emerald-500" />
                      <span className="text-xs font-semibold text-slate-500 uppercase">Được nhận</span>
                    </div>
                    <p className="text-xl font-mono font-bold text-emerald-600">{formatVND(todayData.total_receive)}</p>
                  </div>
                </div>

                {/* Breakdown từng dây */}
                <div className="space-y-2">
                  {todayData.details.map((d, i) => (
                    <div key={i} className={`flex items-center justify-between p-3 rounded-lg border ${
                      d.type === 'receive' ? 'bg-emerald-50 border-emerald-200' :
                      d.status === 'paid' ? 'bg-slate-50 border-slate-200' : 'bg-red-50 border-red-200'
                    }`}>
                      <div>
                        <p className="font-medium text-sm text-slate-900">{d.hui_group_name}</p>
                        <p className="text-xs text-slate-500">Kỳ {d.cycle_number} · Mã: <span className="font-mono">{d.payment_code}</span></p>
                      </div>
                      <div className="text-right">
                        <p className={`font-mono font-bold text-sm ${
                          d.type === 'receive' ? 'text-emerald-700' : 'text-red-600'
                        }`}>
                          {d.type === 'receive' ? '+ ' : '- '}{formatVND(d.amount)}
                        </p>
                        <Badge className={`text-xs ${
                          d.type === 'receive' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                          d.status === 'paid' ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-red-100 text-red-700 border-red-200'
                        }`}>
                          {d.type === 'receive' ? 'Nhận tiền' : d.status === 'paid' ? '✓ Đã đóng' : 'Chưa đóng'}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Net */}
                {(todayData.total_due > 0 && todayData.total_receive > 0) && (
                  <div className="mt-3 pt-3 border-t border-dashed border-slate-300 flex justify-between">
                    <span className="text-sm text-slate-600 font-medium">Chênh lệch hôm nay</span>
                    <span className={`font-mono font-bold ${
                      todayData.net >= 0 ? 'text-emerald-600' : 'text-red-600'
                    }`}>
                      {todayData.net >= 0 ? '+' : ''}{formatVND(todayData.net)}
                    </span>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* ====== NEXT PAYOUT + UPCOMING ====== */}
        {(member.next_payout || (member.upcoming_payments && member.upcoming_payments.length > 0)) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Kỳ hốt tiếp theo */}
            {member.next_payout && (
              <Card className="border-2 border-amber-300 bg-amber-50/40">
                <CardHeader className="pb-2">
                  <CardTitle className="font-heading text-base flex items-center gap-2 text-amber-800">
                    <Gift className="h-5 w-5" /> Kỳ hốt tiếp theo
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-mono font-bold text-amber-700 mb-1">
                    {formatVND(member.next_payout.estimated_amount)}
                  </p>
                  <p className="text-sm text-slate-600">
                    {member.next_payout.hui_group_name} · Kỳ {member.next_payout.cycle_number}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    📅 {formatDate(member.next_payout.due_date)}
                    {member.next_payout.days_until !== null && (
                      <span className={`ml-2 font-semibold ${
                        member.next_payout.days_until <= 7 ? 'text-amber-600' : 'text-slate-500'
                      }`}>
                        (Còn {member.next_payout.days_until} ngày)
                      </span>
                    )}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* 5 kỳ sắp tới */}
            {member.upcoming_payments && member.upcoming_payments.length > 0 && (
              <Card className="border-slate-200">
                <CardHeader className="pb-2">
                  <CardTitle className="font-heading text-base flex items-center gap-2">
                    <Clock className="h-5 w-5 text-sky-500" /> Kỳ đóng sắp tới
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {member.upcoming_payments.map((p, i) => (
                      <div key={i} className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-slate-800">{p.hui_group_name}</p>
                          <p className="text-xs text-slate-500">Kỳ {p.cycle_number} · {formatDate(p.due_date)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-mono font-bold text-red-600">{formatVND(p.amount)}</p>
                          {p.days_until !== null && (
                            <p className={`text-xs font-semibold ${
                              p.days_until <= 3 ? 'text-red-500' : p.days_until <= 7 ? 'text-amber-500' : 'text-slate-400'
                            }`}>
                              {p.days_until === 0 ? 'Hôm nay' : `Còn ${p.days_until} ngày`}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Info Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Basic Info */}
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="font-heading text-lg">Thông tin liên hệ</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-sky-50 flex items-center justify-center">
                  <Phone className="h-5 w-5 text-sky-600" />
                </div>
                <div>
                  <p className="text-xs text-slate-600">Số điện thoại</p>
                  <p className="font-mono font-medium text-slate-900">{member.phone}</p>
                </div>
              </div>

              {member.email && (
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-purple-50 flex items-center justify-center">
                    <Mail className="h-5 w-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-600">Email</p>
                    <p className="font-medium text-slate-900">{member.email}</p>
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-slate-200">
                <a href={`tel:${member.phone}`}>
                  <Button variant="outline" className="w-full">
                    <Phone className="h-4 w-4 mr-2" />
                    Gọi điện
                  </Button>
                </a>
              </div>
            </CardContent>
          </Card>

          {/* Credit Score & Risk */}
          <Card className={`border-2 ${member.overall_risk_level === 'critical' ? 'border-red-300 bg-red-50/50' :
              member.overall_risk_level === 'high' ? 'border-orange-300 bg-orange-50/50' :
                member.overall_risk_level === 'medium' ? 'border-yellow-300 bg-yellow-50/50' :
                  'border-green-300 bg-green-50/50'
            }`}>
            <CardHeader>
              <CardTitle className="font-heading text-lg flex items-center gap-2">
                <Shield className={`h-5 w-5 ${member.overall_risk_level === 'critical' ? 'text-red-600' :
                    member.overall_risk_level === 'high' ? 'text-orange-600' :
                      member.overall_risk_level === 'medium' ? 'text-yellow-600' :
                        'text-green-600'
                  }`} />
                Điểm tín dụng & Rủi ro
              </CardTitle>
              {member.overall_risk_level !== 'low' && (
                <CardDescription className={`flex items-center gap-1 ${member.overall_risk_level === 'critical' ? 'text-red-600' :
                    member.overall_risk_level === 'high' ? 'text-orange-600' :
                      'text-yellow-600'
                  }`}>
                  <AlertTriangle className="h-4 w-4" />
                  {member.overall_risk_level === 'critical' ? 'Cảnh báo: Rủi ro rất cao!' :
                    member.overall_risk_level === 'high' ? 'Lưu ý: Rủi ro cao' :
                      'Theo dõi: Rủi ro trung bình'}
                </CardDescription>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Credit Score Display */}
              <div className="text-center p-4 bg-white rounded-lg border">
                <div className={`text-5xl font-mono font-bold mb-2 ${member.avg_credit_score < 40 ? 'text-red-600' :
                    member.avg_credit_score < 60 ? 'text-orange-600' :
                      member.avg_credit_score < 80 ? 'text-yellow-600' :
                        'text-green-600'
                  }`}>
                  {member.avg_credit_score || 100}
                </div>
                <p className="text-sm text-slate-600">Điểm tín dụng trung bình</p>
                <div className="mt-3 h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${member.avg_credit_score < 40 ? 'bg-red-500' :
                        member.avg_credit_score < 60 ? 'bg-orange-500' :
                          member.avg_credit_score < 80 ? 'bg-yellow-500' :
                            'bg-green-500'
                      }`}
                    style={{ width: `${member.avg_credit_score || 100}%` }}
                  />
                </div>
              </div>

              {/* Late Stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-white rounded-lg border text-center">
                  <p className="text-2xl font-mono font-bold text-red-600">
                    {member.total_late_count || 0}
                  </p>
                  <p className="text-xs text-slate-600">Số lần trễ hạn</p>
                </div>
                <div className="p-3 bg-white rounded-lg border text-center">
                  <p className="text-lg font-mono font-bold text-red-600">
                    {formatVND(member.total_late_amount || 0)}
                  </p>
                  <p className="text-xs text-slate-600">Tổng tiền trễ</p>
                </div>
              </div>

              {/* Risk Level Badge */}
              <div className="flex items-center justify-center">
                <Badge className={`px-4 py-2 text-sm ${member.overall_risk_level === 'critical' ? 'bg-red-100 text-red-800 border-red-300' :
                    member.overall_risk_level === 'high' ? 'bg-orange-100 text-orange-800 border-orange-300' :
                      member.overall_risk_level === 'medium' ? 'bg-yellow-100 text-yellow-800 border-yellow-300' :
                        'bg-green-100 text-green-800 border-green-300'
                  }`}>
                  Mức độ rủi ro: {
                    member.overall_risk_level === 'critical' ? 'Rất cao' :
                      member.overall_risk_level === 'high' ? 'Cao' :
                        member.overall_risk_level === 'medium' ? 'Trung bình' : 'Thấp'
                  }
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-slate-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-slate-600" />
                  <span className="text-sm text-slate-600">Dây hụi tham gia</span>
                </div>
                <span className="font-mono font-bold text-slate-900">
                  {member.active_memberships} / {member.total_memberships}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-200 bg-emerald-50/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-emerald-600" />
                  <span className="text-sm text-emerald-700">Tổng đã đóng</span>
                </div>
                <span className="font-mono font-bold text-emerald-700">
                  {formatVND(member.total_paid)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-yellow-200 bg-yellow-50/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-yellow-600" />
                  <span className="text-sm text-yellow-700">Còn phải đóng</span>
                </div>
                <span className="font-mono font-bold text-yellow-700">
                  {formatVND(member.total_pending)}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Payment History Notes - Chân dung người dùng */}
        {member.payment_history_notes && member.payment_history_notes.length > 0 && (
          <Card className="border-orange-200 bg-orange-50/50">
            <CardHeader>
              <CardTitle className="font-heading flex items-center gap-2 text-orange-800">
                <History className="h-5 w-5" />
                Lịch sử thanh toán trễ
              </CardTitle>
              <CardDescription className="text-orange-600">
                Ghi chú về các lần thanh toán quá hạn - Chân dung tín dụng
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {member.payment_history_notes.map((noteGroup, idx) => (
                  <div key={idx} className="p-3 bg-white rounded-lg border border-orange-200">
                    <div className="flex items-center gap-2 mb-2">
                      <FileText className="h-4 w-4 text-orange-600" />
                      <span className="font-medium text-slate-900">{noteGroup.hui_group_name}</span>
                    </div>
                    <div className="space-y-1">
                      {noteGroup.notes.split('\n').map((note, noteIdx) => (
                        <p key={noteIdx} className="text-sm text-slate-700 pl-6">
                          {note}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Hui Groups Participated */}
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="font-heading">Dây hụi tham gia ({member.memberships?.length || 0})</CardTitle>
          </CardHeader>
          <CardContent>
            {member.memberships && member.memberships.length > 0 ? (
              <div className="space-y-4">
                {member.memberships.map((membership) => (
                  <div
                    key={membership.id}
                    className="p-4 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors"
                    onClick={() => navigate(`/hui-groups/${membership.hui_group_id}`)}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-medium text-slate-900">{membership.hui_group_name}</h3>
                        <p className="text-sm text-slate-600 mt-1">
                          Mã thanh toán: <span className="font-mono">{membership.payment_code}</span>
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          Tham gia: {formatDate(membership.joined_at)}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge className={getRiskLevelColor(membership.risk_level)}>
                            {membership.risk_level === 'low' ? 'Thấp' :
                              membership.risk_level === 'medium' ? 'Trung bình' :
                                membership.risk_level === 'high' ? 'Cao' : 'Rất cao'}
                          </Badge>
                          {membership.has_received && (
                            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">
                              Đã hốt kỳ {membership.received_cycle}
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-emerald-600 font-medium">
                          Đã đóng: {formatVND(membership.total_paid)}
                        </p>
                        {membership.total_pending > 0 && (
                          <p className="text-sm text-yellow-600">
                            Chưa đóng: {formatVND(membership.total_pending)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-slate-500">
                <Users className="h-16 w-16 mx-auto mb-4 text-slate-300" />
                <p>Chưa tham gia dây hụi nào</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Payment History */}
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="font-heading">Lịch sử thanh toán gần đây</CardTitle>
          </CardHeader>
          <CardContent>
            {member.memberships && member.memberships.some(m => m.payments && m.payments.length > 0) ? (
              <div className="space-y-2">
                {member.memberships.flatMap(m =>
                  (m.payments || []).map(p => ({
                    ...p,
                    hui_group_name: m.hui_group_name
                  }))
                ).slice(0, 20).map((payment) => (
                  <div
                    key={payment.id}
                    className="flex items-center justify-between p-3 border border-slate-200 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      {getPaymentStatusIcon(payment.status)}
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {payment.hui_group_name}
                        </p>
                        <p className="text-xs text-slate-500">
                          Hạn: {formatDate(payment.due_date)}
                          {payment.paid_at && ` • Đã thanh toán: ${formatDate(payment.paid_at)}`}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-medium text-slate-900">
                        {formatVND(payment.amount)}
                      </p>
                      <p className={`text-xs ${payment.status === 'verified' ? 'text-emerald-600' :
                          payment.status === 'overdue' ? 'text-red-600' : 'text-yellow-600'
                        }`}>
                        {getPaymentStatusText(payment.status)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-slate-500">
                <CreditCard className="h-16 w-16 mx-auto mb-4 text-slate-300" />
                <p>Chưa có giao dịch nào</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default MemberDetail;
