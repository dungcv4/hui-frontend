import React, { useState, useMemo, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Search, User, Phone, Check, ChevronLeft, ChevronRight } from 'lucide-react';

const ITEMS_PER_PAGE = 10;

const MemberSelectorModal = ({ 
  open, 
  onOpenChange, 
  members = [], 
  selectedMemberId, 
  onSelect, 
  title = 'Chọn thành viên',
  description = 'Tìm kiếm và chọn thành viên',
  getAssignmentCount = () => 0,
  schedules = []
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pendingSelection, setPendingSelection] = useState(selectedMemberId);

  // Reset states when modal opens/closes
  useEffect(() => {
    if (open) {
      setSearchQuery('');
      setCurrentPage(1);
      setPendingSelection(selectedMemberId);
    }
  }, [open, selectedMemberId]);

  // Filter members based on search query
  const filteredMembers = useMemo(() => {
    if (!searchQuery.trim()) return members;
    
    const query = searchQuery.toLowerCase().trim();
    return members.filter(member => {
      const name = member.member?.name?.toLowerCase() || '';
      const phone = member.member?.phone?.toLowerCase() || '';
      const paymentCode = member.payment_code?.toLowerCase() || '';
      return name.includes(query) || phone.includes(query) || paymentCode.includes(query);
    });
  }, [members, searchQuery]);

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

  const handleSelect = (memberId) => {
    setPendingSelection(memberId);
  };

  const handleConfirm = () => {
    if (pendingSelection) {
      onSelect(pendingSelection);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Tìm theo tên, SĐT hoặc mã thanh toán..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="member-search-input"
            autoFocus
          />
        </div>

        {/* Stats */}
        <div className="flex items-center justify-between text-sm text-slate-600 px-1">
          <span>
            Tìm thấy: <strong>{filteredMembers.length}</strong> thành viên
          </span>
          {pendingSelection && (
            <Badge variant="outline" className="bg-sky-50 text-sky-700 border-sky-200">
              Đã chọn: {members.find(m => m.id === pendingSelection)?.member?.name}
            </Badge>
          )}
        </div>

        {/* Member List - using native CSS scroll */}
        <div className="border rounded-lg max-h-[350px] overflow-y-auto">
          <div className="p-2 space-y-2">
            {paginatedMembers.length > 0 ? (
              paginatedMembers.map((member) => {
                const isSelected = pendingSelection === member.id;
                const assignedCount = getAssignmentCount(member.id);
                const slotCount = member.slot_count || 1;
                const remaining = slotCount - assignedCount;
                const isCurrentSelection = member.id === selectedMemberId;

                return (
                  <div
                    key={member.id}
                    onClick={() => handleSelect(member.id)}
                    data-testid={`member-option-${member.id}`}
                    className={`
                    p-4 rounded-lg border-2 cursor-pointer transition-all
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
                        h-10 w-10 rounded-full flex items-center justify-center font-bold
                        ${isSelected ? 'bg-sky-500 text-white' : 'bg-slate-100 text-slate-700'}
                      `}>
                        {member.member?.name?.charAt(0) || 'M'}
                      </div>

                      {/* Info */}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900">
                            {member.member?.name || 'Unknown'}
                          </span>
                          {isCurrentSelection && (
                            <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-xs">
                              Đang chọn
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-sm text-slate-500">
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {member.member?.phone || '-'}
                          </span>
                          <span className="font-mono text-xs">
                            {member.payment_code}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right side - slot info & check */}
                    <div className="flex items-center gap-3">
                      {slotCount > 1 && (
                        <Badge 
                          variant="outline" 
                          className={`
                            ${remaining > 0 
                              ? 'bg-purple-50 text-purple-700 border-purple-200' 
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                            }
                          `}
                        >
                          {remaining}/{slotCount} chân còn
                        </Badge>
                      )}
                      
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
            <div className="text-center py-12 text-slate-500">
              <User className="h-12 w-12 mx-auto mb-3 text-slate-300" />
              <p>Không tìm thấy thành viên phù hợp</p>
              {searchQuery && (
                <p className="text-sm mt-1">Thử tìm với từ khóa khác</p>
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
              data-testid="pagination-prev"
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
              data-testid="pagination-next"
            >
              Sau
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3 justify-end pt-4 border-t border-slate-200">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Hủy
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!pendingSelection}
            className="bg-sky-500 hover:bg-sky-600"
            data-testid="confirm-member-selection"
          >
            <Check className="h-4 w-4 mr-2" />
            Xác nhận chọn
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default MemberSelectorModal;
