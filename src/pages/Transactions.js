import React, { useEffect, useState, useCallback } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Textarea } from '../components/ui/textarea';
import api from '../services/api';
import { formatVND, formatDate } from '../utils/formatters';
import { 
  Search, 
  Filter,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Banknote,
  ArrowDownLeft,
  Eye,
  Calendar,
  Check,
  X,
  Link2,
  CalendarDays,
  FileSpreadsheet,
  Loader2,
  TrendingUp,
  Wallet
} from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [summary, setSummary] = useState(null); // Transaction summary by period
  
  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [datePreset, setDatePreset] = useState('all'); // all, today, week, month
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  
  // Detail modal
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  
  // Accept/Reject modals
  const [acceptModalOpen, setAcceptModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [pendingPayments, setPendingPayments] = useState([]);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processing, setProcessing] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);

  // Export transactions to Excel
  const handleExportExcel = async () => {
    setExportingExcel(true);
    try {
      let endpoint = '/export/transactions';
      const params = new URLSearchParams();
      
      if (statusFilter && statusFilter !== 'all') {
        params.append('status', statusFilter);
      }
      if (dateFrom) {
        params.append('from_date', dateFrom);
      }
      if (dateTo) {
        params.append('to_date', dateTo);
      }
      
      if (params.toString()) {
        endpoint += `?${params.toString()}`;
      }
      
      const response = await api.get(endpoint, {
        responseType: 'blob'
      });
      
      const blob = new Blob([response.data], { 
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `GiaoDich_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('Xuất Excel thành công!');
    } catch (error) {
      console.error('Error exporting:', error);
      toast.error('Không thể xuất Excel');
    } finally {
      setExportingExcel(false);
    }
  };

  // Calculate date range based on preset
  const getDateRange = useCallback((preset) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    switch (preset) {
      case 'today':
        return {
          from: today.toISOString().split('T')[0],
          to: today.toISOString().split('T')[0]
        };
      case 'week':
        const weekAgo = new Date(today);
        weekAgo.setDate(weekAgo.getDate() - 7);
        return {
          from: weekAgo.toISOString().split('T')[0],
          to: today.toISOString().split('T')[0]
        };
      case 'month':
        const monthAgo = new Date(today);
        monthAgo.setDate(monthAgo.getDate() - 30);
        return {
          from: monthAgo.toISOString().split('T')[0],
          to: today.toISOString().split('T')[0]
        };
      default:
        return { from: '', to: '' };
    }
  }, []);

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter && statusFilter !== 'all') params.status = statusFilter;
      if (searchTerm) params.search = searchTerm;
      
      // Use preset dates or custom dates
      if (datePreset !== 'all' && datePreset !== 'custom') {
        const range = getDateRange(datePreset);
        if (range.from) params.date_from = range.from;
        if (range.to) params.date_to = range.to;
      } else if (datePreset === 'custom') {
        if (dateFrom) params.date_from = dateFrom;
        if (dateTo) params.date_to = dateTo;
      }
      
      const response = await api.get('/transactions', { params });
      setTransactions(response.data.transactions || []);
      setStats(response.data.stats || null);
    } catch (error) {
      console.error('Error fetching transactions:', error);
      toast.error('Không thể tải danh sách giao dịch');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchTerm, datePreset, dateFrom, dateTo, getDateRange]);

  // Fetch transaction summary for reconciliation
  const fetchSummary = useCallback(async () => {
    try {
      const response = await api.get('/transactions/summary');
      setSummary(response.data);
    } catch (error) {
      console.error('Error fetching summary:', error);
    }
  }, []);

  useEffect(() => {
    fetchTransactions();
    fetchSummary();
  }, [fetchTransactions, fetchSummary]);

  // Fetch pending payments for matching
  const fetchPendingPayments = async (amount) => {
    try {
      const params = amount ? { amount } : {};
      const response = await api.get('/transactions/pending-payments', { params });
      setPendingPayments(response.data.payments || []);
    } catch (error) {
      console.error('Error fetching pending payments:', error);
      toast.error('Không thể tải danh sách thanh toán');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'success':
        return <Badge className="bg-green-100 text-green-800 border-green-300"><CheckCircle className="h-3 w-3 mr-1" />Thành công</Badge>;
      case 'failed':
        return <Badge className="bg-red-100 text-red-800 border-red-300"><XCircle className="h-3 w-3 mr-1" />Thất bại</Badge>;
      case 'pending_review':
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-300"><AlertTriangle className="h-3 w-3 mr-1" />Cần xem xét</Badge>;
      case 'processing':
        return <Badge className="bg-blue-100 text-blue-800 border-blue-300"><Clock className="h-3 w-3 mr-1" />Đang xử lý</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const viewDetail = (txn) => {
    setSelectedTxn(txn);
    setDetailOpen(true);
  };

  const openAcceptModal = async (txn) => {
    setSelectedTxn(txn);
    setSelectedPayment(null);
    await fetchPendingPayments(txn.amount);
    setAcceptModalOpen(true);
  };

  const openRejectModal = (txn) => {
    setSelectedTxn(txn);
    setRejectReason('');
    setRejectModalOpen(true);
  };

  const handleAccept = async () => {
    if (!selectedPayment) {
      toast.error('Vui lòng chọn khoản thanh toán để khớp');
      return;
    }
    
    setProcessing(true);
    try {
      await api.post(`/transactions/${selectedTxn.id}/accept`, {
        payment_id: selectedPayment
      });
      toast.success('Đã chấp nhận giao dịch và cập nhật thanh toán');
      setAcceptModalOpen(false);
      setDetailOpen(false);
      fetchTransactions();
    } catch (error) {
      console.error('Error accepting transaction:', error);
      toast.error(error.response?.data?.detail || 'Không thể chấp nhận giao dịch');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      toast.error('Vui lòng nhập lý do từ chối');
      return;
    }
    
    setProcessing(true);
    try {
      await api.post(`/transactions/${selectedTxn.id}/reject`, {
        reason: rejectReason
      });
      toast.success('Đã từ chối giao dịch');
      setRejectModalOpen(false);
      setDetailOpen(false);
      fetchTransactions();
    } catch (error) {
      console.error('Error rejecting transaction:', error);
      toast.error(error.response?.data?.detail || 'Không thể từ chối giao dịch');
    } finally {
      setProcessing(false);
    }
  };

  const datePresets = [
    { value: 'all', label: 'Tất cả' },
    { value: 'today', label: 'Hôm nay' },
    { value: 'week', label: '7 ngày qua' },
    { value: 'month', label: '30 ngày qua' },
    { value: 'custom', label: 'Tùy chọn' },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-slate-900 tracking-tight">
              Giao dịch
            </h1>
            <p className="text-slate-600 mt-1">
              Quản lý các giao dịch chuyển khoản từ Sepay webhook
            </p>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={handleExportExcel} 
              variant="outline"
              disabled={exportingExcel}
              className="border-green-300 text-green-700 hover:bg-green-50"
            >
              {exportingExcel ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <FileSpreadsheet className="h-4 w-4 mr-2" />
              )}
              Xuất Excel
            </Button>
            <Button onClick={fetchTransactions} variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" />
              Làm mới
            </Button>
          </div>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="border-slate-200 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setStatusFilter('all')}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-slate-100 rounded-lg">
                    <Banknote className="h-5 w-5 text-slate-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-mono font-bold text-slate-900">{stats.total}</p>
                    <p className="text-xs text-slate-500">Tổng giao dịch</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="border-green-200 bg-green-50/50 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setStatusFilter('success')}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-mono font-bold text-green-700">{stats.success}</p>
                    <p className="text-xs text-green-600">Thành công</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="border-red-200 bg-red-50/50 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setStatusFilter('failed')}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-100 rounded-lg">
                    <XCircle className="h-5 w-5 text-red-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-mono font-bold text-red-700">{stats.failed}</p>
                    <p className="text-xs text-red-600">Thất bại</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="border-yellow-200 bg-yellow-50/50 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setStatusFilter('pending_review')}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-yellow-100 rounded-lg">
                    <AlertTriangle className="h-5 w-5 text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-mono font-bold text-yellow-700">{stats.pending_review}</p>
                    <p className="text-xs text-yellow-600">Cần xem xét</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Transaction Summary - Tổng thu để đối soát */}
        {summary && (
          <Card className="border-sky-200 bg-gradient-to-r from-sky-50 to-emerald-50">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-sky-600" />
                <CardTitle className="text-base font-semibold text-slate-800">
                  Tổng thu (Giao dịch thành công)
                </CardTitle>
              </div>
              <CardDescription className="text-xs">
                Số liệu để đối soát với tài khoản ngân hàng
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {/* Hôm nay */}
                <div className="p-4 bg-white rounded-xl border border-emerald-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 bg-emerald-100 rounded-lg">
                      <TrendingUp className="h-4 w-4 text-emerald-600" />
                    </div>
                    <span className="text-xs font-medium text-emerald-700">Hôm nay</span>
                  </div>
                  <p className="text-xl font-mono font-bold text-emerald-700">
                    {formatVND(summary.today?.total || 0)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {summary.today?.count || 0} giao dịch
                  </p>
                </div>
                
                {/* Tuần này */}
                <div className="p-4 bg-white rounded-xl border border-sky-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 bg-sky-100 rounded-lg">
                      <TrendingUp className="h-4 w-4 text-sky-600" />
                    </div>
                    <span className="text-xs font-medium text-sky-700">Tuần này</span>
                  </div>
                  <p className="text-xl font-mono font-bold text-sky-700">
                    {formatVND(summary.week?.total || 0)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {summary.week?.count || 0} giao dịch
                  </p>
                </div>
                
                {/* Tháng này */}
                <div className="p-4 bg-white rounded-xl border border-violet-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 bg-violet-100 rounded-lg">
                      <TrendingUp className="h-4 w-4 text-violet-600" />
                    </div>
                    <span className="text-xs font-medium text-violet-700">Tháng này</span>
                  </div>
                  <p className="text-xl font-mono font-bold text-violet-700">
                    {formatVND(summary.month?.total || 0)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {summary.month?.count || 0} giao dịch
                  </p>
                </div>
                
                {/* Tất cả */}
                <div className="p-4 bg-white rounded-xl border border-amber-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 bg-amber-100 rounded-lg">
                      <TrendingUp className="h-4 w-4 text-amber-600" />
                    </div>
                    <span className="text-xs font-medium text-amber-700">Tổng cộng</span>
                  </div>
                  <p className="text-xl font-mono font-bold text-amber-700">
                    {formatVND(summary.all?.total || 0)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {summary.all?.count || 0} giao dịch
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Filters */}
        <Card className="border-slate-200">
          <CardContent className="p-4">
            <div className="space-y-4">
              {/* Date Preset Buttons */}
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-slate-500" />
                <span className="text-sm text-slate-600 mr-2">Thời gian:</span>
                <div className="flex gap-2">
                  {datePresets.map((preset) => (
                    <Button
                      key={preset.value}
                      variant={datePreset === preset.value ? "default" : "outline"}
                      size="sm"
                      onClick={() => setDatePreset(preset.value)}
                      className={datePreset === preset.value ? "bg-slate-900" : ""}
                    >
                      {preset.label}
                    </Button>
                  ))}
                </div>
              </div>
              
              {/* Custom Date Range (shown only when "Tùy chọn" is selected) */}
              {datePreset === 'custom' && (
                <div className="flex items-center gap-4 pl-6">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    <Input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      className="w-[150px]"
                    />
                  </div>
                  <span className="text-slate-400">→</span>
                  <Input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="w-[150px]"
                  />
                </div>
              )}
              
              {/* Search and Status Filter */}
              <div className="flex flex-wrap gap-4">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="Tìm theo mã GD, nội dung..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[180px]">
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Trạng thái" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả trạng thái</SelectItem>
                    <SelectItem value="success">Thành công</SelectItem>
                    <SelectItem value="failed">Thất bại</SelectItem>
                    <SelectItem value="pending_review">Cần xem xét</SelectItem>
                    <SelectItem value="processing">Đang xử lý</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Transaction List */}
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="font-heading">Danh sách giao dịch</CardTitle>
            <CardDescription>
              {transactions.length} giao dịch 
              {statusFilter && statusFilter !== 'all' && ` (${statusFilter})`}
              {datePreset !== 'all' && datePreset !== 'custom' && ` - ${datePresets.find(p => p.value === datePreset)?.label}`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin h-8 w-8 border-4 border-sky-500 border-t-transparent rounded-full"></div>
              </div>
            ) : transactions.length > 0 ? (
              <div className="space-y-3">
                {/* Header */}
                <div className="grid grid-cols-12 gap-4 px-4 py-2 bg-slate-100 rounded-lg text-xs font-semibold text-slate-700">
                  <div className="col-span-2">Mã GD</div>
                  <div className="col-span-2">Ngân hàng</div>
                  <div className="col-span-2 text-right">Số tiền</div>
                  <div className="col-span-3">Nội dung</div>
                  <div className="col-span-2">Trạng thái</div>
                  <div className="col-span-1"></div>
                </div>
                
                {/* List */}
                <div className="space-y-2 max-h-[500px] overflow-y-auto">
                  {transactions.map((txn) => (
                    <div
                      key={txn.id}
                      className={`grid grid-cols-12 gap-4 px-4 py-3 bg-white rounded-lg border hover:border-sky-300 hover:shadow-sm transition-all items-center ${
                        txn.status === 'pending_review' ? 'border-yellow-300 bg-yellow-50/30' : ''
                      }`}
                    >
                      {/* Transaction ID */}
                      <div className="col-span-2">
                        <p className="font-mono text-sm text-slate-900">{txn.external_id}</p>
                        <p className="text-xs text-slate-500">{formatDate(txn.created_at)}</p>
                      </div>
                      
                      {/* Bank */}
                      <div className="col-span-2">
                        <p className="text-sm font-medium text-slate-700">{txn.bank || 'N/A'}</p>
                        <p className="text-xs text-slate-500">{txn.account_number || ''}</p>
                      </div>
                      
                      {/* Amount */}
                      <div className="col-span-2 text-right">
                        <p className="font-mono font-bold text-emerald-600 flex items-center justify-end gap-1">
                          <ArrowDownLeft className="h-4 w-4" />
                          {formatVND(txn.amount)}
                        </p>
                      </div>
                      
                      {/* Content */}
                      <div className="col-span-3">
                        <p className="text-sm text-slate-700 truncate" title={txn.content}>
                          {txn.content || 'N/A'}
                        </p>
                        {txn.payment_code && (
                          <p className="text-xs text-sky-600 font-mono">
                            Mã TT: {txn.payment_code}
                          </p>
                        )}
                      </div>
                      
                      {/* Status */}
                      <div className="col-span-2">
                        {getStatusBadge(txn.status)}
                        {txn.error_message && (
                          <p className="text-xs text-red-500 mt-1 truncate" title={txn.error_message}>
                            {txn.error_message}
                          </p>
                        )}
                      </div>
                      
                      {/* Actions */}
                      <div className="col-span-1 flex justify-end gap-1">
                        {txn.status === 'pending_review' && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
                              onClick={() => openAcceptModal(txn)}
                              title="Chấp nhận"
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={() => openRejectModal(txn)}
                              title="Từ chối"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => viewDetail(txn)}
                          title="Xem chi tiết"
                        >
                          <Eye className="h-4 w-4 text-slate-600" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-slate-500">
                <Banknote className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                <p>Chưa có giao dịch nào</p>
                <p className="text-sm mt-1">Các giao dịch từ Sepay webhook sẽ hiển thị ở đây</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Transaction Detail Modal */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading">Chi tiết giao dịch</DialogTitle>
          </DialogHeader>
          
          {selectedTxn && (
            <div className="space-y-4 mt-4">
              <div className="p-4 bg-slate-50 rounded-lg space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-slate-600">Mã GD Sepay:</span>
                  <span className="font-mono font-medium">{selectedTxn.external_id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-slate-600">Ngân hàng:</span>
                  <span className="font-medium">{selectedTxn.bank}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-slate-600">Số tài khoản:</span>
                  <span className="font-mono">{selectedTxn.account_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-slate-600">Số tiền:</span>
                  <span className="font-mono font-bold text-emerald-600">{formatVND(selectedTxn.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-slate-600">Thời gian:</span>
                  <span>{formatDate(selectedTxn.transaction_date || selectedTxn.created_at)}</span>
                </div>
              </div>
              
              <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                <p className="text-sm font-medium text-yellow-800 mb-1">Nội dung chuyển khoản</p>
                <p className="text-sm text-yellow-900">{selectedTxn.content}</p>
              </div>
              
              {selectedTxn.payment_code && (
                <div className="p-3 bg-sky-50 rounded-lg border border-sky-200">
                  <p className="text-sm font-medium text-sky-800 mb-1">Mã thanh toán trích xuất</p>
                  <p className="font-mono text-sky-900">{selectedTxn.payment_code}</p>
                </div>
              )}
              
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <span className="text-sm text-slate-600">Trạng thái:</span>
                {getStatusBadge(selectedTxn.status)}
              </div>
              
              {selectedTxn.error_message && (
                <div className="p-3 bg-red-50 rounded-lg border border-red-200">
                  <p className="text-sm font-medium text-red-800 mb-1">Lỗi</p>
                  <p className="text-sm text-red-700">{selectedTxn.error_message}</p>
                </div>
              )}
              
              {selectedTxn.payment_id && (
                <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                  <p className="text-sm font-medium text-green-800 mb-1">Đã khớp Payment</p>
                  <p className="font-mono text-sm text-green-700">{selectedTxn.payment_id}</p>
                </div>
              )}
              
              {/* Action buttons for pending_review */}
              {selectedTxn.status === 'pending_review' && (
                <div className="flex gap-3 pt-2">
                  <Button 
                    className="flex-1 bg-green-600 hover:bg-green-700"
                    onClick={() => {
                      setDetailOpen(false);
                      openAcceptModal(selectedTxn);
                    }}
                  >
                    <Check className="h-4 w-4 mr-2" />
                    Chấp nhận
                  </Button>
                  <Button 
                    variant="destructive"
                    className="flex-1"
                    onClick={() => {
                      setDetailOpen(false);
                      openRejectModal(selectedTxn);
                    }}
                  >
                    <X className="h-4 w-4 mr-2" />
                    Từ chối
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Accept Transaction Modal */}
      <Dialog open={acceptModalOpen} onOpenChange={setAcceptModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading flex items-center gap-2">
              <Link2 className="h-5 w-5 text-green-600" />
              Chấp nhận giao dịch & Khớp thanh toán
            </DialogTitle>
          </DialogHeader>
          
          {selectedTxn && (
            <div className="space-y-4 mt-4">
              {/* Transaction info */}
              <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                <p className="text-sm font-medium text-emerald-800 mb-2">Thông tin giao dịch</p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-emerald-600">Mã GD:</span>
                    <span className="ml-2 font-mono">{selectedTxn.external_id}</span>
                  </div>
                  <div>
                    <span className="text-emerald-600">Số tiền:</span>
                    <span className="ml-2 font-mono font-bold">{formatVND(selectedTxn.amount)}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-emerald-600">Nội dung:</span>
                    <span className="ml-2">{selectedTxn.content}</span>
                  </div>
                </div>
              </div>
              
              {/* Pending payments list */}
              <div>
                <p className="text-sm font-medium text-slate-700 mb-2">
                  Chọn khoản thanh toán để khớp 
                  <span className="text-slate-500 font-normal ml-1">
                    (Gợi ý theo số tiền tương đương ±5%)
                  </span>
                </p>
                
                {pendingPayments.length > 0 ? (
                  <div className="space-y-2 max-h-[300px] overflow-y-auto">
                    {pendingPayments.map((payment) => (
                      <div
                        key={payment.id}
                        className={`p-3 rounded-lg border cursor-pointer transition-all ${
                          selectedPayment === payment.id
                            ? 'border-green-500 bg-green-50 ring-2 ring-green-200'
                            : 'border-slate-200 hover:border-sky-300'
                        }`}
                        onClick={() => setSelectedPayment(payment.id)}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium text-slate-900">{payment.member_name}</p>
                            <p className="text-xs text-slate-500">{payment.member_phone}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-mono font-bold text-emerald-600">{formatVND(payment.amount)}</p>
                            <p className="text-xs text-slate-500">Hạn: {formatDate(payment.due_date)}</p>
                          </div>
                        </div>
                        <div className="mt-2 flex items-center justify-between text-xs">
                          <span className="text-sky-600">{payment.hui_group_name}</span>
                          <span className="font-mono text-slate-500">Mã: {payment.payment_code}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-500">
                    <AlertTriangle className="h-8 w-8 mx-auto mb-2 text-yellow-500" />
                    <p>Không tìm thấy khoản thanh toán phù hợp</p>
                    <p className="text-sm mt-1">Kiểm tra lại số tiền hoặc tạo khoản thanh toán mới</p>
                  </div>
                )}
              </div>
            </div>
          )}
          
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setAcceptModalOpen(false)}>
              Hủy
            </Button>
            <Button 
              className="bg-green-600 hover:bg-green-700"
              onClick={handleAccept}
              disabled={!selectedPayment || processing}
            >
              {processing ? (
                <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2" />
              ) : (
                <Check className="h-4 w-4 mr-2" />
              )}
              Xác nhận chấp nhận
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Transaction Modal */}
      <Dialog open={rejectModalOpen} onOpenChange={setRejectModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading flex items-center gap-2 text-red-600">
              <XCircle className="h-5 w-5" />
              Từ chối giao dịch
            </DialogTitle>
          </DialogHeader>
          
          {selectedTxn && (
            <div className="space-y-4 mt-4">
              <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                <p className="text-sm text-red-800">
                  Bạn đang từ chối giao dịch <strong>{selectedTxn.external_id}</strong> với số tiền <strong>{formatVND(selectedTxn.amount)}</strong>
                </p>
              </div>
              
              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block">
                  Lý do từ chối <span className="text-red-500">*</span>
                </label>
                <Textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Nhập lý do từ chối giao dịch này..."
                  rows={3}
                />
              </div>
            </div>
          )}
          
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setRejectModalOpen(false)}>
              Hủy
            </Button>
            <Button 
              variant="destructive"
              onClick={handleReject}
              disabled={!rejectReason.trim() || processing}
            >
              {processing ? (
                <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2" />
              ) : (
                <X className="h-4 w-4 mr-2" />
              )}
              Xác nhận từ chối
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Transactions;
