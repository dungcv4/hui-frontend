import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/dialog';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import api from '../services/api';
import { formatVND } from '../utils/formatters';
import { 
  Copy, 
  QrCode, 
  Phone, 
  CheckCircle, 
  Send, 
  Download,
  ExternalLink,
  User,
  Banknote,
  Hash
} from 'lucide-react';
import { toast } from 'sonner';

const PaymentQRDialog = ({ open, onOpenChange, paymentId }) => {
  const [loading, setLoading] = useState(true);
  const [paymentInfo, setPaymentInfo] = useState(null);

  useEffect(() => {
    if (open && paymentId) {
      fetchPaymentInfo();
    }
  }, [open, paymentId]);

  const fetchPaymentInfo = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/payments/${paymentId}/qr-info`);
      setPaymentInfo(response.data);
    } catch (error) {
      console.error('Error fetching payment info:', error);
      toast.error('Không thể tải thông tin thanh toán');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    toast.success(`Đã sao chép ${label}!`);
  };

  const shareViaZalo = () => {
    if (!paymentInfo) return;
    const text = encodeURIComponent(paymentInfo.copy_text);
    window.open(`https://zalo.me/share?text=${text}`, '_blank');
  };

  const downloadQR = () => {
    if (!paymentInfo?.qr_url) return;
    const link = document.createElement('a');
    link.href = paymentInfo.qr_url;
    link.download = `QR_${paymentInfo.payment_code}_${paymentInfo.amount}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Đang tải QR code...');
  };

  if (loading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-sky-500 border-t-transparent rounded-full"></div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!paymentInfo) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-sky-600" />
            Thông tin thanh toán
          </DialogTitle>
          <DialogDescription>
            Gửi QR code hoặc copy nội dung cho thành viên
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Member & Hui Info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-slate-50 rounded-lg">
              <div className="flex items-center gap-2 text-sm text-slate-600 mb-1">
                <User className="h-4 w-4" />
                Thành viên
              </div>
              <p className="font-medium">{paymentInfo.member.name}</p>
              <p className="text-xs text-slate-500">{paymentInfo.member.phone}</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg">
              <div className="flex items-center gap-2 text-sm text-slate-600 mb-1">
                <Hash className="h-4 w-4" />
                Dây hụi
              </div>
              <p className="font-medium">{paymentInfo.hui_group.name}</p>
              <p className="text-xs text-slate-500">Kỳ {paymentInfo.hui_group.cycle}</p>
            </div>
          </div>

          {/* Amount */}
          <div className="p-4 bg-sky-50 rounded-lg border border-sky-200 text-center">
            <p className="text-sm text-sky-700 mb-1">Số tiền cần thanh toán</p>
            <p className="text-3xl font-mono font-bold text-sky-900">
              {paymentInfo.amount_formatted}
            </p>
            <Badge className={
              paymentInfo.status === 'verified' ? 'bg-green-100 text-green-800 mt-2' :
              paymentInfo.status === 'overdue' ? 'bg-red-100 text-red-800 mt-2' :
              'bg-yellow-100 text-yellow-800 mt-2'
            }>
              {paymentInfo.status === 'verified' ? 'Đã thanh toán' :
               paymentInfo.status === 'overdue' ? 'Quá hạn' : 'Chờ thanh toán'}
            </Badge>
          </div>

          {/* QR Code */}
          {paymentInfo.qr_url && (
            <div className="flex flex-col items-center p-4 bg-white rounded-lg border">
              <img 
                src={paymentInfo.qr_url} 
                alt="VietQR Payment" 
                className="w-48 h-48 object-contain"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
              <p className="text-xs text-slate-500 mt-2">Quét mã để thanh toán</p>
            </div>
          )}

          {/* Bank Info */}
          <div className="p-3 bg-slate-50 rounded-lg space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600">Ngân hàng:</span>
              <span className="font-medium">{paymentInfo.bank_info.bank_name || 'Chưa cấu hình'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600">Số TK:</span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-medium">{paymentInfo.bank_info.account_number || 'N/A'}</span>
                {paymentInfo.bank_info.account_number && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                    onClick={() => copyToClipboard(paymentInfo.bank_info.account_number, 'số tài khoản')}
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600">Chủ TK:</span>
              <span className="font-medium">{paymentInfo.bank_info.account_name || 'N/A'}</span>
            </div>
          </div>

          {/* Transfer Content */}
          <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-yellow-800">Nội dung chuyển khoản</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-yellow-700 hover:bg-yellow-100"
                onClick={() => copyToClipboard(paymentInfo.transfer_content, 'nội dung CK')}
              >
                <Copy className="h-4 w-4 mr-1" />
                Copy
              </Button>
            </div>
            <code className="block p-2 bg-white rounded text-sm font-mono text-yellow-900 border border-yellow-200">
              {paymentInfo.transfer_content}
            </code>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => copyToClipboard(paymentInfo.copy_text, 'thông tin thanh toán')}
            >
              <Copy className="h-4 w-4 mr-2" />
              Copy tất cả
            </Button>
            
            {paymentInfo.qr_url && (
              <Button
                variant="outline"
                className="w-full"
                onClick={downloadQR}
              >
                <Download className="h-4 w-4 mr-2" />
                Tải QR
              </Button>
            )}
          </div>

          {/* Share buttons */}
          <div className="flex gap-2">
            {paymentInfo.member.phone && (
              <Button
                className="flex-1 bg-blue-500 hover:bg-blue-600"
                onClick={() => window.open(`https://zalo.me/${paymentInfo.member.phone}`, '_blank')}
              >
                <Send className="h-4 w-4 mr-2" />
                Gửi qua Zalo
              </Button>
            )}
            
            {paymentInfo.member.phone && (
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => window.open(`tel:${paymentInfo.member.phone}`, '_self')}
              >
                <Phone className="h-4 w-4 mr-2" />
                Gọi điện
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PaymentQRDialog;
