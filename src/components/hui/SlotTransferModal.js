import React, { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { ArrowRight, UserPlus, AlertTriangle, Check, Loader2, Search, Phone, ChevronLeft, ChevronRight, User } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'sonner';
import { formatVND } from '../../utils/formatters';

const ITEMS_PER_PAGE = 8;

const SlotTransferModal = ({ 
  open, 
  onOpenChange, 
  membership,  // membership đang được chuyển nhượng
  huiGroupId,
  members,     // danh sách members trong group để chọn người nhận
  amountPerCycle,
  onSuccess
}) => {
  const [loading, setLoading] = useState(false);
  const [transferType, setTransferType] = useState('existing'); // 'existing' or 'new'
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [slotsToTransfer, setSlotsToTransfer] = useState(1);
  const [newMemberData, setNewMemberData] = useState({
    name: '',
    phone: '',
    email: ''
  });
  
  // Search and pagination states
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Calculate transferable slots
  const totalSlots = membership?.slot_count || 1;
  const receivedCount = membership?.received_count || 0;
  const transferableSlots = totalSlots - receivedCount;

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      setTransferType('existing');
      setSelectedMemberId('');
      setSlotsToTransfer(1);
      setNewMemberData({ name: '', phone: '', email: '' });
      setSearchQuery('');
      setCurrentPage(1);
    }
  }, [open]);

  // Filter out current member from selection list
  const eligibleMembers = useMemo(() => {
    return members.filter(m => m.id !== membership?.id);
  }, [members, membership?.id]);

  // Filter members based on search query
  const filteredMembers = useMemo(() => {
    if (!searchQuery.trim()) return eligibleMembers;
    
    const query = searchQuery.toLowerCase().trim();
    return eligibleMembers.filter(member => {
      const name = member.member?.name?.toLowerCase() || '';
      const phone = member.member?.phone?.toLowerCase() || '';
      const paymentCode = member.payment_code?.toLowerCase() || '';
      return name.includes(query) || phone.includes(query) || paymentCode.includes(query);
    });
  }, [eligibleMembers, searchQuery]);

  // Pagination
  const totalPages = Math.ceil(filteredMembers.length / ITEMS_PER_PAGE);
  const paginatedMembers = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredMembers.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredMembers, currentPage]);

  // Reset page when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  const handleSelectMember = (memberId) => {
    setSelectedMemberId(memberId);
  };

  const handleTransfer = async () => {
    if (slotsToTransfer < 1 || slotsToTransfer > transferableSlots) {
      toast.error(`Số chân phải từ 1 đến ${transferableSlots}`);
      return;
    }

    if (transferType === 'existing' && !selectedMemberId) {
      toast.error('Vui lòng chọn người nhận');
      return;
    }

    if (transferType === 'new' && (!newMemberData.name || !newMemberData.phone)) {
      toast.error('Vui lòng nhập đầy đủ thông tin người mới');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        from_membership_id: membership.id,
        slots_to_transfer: slotsToTransfer,
        transfer_type: transferType,
        to_membership_id: transferType === 'existing' ? selectedMemberId : null,
        new_member_data: transferType === 'new' ? newMemberData : null
      };

      const res = await api.post(`/hui-groups/${huiGroupId}/transfer-slots`, payload);
      
      if (res.data.success) {
        toast.success(res.data.message);
        onOpenChange(false);
        if (onSuccess) onSuccess();
      } else {
        toast.error(res.data.message || 'Chuyển nhượng thất bại');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.detail || error.response?.data?.message || 'Lỗi chuyển nhượng';
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (!membership) return null;

  const selectedMember = eligibleMembers.find(m => m.id === selectedMemberId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl flex items-center gap-2">
            <ArrowRight className="h-5 w-5 text-sky-500" />
            Chuyển nhượng chân hụi
          </DialogTitle>
          <DialogDescription>
            Chuyển chân từ {membership.member?.name} sang người khác
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Current member info */}
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
            <p className="text-sm font-medium text-slate-700 mb-2">Người chuyển:</p>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-sky-100 flex items-center justify-center font-bold text-sky-700">
                  {membership.member?.name?.charAt(0) || 'M'}
                </div>
                <div>
                  <p className="font-medium text-slate-900">{membership.member?.name}</p>
                  <p className="text-xs text-slate-500">{membership.member?.phone}</p>
                </div>
              </div>
              <div className="text-right">
                <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                  {totalSlots} chân
                </Badge>
                {receivedCount > 0 && (
                  <p className="text-xs text-emerald-600 mt-1">Đã hốt {receivedCount} chân</p>
                )}
              </div>
            </div>
          </div>

          {/* Transferable slots info */}
          {transferableSlots > 0 ? (
            <>
              <div className="p-2 bg-sky-50 rounded-lg border border-sky-200">
                <p className="text-sm text-sky-800">
                  <strong>Có thể chuyển:</strong> {transferableSlots} chân 
                  (= {totalSlots} chân - {receivedCount} lần đã hốt)
                </p>
              </div>

              {/* Number of slots to transfer */}
              <div className="flex items-center gap-4">
                <Label className="whitespace-nowrap">Số chân muốn chuyển:</Label>
                <Select 
                  value={slotsToTransfer.toString()} 
                  onValueChange={(v) => setSlotsToTransfer(parseInt(v))}
                >
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: transferableSlots }, (_, i) => i + 1).map(num => (
                      <SelectItem key={num} value={num.toString()}>
                        {num} chân
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Transfer type selector */}
              <div>
                <Label>Chuyển cho:</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <Button
                    type="button"
                    variant={transferType === 'existing' ? 'default' : 'outline'}
                    onClick={() => setTransferType('existing')}
                    className={transferType === 'existing' ? 'bg-sky-500' : ''}
                  >
                    Thành viên hiện tại
                  </Button>
                  <Button
                    type="button"
                    variant={transferType === 'new' ? 'default' : 'outline'}
                    onClick={() => setTransferType('new')}
                    className={transferType === 'new' ? 'bg-sky-500' : ''}
                  >
                    <UserPlus className="h-4 w-4 mr-2" />
                    Người mới
                  </Button>
                </div>
              </div>

              {/* Existing member selector - NOW AS SEARCHABLE LIST */}
              {transferType === 'existing' && (
                <div className="space-y-3">
                  <Label>Chọn người nhận:</Label>
                  
                  {/* Search Input */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      placeholder="Tìm theo tên, SĐT..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                      data-testid="transfer-member-search-input"
                    />
                  </div>

                  {/* Stats bar */}
                  <div className="flex items-center justify-between text-sm text-slate-600">
                    <span>
                      Tìm thấy: <strong>{filteredMembers.length}</strong> thành viên
                    </span>
                    {selectedMember && (
                      <Badge variant="outline" className="bg-sky-50 text-sky-700 border-sky-200">
                        Đã chọn: {selectedMember.member?.name}
                      </Badge>
                    )}
                  </div>

                  {/* Member List - using native CSS scroll */}
                  <div className="border rounded-lg min-h-[200px] max-h-[320px] overflow-y-auto">
                    <div className="p-2 space-y-2">
                      {paginatedMembers.length > 0 ? (
                        paginatedMembers.map((member) => {
                          const isSelected = selectedMemberId === member.id;
                          const slotCount = member.slot_count || 1;

                          return (
                            <div
                              key={member.id}
                              onClick={() => handleSelectMember(member.id)}
                              data-testid={`transfer-member-option-${member.id}`}
                              className={`
                                p-3 rounded-lg border-2 cursor-pointer transition-all
                                ${isSelected 
                                  ? 'border-sky-500 bg-sky-50 ring-2 ring-sky-200' 
                                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                                }
                              `}
                            >
                              <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                {/* Avatar */}
                                <div className={`
                                  h-9 w-9 rounded-full flex items-center justify-center font-bold text-sm
                                  ${isSelected ? 'bg-sky-500 text-white' : 'bg-slate-100 text-slate-700'}
                                `}>
                                  {member.member?.name?.charAt(0) || 'M'}
                                </div>

                                {/* Info */}
                                <div>
                                  <span className="font-medium text-slate-900">
                                    {member.member?.name || 'Unknown'}
                                  </span>
                                  <div className="flex items-center gap-2 text-xs text-slate-500">
                                    <span className="flex items-center gap-1">
                                      <Phone className="h-3 w-3" />
                                      {member.member?.phone || '-'}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Right side - slot info & check */}
                              <div className="flex items-center gap-2">
                                <Badge 
                                  variant="outline" 
                                  className="bg-purple-50 text-purple-700 border-purple-200 text-xs"
                                >
                                  {slotCount} chân
                                </Badge>
                                
                                {isSelected && (
                                  <div className="h-6 w-6 rounded-full bg-sky-500 flex items-center justify-center">
                                    <Check className="h-4 w-4 text-white" />
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="text-center py-8 text-slate-500">
                        <User className="h-10 w-10 mx-auto mb-2 text-slate-300" />
                        <p className="text-sm">Không tìm thấy thành viên phù hợp</p>
                        {searchQuery && (
                          <p className="text-xs mt-1">Thử tìm với từ khóa khác</p>
                        )}
                      </div>
                    )}
                    </div>
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                      >
                        <ChevronLeft className="h-4 w-4 mr-1" />
                        Trước
                      </Button>
                      
                      <span className="text-sm text-slate-600">
                        Trang {currentPage} / {totalPages}
                      </span>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                      >
                        Sau
                        <ChevronRight className="h-4 w-4 ml-1" />
                      </Button>
                    </div>
                  )}

                  <p className="text-xs text-slate-500">
                    Số chân của người nhận sẽ tăng thêm {slotsToTransfer}
                  </p>
                </div>
              )}

              {/* New member form */}
              {transferType === 'new' && (
                <div className="space-y-3 p-4 bg-slate-50 rounded-lg">
                  <div>
                    <Label htmlFor="new_phone">Số điện thoại *</Label>
                    <Input
                      id="new_phone"
                      type="tel"
                      value={newMemberData.phone}
                      onChange={(e) => setNewMemberData({ ...newMemberData, phone: e.target.value })}
                      placeholder="0901234567"
                      className="mt-1 font-mono"
                    />
                  </div>
                  <div>
                    <Label htmlFor="new_name">Họ và tên *</Label>
                    <Input
                      id="new_name"
                      value={newMemberData.name}
                      onChange={(e) => setNewMemberData({ ...newMemberData, name: e.target.value })}
                      placeholder="Nguyễn Văn A"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="new_email">Email (tùy chọn)</Label>
                    <Input
                      id="new_email"
                      type="email"
                      value={newMemberData.email}
                      onChange={(e) => setNewMemberData({ ...newMemberData, email: e.target.value })}
                      placeholder="email@example.com"
                      className="mt-1"
                    />
                  </div>
                </div>
              )}

              {/* Summary */}
              <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                <p className="text-sm font-medium text-amber-800 mb-1">Tóm tắt:</p>
                <ul className="text-sm text-amber-700 space-y-0.5">
                  <li>• {membership.member?.name}: {totalSlots} → {totalSlots - slotsToTransfer} chân</li>
                  <li>
                    • {transferType === 'existing' 
                        ? (selectedMember?.member?.name || 'Chưa chọn người nhận')
                        : (newMemberData.name || 'Người mới')
                      }: +{slotsToTransfer} chân
                  </li>
                  <li>• Các kỳ tương lai của {slotsToTransfer} chân sẽ chuyển sang người mới</li>
                </ul>
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 justify-end pt-2">
                <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                  Hủy
                </Button>
                <Button 
                  onClick={handleTransfer} 
                  disabled={loading || (transferType === 'existing' && !selectedMemberId)}
                  className="bg-sky-500 hover:bg-sky-600"
                  data-testid="confirm-slot-transfer"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4 mr-2" />
                  )}
                  Xác nhận chuyển nhượng
                </Button>
              </div>
            </>
          ) : (
            <div className="p-4 bg-red-50 rounded-lg border border-red-200">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-red-500 mt-0.5" />
                <div>
                  <p className="font-medium text-red-800">Không thể chuyển nhượng</p>
                  <p className="text-sm text-red-600 mt-1">
                    {membership.member?.name} đã hốt hết {receivedCount} chân của mình.
                    Không còn chân nào để chuyển nhượng.
                  </p>
                </div>
              </div>
              <Button 
                variant="outline" 
                onClick={() => onOpenChange(false)} 
                className="w-full mt-4"
              >
                Đóng
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SlotTransferModal;
