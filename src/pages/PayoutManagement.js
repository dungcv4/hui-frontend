import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../components/ui/dialog';
import { Calendar } from '../components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover';
import api from '../services/api';
import { formatVND, formatDate } from '../utils/formatters';
import { 
  Users,
  RefreshCw,
  CheckCircle,
  Clock,
  Banknote,
  Phone,
  ChevronRight,
  Calendar as CalendarIcon,
  Loader2,
  Check,
  CircleDollarSign,
  ArrowDownToLine,
  User,
  Building2,
  AlertCircle,
  Eye,
  ExternalLink
} from 'lucide-react';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';
import { vi } from 'date-fns/locale';
import { cn } from '../lib/utils';

const PayoutManagement = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [payoutData, setPayoutData] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [calendarOpen, setCalendarOpen] = useState(false);
  
  // Complete payout states
  const [completing, setCompleting] = useState(null);
  const [confirmModal, setConfirmModal] = useState(false);
  const [selectedReceiver, setSelectedReceiver] = useState(null);
  
  // Detail modal
  const [detailModal, setDetailModal] = useState(false);
  const [detailReceiver, setDetailReceiver] = useState(null);

  // Format date for API
  const formatDateForApi = (date) => {
    return format(date, 'yyyy-MM-dd');
  };

  // Fetch payouts for selected date
  const fetchPayouts = useCallback(async () => {
    setLoading(true);
    try {
      const dateStr = formatDateForApi(selectedDate);
      const response = await api.get(`/payouts/by-date?date=${dateStr}`);
      setPayoutData(response.data);
    } catch (error) {
      console.error('Error fetching payouts:', error);
      toast.error('Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchPayouts();
  }, [fetchPayouts]);

  // Handle complete payout
  const handleCompletePayout = async () => {
    if (!selectedReceiver) return;
    
    setCompleting(selectedReceiver.member_id);
    try {
      const dateStr = formatDateForApi(selectedDate);
      const response = await api.post(`/payouts/complete?date=${dateStr}`, {
        member_id: selectedReceiver.member_id
      });
      
      if (response.data.success) {
        toast.success(`Đã hoàn thành chi tiền cho ${selectedReceiver.member_name}: ${formatVND(response.data.total_payout)}`);
        fetchPayouts();
        setConfirmModal(false);
        setSelectedReceiver(null);
      }
    } catch (error) {
      console.error('Error completing payout:', error);
      toast.error(error.response?.data?.detail || 'Không thể hoàn thành');
    } finally {
      setCompleting(null);
    }
  };

  // Open confirm modal
  const openConfirmModal = (receiver) => {
    setSelectedReceiver(receiver);
    setConfirmModal(true);
  };

  // Open detail modal
  const openDetailModal = (receiver) => {
    setDetailReceiver(receiver);
    setDetailModal(true);
  };

  // Complete single schedule
  const completeSingleSchedule = async (receiver, scheduleId) => {
    setCompleting(`${receiver.member_id}-${scheduleId}`);
    try {
      const dateStr = formatDateForApi(selectedDate);
      const response = await api.post(`/payouts/complete?date=${dateStr}`, {
        member_id: receiver.member_id,
        schedule_ids: [scheduleId]
      });
      
      if (response.data.success) {
        toast.success(`Đã hoàn thành chi tiền kỳ ${response.data.details[0]?.hui_group_name}`);
        fetchPayouts();
        // Update detail modal data
        if (detailReceiver && detailReceiver.member_id === receiver.member_id) {
          const updated = payoutData?.receivers?.find(r => r.member_id === receiver.member_id);
          if (updated) {
            setDetailReceiver(updated);
          }
        }
      }
    } catch (error) {
      console.error('Error completing schedule:', error);
      toast.error(error.response?.data?.detail || 'Không thể hoàn thành');
    } finally {
      setCompleting(null);
    }
  };

  // Stats - Calculate remaining amount (only unpaid payouts)
  const stats = payoutData ? {
    totalReceivers: payoutData.total_receivers || 0,
    remainingAmount: payoutData.receivers?.reduce((sum, r) => {
      return sum + r.payouts.filter(p => !p.is_completed).reduce((s, p) => s + p.payout_amount, 0);
    }, 0) || 0,
    completedCount: payoutData.completed_count || 0,
    pendingCount: payoutData.pending_count || 0
  } : { totalReceivers: 0, remainingAmount: 0, completedCount: 0, pendingCount: 0 };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Người nhận tiền</h1>
            <p className="text-sm text-gray-500 mt-1">
              Quản lý chi tiền cho người hốt hụi trong ngày
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Date Picker */}
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-[200px] justify-start text-left font-normal">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {format(selectedDate, 'dd/MM/yyyy', { locale: vi })}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => {
                    if (date) {
                      setSelectedDate(date);
                      setCalendarOpen(false);
                    }
                  }}
                  locale={vi}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            
            <Button 
              variant="outline" 
              size="icon" 
              onClick={fetchPayouts}
              disabled={loading}
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Người nhận</p>
                  <p className="text-2xl font-bold">{stats.totalReceivers}</p>
                </div>
                <Users className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Còn cần chi</p>
                  <p className="text-2xl font-bold text-amber-600">{formatVND(stats.remainingAmount)}</p>
                </div>
                <CircleDollarSign className="h-8 w-8 text-amber-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Đã chi</p>
                  <p className="text-2xl font-bold text-emerald-600">{stats.completedCount}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-emerald-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Chờ chi</p>
                  <p className="text-2xl font-bold text-amber-600">{stats.pendingCount}</p>
                </div>
                <Clock className="h-8 w-8 text-amber-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ArrowDownToLine className="h-5 w-5" />
              Danh sách người nhận tiền
            </CardTitle>
            <CardDescription>
              Ngày {format(selectedDate, 'dd/MM/yyyy', { locale: vi })}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
              </div>
            ) : !payoutData?.receivers?.length ? (
              <div className="text-center py-12 text-gray-500">
                <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>Không có ai nhận tiền trong ngày này</p>
              </div>
            ) : (
              <div className="space-y-3">
                {payoutData.receivers.map((receiver) => (
                  <div 
                    key={receiver.member_id}
                    className={cn(
                      "border rounded-lg p-4 transition-colors",
                      receiver.all_completed 
                        ? "bg-emerald-50 border-emerald-200" 
                        : "bg-white hover:bg-gray-50"
                    )}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      {/* Member Info */}
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center",
                          receiver.all_completed ? "bg-emerald-100" : "bg-blue-100"
                        )}>
                          <User className={cn(
                            "h-5 w-5",
                            receiver.all_completed ? "text-emerald-600" : "text-blue-600"
                          )} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{receiver.member_name}</span>
                            {receiver.all_completed && (
                              <Badge variant="outline" className="bg-emerald-100 text-emerald-700 border-emerald-300">
                                <Check className="h-3 w-3 mr-1" />
                                Đã chi
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-sm text-gray-500">
                            {receiver.member_phone && (
                              <span className="flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {receiver.member_phone}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Building2 className="h-3 w-3" />
                              {receiver.payouts.length} dây hụi
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Amount & Actions */}
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          {(() => {
                            const remainingAmount = receiver.payouts
                              .filter(p => !p.is_completed)
                              .reduce((sum, p) => sum + p.payout_amount, 0);
                            return (
                              <>
                                <p className={cn(
                                  "text-lg font-bold",
                                  receiver.all_completed ? "text-gray-400" : "text-amber-600"
                                )}>
                                  {receiver.all_completed ? "0 đ" : formatVND(remainingAmount)}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {receiver.all_completed ? "Đã chi xong" : "Còn cần chi"}
                                </p>
                              </>
                            );
                          })()}
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openDetailModal(receiver)}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            Chi tiết
                          </Button>
                          
                          {!receiver.all_completed && (
                            <Button
                              size="sm"
                              className="bg-emerald-600 hover:bg-emerald-700"
                              onClick={() => openConfirmModal(receiver)}
                            >
                              <Check className="h-4 w-4 mr-1" />
                              Hoàn thành
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                    
    {/* Quick payout list - Always show hui groups */}
                    <div className="mt-3 pt-3 border-t">
                      <div className="flex flex-wrap gap-2">
                        {receiver.payouts.map((payout) => (
                          <button 
                            key={payout.schedule_id}
                            onClick={() => navigate(`/hui-groups/${payout.hui_group_id}`)}
                            className={cn(
                              "text-xs px-3 py-1.5 rounded-lg border flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer",
                              payout.is_completed 
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                                : "bg-amber-50 text-amber-700 border-amber-200"
                            )}
                            title="Click để xem chi tiết hụi"
                          >
                            <span className="font-medium hover:underline">{payout.hui_group_name}</span>
                            <ExternalLink className="h-3 w-3" />
                            <span className="text-gray-500">Kỳ {payout.cycle_number}</span>
                            <span className={cn(
                              "font-bold",
                              payout.is_completed ? "text-emerald-600" : "text-amber-600"
                            )}>
                              {formatVND(payout.payout_amount)}
                            </span>
                            {payout.is_completed && <Check className="h-3 w-3 text-emerald-600" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Confirm Complete Modal */}
        <Dialog open={confirmModal} onOpenChange={setConfirmModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Xác nhận chi tiền</DialogTitle>
              <DialogDescription>
                Bạn có chắc muốn hoàn thành chi tiền cho thành viên này?
              </DialogDescription>
            </DialogHeader>
            
            {selectedReceiver && (
              <div className="space-y-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                      <User className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium">{selectedReceiver.member_name}</p>
                      <p className="text-sm text-gray-500">{selectedReceiver.member_phone}</p>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700">Chi tiết các kỳ:</p>
                  {selectedReceiver.payouts.filter(p => !p.is_completed).map((payout) => (
                    <div 
                      key={payout.schedule_id}
                      className="flex items-center justify-between p-2 bg-amber-50 rounded"
                    >
                      <div>
                        <p className="font-medium text-sm">{payout.hui_group_name}</p>
                        <p className="text-xs text-gray-500">Kỳ {payout.cycle_number}/{payout.total_cycles}</p>
                      </div>
                      <p className="font-bold text-green-600">{formatVND(payout.payout_amount)}</p>
                    </div>
                  ))}
                </div>
                
                <div className="p-3 bg-amber-50 rounded-lg border border-amber-300">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-amber-800">💰 Số tiền cần chuyển:</span>
                    <span className="text-xl font-bold text-amber-700">
                      {formatVND(selectedReceiver.payouts.filter(p => !p.is_completed).reduce((sum, p) => sum + p.payout_amount, 0))}
                    </span>
                  </div>
                </div>
              </div>
            )}
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmModal(false)}>
                Hủy
              </Button>
              <Button 
                className="bg-emerald-600 hover:bg-emerald-700"
                onClick={handleCompletePayout}
                disabled={completing === selectedReceiver?.member_id}
              >
                {completing === selectedReceiver?.member_id ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Check className="h-4 w-4 mr-2" />
                )}
                Xác nhận chi tiền
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Detail Modal */}
        <Dialog open={detailModal} onOpenChange={setDetailModal}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Chi tiết nhận tiền</DialogTitle>
            </DialogHeader>
            
            {detailReceiver && (
              <div className="space-y-4">
                {/* Member info */}
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                    <User className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium">{detailReceiver.member_name}</p>
                    <p className="text-sm text-gray-500">{detailReceiver.member_phone}</p>
                  </div>
                </div>
                
                {/* Payouts list */}
                <div className="space-y-2 max-h-[400px] overflow-y-auto">
                  {detailReceiver.payouts.map((payout) => (
                    <div 
                      key={payout.schedule_id}
                      className={cn(
                        "p-3 rounded-lg border",
                        payout.is_completed 
                          ? "bg-emerald-50 border-emerald-200" 
                          : "bg-white border-gray-200"
                      )}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <button 
                              className="font-medium text-sky-700 hover:text-sky-900 hover:underline flex items-center gap-1"
                              onClick={() => {
                                setDetailModal(false);
                                navigate(`/hui-groups/${payout.hui_group_id}`);
                              }}
                              title="Xem chi tiết dây hụi"
                            >
                              {payout.hui_group_name}
                              <ExternalLink className="h-3 w-3" />
                            </button>
                            {payout.is_completed && (
                              <Badge variant="outline" className="bg-emerald-100 text-emerald-700">
                                <Check className="h-3 w-3 mr-1" />
                                Đã chi
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-gray-500 mt-1">
                            Kỳ {payout.cycle_number}/{payout.total_cycles} • {payout.slot_count} chân
                          </p>
                          
                          {/* Financial breakdown */}
                          <div className="mt-2 text-xs text-gray-500 space-y-1">
                            <div className="flex justify-between">
                              <span>Tổng thu:</span>
                              <span>{formatVND(payout.total_collection)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Phí chủ hụi:</span>
                              <span className="text-red-500">-{formatVND(payout.owner_fee)}</span>
                            </div>
                            <div className="flex justify-between font-medium text-gray-900">
                              <span>Thực nhận:</span>
                              <span className="text-green-600">{formatVND(payout.payout_amount)}</span>
                            </div>
                          </div>
                        </div>
                        
                        {!payout.is_completed && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="ml-2"
                            onClick={() => completeSingleSchedule(detailReceiver, payout.schedule_id)}
                            disabled={completing === `${detailReceiver.member_id}-${payout.schedule_id}`}
                          >
                            {completing === `${detailReceiver.member_id}-${payout.schedule_id}` ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Check className="h-4 w-4" />
                            )}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                
                {/* Total - Show remaining amount prominently */}
                {(() => {
                  const remainingAmount = detailReceiver.payouts
                    .filter(p => !p.is_completed)
                    .reduce((sum, p) => sum + p.payout_amount, 0);
                  const completedAmount = detailReceiver.payouts
                    .filter(p => p.is_completed)
                    .reduce((sum, p) => sum + p.payout_amount, 0);
                  
                  return (
                    <div className="space-y-2">
                      {completedAmount > 0 && (
                        <div className="p-2 bg-gray-50 rounded-lg border border-gray-200">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-600">Đã chi:</span>
                            <span className="font-medium text-gray-600">
                              {formatVND(completedAmount)}
                            </span>
                          </div>
                        </div>
                      )}
                      <div className={cn(
                        "p-3 rounded-lg border",
                        remainingAmount > 0 
                          ? "bg-amber-50 border-amber-300" 
                          : "bg-emerald-50 border-emerald-300"
                      )}>
                        <div className="flex items-center justify-between">
                          <span className={cn(
                            "font-medium",
                            remainingAmount > 0 ? "text-amber-800" : "text-emerald-800"
                          )}>
                            {remainingAmount > 0 ? "💰 Còn cần chi:" : "✅ Đã chi xong"}
                          </span>
                          <span className={cn(
                            "text-xl font-bold",
                            remainingAmount > 0 ? "text-amber-700" : "text-emerald-600"
                          )}>
                            {formatVND(remainingAmount)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setDetailModal(false)}>
                Đóng
              </Button>
              {detailReceiver && !detailReceiver.all_completed && (
                <Button 
                  className="bg-emerald-600 hover:bg-emerald-700"
                  onClick={() => {
                    setDetailModal(false);
                    openConfirmModal(detailReceiver);
                  }}
                >
                  <Check className="h-4 w-4 mr-2" />
                  Hoàn thành tất cả
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default PayoutManagement;
