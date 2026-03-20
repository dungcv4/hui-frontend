import React, { useState, useMemo, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Search, User, Phone, Check, ChevronLeft, ChevronRight, Plus, Minus, Users } from 'lucide-react';

const ITEMS_PER_PAGE = 12;

const MemberMultiSelectModal = ({ 
  open, 
  onOpenChange, 
  members = [], 
  selectedMembers = [], // [{id, slot_count}]
  onSelectionChange,
  totalCycles = 0,
  title = 'Chọn thành viên',
  description = 'Tìm kiếm và chọn thành viên tham gia dây hụi'
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [localSelection, setLocalSelection] = useState(selectedMembers);

  // Sync local selection when modal opens
  useEffect(() => {
    if (open) {
      setSearchQuery('');
      setCurrentPage(1);
      setLocalSelection(selectedMembers);
    }
  }, [open, selectedMembers]);

  // Filter members based on search query
  const filteredMembers = useMemo(() => {
    if (!searchQuery.trim()) return members;
    
    const query = searchQuery.toLowerCase().trim();
    return members.filter(member => {
      const name = member.name?.toLowerCase() || '';
      const phone = member.phone?.toLowerCase() || '';
      return name.includes(query) || phone.includes(query);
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

  // Helper functions
  const isSelected = (memberId) => localSelection.some(m => m.id === memberId);
  
  const getSlotCount = (memberId) => {
    const member = localSelection.find(m => m.id === memberId);
    return member ? member.slot_count : 1;
  };

  const getTotalSlots = () => {
    return localSelection.reduce((sum, m) => sum + (m.slot_count || 1), 0);
  };

  const toggleMember = (memberId) => {
    if (isSelected(memberId)) {
      setLocalSelection(localSelection.filter(m => m.id !== memberId));
    } else {
      setLocalSelection([...localSelection, { id: memberId, slot_count: 1 }]);
    }
  };

  const updateSlotCount = (memberId, newCount) => {
    setLocalSelection(localSelection.map(m => 
      m.id === memberId ? { ...m, slot_count: Math.max(1, newCount) } : m
    ));
  };

  const handleConfirm = () => {
    onSelectionChange(localSelection);
    onOpenChange(false);
  };

  const selectAll = () => {
    const allIds = filteredMembers.map(m => m.id);
    const existingSelection = localSelection.filter(s => !allIds.includes(s.id));
    const newSelection = filteredMembers.map(m => {
      const existing = localSelection.find(s => s.id === m.id);
      return existing || { id: m.id, slot_count: 1 };
    });
    setLocalSelection([...existingSelection, ...newSelection]);
  };

  const deselectAll = () => {
    const filteredIds = filteredMembers.map(m => m.id);
    setLocalSelection(localSelection.filter(s => !filteredIds.includes(s.id)));
  };

  const totalSlots = getTotalSlots();
  const isSlotValid = totalCycles > 0 && totalSlots === totalCycles;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl flex items-center gap-2">
            <Users className="h-5 w-5 text-sky-500" />
            {title}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {/* Stats Bar */}
        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="bg-sky-50 text-sky-700 border-sky-200">
              Đã chọn: {localSelection.length} người
            </Badge>
            <Badge 
              variant="outline" 
              className={`${isSlotValid ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}
            >
              Tổng chân: {totalSlots} / {totalCycles || '?'} kỳ
            </Badge>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={selectAll}>
              Chọn tất cả
            </Button>
            <Button variant="outline" size="sm" onClick={deselectAll}>
              Bỏ chọn
            </Button>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Tìm theo tên hoặc số điện thoại..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="member-multi-search-input"
            autoFocus
          />
        </div>

        {/* Results count */}
        <div className="text-sm text-slate-600 px-1">
          Tìm thấy: <strong>{filteredMembers.length}</strong> thành viên
        </div>

        {/* Member Grid - using native CSS scroll */}
        <div className="border rounded-lg max-h-[350px] overflow-y-auto">
          <div className="p-2 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {paginatedMembers.length > 0 ? (
              paginatedMembers.map((member) => {
                const selected = isSelected(member.id);
                const slotCount = getSlotCount(member.id);

                return (
                  <div
                    key={member.id}
                    data-testid={`member-card-${member.id}`}
                  className={`
                    p-3 rounded-lg border-2 transition-all
                    ${selected 
                      ? 'border-sky-400 bg-sky-50' 
                      : 'border-slate-200 bg-white hover:border-slate-300'
                    }
                  `}
                >
                  {/* Member Info - Clickable */}
                  <div 
                    className="flex items-center gap-3 cursor-pointer"
                    onClick={() => toggleMember(member.id)}
                  >
                    {/* Checkbox */}
                    <div 
                      className={`
                        h-5 w-5 rounded-md border-2 flex items-center justify-center shrink-0
                        ${selected 
                          ? 'bg-sky-500 border-sky-500 text-white' 
                          : 'border-slate-300 bg-white'
                        }
                      `}
                    >
                      {selected && <Check className="h-3 w-3" />}
                    </div>

                    {/* Avatar */}
                    <div className={`
                      h-9 w-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0
                      ${selected ? 'bg-sky-500 text-white' : 'bg-slate-100 text-slate-700'}
                    `}>
                      {member.name?.charAt(0) || 'M'}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900 truncate text-sm">
                        {member.name || 'Unknown'}
                      </p>
                      <p className="text-xs text-slate-500 font-mono">
                        {member.phone || '-'}
                      </p>
                    </div>
                  </div>

                  {/* Slot Count Control - Only when selected */}
                  {selected && (
                    <div className="mt-3 pt-2 border-t border-sky-200">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-sky-700">Số chân:</span>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 w-7 p-0 border-sky-300"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateSlotCount(member.id, slotCount - 1);
                            }}
                            disabled={slotCount <= 1}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-8 text-center font-mono font-bold text-sky-700">
                            {slotCount}
                          </span>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 w-7 p-0 border-sky-300"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateSlotCount(member.id, slotCount + 1);
                            }}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="col-span-3 text-center py-12 text-slate-500">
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
              data-testid="multi-pagination-prev"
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
              data-testid="multi-pagination-next"
            >
              Sau
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        )}

        {/* Validation Warning */}
        {totalCycles > 0 && totalSlots !== totalCycles && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <p className="text-sm text-amber-800">
              ⚠️ Tổng số chân ({totalSlots}) phải bằng tổng số kỳ ({totalCycles}). 
              Mỗi chân = 1 lần hốt.
            </p>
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
            className="bg-sky-500 hover:bg-sky-600"
            data-testid="confirm-multi-selection"
          >
            <Check className="h-4 w-4 mr-2" />
            Xác nhận ({localSelection.length} người, {totalSlots} chân)
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default MemberMultiSelectModal;
