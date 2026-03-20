import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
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
  Send,
  Check,
  X,
  Search,
  Eye,
  Loader2,
  Banknote,
  MessageCircle,
  AlertCircle,
  ChevronRight,
  Calendar,
  History,
  Settings,
  Building2,
  Filter,
  ExternalLink,
  Download
} from 'lucide-react';
import { toast } from 'sonner';

const BillManagement = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [billData, setBillData] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all'); // all, pending, sent, no_telegram
  
  // Send states
  const [sendingAll, setSendingAll] = useState(false);
  const [sendingFor, setSendingFor] = useState(null);
  
  // Detail modal
  const [detailModal, setDetailModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  
  // Bank config modal
  const [bankConfigModal, setBankConfigModal] = useState(false);
  const [bankConfig, setBankConfig] = useState(null);
  const [savingConfig, setSavingConfig] = useState(false);
  const [bankForm, setBankForm] = useState({
    bank_name: '',
    account_number: '',
    account_name: ''
  });
  
  // History tab
  const [historyData, setHistoryData] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  
  // Batches need review
  const [reviewBatches, setReviewBatches] = useState([]);
  
  // Verify payment state
  const [verifyingMember, setVerifyingMember] = useState(null);

  // Fetch today's bills
  const fetchBills = useCallback(async () => {
    setLoading(true);
    try {
      const [billsRes, reviewRes, bankRes] = await Promise.all([
        api.get('/bills/today'),
        api.get('/batches/review'),
        api.get('/settings/bank')
      ]);
      
      setBillData(billsRes.data);
      setReviewBatches(reviewRes.data.batches || []);
      setBankConfig(bankRes.data.config);
      
      if (bankRes.data.config) {
        setBankForm({
          bank_name: bankRes.data.config.bank_name || '',
          account_number: bankRes.data.config.account_number || '',
          account_name: bankRes.data.config.account_name || ''
        });
      }
    } catch (error) {
      console.error('Error fetching bills:', error);
      toast.error('Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch history
  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const response = await api.get('/bills/history');
      setHistoryData(response.data.history || []);
    } catch (error) {
      console.error('Error fetching history:', error);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    fetchBills();
  }, [fetchBills]);

  // Send bill for one member
  const handleSendBill = async (memberId, memberName) => {
    setSendingFor(memberId);
    try {
      const response = await api.post(`/bills/send/${memberId}`);
      if (response.data.success) {
        toast.success(`Đã gửi bill cho ${memberName}`);
        fetchBills();
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Không thể gửi bill');
    } finally {
      setSendingFor(null);
    }
  };

  // Send all bills
  const handleSendAllBills = async () => {
    setSendingAll(true);
    try {
      const response = await api.post('/bills/send-all');
      if (response.data.success) {
        const r = response.data.results;
        toast.success(
          `Đã gửi ${r.sent}/${r.total} bill (${r.no_telegram} chưa liên kết TG)`,
          { duration: 5000 }
        );
        fetchBills();
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Không thể gửi bill');
    } finally {
      setSendingAll(false);
    }
  };

  // Save bank config
  const handleSaveBankConfig = async () => {
    if (!bankForm.bank_name || !bankForm.account_number) {
      toast.error('Vui lòng nhập đủ thông tin ngân hàng');
      return;
    }
    
    setSavingConfig(true);
    try {
      await api.post('/settings/bank', bankForm);
      toast.success('Đã lưu cấu hình ngân hàng');
      setBankConfigModal(false);
      fetchBills();
    } catch (error) {
      toast.error('Không thể lưu cấu hình');
    } finally {
      setSavingConfig(false);
    }
  };

  // Quick verify all payments for a member
  const handleQuickVerify = async (member) => {
    setVerifyingMember(member.member_id);
    try {
      // Use verify-by-membership API for all items
      let successCount = 0;
      for (const item of member.items) {
        try {
          await api.post('/payments/verify-by-membership', { 
            membership_id: item.membership_id,
            schedule_id: item.schedule_id,
            note: 'Xác nhận nhanh từ trang thanh toán'
          });
          successCount++;
        } catch (err) {
          console.error(`Failed to verify for membership ${item.membership_id}:`, err);
        }
      }
      
      if (successCount > 0) {
        toast.success(`Đã xác nhận ${successCount}/${member.items.length} khoản cho ${member.member_name}`);
        fetchBills(); // Refresh data
      } else {
        toast.error('Không thể xác nhận thanh toán');
      }
    } catch (error) {
      console.error('Error verifying payments:', error);
      toast.error(error.response?.data?.detail || 'Không thể xác nhận');
    } finally {
      setVerifyingMember(null);
    }
  };

  // Verify single item
  const [verifyingItem, setVerifyingItem] = useState(null);
  
  const handleVerifySingleItem = async (item, memberName) => {
    setVerifyingItem(item.membership_id);
    try {
      await api.post('/payments/verify-by-membership', { 
        membership_id: item.membership_id,
        schedule_id: item.schedule_id,
        note: 'Xác nhận từ chi tiết thanh toán'
      });
      toast.success(`Đã xác nhận ${item.hui_group_name} cho ${memberName}`);
      fetchBills();
      // Update selected member data
      if (selectedMember) {
        const updatedItems = selectedMember.items.map(i => 
          i.membership_id === item.membership_id ? { ...i, verified: true } : i
        );
        setSelectedMember({ ...selectedMember, items: updatedItems });
      }
    } catch (error) {
      console.error('Error verifying item:', error);
      toast.error(error.response?.data?.detail || 'Không thể xác nhận');
    } finally {
      setVerifyingItem(null);
    }
  };

  // Download PDF bill for a member
  const [downloadingPdf, setDownloadingPdf] = useState(null);
  
  const handleDownloadPdf = async (memberId, memberName) => {
    setDownloadingPdf(memberId);
    try {
      const response = await api.get(`/pdf/member-bills/${memberId}`, {
        responseType: 'blob'
      });
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      
      // Get filename from content-disposition header or use default
      const contentDisposition = response.headers['content-disposition'];
      let filename = `Bill_${memberName}.pdf`;
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
        if (filenameMatch && filenameMatch[1]) {
          filename = filenameMatch[1].replace(/['"]/g, '');
        }
      }
      
      // Check if it's a zip file
      if (response.data.type === 'application/zip') {
        filename = filename.replace('.pdf', '.zip');
      }
      
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      toast.success(`Đã tải bill cho ${memberName}`);
    } catch (error) {
      console.error('Error downloading PDF:', error);
      toast.error(error.response?.data?.detail || 'Không thể tải bill PDF');
    } finally {
      setDownloadingPdf(null);
    }
  };

  // View member detail
  const handleViewDetail = (member) => {
    setSelectedMember(member);
    setDetailModal(true);
  };

  // Filter members
  const filteredMembers = billData?.members?.filter(m => {
    // Search filter
    const matchSearch = !searchTerm || 
      m.member_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.member_phone?.includes(searchTerm);
    
    // Status filter
    let matchStatus = true;
    if (filterStatus === 'pending') matchStatus = !m.bill_sent;
    if (filterStatus === 'sent') matchStatus = m.bill_sent;
    if (filterStatus === 'no_telegram') matchStatus = !m.telegram_linked;
    
    return matchSearch && matchStatus;
  }) || [];

  // Get status badge
  const getStatusBadge = (member) => {
    if (member.bill_sent) {
      return <Badge className="bg-emerald-100 text-emerald-800"><CheckCircle className="h-3 w-3 mr-1" />Đã gửi</Badge>;
    }
    if (!member.telegram_linked) {
      return <Badge className="bg-orange-100 text-orange-800"><AlertCircle className="h-3 w-3 mr-1" />Chưa liên kết TG</Badge>;
    }
    return <Badge className="bg-yellow-100 text-yellow-800"><Clock className="h-3 w-3 mr-1" />Chờ gửi</Badge>;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-slate-900 tracking-tight">
              Quản lý Thanh toán
            </h1>
            <p className="text-slate-600 mt-1">
              Gửi bill, theo dõi và xử lý thanh toán hôm nay
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={fetchBills} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Làm mới
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setBankConfigModal(true)}
            >
              <Building2 className="h-4 w-4 mr-2" />
              Số TK chung
            </Button>
          </div>
        </div>

        <Tabs defaultValue="today" className="space-y-4">
          <TabsList>
            <TabsTrigger value="today" className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Hôm nay
              {billData?.summary?.total_members > 0 && (
                <Badge variant="secondary" className="ml-1">{billData.summary.total_members}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="review" className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Cần xử lý
              {reviewBatches.length > 0 && (
                <Badge className="bg-red-100 text-red-800 ml-1">{reviewBatches.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2" onClick={fetchHistory}>
              <History className="h-4 w-4" />
              Lịch sử
            </TabsTrigger>
          </TabsList>

          {/* TODAY TAB */}
          <TabsContent value="today" className="space-y-4">
            {/* Summary Stats */}
            {billData?.summary && (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <Card className="border-slate-200">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-slate-100 rounded-lg">
                        <Users className="h-5 w-5 text-slate-600" />
                      </div>
                      <div>
                        <p className="text-2xl font-mono font-bold">{billData.summary.total_members}</p>
                        <p className="text-xs text-slate-500">Thành viên</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className="border-sky-200 bg-sky-50/50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-sky-100 rounded-lg">
                        <Banknote className="h-5 w-5 text-sky-600" />
                      </div>
                      <div>
                        <p className="text-lg font-mono font-bold text-sky-700">{formatVND(billData.summary.total_amount)}</p>
                        <p className="text-xs text-sky-600">Tổng cần thu</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className="border-emerald-200 bg-emerald-50/50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-emerald-100 rounded-lg">
                        <MessageCircle className="h-5 w-5 text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-2xl font-mono font-bold text-emerald-700">{billData.summary.with_telegram}</p>
                        <p className="text-xs text-emerald-600">Có Telegram</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className="border-orange-200 bg-orange-50/50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-orange-100 rounded-lg">
                        <AlertCircle className="h-5 w-5 text-orange-600" />
                      </div>
                      <div>
                        <p className="text-2xl font-mono font-bold text-orange-700">{billData.summary.without_telegram}</p>
                        <p className="text-xs text-orange-600">Chưa liên kết</p>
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
                        <p className="text-2xl font-mono font-bold text-yellow-700">{billData.summary.bills_pending}</p>
                        <p className="text-xs text-yellow-600">Chờ gửi bill</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Quick Actions */}
            {billData?.summary?.bills_pending > 0 && (
              <Card className="border-sky-200 bg-gradient-to-r from-sky-50 to-emerald-50">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Send className="h-6 w-6 text-sky-600" />
                      <div>
                        <p className="font-semibold text-slate-900">Gửi Bill hàng loạt</p>
                        <p className="text-sm text-slate-600">
                          {billData.summary.bills_pending} member chờ gửi (tự động: 1 hụi = QR đơn, nhiều hụi = QR tổng)
                        </p>
                      </div>
                    </div>
                    <Button
                      onClick={handleSendAllBills}
                      disabled={sendingAll}
                      className="bg-sky-600 hover:bg-sky-700"
                    >
                      {sendingAll ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Đang gửi...
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4 mr-2" />
                          Gửi tất cả ({billData.summary.bills_pending})
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Filter & Search */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Tìm theo tên hoặc SĐT..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex gap-2">
                {['all', 'pending', 'sent', 'no_telegram'].map(status => (
                  <Button
                    key={status}
                    variant={filterStatus === status ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setFilterStatus(status)}
                    className={filterStatus === status ? 'bg-sky-600' : ''}
                  >
                    {status === 'all' && 'Tất cả'}
                    {status === 'pending' && 'Chờ gửi'}
                    {status === 'sent' && 'Đã gửi'}
                    {status === 'no_telegram' && 'Chưa TG'}
                  </Button>
                ))}
              </div>
            </div>

            {/* Members List */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Danh sách thanh toán</CardTitle>
                <CardDescription>
                  {filteredMembers.length} thành viên
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-sky-500" />
                  </div>
                ) : filteredMembers.length === 0 ? (
                  <div className="text-center py-12 text-slate-500">
                    <CheckCircle className="h-12 w-12 mx-auto mb-3 text-emerald-400" />
                    <p>Không có thành viên nào cần đóng hôm nay</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredMembers.map((member) => (
                      <div
                        key={member.member_id}
                        className={`p-4 rounded-lg border transition-colors ${
                          member.bill_sent 
                            ? 'bg-emerald-50/50 border-emerald-200' 
                            : !member.telegram_linked
                              ? 'bg-orange-50/50 border-orange-200'
                              : 'bg-white border-slate-200 hover:border-sky-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                              member.telegram_linked ? 'bg-sky-100 text-sky-700' : 'bg-orange-100 text-orange-700'
                            }`}>
                              {member.telegram_linked ? (
                                <MessageCircle className="h-5 w-5" />
                              ) : (
                                <AlertCircle className="h-5 w-5" />
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-medium text-slate-900">{member.member_name}</p>
                                {getStatusBadge(member)}
                              </div>
                              <div className="flex items-center gap-3 text-sm text-slate-500">
                                <span className="flex items-center gap-1">
                                  <Phone className="h-3 w-3" />
                                  {member.member_phone}
                                </span>
                                <span>•</span>
                                <span>{member.items_count} dây hụi</span>
                                <span>•</span>
                                <Badge variant="outline" className="text-xs">
                                  {member.bill_type === 'single' ? 'QR đơn' : 'QR tổng'}
                                </Badge>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <p className="font-mono font-bold text-lg text-slate-900">
                                {formatVND(member.total_amount)}
                              </p>
                              {member.last_sent_at && (
                                <p className="text-xs text-slate-500">
                                  Gửi lúc {new Date(member.last_sent_at).toLocaleTimeString('vi-VN')}
                                </p>
                              )}
                            </div>
                            
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleViewDetail(member)}
                                title="Xem chi tiết"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              
                              {/* Download PDF button */}
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100"
                                onClick={() => handleDownloadPdf(member.member_id, member.member_name)}
                                disabled={downloadingPdf === member.member_id}
                                title="Tải bill PDF"
                              >
                                {downloadingPdf === member.member_id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Download className="h-4 w-4" />
                                )}
                              </Button>
                              
                              {/* Quick verify button - Đã nhận thanh toán */}
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                onClick={() => handleQuickVerify(member)}
                                disabled={verifyingMember === member.member_id}
                                title="Đánh dấu đã nhận thanh toán"
                              >
                                {verifyingMember === member.member_id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Check className="h-4 w-4" />
                                )}
                              </Button>
                              
                              {!member.bill_sent && member.telegram_linked && (
                                <Button
                                  size="sm"
                                  className="bg-sky-600 hover:bg-sky-700"
                                  onClick={() => handleSendBill(member.member_id, member.member_name)}
                                  disabled={sendingFor === member.member_id}
                                  title="Gửi bill qua Telegram"
                                >
                                  {sendingFor === member.member_id ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <Send className="h-4 w-4" />
                                  )}
                                </Button>
                              )}
                              
                              {member.bill_sent && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="border-emerald-300 text-emerald-700"
                                  onClick={() => handleSendBill(member.member_id, member.member_name)}
                                  disabled={sendingFor === member.member_id}
                                  title="Gửi lại"
                                >
                                  {sendingFor === member.member_id ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <RefreshCw className="h-4 w-4" />
                                  )}
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* REVIEW TAB */}
          <TabsContent value="review" className="space-y-4">
            {reviewBatches.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-slate-500">
                  <CheckCircle className="h-12 w-12 mx-auto mb-3 text-emerald-400" />
                  <p>Không có batch nào cần xử lý</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {reviewBatches.map((batch) => (
                  <Card key={batch.id} className="border-red-200 bg-red-50/30">
                    <CardContent className="p-4">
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
                      
                      <div className="grid grid-cols-3 gap-4 mb-3 p-3 bg-white rounded-lg">
                        <div className="text-center">
                          <p className="text-xs text-slate-500">Cần đóng</p>
                          <p className="font-mono font-bold">{formatVND(batch.total_amount)}</p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-slate-500">Đã nhận</p>
                          <p className="font-mono font-bold text-emerald-600">{formatVND(batch.received_amount)}</p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-slate-500">Chênh lệch</p>
                          <p className={`font-mono font-bold ${batch.difference < 0 ? 'text-red-600' : 'text-orange-600'}`}>
                            {batch.difference < 0 ? '-' : '+'}{formatVND(Math.abs(batch.difference))}
                          </p>
                        </div>
                      </div>
                      
                      <p className="text-sm text-slate-600 mb-2">{batch.situation_detail}</p>
                      <p className="text-xs text-slate-500">{batch.suggestion}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* HISTORY TAB */}
          <TabsContent value="history" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Lịch sử gửi bill</CardTitle>
              </CardHeader>
              <CardContent>
                {loadingHistory ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-sky-500" />
                  </div>
                ) : historyData.length === 0 ? (
                  <div className="text-center py-12 text-slate-500">
                    <History className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                    <p>Chưa có lịch sử gửi bill</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {historyData.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            item.status === 'sent' ? 'bg-emerald-100' : 
                            item.status === 'no_telegram' ? 'bg-orange-100' : 'bg-red-100'
                          }`}>
                            {item.status === 'sent' ? (
                              <CheckCircle className="h-4 w-4 text-emerald-600" />
                            ) : item.status === 'no_telegram' ? (
                              <AlertCircle className="h-4 w-4 text-orange-600" />
                            ) : (
                              <X className="h-4 w-4 text-red-600" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-slate-900">{item.member_name}</p>
                            <p className="text-xs text-slate-500">
                              {item.bill_date} • {item.bill_type === 'single' ? 'QR đơn' : 'QR tổng'} • {item.items_count} dây hụi
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-mono font-bold">{formatVND(item.total_amount)}</p>
                          <p className="text-xs text-slate-500">
                            {item.sent_at ? new Date(item.sent_at).toLocaleString('vi-VN') : '-'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Detail Modal */}
      <Dialog open={detailModal} onOpenChange={setDetailModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Chi tiết thanh toán</DialogTitle>
          </DialogHeader>
          
          {selectedMember && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                    selectedMember.telegram_linked ? 'bg-sky-100 text-sky-700' : 'bg-orange-100 text-orange-700'
                  }`}>
                    {selectedMember.member_name?.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-lg">{selectedMember.member_name}</p>
                    <p className="text-slate-500">{selectedMember.member_phone}</p>
                  </div>
                </div>
                
                <div className="flex gap-2">
                  {getStatusBadge(selectedMember)}
                  <Badge variant="outline">
                    {selectedMember.bill_type === 'single' ? 'QR đơn' : 'QR tổng'}
                  </Badge>
                </div>
              </div>
              
              <div className="p-4 bg-sky-50 rounded-lg border border-sky-200">
                <p className="text-sm text-sky-700 mb-1">Tổng cần đóng</p>
                <p className="text-2xl font-mono font-bold text-sky-900">
                  {formatVND(selectedMember.total_amount)}
                </p>
              </div>
              
              <div>
                <p className="text-sm font-medium text-slate-700 mb-2">
                  Chi tiết {selectedMember.items_count} dây hụi:
                </p>
                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                  {selectedMember.items?.map((item, idx) => (
                    <div key={idx} className={`p-3 rounded-lg border ${item.verified ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <button 
                              className="font-medium text-sky-700 hover:text-sky-900 hover:underline flex items-center gap-1"
                              onClick={() => {
                                setDetailModal(false);
                                navigate(`/hui-groups/${item.hui_group_id}`);
                              }}
                              title="Xem chi tiết dây hụi"
                            >
                              {item.hui_group_name}
                              <ExternalLink className="h-3 w-3" />
                            </button>
                            {item.verified && (
                              <Badge className="bg-emerald-100 text-emerald-700 text-xs">
                                <Check className="h-3 w-3 mr-1" />Đã nhận
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-slate-500">
                            Kỳ {item.cycle_number}/{item.total_cycles}
                            {item.slot_count > 1 && ` • ${item.slot_count} chân`}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <p className="font-mono font-bold">{formatVND(item.amount)}</p>
                          {!item.verified && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              onClick={() => handleVerifySingleItem(item, selectedMember.member_name)}
                              disabled={verifyingItem === item.membership_id}
                              title="Xác nhận đã nhận"
                            >
                              {verifyingItem === item.membership_id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Check className="h-4 w-4" />
                              )}
                            </Button>
                          )}
                        </div>
                      </div>
                      {item.payment_code && (
                        <p className="text-xs text-slate-500 mt-1">
                          Mã: <code className="bg-slate-100 px-1 rounded">{item.payment_code}</code>
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setDetailModal(false)}>
              Đóng
            </Button>
            {selectedMember && (
              <Button 
                variant="outline"
                className="border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100"
                onClick={() => handleDownloadPdf(selectedMember.member_id, selectedMember.member_name)}
                disabled={downloadingPdf === selectedMember.member_id}
              >
                {downloadingPdf === selectedMember.member_id ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Download className="h-4 w-4 mr-2" />
                )}
                Tải PDF
              </Button>
            )}
            {selectedMember && (
              <Button 
                className="bg-emerald-600 hover:bg-emerald-700"
                onClick={() => handleQuickVerify(selectedMember)}
                disabled={verifyingMember === selectedMember.member_id}
              >
                {verifyingMember === selectedMember.member_id ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Check className="h-4 w-4 mr-2" />
                )}
                Xác nhận tất cả
              </Button>
            )}
            {selectedMember && !selectedMember.bill_sent && selectedMember.telegram_linked && (
              <Button 
                className="bg-sky-600 hover:bg-sky-700"
                onClick={() => {
                  handleSendBill(selectedMember.member_id, selectedMember.member_name);
                  setDetailModal(false);
                }}
              >
                <Send className="h-4 w-4 mr-2" />
                Gửi Bill
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bank Config Modal */}
      <Dialog open={bankConfigModal} onOpenChange={setBankConfigModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-sky-600" />
              Cấu hình số TK chung
            </DialogTitle>
            <DialogDescription>
              Số tài khoản này sẽ được dùng cho tất cả QR thanh toán
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">
                Ngân hàng <span className="text-red-500">*</span>
              </label>
              <Input
                value={bankForm.bank_name}
                onChange={(e) => setBankForm({...bankForm, bank_name: e.target.value})}
                placeholder="VD: Vietcombank, MB Bank, Techcombank..."
              />
            </div>
            
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">
                Số tài khoản <span className="text-red-500">*</span>
              </label>
              <Input
                value={bankForm.account_number}
                onChange={(e) => setBankForm({...bankForm, account_number: e.target.value})}
                placeholder="VD: 0123456789"
              />
            </div>
            
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">
                Tên chủ TK
              </label>
              <Input
                value={bankForm.account_name}
                onChange={(e) => setBankForm({...bankForm, account_name: e.target.value})}
                placeholder="VD: NGUYEN VAN A"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setBankConfigModal(false)}>
              Hủy
            </Button>
            <Button 
              onClick={handleSaveBankConfig}
              disabled={savingConfig}
              className="bg-sky-600 hover:bg-sky-700"
            >
              {savingConfig ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Check className="h-4 w-4 mr-2" />
              )}
              Lưu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default BillManagement;
