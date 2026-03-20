import React, { useEffect, useState, useCallback } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Progress } from '../components/ui/progress';
import api, { huiGroupAPI } from '../services/api';
import { formatVND, formatDate } from '../utils/formatters';
import { 
  Plus, 
  Users as UsersIcon, 
  Calendar, 
  Search, 
  Edit,
  Trash2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  CalendarDays,
  Loader2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

const HuiGroups = () => {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState('by-date'); // 'all', 'by-date' - Mặc định xem theo ngày
  const navigate = useNavigate();
  
  // Stats for selected date
  const [dateStats, setDateStats] = useState({
    total: 0,
    completed: 0,
    pending: 0,
    schedules: []
  });
  const [loadingStats, setLoadingStats] = useState(false);
  
  // Delete dialog state
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Format date to display
  const formatDisplayDate = (date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const compareDate = new Date(date);
    compareDate.setHours(0, 0, 0, 0);
    
    const diffDays = Math.round((compareDate - today) / (1000 * 60 * 60 * 24));
    
    const dateStr = date.toLocaleDateString('vi-VN', { 
      weekday: 'long', 
      day: 'numeric', 
      month: 'numeric',
      year: 'numeric'
    });
    
    if (diffDays === 0) return `Hôm nay - ${dateStr}`;
    if (diffDays === 1) return `Ngày mai - ${dateStr}`;
    if (diffDays === -1) return `Hôm qua - ${dateStr}`;
    return dateStr;
  };

  // Navigate dates
  const goToPrevDay = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() - 1);
    setSelectedDate(newDate);
  };

  const goToNextDay = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + 1);
    setSelectedDate(newDate);
  };

  const goToToday = () => {
    setSelectedDate(new Date());
  };

  // Fetch all groups
  const fetchGroups = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (searchTerm) params.search = searchTerm;
      
      const response = await huiGroupAPI.list(params);
      setGroups(response.data);
    } catch (error) {
      console.error('Error fetching groups:', error);
      toast.error('Không thể tải danh sách dây hụi');
    } finally {
      setLoading(false);
    }
  }, [searchTerm]);

  // Fetch stats for selected date
  const fetchDateStats = useCallback(async () => {
    if (viewMode !== 'by-date') return;
    
    setLoadingStats(true);
    try {
      const dateStr = selectedDate.toISOString().split('T')[0];
      const response = await api.get(`/hui-groups/schedules-by-date?date=${dateStr}`);
      setDateStats(response.data);
    } catch (error) {
      console.error('Error fetching date stats:', error);
      // Fallback - calculate from groups
      setDateStats({ total: 0, completed: 0, pending: 0, schedules: [] });
    } finally {
      setLoadingStats(false);
    }
  }, [selectedDate, viewMode]);

  useEffect(() => {
    const debounce = setTimeout(() => {
      fetchGroups();
    }, 300);
    return () => clearTimeout(debounce);
  }, [fetchGroups]);

  useEffect(() => {
    fetchDateStats();
  }, [fetchDateStats]);

  const handleDeleteClick = (e, group) => {
    e.stopPropagation();
    setSelectedGroup(group);
    setDeleteDialog(true);
  };

  const handleEditClick = (e, group) => {
    e.stopPropagation();
    navigate(`/hui-groups/${group.id}/edit`);
  };

  const handleDelete = async () => {
    if (!selectedGroup) return;
    
    setDeleting(true);
    try {
      await huiGroupAPI.delete(selectedGroup.id);
      toast.success('Xóa dây hụi thành công');
      setGroups(prev => prev.filter(g => g.id !== selectedGroup.id));
      setDeleteDialog(false);
      setSelectedGroup(null);
    } catch (error) {
      console.error('Error deleting group:', error);
      const message = error.response?.data?.detail || 'Không thể xóa dây hụi';
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  // Get status badge for a schedule
  const getScheduleStatusBadge = (schedule) => {
    if (schedule.is_completed) {
      return (
        <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300">
          <CheckCircle2 className="h-3 w-3 mr-1" />
          Đã xong
        </Badge>
      );
    }
    
    const dueDate = new Date(schedule.due_date);
    const now = new Date();
    
    if (dueDate < now) {
      return (
        <Badge className="bg-red-100 text-red-800 border-red-300">
          <AlertCircle className="h-3 w-3 mr-1" />
          Quá hạn
        </Badge>
      );
    }
    
    return (
      <Badge className="bg-amber-100 text-amber-800 border-amber-300">
        <Clock className="h-3 w-3 mr-1" />
        Chưa xong
      </Badge>
    );
  };

  // Calculate days until due
  const getDaysUntilDue = (nextDueDate) => {
    if (!nextDueDate) return null;
    const due = new Date(nextDueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-slate-900 tracking-tight">
              Dây hụi
            </h1>
            <p className="text-slate-600 mt-1">
              Quản lý {groups.length} dây hụi
            </p>
          </div>
          <Button
            onClick={() => navigate('/hui-groups/create')}
            className="bg-sky-500 hover:bg-sky-600"
            data-testid="create-hui-group-button"
          >
            <Plus className="h-4 w-4 mr-2" />
            Tạo dây hụi mới
          </Button>
        </div>

        {/* View Mode Toggle & Search */}
        <div className="flex flex-col gap-4">
          {/* View mode buttons */}
          <div className="flex flex-wrap gap-2">
            <Button
              variant={viewMode === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('all')}
              className={viewMode === 'all' ? 'bg-sky-500 hover:bg-sky-600' : ''}
            >
              Tất cả dây hụi
            </Button>
            <Button
              variant={viewMode === 'by-date' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('by-date')}
              className={viewMode === 'by-date' ? 'bg-sky-500 hover:bg-sky-600' : ''}
            >
              <CalendarDays className="h-4 w-4 mr-1" />
              Xem theo ngày
            </Button>
          </div>

          {/* Date Navigator - only show in by-date mode */}
          {viewMode === 'by-date' && (
            <Card className="border-sky-200 bg-sky-50/50">
              <CardContent className="py-4">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  {/* Date navigation */}
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={goToPrevDay}
                      className="border-sky-300"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    
                    <div className="px-4 py-2 bg-white rounded-lg border border-sky-200 min-w-[280px] text-center">
                      <p className="font-medium text-sky-900">
                        {formatDisplayDate(selectedDate)}
                      </p>
                    </div>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={goToNextDay}
                      className="border-sky-300"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={goToToday}
                      className="border-sky-300 ml-2"
                    >
                      Hôm nay
                    </Button>
                  </div>

                  {/* Stats for selected date */}
                  <div className="flex items-center gap-4">
                    {loadingStats ? (
                      <Loader2 className="h-5 w-5 animate-spin text-sky-500" />
                    ) : (
                      <>
                        <div className="text-center">
                          <p className="text-2xl font-bold text-sky-700">{dateStats.total}</p>
                          <p className="text-xs text-slate-500">Tổng kỳ</p>
                        </div>
                        <div className="h-10 w-px bg-sky-200" />
                        <div className="text-center">
                          <p className="text-2xl font-bold text-emerald-600">{dateStats.completed}</p>
                          <p className="text-xs text-slate-500">Đã xong</p>
                        </div>
                        <div className="h-10 w-px bg-sky-200" />
                        <div className="text-center">
                          <p className="text-2xl font-bold text-amber-600">{dateStats.pending}</p>
                          <p className="text-xs text-slate-500">Chưa xong</p>
                        </div>
                        {dateStats.total > 0 && (
                          <>
                            <div className="h-10 w-px bg-sky-200" />
                            <div className="w-32">
                              <div className="flex justify-between text-xs mb-1">
                                <span className="text-slate-500">Tiến độ</span>
                                <span className="text-sky-700 font-medium">
                                  {Math.round((dateStats.completed / dateStats.total) * 100)}%
                                </span>
                              </div>
                              <Progress 
                                value={(dateStats.completed / dateStats.total) * 100} 
                                className="h-2"
                              />
                            </div>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Search - only show in all mode */}
          {viewMode === 'all' && (
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Tìm kiếm dây hụi..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          )}
        </div>

        {/* Content based on view mode */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin h-8 w-8 border-4 border-sky-500 border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-slate-600">Đang tải...</p>
            </div>
          </div>
        ) : viewMode === 'by-date' ? (
          /* By Date View - Show schedules for selected date */
          <div className="space-y-4">
            {loadingStats ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="h-8 w-8 animate-spin text-sky-500" />
              </div>
            ) : dateStats.schedules.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {dateStats.schedules.map((schedule) => (
                  <Card
                    key={schedule.schedule_id}
                    className={`border cursor-pointer hover:shadow-lg transition-all ${
                      schedule.is_completed 
                        ? 'border-emerald-200 bg-emerald-50/30' 
                        : 'border-amber-200 bg-amber-50/30'
                    }`}
                    onClick={() => navigate(`/hui-groups/${schedule.hui_group_id}`)}
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <CardTitle className="font-heading text-lg">
                          {schedule.hui_group_name}
                        </CardTitle>
                        {getScheduleStatusBadge(schedule)}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {/* Cycle info */}
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-600">Kỳ {schedule.cycle_number}</span>
                        <span className="font-mono font-bold text-sky-700">
                          {formatVND(schedule.amount_per_cycle || 0)}
                        </span>
                      </div>
                      
                      {/* Members info */}
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <UsersIcon className="h-4 w-4" />
                        <span>{schedule.total_members} thành viên</span>
                      </div>
                      
                      {/* Payment progress if available */}
                      {schedule.members_should_pay !== undefined && schedule.members_should_pay > 0 && (
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-slate-500">Đã thu</span>
                            <span className={schedule.is_completed ? 'text-emerald-700' : 'text-amber-700'}>
                              {schedule.payments_verified}/{schedule.members_should_pay} người
                            </span>
                          </div>
                          <Progress 
                            value={(schedule.payments_verified / Math.max(schedule.members_should_pay, 1)) * 100} 
                            className="h-1.5"
                          />
                        </div>
                      )}
                      
                      {/* Receiver */}
                      {schedule.receiver_name && (
                        <div className="text-xs text-slate-500 pt-2 border-t border-slate-200">
                          Người hốt: <span className="font-medium text-slate-700">{schedule.receiver_name}</span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-16 bg-slate-50 rounded-lg border border-slate-200">
                <Calendar className="h-12 w-12 mx-auto mb-4 text-slate-300" />
                <h3 className="text-lg font-medium text-slate-900 mb-2">
                  Không có kỳ nào trong ngày này
                </h3>
                <p className="text-slate-500 mb-4">
                  Thử chọn ngày khác hoặc xem tất cả dây hụi
                </p>
                <Button variant="outline" onClick={() => setViewMode('all')}>
                  Xem tất cả dây hụi
                </Button>
              </div>
            )}
          </div>
        ) : groups.length > 0 ? (
          /* All Groups Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {groups.map((group) => {
              const daysUntilDue = getDaysUntilDue(group.next_due_date);
              const isUrgent = daysUntilDue !== null && daysUntilDue <= 0;
              const isUpcoming = daysUntilDue !== null && daysUntilDue <= 3;
              
              return (
                <Card
                  key={group.id}
                  className={`border-slate-200 hover:shadow-lg transition-all cursor-pointer relative ${
                    isUrgent ? 'border-red-300 bg-red-50/30' : 
                    isUpcoming ? 'border-yellow-300 bg-yellow-50/30' : ''
                  }`}
                  onClick={() => navigate(`/hui-groups/${group.id}`)}
                  data-testid={`hui-group-card-${group.id}`}
                >
                  {/* Action Buttons */}
                  <div className="absolute top-3 right-3 flex gap-1 z-10">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 hover:bg-sky-100"
                      onClick={(e) => handleEditClick(e, group)}
                    >
                      <Edit className="h-4 w-4 text-sky-600" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 hover:bg-red-100"
                      onClick={(e) => handleDeleteClick(e, group)}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>

                  <CardHeader className="pr-20">
                    <CardTitle className="font-heading text-lg flex items-center gap-2">
                      {group.name}
                      {isUrgent && (
                        <Badge className="bg-red-100 text-red-800 border-red-300">
                          <Clock className="h-3 w-3 mr-1" />
                          {daysUntilDue === 0 ? 'Hôm nay' : 'Quá hạn'}
                        </Badge>
                      )}
                    </CardTitle>
                  </CardHeader>
                  
                  <CardContent className="space-y-4">
                    {/* Amount per cycle */}
                    <div className="p-3 bg-sky-50 rounded-lg border border-sky-200">
                      <p className="text-xs text-sky-700 font-medium mb-1">
                        Số tiền mỗi kỳ
                      </p>
                      <p className="text-xl font-mono font-bold text-sky-900">
                        {formatVND(group.amount_per_cycle)}
                      </p>
                    </div>

                    {/* Next Due Date */}
                    {group.next_due_date ? (
                      <div className={`p-3 rounded-lg border ${
                        isUrgent ? 'bg-red-50 border-red-200' :
                        isUpcoming ? 'bg-yellow-50 border-yellow-200' :
                        'bg-slate-50 border-slate-200'
                      }`}>
                        <p className={`text-xs font-medium mb-1 ${
                          isUrgent ? 'text-red-700' :
                          isUpcoming ? 'text-yellow-700' :
                          'text-slate-700'
                        }`}>
                          Kỳ tiếp theo (#{group.next_cycle || group.current_cycle + 1})
                        </p>
                        <div className="flex items-center justify-between">
                          <p className={`text-sm font-medium ${
                            isUrgent ? 'text-red-900' :
                            isUpcoming ? 'text-yellow-900' :
                            'text-slate-900'
                          }`}>
                            {formatDate(group.next_due_date)}
                          </p>
                          {daysUntilDue !== null && (
                            <span className={`text-xs px-2 py-0.5 rounded-full ${
                              isUrgent ? 'bg-red-100 text-red-800' :
                              isUpcoming ? 'bg-yellow-100 text-yellow-800' :
                              'bg-slate-100 text-slate-700'
                            }`}>
                              {daysUntilDue === 0 ? 'Hôm nay' :
                               daysUntilDue === 1 ? 'Ngày mai' :
                               daysUntilDue < 0 ? `Quá ${Math.abs(daysUntilDue)} ngày` :
                               `Còn ${daysUntilDue} ngày`}
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 rounded-lg border bg-emerald-50 border-emerald-200">
                        <p className="text-xs font-medium text-emerald-700 mb-1">Trạng thái</p>
                        <p className="text-sm font-medium text-emerald-900">
                          <CheckCircle2 className="h-4 w-4 inline mr-1" />
                          Đã hoàn thành tất cả kỳ
                        </p>
                      </div>
                    )}

                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex items-center gap-2 text-sm">
                        <UsersIcon className="h-4 w-4 text-slate-400" />
                        <span className="text-slate-600">
                          {group.member_count || group.total_members} thành viên
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        <span className="text-slate-600">
                          Kỳ {group.current_cycle}/{group.total_cycles}
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-500">Tiến độ</span>
                        <span className="text-sky-700 font-medium">
                          {Math.round((group.current_cycle / group.total_cycles) * 100)}%
                        </span>
                      </div>
                      <Progress 
                        value={(group.current_cycle / group.total_cycles) * 100} 
                        className="h-1.5"
                      />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16 bg-slate-50 rounded-lg border border-slate-200">
            <UsersIcon className="h-12 w-12 mx-auto mb-4 text-slate-300" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">
              Chưa có dây hụi nào
            </h3>
            <p className="text-slate-500 mb-4">
              Bắt đầu tạo dây hụi đầu tiên của bạn
            </p>
            <Button onClick={() => navigate('/hui-groups/create')} className="bg-sky-500">
              <Plus className="h-4 w-4 mr-2" />
              Tạo dây hụi
            </Button>
          </div>
        )}

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialog} onOpenChange={setDeleteDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="text-red-600">Xác nhận xóa</DialogTitle>
              <DialogDescription>
                Bạn có chắc chắn muốn xóa dây hụi <strong>{selectedGroup?.name}</strong>? 
                Hành động này không thể hoàn tác và sẽ xóa tất cả dữ liệu liên quan.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteDialog(false)} disabled={deleting}>
                Hủy
              </Button>
              <Button 
                variant="destructive" 
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Đang xóa...
                  </>
                ) : (
                  'Xác nhận xóa'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default HuiGroups;
