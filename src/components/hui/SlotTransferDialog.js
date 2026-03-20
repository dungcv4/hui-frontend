import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import api, { memberAPI } from '../../services/api';
import { 
  ArrowRight, 
  User, 
  AlertTriangle,
  RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';

const SlotTransferDialog = ({ 
  open, 
  onOpenChange, 
  huiGroupId, 
  fromMember,  // { id, name, slot_count }
  onSuccess 
}) => {
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [allMembers, setAllMembers] = useState([]);
  
  const [toMemberId, setToMemberId] = useState('');
  const [slotsToTransfer, setSlotsToTransfer] = useState(1);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open && huiGroupId) {
      fetchMembers();
    }
  }, [open, huiGroupId]);

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const response = await memberAPI.list();
      // Filter out the fromMember
      const filtered = response.data.filter(m => m.id !== fromMember?.id);
      setAllMembers(filtered);
    } catch (error) {
      console.error('Error fetching members:', error);
      toast.error('Không thể tải danh sách thành viên');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!toMemberId) {
      toast.error('Vui lòng chọn thành viên nhận');
      return;
    }

    if (slotsToTransfer < 1 || slotsToTransfer > fromMember.slot_count) {
      toast.error(`Số chân phải từ 1 đến ${fromMember.slot_count}`);
      return;
    }

    setSubmitting(true);
    try {
      await api.post(`/hui-groups/${huiGroupId}/transfer-slot`, {
        from_member_id: fromMember.id,
        to_member_id: toMemberId,
        slots_to_transfer: slotsToTransfer,
        note: note || null
      });
      
      toast.success('Chuyển nhượng chân hụi thành công!');
      onSuccess?.();
      onOpenChange(false);
      
      // Reset form
      setToMemberId('');
      setSlotsToTransfer(1);
      setNote('');
    } catch (error) {
      console.error('Error transferring slot:', error);
      const message = error.response?.data?.detail || 'Không thể chuyển nhượng';
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!fromMember) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5 text-sky-600" />
            Chuyển nhượng chân hụi
          </DialogTitle>
          <DialogDescription>
            Chuyển chân hụi từ thành viên này sang thành viên khác
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* From Member */}
          <div className="p-3 bg-slate-50 rounded-lg">
            <Label className="text-xs text-slate-500">Người chuyển</Label>
            <div className="flex items-center gap-2 mt-1">
              <User className="h-4 w-4 text-slate-600" />
              <span className="font-medium">{fromMember.name}</span>
              <span className="text-sm text-slate-500">
                ({fromMember.slot_count} chân)
              </span>
            </div>
          </div>

          {/* Arrow */}
          <div className="flex justify-center">
            <ArrowRight className="h-6 w-6 text-sky-500" />
          </div>

          {/* To Member Selection */}
          <div className="space-y-2">
            <Label>Người nhận *</Label>
            <Select value={toMemberId} onValueChange={setToMemberId}>
              <SelectTrigger>
                <SelectValue placeholder="Chọn thành viên nhận..." />
              </SelectTrigger>
              <SelectContent>
                {loading ? (
                  <SelectItem value="" disabled>Đang tải...</SelectItem>
                ) : allMembers.length > 0 ? (
                  allMembers.map(member => (
                    <SelectItem key={member.id} value={member.id}>
                      {member.name} - {member.phone}
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem value="" disabled>Không có thành viên khác</SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Number of slots */}
          <div className="space-y-2">
            <Label>Số chân chuyển nhượng *</Label>
            <Input
              type="number"
              min={1}
              max={fromMember.slot_count}
              value={slotsToTransfer}
              onChange={(e) => setSlotsToTransfer(parseInt(e.target.value) || 1)}
            />
            <p className="text-xs text-slate-500">
              Tối đa: {fromMember.slot_count} chân
            </p>
          </div>

          {/* Note */}
          <div className="space-y-2">
            <Label>Lý do (tùy chọn)</Label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Bán lại chân hụi, chuyển cho người thân..."
              className="min-h-[80px]"
            />
          </div>

          {/* Warning */}
          <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-600 mt-0.5" />
              <div className="text-sm text-yellow-800">
                <p className="font-medium">Lưu ý:</p>
                <ul className="list-disc list-inside mt-1 space-y-1 text-xs">
                  <li>Các khoản thanh toán pending sẽ được chuyển sang người nhận</li>
                  <li>Nếu chuyển hết chân, thành viên sẽ rời khỏi hụi</li>
                  <li>Hành động này không thể hoàn tác</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Hủy
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitting || !toMemberId}
            className="bg-sky-500 hover:bg-sky-600"
          >
            {submitting ? (
              <>
                <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2" />
                Đang xử lý...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 mr-2" />
                Xác nhận chuyển
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SlotTransferDialog;
