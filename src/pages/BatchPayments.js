import React, { useEffect, useState, useCallback } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Checkbox } from '../components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../components/ui/dialog';
import api from '../services/api';
import { formatVND, formatDate } from '../utils/formatters';
import {
  Package,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Clock,
  Users,
  QrCode,
  Phone,
  ArrowRight,
  Check,
  X,
  Search,
  Eye,
  HelpCircle,
  Loader2,
  FileText,
  Banknote
} from 'lucide-react';
import { toast } from 'sonner';

const BatchPayments = () => {
  const [batches, setBatches] = useState([]);
  const [reviewBatches, setReviewBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);

  // Create batch modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [members, setMembers] = useState([]);
  const [selectedMember, setSelectedMember] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [creatingBatch, setCreatingBatch] = useState(false);
  const [newBatch, setNewBatch] = useState(null);

  // Resolve modal
  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [resolveAction, setResolveAction] = useState('verify_all');
  const [selectedItems, setSelectedItems] = useState([]);
  const [resolveNote, setResolveNote] = useState('');
  const [resolving, setResolving] = useState(false);

  // Detail modal
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailBatch, setDetailBatch] = useState(null);

  // Fetch today's batches
  const fetchBatches = useCallback(async () => {
    setLoading(true);
    try {
      const [batchesRes, reviewRes] = await Promise.all([
        api.get('/batches/today'),
        api.get('/batches/review')
      ]);

      setBatches(batchesRes.data.batches || []);
      setStats(batchesRes.data.stats || null);
      setReviewBatches(reviewRes.data.batches || []);
    } catch (error) {
      console.error('Error fetching batches:', error);
      toast.error('Không thể tải danh sách batch');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch members for creating batch
  const fetchMembers = useCallback(async () => {
    try {
      const response = await api.get('/members');
      // Members table doesn't have role field, get all members
      setMembers(response.data || []);
    } catch (error) {
      console.error('Error fetching members:', error);
    }
  }, []);

  useEffect(() => {
    fetchBatches();
    fetchMembers();
  }, [fetchBatches, fetchMembers]);

  // Create batch for member
  const handleCreateBatch = async () => {
    if (!selectedMember) {
      toast.error('Vui lòng chọn thành viên');
      return;
    }

    setCreatingBatch(true);
    try {
      const response = await api.get(`/batches/member/${selectedMember.id}/today`);
      setNewBatch(response.data);
      toast.success('Tạo batch thành công!');
      fetchBatches();
    } catch (error) {
      console.error('Error creating batch:', error);
      toast.error(error.response?.data?.detail || 'Không thể tạo batch');
    } finally {
      setCreatingBatch(false);
    }
  };

  // Resolve batch
  const handleResolve = async () => {
    if (!selectedBatch) return;

    if (resolveAction === 'verify_partial' && selectedItems.length === 0) {
      toast.error('Vui lòng chọn ít nhất 1 khoản để xác nhận');
      return;
    }

    setResolving(true);
    try {
      const payload = {
        action: resolveAction,
        note: resolveNote
      };

      if (resolveAction === 'verify_partial') {
        payload.verified_item_ids = selectedItems;
      }

      const response = await api.post(`/batches/${selectedBatch.id}/resolve`, payload);
      toast.success(response.data.message);
      setResolveModalOpen(false);
      setSelectedBatch(null);
      setSelectedItems([]);
      setResolveNote('');
      fetchBatches();
    } catch (error) {
      console.error('Error resolving batch:', error);
      toast.error(error.response?.data?.detail || 'Không thể xử lý batch');
    } finally {
      setResolving(false);
    }
  };

  // View batch detail
  const handleViewDetail = async (batchId) => {
    try {
      const response = await api.get(`/batches/${batchId}`);
      setDetailBatch(response.data);
      setDetailModalOpen(true);
    } catch (error) {
      console.error('Error fetching batch detail:', error);
      toast.error('Không thể tải chi tiết batch');
    }
  };

  // Open resolve modal
  const openResolveModal = (batch) => {
    setSelectedBatch(batch);
    setResolveAction('verify_all');
    setSelectedItems([]);
    setResolveNote('');
    setResolveModalOpen(true);
  };

  // Get status badge
  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-300"><Clock className="h-3 w-3 mr-1" />Chờ thanh toán</Badge>;
      case 'paid':
        return <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300"><CheckCircle className="h-3 w-3 mr-1" />Đã thanh toán</Badge>;
      case 'partial':
        return <Badge className="bg-orange-100 text-orange-800 border-orange-300"><AlertTriangle className="h-3 w-3 mr-1" />Thanh toán một phần</Badge>;
      case 'review':
        return <Badge className="bg-red-100 text-red-800 border-red-300"><AlertTriangle className="h-3 w-3 mr-1" />Cần xử lý</Badge>;
      case 'resolved':
        return <Badge className="bg-slate-100 text-slate-800 border-slate-300"><Check className="h-3 w-3 mr-1" />Đã xử lý</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Filter members by search
  const filteredMembers = members.filter(m =>
    m.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.phone?.includes(searchTerm)
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-slate-900 tracking-tight">
              Thanh toán gộp
            </h1>
            <p className="text-slate-600 mt-1">
              Gom nhiều khoản thanh toán thành 1 QR cho member
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={fetchBatches} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Làm mới
            </Button>
            <Button
              onClick={() => {
                setCreateModalOpen(true);
                setNewBatch(null);
                setSelectedMember(null);
              }}
              className="bg-sky-500 hover:bg-sky-600"
            >
              <Package className="h-4 w-4 mr-2" />
              Tạo QR tổng
            </Button>
          </div>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="border-slate-200">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-slate-100 rounded-lg">
                    <Package className="h-5 w-5 text-slate-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-mono font-bold text-slate-900">{stats.total}</p>
                    <p className="text-xs text-slate-500">Tổng batch hôm nay</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-yellow-200 bg-yellow-50/50">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-yellow-100 rounded-lg">
                    <Clock className="h-5 w-5 text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-mono font-bold text-yellow-700">{stats.pending}</p>
                    <p className="text-xs text-yellow-600">Chờ thanh toán</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-emerald-200 bg-emerald-50/50">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-100 rounded-lg">
                    <CheckCircle className="h-5 w-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-mono font-bold text-emerald-700">{stats.paid}</p>
                    <p className="text-xs text-emerald-600">Đã thanh toán</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-red-200 bg-red-50/50">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-100 rounded-lg">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-mono font-bold text-red-700">{stats.review}</p>
                    <p className="text-xs text-red-600">Cần xử lý</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Batches Need Review - Hiển thị nổi bật */}
        {reviewBatches.length > 0 && (
          <Card className="border-red-300 bg-red-50/30">
            <CardHeader>
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                <CardTitle className="text-red-800">Batch cần xử lý ({reviewBatches.length})</CardTitle>
              </div>
              <CardDescription className="text-red-600">
                Các batch có số tiền không khớp, cần chủ hụi xử lý thủ công
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {reviewBatches.map((batch) => (
                  <div
                    key={batch.id}
                    className="p-4 bg-white rounded-lg border border-red-200 shadow-sm"
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-semibold text-slate-900">{batch.member_name}</p>
                        <p className="text-sm text-slate-500">{batch.member_phone}</p>
                      </div>
                      <Badge className={
                        batch.situation === 'THIẾU' ? 'bg-red-100 text-red-800' :
                          batch.situation === 'DƯ' ? 'bg-orange-100 text-orange-800' :
                            'bg-yellow-100 text-yellow-800'
                      }>
                        {batch.situation}
                      </Badge>
                    </div>

                    {/* Amount Info */}
                    <div className="grid grid-cols-3 gap-4 mb-3 p-3 bg-slate-50 rounded-lg">
                      <div>
                        <p className="text-xs text-slate-500">Cần đóng</p>
                        <p className="font-mono font-bold text-slate-900">{formatVND(batch.total_amount)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Đã nhận</p>
                        <p className="font-mono font-bold text-emerald-600">{formatVND(batch.received_amount)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Chênh lệch</p>
                        <p className={`font-mono font-bold ${batch.difference < 0 ? 'text-red-600' : 'text-orange-600'}`}>
                          {batch.difference < 0 ? '-' : '+'}{formatVND(Math.abs(batch.difference))}
                        </p>
                      </div>
                    </div>

                    {/* Transaction Info */}
                    <div className="mb-3 p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                      <p className="text-xs text-emerald-700 font-medium mb-1">Thông tin giao dịch</p>
                      <p className="text-sm text-emerald-900">
                        <span className="font-medium">{batch.transaction_bank}</span> • {formatDate(batch.received_at)}
                      </p>
                      <p className="text-sm text-emerald-800 mt-1 italic">&quot;{batch.transaction_content}&quot;</p>
                    </div>

                    {/* Situation & Suggestion */}
                    <div className="mb-3 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                      <div className="flex items-start gap-2">
                        <HelpCircle className="h-4 w-4 text-yellow-600 mt-0.5" />
                        <div>
                          <p className="text-sm font-medium text-yellow-800">{batch.situation_detail}</p>
                          <p className="text-xs text-yellow-700 mt-1">{batch.suggestion}</p>
                        </div>
                      </div>
                    </div>

                    {/* Items Summary */}
                    <div className="mb-3">
                      <p className="text-sm text-slate-600 mb-2">
                        Chi tiết: {batch.items_count} khoản ({batch.verified_count} đã xác nhận, {batch.unverified_count} chờ xử lý)
                      </p>
                      <div className="space-y-1">
                        {batch.items.slice(0, 3).map((item, idx) => (
                          <div key={idx} className="flex justify-between text-sm">
                            <span className="text-slate-600">
                              {item.is_verified ? '✅' : '⏳'} {item.hui_group_name} - Kỳ {item.cycle_number}
                            </span>
                            <span className="font-mono">{formatVND(item.amount)}</span>
                          </div>
                        ))}
                        {batch.items.length > 3 && (
                          <p className="text-xs text-slate-500">...và {batch.items.length - 3} khoản khác</p>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewDetail(batch.id)}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        Chi tiết
                      </Button>
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700"
                        onClick={() => openResolveModal(batch)}
                      >
                        <Check className="h-4 w-4 mr-1" />
                        Xử lý
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* All Today's Batches */}
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="font-heading">Batch hôm nay</CardTitle>
            <CardDescription>
              Danh sách các QR thanh toán tổng đã tạo hôm nay
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-sky-500" />
              </div>
            ) : batches.length > 0 ? (
              <div className="space-y-3">
                {batches.map((batch) => (
                  <div
                    key={batch.id}
                    className="p-4 bg-white rounded-lg border hover:border-sky-300 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="p-2 bg-slate-100 rounded-lg">
                          <Package className="h-5 w-5 text-slate-600" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">{batch.member_name}</p>
                          <p className="text-sm text-slate-500">{batch.member_phone}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="font-mono font-bold text-slate-900">{formatVND(batch.total_amount)}</p>
                          <p className="text-xs text-slate-500">{batch.items_count} khoản</p>
                        </div>
                        {getStatusBadge(batch.status)}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewDetail(batch.id)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-slate-500">
                <Package className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                <p>Chưa có batch nào hôm nay</p>
                <p className="text-sm mt-1">Tạo QR tổng cho member để bắt đầu</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create Batch Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="font-heading flex items-center gap-2">
              <QrCode className="h-5 w-5 text-sky-600" />
              Tạo QR thanh toán tổng
            </DialogTitle>
            <DialogDescription>
              Gom tất cả khoản cần đóng hôm nay của member thành 1 QR
            </DialogDescription>
          </DialogHeader>

          {!newBatch ? (
            <div className="space-y-4 flex-1 overflow-hidden flex flex-col">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Tìm theo tên hoặc SĐT..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* Member List */}
              <div className="flex-1 overflow-y-auto space-y-2 max-h-[400px]">
                {filteredMembers.map((member) => (
                  <div
                    key={member.id}
                    className={`p-3 rounded-lg border cursor-pointer transition-all ${selectedMember?.id === member.id
                        ? 'border-sky-500 bg-sky-50 ring-2 ring-sky-200'
                        : 'border-slate-200 hover:border-sky-300'
                      }`}
                    onClick={() => setSelectedMember(member)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${selectedMember?.id === member.id ? 'bg-sky-500 text-white' : 'bg-slate-100 text-slate-600'
                          }`}>
                          {member.name?.charAt(0) || 'U'}
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">{member.name}</p>
                          <p className="text-sm text-slate-500">{member.phone}</p>
                        </div>
                      </div>
                      {selectedMember?.id === member.id && (
                        <CheckCircle className="h-5 w-5 text-sky-500" />
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setCreateModalOpen(false)}>
                  Hủy
                </Button>
                <Button
                  onClick={handleCreateBatch}
                  disabled={!selectedMember || creatingBatch}
                  className="bg-sky-500 hover:bg-sky-600"
                >
                  {creatingBatch ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Đang tạo...
                    </>
                  ) : (
                    <>
                      <QrCode className="h-4 w-4 mr-2" />
                      Tạo QR tổng
                    </>
                  )}
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Success - Show batch details */}
              <div className="text-center py-4">
                <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="h-8 w-8 text-emerald-600" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">Tạo batch thành công!</h3>
                <p className="text-slate-500">Gửi QR này cho {newBatch.member_name}</p>
              </div>

              {/* Batch Info */}
              <div className="p-4 bg-sky-50 rounded-lg border border-sky-200">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-sm text-sky-700">Mã batch:</span>
                  <span className="font-mono font-bold text-sky-900">{newBatch.batch_code}</span>
                </div>
                <div className="flex justify-between items-center mb-3">
                  <span className="text-sm text-sky-700">Tổng tiền:</span>
                  <span className="font-mono font-bold text-2xl text-sky-900">{formatVND(newBatch.total_amount)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-sky-700">Số khoản:</span>
                  <span className="font-medium text-sky-900">{newBatch.items_count} khoản</span>
                </div>
              </div>

              {/* QR Code */}
              {newBatch.qr_url && (
                <div className="text-center">
                  <p className="text-sm text-slate-600 mb-2">QR Code thanh toán</p>
                  <img
                    src={newBatch.qr_url}
                    alt="QR Code"
                    className="w-64 h-64 mx-auto border rounded-lg"
                  />
                </div>
              )}

              {/* Items Detail */}
              <div className="border rounded-lg p-3">
                <p className="text-sm font-medium text-slate-700 mb-2">Chi tiết các khoản:</p>
                <div className="space-y-2 max-h-[200px] overflow-y-auto">
                  {newBatch.items?.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-sm p-2 bg-slate-50 rounded">
                      <span className="text-slate-600">{item.hui_group_name} - Kỳ {item.cycle_number}</span>
                      <span className="font-mono">{formatVND(item.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <DialogFooter>
                <Button onClick={() => setCreateModalOpen(false)} className="w-full">
                  Đóng
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Resolve Batch Modal */}
      <Dialog open={resolveModalOpen} onOpenChange={setResolveModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="font-heading flex items-center gap-2 text-amber-700">
              <AlertTriangle className="h-5 w-5" />
              Xử lý batch cần kiểm tra
            </DialogTitle>
          </DialogHeader>

          {selectedBatch && (
            <div className="space-y-4 flex-1 overflow-y-auto">
              {/* Batch Summary */}
              <div className="p-4 bg-slate-50 rounded-lg">
                <div className="flex justify-between mb-2">
                  <span className="text-slate-600">Thành viên:</span>
                  <span className="font-medium">{selectedBatch.member_name} ({selectedBatch.member_phone})</span>
                </div>
                <div className="grid grid-cols-3 gap-4 mt-3">
                  <div className="text-center p-2 bg-white rounded border">
                    <p className="text-xs text-slate-500">Cần đóng</p>
                    <p className="font-mono font-bold">{formatVND(selectedBatch.total_amount)}</p>
                  </div>
                  <div className="text-center p-2 bg-emerald-50 rounded border border-emerald-200">
                    <p className="text-xs text-emerald-600">Đã nhận</p>
                    <p className="font-mono font-bold text-emerald-700">{formatVND(selectedBatch.received_amount)}</p>
                  </div>
                  <div className={`text-center p-2 rounded border ${selectedBatch.difference < 0 ? 'bg-red-50 border-red-200' : 'bg-orange-50 border-orange-200'
                    }`}>
                    <p className={`text-xs ${selectedBatch.difference < 0 ? 'text-red-600' : 'text-orange-600'}`}>
                      Chênh lệch
                    </p>
                    <p className={`font-mono font-bold ${selectedBatch.difference < 0 ? 'text-red-700' : 'text-orange-700'}`}>
                      {selectedBatch.difference < 0 ? '-' : '+'}{formatVND(Math.abs(selectedBatch.difference))}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Selection */}
              <div className="space-y-3">
                <p className="text-sm font-medium text-slate-700">Chọn cách xử lý:</p>

                <div
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${resolveAction === 'verify_all' ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 hover:border-emerald-300'
                    }`}
                  onClick={() => setResolveAction('verify_all')}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${resolveAction === 'verify_all' ? 'border-emerald-500 bg-emerald-500' : 'border-slate-300'
                      }`}>
                      {resolveAction === 'verify_all' && <Check className="h-3 w-3 text-white" />}
                    </div>
                    <div>
                      <p className="font-medium text-slate-900">Xác nhận tất cả</p>
                      <p className="text-sm text-slate-500">Đánh dấu tất cả {selectedBatch.items_count} khoản đã thanh toán</p>
                    </div>
                  </div>
                </div>

                <div
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${resolveAction === 'verify_partial' ? 'border-orange-500 bg-orange-50' : 'border-slate-200 hover:border-orange-300'
                    }`}
                  onClick={() => setResolveAction('verify_partial')}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${resolveAction === 'verify_partial' ? 'border-orange-500 bg-orange-500' : 'border-slate-300'
                      }`}>
                      {resolveAction === 'verify_partial' && <Check className="h-3 w-3 text-white" />}
                    </div>
                    <div>
                      <p className="font-medium text-slate-900">Xác nhận một phần</p>
                      <p className="text-sm text-slate-500">Chỉ xác nhận các khoản được chọn bên dưới</p>
                    </div>
                  </div>
                </div>

                <div
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${resolveAction === 'reject' ? 'border-red-500 bg-red-50' : 'border-slate-200 hover:border-red-300'
                    }`}
                  onClick={() => setResolveAction('reject')}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${resolveAction === 'reject' ? 'border-red-500 bg-red-500' : 'border-slate-300'
                      }`}>
                      {resolveAction === 'reject' && <Check className="h-3 w-3 text-white" />}
                    </div>
                    <div>
                      <p className="font-medium text-slate-900">Từ chối / Hoàn tiền</p>
                      <p className="text-sm text-slate-500">Không xác nhận batch này, ghi chú lý do</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Items Selection (for verify_partial) */}
              {resolveAction === 'verify_partial' && (
                <div className="border rounded-lg p-3">
                  <p className="text-sm font-medium text-slate-700 mb-2">Chọn khoản cần xác nhận:</p>
                  <div className="space-y-2 max-h-[200px] overflow-y-auto">
                    {selectedBatch.items?.map((item) => (
                      <div
                        key={item.id}
                        className={`flex items-center gap-3 p-2 rounded cursor-pointer transition-all ${selectedItems.includes(item.id) ? 'bg-emerald-50' : 'bg-slate-50 hover:bg-slate-100'
                          }`}
                        onClick={() => {
                          if (selectedItems.includes(item.id)) {
                            setSelectedItems(selectedItems.filter(id => id !== item.id));
                          } else {
                            setSelectedItems([...selectedItems, item.id]);
                          }
                        }}
                      >
                        <Checkbox checked={selectedItems.includes(item.id)} />
                        <div className="flex-1">
                          <span className="text-sm text-slate-700">{item.hui_group_name} - Kỳ {item.cycle_number}</span>
                        </div>
                        <span className="font-mono text-sm">{formatVND(item.amount)}</span>
                      </div>
                    ))}
                  </div>
                  {selectedItems.length > 0 && (
                    <div className="mt-2 pt-2 border-t flex justify-between">
                      <span className="text-sm text-slate-600">Tổng đã chọn:</span>
                      <span className="font-mono font-bold">
                        {formatVND(selectedBatch.items?.filter(i => selectedItems.includes(i.id)).reduce((sum, i) => sum + i.amount, 0) || 0)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Note */}
              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block">
                  Ghi chú (tùy chọn)
                </label>
                <Textarea
                  value={resolveNote}
                  onChange={(e) => setResolveNote(e.target.value)}
                  placeholder="Ghi chú lý do xử lý..."
                  rows={2}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setResolveModalOpen(false)}>
              Hủy
            </Button>
            <Button
              onClick={handleResolve}
              disabled={resolving}
              className={
                resolveAction === 'verify_all' ? 'bg-emerald-600 hover:bg-emerald-700' :
                  resolveAction === 'verify_partial' ? 'bg-orange-600 hover:bg-orange-700' :
                    'bg-red-600 hover:bg-red-700'
              }
            >
              {resolving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Đang xử lý...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4 mr-2" />
                  {resolveAction === 'verify_all' ? 'Xác nhận tất cả' :
                    resolveAction === 'verify_partial' ? `Xác nhận ${selectedItems.length} khoản` :
                      'Từ chối batch'}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Modal */}
      <Dialog open={detailModalOpen} onOpenChange={setDetailModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading">Chi tiết Batch</DialogTitle>
          </DialogHeader>

          {detailBatch && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-lg">
                <div className="flex justify-between mb-2">
                  <span className="text-slate-600">Mã batch:</span>
                  <span className="font-mono">{detailBatch.batch_code}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-slate-600">Thành viên:</span>
                  <span className="font-medium">{detailBatch.member_name}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-slate-600">Ngày:</span>
                  <span>{formatDate(detailBatch.batch_date)}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-slate-600">Trạng thái:</span>
                  {getStatusBadge(detailBatch.status)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-sky-50 rounded-lg border border-sky-200 text-center">
                  <p className="text-xs text-sky-600">Tổng tiền</p>
                  <p className="font-mono font-bold text-lg text-sky-900">{formatVND(detailBatch.total_amount)}</p>
                </div>
                <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-center">
                  <p className="text-xs text-emerald-600">Đã nhận</p>
                  <p className="font-mono font-bold text-lg text-emerald-900">{formatVND(detailBatch.received_amount)}</p>
                </div>
              </div>

              {detailBatch.qr_url && (
                <div className="text-center">
                  <img src={detailBatch.qr_url} alt="QR" className="w-48 h-48 mx-auto border rounded-lg" />
                </div>
              )}

              <div className="border rounded-lg p-3">
                <p className="text-sm font-medium text-slate-700 mb-2">Chi tiết khoản thanh toán:</p>
                <div className="space-y-2 max-h-[200px] overflow-y-auto">
                  {detailBatch.items?.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-sm p-2 bg-slate-50 rounded">
                      <span className="text-slate-600">
                        {item.is_verified ? '✅' : '⏳'} {item.hui_group_name} - Kỳ {item.cycle_number}
                      </span>
                      <span className="font-mono">{formatVND(item.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {detailBatch.resolution_note && (
                <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                  <p className="text-sm font-medium text-yellow-800">Ghi chú xử lý:</p>
                  <p className="text-sm text-yellow-700">{detailBatch.resolution_note}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default BatchPayments;
