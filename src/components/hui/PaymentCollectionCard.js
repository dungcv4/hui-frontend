import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../ui/dialog';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { formatVND, formatDate, getPaymentStatusColor, getPaymentStatusLabel } from '../../utils/formatters';
import { 
  CheckCircle, 
  Clock, 
  XCircle, 
  QrCode, 
  DollarSign, 
  Copy,
  Send,
  AlertTriangle,
  Phone,
  Download,
  Edit,
  Save,
  FileText,
  Loader2
} from 'lucide-react';
import api from '../../services/api';
import { toast } from 'sonner';

// Danh sách ngân hàng phổ biến
const BANKS = [
  { code: 'MB', name: 'MB Bank' },
  { code: 'VCB', name: 'Vietcombank' },
  { code: 'TCB', name: 'Techcombank' },
  { code: 'BIDV', name: 'BIDV' },
  { code: 'CTG', name: 'Vietinbank' },
  { code: 'ACB', name: 'ACB' },
  { code: 'VPB', name: 'VPBank' },
  { code: 'TPB', name: 'TPBank' },
  { code: 'STB', name: 'Sacombank' },
  { code: 'HDB', name: 'HDBank' },
  { code: 'OCB', name: 'OCB' },
  { code: 'MSB', name: 'MSB' },
  { code: 'VIB', name: 'VIB' },
  { code: 'SHB', name: 'SHB' },
  { code: 'EIB', name: 'Eximbank' },
  { code: 'LPB', name: 'LienVietPostBank' },
  { code: 'AGR', name: 'Agribank' },
];

const PaymentCollectionCard = ({ schedule, payments, members, groupInfo, onUpdate }) => {
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [qrInfo, setQrInfo] = useState(null);
  const [qrLoading, setQrLoading] = useState(false);
  
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [verifyNote, setVerifyNote] = useState('');
  const [loading, setLoading] = useState(false);

  // Bank info edit
  const [editBankOpen, setEditBankOpen] = useState(false);
  const [bankForm, setBankForm] = useState({
    bank_name: '',
    bank_account_number: '',
    bank_account_name: ''
  });
  const [savingBank, setSavingBank] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(null); // Track which payment is downloading

  const getMemberInfo = (membershipId) => {
    return members.find(m => m.id === membershipId);
  };

  const handleDownloadPdf = async (membership) => {
    const memberId = membership?.member?.id;
    if (!memberId || !groupInfo?.id) {
      toast.error('Không thể tải PDF - thiếu thông tin');
      return;
    }
    
    setDownloadingPdf(memberId);
    try {
      // Use fetch instead of axios for blob download to avoid interceptor issues
      const token = localStorage.getItem('token');
      const baseUrl = process.env.REACT_APP_BACKEND_URL;
      
      const response = await fetch(`${baseUrl}/api/pdf/bill/${groupInfo.id}/${memberId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Không thể tải PDF');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      // Extract filename from response headers or create default
      const contentDisposition = response.headers.get('content-disposition');
      let filename = `Bill_${groupInfo.name}_${membership?.member?.name || 'member'}.pdf`;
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
      
      toast.success('Đã tải PDF thành công!');
    } catch (error) {
      console.error('Error downloading PDF:', error);
      toast.error(error.message || 'Không thể tải PDF');
    } finally {
      setDownloadingPdf(null);
    }
  };

  const handleOpenQR = async (payment) => {
    setSelectedPayment(payment);
    setQrLoading(true);
    setQrModalOpen(true);
    
    try {
      const response = await api.get(`/payments/${payment.id}/qr-info`);
      setQrInfo(response.data);
    } catch (error) {
      console.error('Error fetching QR info:', error);
      toast.error('Không thể tải thông tin thanh toán');
    } finally {
      setQrLoading(false);
    }
  };

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    toast.success(`Đã sao chép ${label}!`);
  };

  const handleVerifyPayment = async () => {
    setLoading(true);
    try {
      await api.post(`/payments/${selectedPayment.id}/verify`, { note: verifyNote });
      toast.success('Xác nhận thanh toán thành công!');
      setVerifyModalOpen(false);
      setVerifyNote('');
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Error verifying payment:', error);
      toast.error(error.response?.data?.detail || 'Xác nhận thất bại');
    } finally {
      setLoading(false);
    }
  };

  const handleEditBank = () => {
    setBankForm({
      bank_name: qrInfo?.bank_info?.bank_name || '',
      bank_account_number: qrInfo?.bank_info?.account_number || '',
      bank_account_name: qrInfo?.bank_info?.account_name || ''
    });
    setEditBankOpen(true);
  };

  const handleSaveBank = async () => {
    if (!bankForm.bank_name || !bankForm.bank_account_number || !bankForm.bank_account_name) {
      toast.error('Vui lòng điền đầy đủ thông tin ngân hàng');
      return;
    }

    setSavingBank(true);
    try {
      await api.put(`/hui-groups/${groupInfo.id}/bank-info`, bankForm);
      toast.success('Cập nhật thông tin ngân hàng thành công!');
      setEditBankOpen(false);
      
      // Refresh QR info
      if (selectedPayment) {
        const response = await api.get(`/payments/${selectedPayment.id}/qr-info`);
        setQrInfo(response.data);
      }
      
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Error saving bank info:', error);
      toast.error('Không thể cập nhật thông tin ngân hàng');
    } finally {
      setSavingBank(false);
    }
  };

  const totalAmount = payments.reduce((sum, p) => sum + p.amount, 0);
  const paidAmount = payments.filter(p => p.payment_status === 'verified').reduce((sum, p) => sum + p.amount, 0);
  const pendingCount = payments.filter(p => p.payment_status === 'pending').length;
  const overdueCount = payments.filter(p => p.payment_status === 'overdue').length;
  const collectionRate = totalAmount > 0 ? (paidAmount / totalAmount) * 100 : 0;

  return (
    <>
      <Card className="border-slate-200">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="font-heading">
                Kỳ {schedule.cycle_number} - Thu tiền
              </CardTitle>
              <p className="text-sm text-slate-600 mt-1">
                Đến hạn: {formatDate(schedule.due_date)}
              </p>
            </div>
            <Badge variant={schedule.is_completed ? 'success' : 'default'}>
              {schedule.is_completed ? 'Đã hoàn thành' : 'Đang thu'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Summary */}
          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 bg-sky-50 rounded-lg border border-sky-200">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="h-5 w-5 text-sky-600" />
                <span className="text-sm text-sky-700 font-medium">Tổng phải thu</span>
              </div>
              <p className="font-mono font-bold text-xl text-sky-900">
                {formatVND(totalAmount)}
              </p>
            </div>

            <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="h-5 w-5 text-emerald-600" />
                <span className="text-sm text-emerald-700 font-medium">Đã thu</span>
              </div>
              <p className="font-mono font-bold text-xl text-emerald-900">
                {formatVND(paidAmount)}
              </p>
              <div className="mt-2">
                <div className="h-2 bg-emerald-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-emerald-500 transition-all"
                    style={{ width: `${collectionRate}%` }}
                  />
                </div>
                <p className="text-xs text-emerald-600 mt-1">
                  {Math.round(collectionRate)}% - {payments.filter(p => p.payment_status === 'verified').length}/{payments.length} người
                </p>
              </div>
            </div>

            <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="h-5 w-5 text-yellow-600" />
                <span className="text-sm text-yellow-700 font-medium">Chưa đóng</span>
              </div>
              <p className="font-mono font-bold text-xl text-yellow-900">
                {formatVND(totalAmount - paidAmount)}
              </p>
              {overdueCount > 0 && (
                <p className="text-xs text-red-600 mt-1">
                  ⚠️ {overdueCount} người quá hạn
                </p>
              )}
            </div>
          </div>

          {/* Payment List */}
          <div className="space-y-2">
            <h3 className="font-medium text-slate-900 mb-3">Danh sách thanh toán</h3>
            {payments.map((payment) => {
              const membership = getMemberInfo(payment.membership_id);
              const statusColor = getPaymentStatusColor(payment.payment_status);
              const isPending = payment.payment_status === 'pending' || payment.payment_status === 'overdue';
              
              return (
                <div
                  key={payment.id}
                  className={`flex items-center justify-between p-4 border rounded-lg hover:bg-slate-50 transition-colors ${
                    payment.payment_status === 'overdue' 
                      ? 'border-red-200 bg-red-50/50' 
                      : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-full bg-sky-100 flex items-center justify-center">
                      <span className="font-heading font-bold text-sky-700">
                        {membership?.member?.name?.charAt(0) || '?'}
                      </span>
                    </div>
                    
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-slate-900">
                          {membership?.member?.name || 'Unknown'}
                        </p>
                        {(membership?.slot_count || 1) > 1 && (
                          <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200 text-xs">
                            {membership?.slot_count} chân
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <p className="text-xs text-slate-500 font-mono">
                          {payment.reference_code || membership?.payment_code}
                        </p>
                        {membership?.member?.phone && (
                          <a 
                            href={`tel:${membership.member.phone}`}
                            className="text-xs text-sky-600 hover:underline flex items-center gap-1"
                          >
                            <Phone className="h-3 w-3" />
                            {membership.member.phone}
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-mono font-bold text-slate-900">
                        {formatVND(payment.amount)}
                      </p>
                      {(membership?.slot_count || 1) > 1 && (
                        <p className="text-xs text-slate-500">
                          {formatVND(groupInfo?.amount_per_cycle || 0)} × {membership?.slot_count}
                        </p>
                      )}
                      {payment.paid_at && (
                        <p className="text-xs text-emerald-600">
                          {formatDate(payment.paid_at)}
                        </p>
                      )}
                    </div>

                    <Badge variant="outline" className={statusColor}>
                      {getPaymentStatusLabel(payment.payment_status)}
                    </Badge>

                    {/* Action buttons - show for all payments */}
                    <div className="flex gap-1">
                      {/* Download PDF - always available */}
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 px-2 text-purple-600 border-purple-300 hover:bg-purple-50"
                        onClick={() => handleDownloadPdf(membership)}
                        disabled={downloadingPdf === membership?.member?.id}
                        title="Tải PDF Bill"
                      >
                        {downloadingPdf === membership?.member?.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <FileText className="h-4 w-4" />
                        )}
                      </Button>
                      
                      {isPending && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 px-2"
                            onClick={() => handleOpenQR(payment)}
                            title="Xem QR & gửi bill"
                          >
                            <QrCode className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 px-2 text-green-600 border-green-300 hover:bg-green-50"
                            onClick={() => {
                              setSelectedPayment(payment);
                              setVerifyModalOpen(true);
                            }}
                            title="Đánh dấu đã thu"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </Button>
                        </>
                      )}

                      {payment.payment_status === 'verified' && (
                        <CheckCircle className="h-5 w-5 text-emerald-600" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* QR Code & Payment Info Modal */}
      <Dialog open={qrModalOpen} onOpenChange={setQrModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading flex items-center gap-2">
              <QrCode className="h-5 w-5 text-sky-600" />
              Thông tin thanh toán
            </DialogTitle>
          </DialogHeader>
          
          {qrLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin h-8 w-8 border-4 border-sky-500 border-t-transparent rounded-full"></div>
            </div>
          ) : qrInfo && (
            <div className="space-y-4 mt-4">
              {/* QR Code - ƯU TIÊN HIỂN THỊ TRƯỚC */}
              {qrInfo.qr_url ? (
                <div className="flex flex-col items-center p-4 bg-white rounded-lg border-2 border-sky-200">
                  <img 
                    src={qrInfo.qr_url} 
                    alt="Sepay QR" 
                    className="w-52 h-52 object-contain"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.nextSibling.style.display = 'block';
                    }}
                  />
                  <p className="hidden text-sm text-red-500">Không thể tải QR</p>
                  <p className="text-xs text-slate-500 mt-2">Quét mã để thanh toán (VietQR/Sepay)</p>
                </div>
              ) : (
                <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                    <div>
                      <p className="font-medium text-yellow-800">Chưa cấu hình ngân hàng</p>
                      <p className="text-sm text-yellow-700 mt-1">
                        Để tạo QR code, vui lòng vào <strong>Chỉnh sửa dây hụi</strong> và điền thông tin ngân hàng (Tên bank, STK, Chủ TK).
                      </p>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Amount */}
              <div className="p-4 bg-sky-50 rounded-lg border border-sky-200 text-center">
                <p className="text-sm text-sky-700">Số tiền thanh toán</p>
                <p className="text-3xl font-mono font-bold text-sky-900">
                  {qrInfo.amount_formatted}
                </p>
              </div>

              {/* Bank Info với nút Edit */}
              <div className="p-3 bg-slate-50 rounded-lg space-y-2 text-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-slate-700">Tài khoản nhận tiền</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-sky-600 hover:bg-sky-50"
                    onClick={handleEditBank}
                  >
                    <Edit className="h-3 w-3 mr-1" />
                    Sửa
                  </Button>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Ngân hàng:</span>
                  <span className="font-medium">{qrInfo.bank_info?.bank_name || 'Chưa cấu hình'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Số TK:</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono">{qrInfo.bank_info?.account_number || 'N/A'}</span>
                    {qrInfo.bank_info?.account_number && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0"
                        onClick={() => copyToClipboard(qrInfo.bank_info.account_number, 'STK')}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Chủ TK:</span>
                  <span className="font-medium">{qrInfo.bank_info?.account_name || 'N/A'}</span>
                </div>
              </div>

              {/* Transfer Content - QUAN TRỌNG */}
              <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-yellow-800">Nội dung chuyển khoản</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-yellow-700"
                    onClick={() => copyToClipboard(qrInfo.transfer_content, 'nội dung CK')}
                  >
                    <Copy className="h-4 w-4 mr-1" />
                    Copy
                  </Button>
                </div>
                <code className="block p-2 bg-white rounded text-sm font-mono border border-yellow-200">
                  {qrInfo.transfer_content}
                </code>
              </div>

              {/* Actions */}
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  onClick={() => copyToClipboard(qrInfo.copy_text, 'tất cả')}
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Copy tất cả
                </Button>
                {qrInfo.qr_url && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      const link = document.createElement('a');
                      link.href = qrInfo.qr_url;
                      link.download = `QR_${qrInfo.payment_code}.png`;
                      link.click();
                    }}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Tải QR
                  </Button>
                )}
              </div>
              
              {/* Download PDF Bill */}
              <Button
                className="w-full bg-purple-600 hover:bg-purple-700"
                onClick={() => {
                  const membership = getMemberInfo(selectedPayment?.membership_id);
                  handleDownloadPdf(membership);
                }}
                disabled={downloadingPdf !== null}
              >
                {downloadingPdf !== null ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <FileText className="h-4 w-4 mr-2" />
                )}
                Tải hóa đơn PDF
              </Button>

              {/* Contact member */}
              {qrInfo.member?.phone && (
                <div className="flex gap-2">
                  <Button
                    className="flex-1 bg-blue-500 hover:bg-blue-600"
                    onClick={() => window.open(`https://zalo.me/${qrInfo.member.phone}`, '_blank')}
                  >
                    <Send className="h-4 w-4 mr-2" />
                    Gửi Zalo
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => window.open(`tel:${qrInfo.member.phone}`)}
                  >
                    <Phone className="h-4 w-4 mr-2" />
                    Gọi điện
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Verify Payment Modal */}
      <Dialog open={verifyModalOpen} onOpenChange={setVerifyModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Xác nhận đã thu tiền
            </DialogTitle>
          </DialogHeader>
          {selectedPayment && (
            <div className="space-y-4 mt-4">
              <div className="p-4 bg-slate-50 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-slate-600">Thành viên:</span>
                  <span className="font-medium">
                    {getMemberInfo(selectedPayment.membership_id)?.member?.name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-slate-600">Số tiền:</span>
                  <span className="font-mono font-bold">{formatVND(selectedPayment.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-slate-600">Kỳ:</span>
                  <span className="font-medium">Kỳ {schedule.cycle_number}</span>
                </div>
              </div>

              {selectedPayment.payment_status === 'overdue' && (
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 text-yellow-600 mt-0.5" />
                    <p className="text-sm text-yellow-800">
                      Khoản này đang quá hạn. Điểm tín dụng của thành viên sẽ bị trừ.
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label>Ghi chú (tùy chọn)</Label>
                <Textarea
                  value={verifyNote}
                  onChange={(e) => setVerifyNote(e.target.value)}
                  placeholder="VD: Nhận tiền mặt, chuyển khoản..."
                  className="min-h-[60px]"
                />
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setVerifyModalOpen(false)}
                  disabled={loading}
                >
                  Hủy
                </Button>
                <Button
                  onClick={handleVerifyPayment}
                  disabled={loading}
                  className="bg-emerald-500 hover:bg-emerald-600"
                >
                  {loading ? 'Đang xử lý...' : 'Xác nhận đã thu'}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Bank Info Dialog */}
      <Dialog open={editBankOpen} onOpenChange={setEditBankOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading flex items-center gap-2">
              <Edit className="h-5 w-5 text-sky-600" />
              Cập nhật tài khoản nhận tiền
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Ngân hàng *</Label>
              <Select
                value={bankForm.bank_name}
                onValueChange={(value) => setBankForm({ ...bankForm, bank_name: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn ngân hàng..." />
                </SelectTrigger>
                <SelectContent>
                  {BANKS.map((bank) => (
                    <SelectItem key={bank.code} value={bank.code}>
                      {bank.name} ({bank.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Số tài khoản *</Label>
              <Input
                value={bankForm.bank_account_number}
                onChange={(e) => setBankForm({ ...bankForm, bank_account_number: e.target.value })}
                placeholder="VD: 0987654321"
              />
            </div>

            <div className="space-y-2">
              <Label>Tên chủ tài khoản *</Label>
              <Input
                value={bankForm.bank_account_name}
                onChange={(e) => setBankForm({ ...bankForm, bank_account_name: e.target.value.toUpperCase() })}
                placeholder="VD: NGUYEN VAN A"
                className="uppercase"
              />
              <p className="text-xs text-slate-500">Viết in hoa, không dấu</p>
            </div>
          </div>

          <DialogFooter className="mt-4">
            <Button
              variant="outline"
              onClick={() => setEditBankOpen(false)}
              disabled={savingBank}
            >
              Hủy
            </Button>
            <Button
              onClick={handleSaveBank}
              disabled={savingBank}
              className="bg-sky-500 hover:bg-sky-600"
            >
              {savingBank ? (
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
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default PaymentCollectionCard;
