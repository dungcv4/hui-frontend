import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import {
  AlertTriangle,
  DollarSign,
  Users,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Ban,
  Banknote,
  TrendingUp,
} from 'lucide-react';

const formatVND = (amount) => {
  if (!amount && amount !== 0) return '0đ';
  return new Intl.NumberFormat('vi-VN').format(Math.round(amount)) + 'đ';
};

const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

const statusConfig = {
  outstanding: { label: 'Đang nợ', color: 'bg-red-100 text-red-700', icon: AlertTriangle },
  partial: { label: 'Trả 1 phần', color: 'bg-yellow-100 text-yellow-700', icon: Clock },
  paid: { label: 'Đã trả', color: 'bg-green-100 text-green-700', icon: CheckCircle },
  waived: { label: 'Miễn nợ', color: 'bg-slate-100 text-slate-700', icon: Ban },
};

const DebtManagement = () => {
  const { token } = useAuth();
  const [summary, setSummary] = useState(null);
  const [records, setRecords] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [tab, setTab] = useState('overview');
  
  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [searchText, setSearchText] = useState('');
  const [page, setPage] = useState(0);
  const limit = 20;
  
  // Pay modal
  const [payModal, setPayModal] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payNotes, setPayNotes] = useState('');
  
  // Waive modal
  const [waiveModal, setWaiveModal] = useState(null);
  const [waiveNotes, setWaiveNotes] = useState('');

  const fetchSummary = useCallback(async () => {
    try {
      const res = await api.get('/debt/summary');
      setSummary(res.data);
    } catch (err) {
      console.error('Error fetching debt summary:', err);
    }
  }, []);

  const fetchRecords = useCallback(async () => {
    try {
      const params = { skip: page * limit, limit };
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/debt/records', { params });
      setRecords(res.data.records || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      console.error('Error fetching debt records:', err);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchSummary(), fetchRecords()]);
      setLoading(false);
    };
    loadData();
  }, [fetchSummary, fetchRecords]);

  const handleCheckOverdue = async () => {
    setActionLoading('check');
    try {
      const res = await api.post('/debt/check-overdue');
      alert(`Kết quả: ${res.data.new_debts} nợ mới, ${res.data.overdue_marked} đánh dấu quá hạn`);
      await Promise.all([fetchSummary(), fetchRecords()]);
    } catch (err) {
      alert('Lỗi khi kiểm tra quá hạn');
    }
    setActionLoading(null);
  };

  const handleRecalculate = async () => {
    setActionLoading('recalc');
    try {
      const res = await api.post('/debt/recalculate-fees');
      alert(res.data.message);
      await Promise.all([fetchSummary(), fetchRecords()]);
    } catch (err) {
      alert('Lỗi khi tính lại phạt');
    }
    setActionLoading(null);
  };

  const handlePay = async () => {
    if (!payModal || !payAmount) return;
    setActionLoading('pay');
    try {
      const res = await api.post(`/debt/records/${payModal.id}/pay`, {
        amount: parseFloat(payAmount),
        notes: payNotes || undefined,
      });
      alert(res.data.message);
      setPayModal(null);
      setPayAmount('');
      setPayNotes('');
      await Promise.all([fetchSummary(), fetchRecords()]);
    } catch (err) {
      alert(err.response?.data?.detail || 'Lỗi khi thanh toán nợ');
    }
    setActionLoading(null);
  };

  const handleWaive = async () => {
    if (!waiveModal) return;
    setActionLoading('waive');
    try {
      const res = await api.post(`/debt/records/${waiveModal.id}/waive`, {
        notes: waiveNotes || undefined,
      });
      alert(res.data.message);
      setWaiveModal(null);
      setWaiveNotes('');
      await Promise.all([fetchSummary(), fetchRecords()]);
    } catch (err) {
      alert(err.response?.data?.detail || 'Lỗi khi miễn nợ');
    }
    setActionLoading(null);
  };

  const filteredRecords = searchText
    ? records.filter(r =>
        (r.member_name || '').toLowerCase().includes(searchText.toLowerCase()) ||
        (r.member_phone || '').includes(searchText) ||
        (r.hui_group_name || '').toLowerCase().includes(searchText.toLowerCase())
      )
    : records;

  const totalPages = Math.ceil(total / limit);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-sky-500" />
        <span className="ml-3 text-slate-600">Đang tải dữ liệu nợ...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <AlertTriangle className="h-6 w-6 text-amber-500" />
            Quản lý nợ
          </h1>
          <p className="text-slate-500 mt-1">Theo dõi công nợ và phạt trễ hạn</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleCheckOverdue}
            disabled={actionLoading === 'check'}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-amber-500 text-white rounded-lg hover:bg-amber-600 disabled:opacity-50 transition-colors"
          >
            {actionLoading === 'check' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Kiểm tra quá hạn
          </button>
          <button
            onClick={handleRecalculate}
            disabled={actionLoading === 'recalc'}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-slate-700 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            {actionLoading === 'recalc' ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Tính lại phạt
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200">
        <nav className="flex gap-6">
          {[
            { id: 'overview', label: 'Tổng quan' },
            { id: 'records', label: 'Chi tiết nợ' },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                tab === t.id
                  ? 'border-sky-500 text-sky-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Overview Tab */}
      {tab === 'overview' && summary && (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center">
                  <DollarSign className="h-5 w-5 text-red-500" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Tổng nợ</p>
                  <p className="text-lg font-bold text-red-600">{formatVND(summary.total_outstanding)}</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-amber-500" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Tiền phạt</p>
                  <p className="text-lg font-bold text-amber-600">{formatVND(summary.total_late_fees)}</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-sky-50 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-sky-500" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Số khoản nợ</p>
                  <p className="text-lg font-bold text-slate-900">{summary.total_debt_count}</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center">
                  <Users className="h-5 w-5 text-purple-500" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Người nợ</p>
                  <p className="text-lg font-bold text-slate-900">{summary.members_with_debt}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Debts by Group */}
          {summary.debts_by_group && summary.debts_by_group.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="px-5 py-4 border-b border-slate-100">
                <h3 className="font-semibold text-slate-900">Nợ theo dây hụi</h3>
              </div>
              <div className="divide-y divide-slate-100">
                {summary.debts_by_group.map((g, i) => (
                  <div key={i} className="px-5 py-3 flex items-center justify-between hover:bg-slate-50 transition-colors">
                    <div>
                      <p className="font-medium text-slate-900">{g.hui_group_name}</p>
                      <p className="text-xs text-slate-500">{g.debt_count} khoản nợ</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-red-600">{formatVND(g.total_amount)}</p>
                      {g.total_late_fees > 0 && (
                        <p className="text-xs text-amber-500">Phạt: {formatVND(g.total_late_fees)}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Debts */}
          {summary.recent_debts && summary.recent_debts.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-semibold text-slate-900">Nợ gần nhất</h3>
                <button onClick={() => setTab('records')} className="text-xs text-sky-500 hover:text-sky-600">Xem tất cả →</button>
              </div>
              <div className="divide-y divide-slate-100">
                {summary.recent_debts.map((d, i) => {
                  const cfg = statusConfig[d.status] || statusConfig.outstanding;
                  const StatusIcon = cfg.icon;
                  return (
                    <div key={i} className="px-5 py-3 flex items-center justify-between hover:bg-slate-50 transition-colors">
                      <div className="flex items-center gap-3">
                        <StatusIcon className="h-4 w-4 text-slate-400" />
                        <div>
                          <p className="font-medium text-slate-900">{d.member_name}</p>
                          <p className="text-xs text-slate-500">{d.hui_group_name} • Kỳ {d.cycle_number || '?'} • Quá hạn {d.days_overdue} ngày</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-red-600">{formatVND(d.remaining_amount)}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${cfg.color}`}>{cfg.label}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {summary.total_debt_count === 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
              <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-slate-900">Không có khoản nợ nào</h3>
              <p className="text-slate-500 mt-1">Tất cả thành viên đang đóng đúng hạn 🎉</p>
            </div>
          )}
        </div>
      )}

      {/* Records Tab */}
      {tab === 'records' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm theo tên, SĐT, dây hụi..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
              className="px-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="outstanding">Đang nợ</option>
              <option value="partial">Trả 1 phần</option>
              <option value="paid">Đã trả</option>
              <option value="waived">Miễn nợ</option>
            </select>
          </div>

          {/* Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-4 py-3 text-left font-medium text-slate-600">Thành viên</th>
                    <th className="px-4 py-3 text-left font-medium text-slate-600">Dây hụi</th>
                    <th className="px-4 py-3 text-center font-medium text-slate-600">Kỳ</th>
                    <th className="px-4 py-3 text-right font-medium text-slate-600">Gốc</th>
                    <th className="px-4 py-3 text-right font-medium text-slate-600">Phạt</th>
                    <th className="px-4 py-3 text-right font-medium text-slate-600">Còn nợ</th>
                    <th className="px-4 py-3 text-center font-medium text-slate-600">Quá hạn</th>
                    <th className="px-4 py-3 text-center font-medium text-slate-600">Trạng thái</th>
                    <th className="px-4 py-3 text-center font-medium text-slate-600">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-12 text-center text-slate-500">
                        {total > 0 ? 'Không tìm thấy kết quả phù hợp' : 'Chưa có khoản nợ nào'}
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((d) => {
                      const cfg = statusConfig[d.status] || statusConfig.outstanding;
                      const isActive = d.status === 'outstanding' || d.status === 'partial';
                      return (
                        <tr key={d.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-900">{d.member_name || 'N/A'}</p>
                            <p className="text-xs text-slate-500">{d.member_phone}</p>
                          </td>
                          <td className="px-4 py-3 text-slate-700">{d.hui_group_name || 'N/A'}</td>
                          <td className="px-4 py-3 text-center text-slate-700">{d.cycle_number || '-'}</td>
                          <td className="px-4 py-3 text-right text-slate-700">{formatVND(d.original_amount)}</td>
                          <td className="px-4 py-3 text-right">
                            {d.late_fee > 0 ? (
                              <span className="text-amber-600 font-medium">{formatVND(d.late_fee)}</span>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-red-600">{formatVND(d.remaining_amount)}</td>
                          <td className="px-4 py-3 text-center">
                            <span className={`text-xs font-medium ${d.days_overdue > 30 ? 'text-red-600' : d.days_overdue > 7 ? 'text-amber-600' : 'text-slate-600'}`}>
                              {d.days_overdue} ngày
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${cfg.color}`}>
                              {cfg.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            {isActive && (
                              <div className="flex gap-1 justify-center">
                                <button
                                  onClick={() => { setPayModal(d); setPayAmount(String(d.remaining_amount)); }}
                                  className="px-2.5 py-1 text-xs bg-emerald-500 text-white rounded hover:bg-emerald-600 transition-colors"
                                  title="Ghi nhận thanh toán"
                                >
                                  <Banknote className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={() => setWaiveModal(d)}
                                  className="px-2.5 py-1 text-xs bg-slate-500 text-white rounded hover:bg-slate-600 transition-colors"
                                  title="Miễn nợ"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200">
                <p className="text-sm text-slate-500">
                  Hiển thị {page * limit + 1}–{Math.min((page + 1) * limit, total)} / {total}
                </p>
                <div className="flex gap-1">
                  <button
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                    disabled={page === 0}
                    className="p-1.5 text-slate-500 hover:bg-slate-100 rounded disabled:opacity-30"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                    disabled={page >= totalPages - 1}
                    className="p-1.5 text-slate-500 hover:bg-slate-100 rounded disabled:opacity-30"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pay Modal */}
      {payModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Ghi nhận thanh toán nợ</h3>
            <div className="space-y-3">
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-sm text-slate-600">
                  <strong>{payModal.member_name}</strong> — {payModal.hui_group_name}
                </p>
                <p className="text-sm text-slate-500 mt-1">
                  Còn nợ: <span className="font-bold text-red-600">{formatVND(payModal.remaining_amount)}</span>
                  {payModal.late_fee > 0 && <span className="text-amber-500"> (phạt: {formatVND(payModal.late_fee)})</span>}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Số tiền thanh toán</label>
                <input
                  type="number"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                  placeholder="Nhập số tiền..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Ghi chú (tuỳ chọn)</label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                  placeholder="VD: Chuyển khoản, tiền mặt..."
                />
              </div>
            </div>
            <div className="flex gap-2 mt-5">
              <button
                onClick={() => { setPayModal(null); setPayAmount(''); setPayNotes(''); }}
                className="flex-1 px-4 py-2 text-sm border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
              >
                Huỷ
              </button>
              <button
                onClick={handlePay}
                disabled={!payAmount || parseFloat(payAmount) <= 0 || actionLoading === 'pay'}
                className="flex-1 px-4 py-2 text-sm bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {actionLoading === 'pay' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Banknote className="h-4 w-4" />}
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Waive Modal */}
      {waiveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Miễn nợ</h3>
            <div className="space-y-3">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                <p className="text-sm text-amber-800">
                  Bạn sắp miễn nợ <strong>{formatVND(waiveModal.remaining_amount)}</strong> cho <strong>{waiveModal.member_name}</strong>.
                  Thao tác này không thể hoàn tác.
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Lý do miễn nợ</label>
                <input
                  type="text"
                  value={waiveNotes}
                  onChange={(e) => setWaiveNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                  placeholder="VD: Hoàn cảnh khó khăn..."
                />
              </div>
            </div>
            <div className="flex gap-2 mt-5">
              <button
                onClick={() => { setWaiveModal(null); setWaiveNotes(''); }}
                className="flex-1 px-4 py-2 text-sm border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
              >
                Huỷ
              </button>
              <button
                onClick={handleWaive}
                disabled={actionLoading === 'waive'}
                className="flex-1 px-4 py-2 text-sm bg-amber-500 text-white rounded-lg hover:bg-amber-600 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {actionLoading === 'waive' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ban className="h-4 w-4" />}
                Xác nhận miễn nợ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DebtManagement;
