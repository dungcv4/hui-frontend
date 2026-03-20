import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { formatDate, formatVND } from '../../utils/formatters';
import { Calendar, User, CheckCircle, Clock, AlertCircle, Banknote, UserPlus } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'sonner';
import MemberSelectorModal from './MemberSelectorModal';

const ScheduleTimeline = ({ schedules, members, groupId, onUpdate }) => {
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [completeModalOpen, setCompleteModalOpen] = useState(false);
  const [selectedReceiver, setSelectedReceiver] = useState('');
  const [loading, setLoading] = useState(false);

  const getScheduleStatus = (schedule) => {
    if (schedule.is_completed) return 'completed';
    
    const dueDate = new Date(schedule.due_date);
    const today = new Date();
    
    if (dueDate < today) return 'overdue';
    if (dueDate.toDateString() === today.toDateString()) return 'today';
    return 'upcoming';
  };

  const getStatusBadge = (status) => {
    const badges = {
      completed: { label: 'Hoàn thành', class: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
      today: { label: 'Hôm nay', class: 'bg-sky-50 text-sky-700 border-sky-200' },
      overdue: { label: 'Quá hạn', class: 'bg-red-50 text-red-700 border-red-200' },
      upcoming: { label: 'Sắp tới', class: 'bg-slate-50 text-slate-700 border-slate-200' },
    };
    return badges[status] || badges.upcoming;
  };

  const getReceiverName = (receiverMembershipId) => {
    if (!receiverMembershipId) return 'Chưa chỉ định';
    const membership = members.find(m => m.id === receiverMembershipId);
    return membership?.member?.name || 'Unknown';
  };

  const handleAssignReceiver = async () => {
    if (!selectedReceiver) {
      toast.error('Vui lòng chọn người nhận');
      return;
    }

    setLoading(true);
    try {
      await api.put(`/hui-groups/${groupId}/schedules/${selectedSchedule.cycle_number}`, {
        receiver_membership_id: selectedReceiver
      });
      
      toast.success('Chỉ định thành công!');
      setAssignModalOpen(false);
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Error assigning receiver:', error);
      toast.error(error.response?.data?.detail || 'Chỉ định thất bại');
    } finally {
      setLoading(false);
    }
  };

  // New function that accepts member ID directly (for modal callback)
  const handleAssignReceiverWithMember = async (memberId) => {
    if (!memberId) {
      toast.error('Vui lòng chọn người nhận');
      return;
    }

    setLoading(true);
    try {
      await api.put(`/hui-groups/${groupId}/schedules/${selectedSchedule.cycle_number}`, {
        receiver_membership_id: memberId
      });
      
      toast.success('Chỉ định thành công!');
      setAssignModalOpen(false);
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Error assigning receiver:', error);
      toast.error(error.response?.data?.detail || 'Chỉ định thất bại');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteCycle = async () => {
    if (!selectedSchedule) return;

    setLoading(true);
    try {
      await api.post(`/hui-groups/${groupId}/schedules/${selectedSchedule.cycle_number}/complete`);
      
      toast.success('Hoàn thành kỳ và chi tiền thành công!');
      setCompleteModalOpen(false);
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Error completing cycle:', error);
      toast.error(error.response?.data?.detail || 'Hoàn thành kỳ thất bại');
    } finally {
      setLoading(false);
    }
  };

  const openAssignModal = (schedule) => {
    setSelectedSchedule(schedule);
    setSelectedReceiver(schedule.receiver_membership_id || '');
    setAssignModalOpen(true);
  };

  const openCompleteModal = (schedule) => {
    setSelectedSchedule(schedule);
    setCompleteModalOpen(true);
  };

  // Count how many times each member has been assigned
  const getAssignmentCount = (membershipId) => {
    return schedules.filter(s => s.receiver_membership_id === membershipId).length;
  };

  // Get available members (those who haven't been assigned for all their slots)
  const availableMembers = members.filter(m => {
    const assignedCount = getAssignmentCount(m.id);
    const slotCount = m.slot_count || 1;
    // Allow if: not assigned all slots yet OR is the current selection (for editing)
    return assignedCount < slotCount || m.id === selectedReceiver;
  });

  // Get total assigned slots count
  const totalAssignedSlots = schedules.filter(s => s.receiver_membership_id).length;

  return (
    <>
      <div className="space-y-4">
        {schedules.map((schedule) => {
          const status = getScheduleStatus(schedule);
          const statusBadge = getStatusBadge(status);
          const receiverName = getReceiverName(schedule.receiver_membership_id);

          return (
            <Card
              key={schedule.id}
              className={`border-slate-200 ${
                status === 'today' ? 'ring-2 ring-sky-400' : ''
              } ${
                status === 'completed' ? 'bg-slate-50' : ''
              }`}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  {/* Left: Cycle info */}
                  <div className="flex items-center gap-4">
                    <div className="flex flex-col items-center justify-center h-16 w-16 rounded-lg bg-slate-100">
                      <span className="text-xs text-slate-600">Kỳ</span>
                      <span className="text-2xl font-bold font-heading text-slate-900">
                        {schedule.cycle_number}
                      </span>
                    </div>
                    
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        <span className="font-medium text-slate-900">
                          {formatDate(schedule.due_date)}
                        </span>
                        <Badge variant="outline" className={statusBadge.class}>
                          {statusBadge.label}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center gap-2 text-sm">
                        <User className="h-3 w-3 text-slate-400" />
                        <span className="text-slate-600">
                          Người hốt: <span className="font-medium text-slate-900">{receiverName}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Amount & Actions */}
                  <div className="flex items-center gap-4">
                    {schedule.is_completed ? (
                      <div className="text-right">
                        <div className="text-sm text-slate-600">Đã chi</div>
                        <div className="font-mono font-bold text-emerald-700">
                          {formatVND(schedule.distribution_amount || 0)}
                        </div>
                      </div>
                    ) : (
                      <div className="text-right">
                        <div className="text-sm text-slate-600">Dự kiến chi</div>
                        <div className="font-mono font-bold text-slate-900">
                          {formatVND(schedule.distribution_amount || 0)}
                        </div>
                      </div>
                    )}

                    {!schedule.is_completed && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openAssignModal(schedule)}
                      >
                        {schedule.receiver_membership_id ? 'Đổi người' : 'Chỉ định'}
                      </Button>
                    )}

                    {/* Complete Cycle Button */}
                    {!schedule.is_completed && schedule.receiver_membership_id && (
                      <Button
                        size="sm"
                        onClick={() => openCompleteModal(schedule)}
                        className="bg-emerald-500 hover:bg-emerald-600"
                      >
                        <Banknote className="h-4 w-4 mr-1" />
                        Hoàn thành
                      </Button>
                    )}
                    
                    {schedule.is_completed && (
                      <CheckCircle className="h-6 w-6 text-emerald-600" />
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Assignment Modal - Using Scalable Member Selector */}
      <MemberSelectorModal
        open={assignModalOpen}
        onOpenChange={setAssignModalOpen}
        members={availableMembers}
        selectedMemberId={selectedReceiver}
        onSelect={(memberId) => {
          setSelectedReceiver(memberId);
          // Auto-submit after selection
          handleAssignReceiverWithMember(memberId);
        }}
        title={`Chỉ định người hốt - Kỳ ${selectedSchedule?.cycle_number}`}
        description={`Ngày đến hạn: ${formatDate(selectedSchedule?.due_date)} • ${availableMembers.length} thành viên còn chân khả dụng • Đã chỉ định: ${totalAssignedSlots}/${schedules.length} kỳ`}
        getAssignmentCount={getAssignmentCount}
        schedules={schedules}
      />

      {/* Complete Cycle Modal */}
      <Dialog open={completeModalOpen} onOpenChange={setCompleteModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading">
              Hoàn thành kỳ {selectedSchedule?.cycle_number} - Chi tiền
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 mt-4">
            <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
              <div className="flex items-center gap-2 mb-3">
                <Banknote className="h-5 w-5 text-emerald-600" />
                <span className="font-medium text-emerald-800">Thông tin chi tiền</span>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-emerald-700">Người nhận:</span>
                  <span className="font-medium text-emerald-900">
                    {getReceiverName(selectedSchedule?.receiver_membership_id)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-emerald-700">Ngày đến hạn:</span>
                  <span className="font-medium text-emerald-900">
                    {formatDate(selectedSchedule?.due_date)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-emerald-700">Số tiền dự kiến chi:</span>
                  <span className="font-mono font-bold text-emerald-900">
                    {formatVND(selectedSchedule?.distribution_amount || 0)}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
              <p className="text-sm text-yellow-800">
                ⚠️ Sau khi hoàn thành, kỳ này sẽ được đánh dấu là đã chi tiền và không thể thay đổi.
              </p>
            </div>

            <div className="flex gap-2 justify-end pt-4">
              <Button
                variant="outline"
                onClick={() => setCompleteModalOpen(false)}
                disabled={loading}
              >
                Hủy
              </Button>
              <Button
                onClick={handleCompleteCycle}
                disabled={loading}
                className="bg-emerald-500 hover:bg-emerald-600"
              >
                {loading ? 'Đang xử lý...' : 'Xác nhận chi tiền'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ScheduleTimeline;