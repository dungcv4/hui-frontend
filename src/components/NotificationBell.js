import React, { useState, useRef, useEffect } from 'react';
import { Bell, Check, CheckCheck, X, ArrowDownLeft, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { useNotifications } from '../contexts/NotificationContext';
import { formatVND } from '../utils/formatters';
import { useNavigate } from 'react-router-dom';

const NotificationBell = () => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  
  const {
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Format time ago
  const formatTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffSeconds = Math.floor((now - date) / 1000);
    
    if (diffSeconds < 60) return 'Vừa xong';
    if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)} phút trước`;
    if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)} giờ trước`;
    return `${Math.floor(diffSeconds / 86400)} ngày trước`;
  };

  const handleNotificationClick = (notification) => {
    // Mark as read
    if (!notification.is_read) {
      markAsRead(notification.id);
    }
    
    // Navigate to transactions page
    navigate('/transactions');
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <Button
        variant="ghost"
        size="sm"
        className="relative p-2 hover:bg-slate-100"
        onClick={() => setIsOpen(!isOpen)}
        data-testid="notification-bell"
      >
        <Bell className={`h-5 w-5 ${unreadCount > 0 ? 'text-sky-600' : 'text-slate-600'}`} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-xs font-bold rounded-full animate-pulse">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </Button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-xl border border-slate-200 z-50 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-sky-600" />
              <h3 className="font-semibold text-slate-900">Thông báo</h3>
              {unreadCount > 0 && (
                <Badge className="bg-sky-100 text-sky-800 text-xs">
                  {unreadCount} mới
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0"
                onClick={fetchNotifications}
                disabled={loading}
                title="Làm mới"
              >
                <RefreshCw className={`h-3.5 w-3.5 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
              </Button>
              {unreadCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs text-sky-600 hover:text-sky-700"
                  onClick={markAllAsRead}
                  title="Đánh dấu tất cả đã đọc"
                >
                  <CheckCheck className="h-3.5 w-3.5 mr-1" />
                  Đọc tất cả
                </Button>
              )}
            </div>
          </div>

          {/* Notification List */}
          <div className="max-h-[400px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="py-12 text-center text-slate-500">
                <Bell className="h-10 w-10 mx-auto mb-3 text-slate-300" />
                <p className="text-sm">Chưa có thông báo mới</p>
                <p className="text-xs mt-1 text-slate-400">
                  Thông báo giao dịch sẽ hiển thị ở đây
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-4 hover:bg-slate-50 cursor-pointer transition-colors ${
                      !notification.is_read ? 'bg-sky-50/50' : ''
                    }`}
                    onClick={() => handleNotificationClick(notification)}
                  >
                    <div className="flex items-start gap-3">
                      {/* Icon */}
                      <div className={`p-2 rounded-full ${
                        notification.type === 'new_transaction' 
                          ? 'bg-emerald-100' 
                          : 'bg-slate-100'
                      }`}>
                        <ArrowDownLeft className={`h-4 w-4 ${
                          notification.type === 'new_transaction'
                            ? 'text-emerald-600'
                            : 'text-slate-600'
                        }`} />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className={`text-sm ${!notification.is_read ? 'font-semibold text-slate-900' : 'text-slate-700'}`}>
                            {notification.title}
                          </p>
                          {!notification.is_read && (
                            <span className="flex-shrink-0 w-2 h-2 bg-sky-500 rounded-full mt-1.5" />
                          )}
                        </div>
                        
                        {notification.amount && (
                          <p className="text-lg font-mono font-bold text-emerald-600 mt-0.5">
                            +{formatVND(notification.amount)}
                          </p>
                        )}
                        
                        {notification.description && (
                          <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                            {notification.description}
                          </p>
                        )}
                        
                        <p className="text-xs text-slate-400 mt-1.5">
                          {formatTimeAgo(notification.created_at)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="px-4 py-2 bg-slate-50 border-t border-slate-200">
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-sm text-sky-600 hover:text-sky-700"
                onClick={() => {
                  navigate('/transactions');
                  setIsOpen(false);
                }}
              >
                Xem tất cả giao dịch
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
