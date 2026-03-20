import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Textarea } from '../ui/textarea';
import { formatVND, formatDate } from '../../utils/formatters';
import { DollarSign, CheckCircle, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'sonner';

const DistributionModal = ({ open, onOpenChange, schedule, group, receiver, payments, onComplete }) => {
  const [distributionMethod, setDistributionMethod] = useState('bank_transfer');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  // Calculate amounts
  const totalCollection = payments.filter(p => p.payment_status === 'verified')
    .reduce((sum, p) => sum + p.amount, 0);
  
  const ownerFee = group.fee_type === 'percentage'
    ? totalCollection * (group.fee_value / 100)
    : group.fee_value;
  
  const distributionAmount = totalCollection - ownerFee;

  const paidCount = payments.filter(p => p.payment_status === 'verified').length;
  const totalCount = payments.length;
  const allPaid = paidCount === totalCount;

  const handleDistribute = async () => {
    if (!allPaid) {
      const confirm = window.confirm(
        `Chỉ có ${paidCount}/${totalCount} người đã đóng tiền. Bạn có chắc muốn chi tiền không?`
      );
      if (!confirm) return;
    }

    setLoading(true);
    try {
      await api.post(`/schedules/${schedule.id}/distribute`, {
        distribution_method: distributionMethod,
        distribution_amount: distributionAmount,
        notes: notes
      });

      toast.success('Đã xác nhận chi tiền thành công!');
      onOpenChange(false);
      if (onComplete) onComplete();
    } catch (error) {
      console.error('Error distributing:', error);
      toast.error(error.response?.data?.detail || 'Xác nhận chi tiền thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">
            Xác nhận chi tiền - Kỳ {schedule?.cycle_number}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Warning if not all paid */}
          {!allPaid && (
            <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200 flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
              <div>
                <p className="font-medium text-yellow-900">Chưa thu đủ tiền</p>
                <p className="text-sm text-yellow-700 mt-1">
                  Chỉ có {paidCount}/{totalCount} người đã đóng tiền. 
                  Số tiền chi sẽ dựa trên số đã thu thực tế.
                </p>
              </div>
            </div>
          )}

          {/* Receiver Info */}
          <div className="p-4 bg-sky-50 rounded-lg border border-sky-200">
            <div className="flex items-center gap-3 mb-3">
              <div className="h-12 w-12 rounded-full bg-sky-500 flex items-center justify-center">
                <span className="text-white font-heading font-bold text-xl">
                  {receiver?.member?.name?.charAt(0) || '?'}
                </span>
              </div>
              <div>
                <p className="font-medium text-sky-900">Người nhận</p>
                <p className="text-lg font-heading font-bold text-sky-700">
                  {receiver?.member?.name || 'Unknown'}
                </p>
                <p className="text-sm text-sky-600 font-mono">
                  {receiver?.member?.phone}
                </p>
              </div>
            </div>
          </div>

          {/* Calculation */}
          <div className="space-y-3">
            <h3 className="font-medium text-slate-900">Chi tiết tính toán</h3>
            
            <div className="p-4 bg-slate-50 rounded-lg space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Tổng thu được:</span>
                <span className="font-mono font-bold text-slate-900">
                  {formatVND(totalCollection)}
                </span>
              </div>

              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-600">
                  Đã thu: {paidCount}/{totalCount} người
                </span>
                <span className="text-slate-600">
                  {group.amount_per_cycle ? formatVND(group.amount_per_cycle * paidCount) : ''}
                </span>
              </div>

              <div className="border-t border-slate-200 pt-3">
                <div className="flex justify-between items-center">
                  <span className="text-slate-600">
                    Phí chủ hụi ({group.fee_type === 'percentage' ? `${group.fee_value}%` : 'cố định'}):
                  </span>
                  <span className="font-mono font-medium text-red-600">
                    - {formatVND(ownerFee)}
                  </span>
                </div>
              </div>

              <div className="border-t-2 border-slate-300 pt-3">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-slate-900">Số tiền chi:</span>
                  <span className="font-mono font-bold text-2xl text-emerald-700">
                    {formatVND(distributionAmount)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Distribution Method */}
          <div>
            <Label className="mb-3 block">Phương thức chi tiền *</Label>
            <RadioGroup value={distributionMethod} onValueChange={setDistributionMethod}>
              <div className="flex items-center space-x-2 p-3 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer">
                <RadioGroupItem value="bank_transfer" id="bank" />
                <Label htmlFor="bank" className="cursor-pointer flex-1">
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-slate-600" />
                    <span>Chuyển khoản ngân hàng</span>
                  </div>
                </Label>
              </div>
              <div className="flex items-center space-x-2 p-3 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer">
                <RadioGroupItem value="cash" id="cash" />
                <Label htmlFor="cash" className="cursor-pointer flex-1">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-slate-600" />
                    <span>Tiền mặt</span>
                  </div>
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Notes */}
          <div>
            <Label htmlFor="notes" className="mb-2 block">Ghi chú</Label>
            <Textarea
              id="notes"
              placeholder="Thông tin bổ sung về việc chi tiền..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          {/* Confirmation */}
          <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
            <div className="flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-emerald-600 mt-0.5" />
              <div>
                <p className="font-medium text-emerald-900">Xác nhận chi tiền</p>
                <p className="text-sm text-emerald-700 mt-1">
                  Tôi xác nhận đã chi số tiền <strong>{formatVND(distributionAmount)}</strong> cho{' '}
                  <strong>{receiver?.member?.name}</strong> bằng phương thức{' '}
                  <strong>{distributionMethod === 'bank_transfer' ? 'chuyển khoản' : 'tiền mặt'}</strong>.
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 justify-end pt-4 border-t border-slate-200">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Hủy
            </Button>
            <Button
              onClick={handleDistribute}
              disabled={loading || !receiver}
              className="bg-emerald-500 hover:bg-emerald-600"
            >
              {loading ? 'Đang xử lý...' : 'Xác nhận đã chi tiền'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DistributionModal;
