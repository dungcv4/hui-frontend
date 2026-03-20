import React, { useEffect, useState } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Switch } from '../components/ui/switch';
import { Label } from '../components/ui/label';
import api from '../services/api';
import { 
  Settings as SettingsIcon, 
  Webhook, 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertTriangle,
  Copy,
  ExternalLink,
  RefreshCw,
  Banknote,
  Send,
  MessageCircle,
  Users,
  Bell,
  Play,
  Loader2,
  Globe,
  Link2,
  Trash2,
  User,
  Phone,
  Lock,
  Save,
  Edit
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';

const Settings = () => {
  const { user, refreshUser } = useAuth();
  const [sepayStatus, setSepayStatus] = useState(null);
  const [telegramSettings, setTelegramSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingReminders, setSendingReminders] = useState(false);
  const [testingBot, setTestingBot] = useState(false);
  
  // Profile settings
  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: ''
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  
  // Password change
  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: ''
  });
  const [changingPassword, setChangingPassword] = useState(false);
  
  // Local telegram settings state
  const [localSettings, setLocalSettings] = useState({
    enabled: true,
    reminder_time_1: '08:00',
    reminder_time_2: '16:00',
    reminder_time_3: '21:00',
    reminder_1_enabled: true,
    reminder_2_enabled: true,
    reminder_3_enabled: true,
  });
  const [schedulerStatus, setSchedulerStatus] = useState(null);
  
  // Webhook configuration state
  const [webhookConfig, setWebhookConfig] = useState(null);
  const [loadingWebhookConfig, setLoadingWebhookConfig] = useState(false);
  const [customWebhookUrl, setCustomWebhookUrl] = useState('');
  const [savingWebhookUrl, setSavingWebhookUrl] = useState(false);
  const [deletingWebhook, setDeletingWebhook] = useState(false);
  const [quickSetupLoading, setQuickSetupLoading] = useState(false);
  
  // Current preview URL
  const currentServerUrl = process.env.REACT_APP_BACKEND_URL;

  useEffect(() => {
    fetchSepayStatus();
    fetchTelegramSettings();
    fetchSchedulerStatus();
    fetchWebhookConfig();
  }, []);
  
  // Initialize profile form when user data is available
  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        phone: user.phone || ''
      });
    }
  }, [user]);

  const fetchSepayStatus = async () => {
    try {
      const response = await api.get('/sepay/status');
      setSepayStatus(response.data);
    } catch (error) {
      console.error('Error fetching Sepay status:', error);
    }
  };

  const fetchSchedulerStatus = async () => {
    try {
      const response = await api.get('/scheduler/status');
      setSchedulerStatus(response.data);
    } catch (error) {
      console.error('Error fetching scheduler status:', error);
    }
  };

  const fetchWebhookConfig = async () => {
    setLoadingWebhookConfig(true);
    try {
      const response = await api.get('/telegram/webhook-config');
      setWebhookConfig(response.data);
      if (response.data.webhook_url) {
        setCustomWebhookUrl(response.data.webhook_url);
      }
    } catch (error) {
      console.error('Error fetching webhook config:', error);
    } finally {
      setLoadingWebhookConfig(false);
    }
  };

  const handleSetupCustomWebhook = async () => {
    if (!customWebhookUrl.trim()) {
      toast.error('Vui lòng nhập URL webhook');
      return;
    }
    
    // Validate URL format
    try {
      new URL(customWebhookUrl);
    } catch {
      toast.error('URL không hợp lệ. Vui lòng nhập URL đầy đủ (bắt đầu bằng https://)');
      return;
    }
    
    setSavingWebhookUrl(true);
    try {
      const response = await api.post('/telegram/setup-webhook', {
        webhook_base_url: customWebhookUrl.replace(/\/$/, '') // Remove trailing slash
      });
      if (response.data.success) {
        toast.success('Đã cài đặt webhook thành công!');
        fetchWebhookConfig();
      } else {
        toast.error(response.data.message || 'Không thể cài đặt webhook');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Không thể cài đặt webhook');
    } finally {
      setSavingWebhookUrl(false);
    }
  };

  const handleDeleteWebhook = async () => {
    if (!window.confirm('Bạn có chắc muốn xóa webhook? Bot sẽ không nhận được tin nhắn cho đến khi cài đặt lại.')) {
      return;
    }
    
    setDeletingWebhook(true);
    try {
      const response = await api.delete('/telegram/webhook');
      if (response.data.success) {
        toast.success('Đã xóa webhook');
        setCustomWebhookUrl('');
        fetchWebhookConfig();
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error('Không thể xóa webhook');
    } finally {
      setDeletingWebhook(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!profileForm.name.trim()) {
      toast.error('Vui lòng nhập tên');
      return;
    }
    if (!profileForm.phone.trim()) {
      toast.error('Vui lòng nhập số điện thoại');
      return;
    }
    
    setSavingProfile(true);
    try {
      const response = await api.put('/auth/profile', profileForm);
      if (response.data.success) {
        toast.success('Cập nhật thông tin thành công!');
        setEditingProfile(false);
        // Refresh user data in context
        if (refreshUser) {
          await refreshUser();
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Không thể cập nhật thông tin');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (!passwordForm.current_password) {
      toast.error('Vui lòng nhập mật khẩu hiện tại');
      return;
    }
    if (!passwordForm.new_password) {
      toast.error('Vui lòng nhập mật khẩu mới');
      return;
    }
    if (passwordForm.new_password.length < 6) {
      toast.error('Mật khẩu mới phải có ít nhất 6 ký tự');
      return;
    }
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      toast.error('Xác nhận mật khẩu không khớp');
      return;
    }
    
    setChangingPassword(true);
    try {
      const response = await api.put('/auth/change-password', {
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password
      });
      if (response.data.success) {
        toast.success('Đổi mật khẩu thành công!');
        setPasswordForm({
          current_password: '',
          new_password: '',
          confirm_password: ''
        });
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Không thể đổi mật khẩu');
    } finally {
      setChangingPassword(false);
    }
  };

  const fetchTelegramSettings = async () => {
    try {
      const response = await api.get('/telegram/settings');
      setTelegramSettings(response.data);
      if (response.data.settings) {
        setLocalSettings(response.data.settings);
      }
    } catch (error) {
      console.error('Error fetching Telegram settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveTelegramSettings = async () => {
    setSaving(true);
    try {
      await api.put('/telegram/settings', localSettings);
      // Reload scheduler with new times
      await api.post('/scheduler/reload');
      toast.success('Đã lưu cài đặt và cập nhật lịch gửi');
      fetchTelegramSettings();
      fetchSchedulerStatus();
    } catch (error) {
      toast.error('Không thể lưu cài đặt');
    } finally {
      setSaving(false);
    }
  };

  const testTelegramBot = async () => {
    setTestingBot(true);
    try {
      const response = await api.post('/telegram/test', {});
      if (response.data.success) {
        toast.success(`Bot @${response.data.bot_username} đang hoạt động!`);
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error('Không thể kết nối bot');
    } finally {
      setTestingBot(false);
    }
  };

  const setupWebhook = async () => {
    try {
      const backendUrl = process.env.REACT_APP_BACKEND_URL;
      const response = await api.post('/telegram/setup-webhook', {
        webhook_base_url: backendUrl
      });
      if (response.data.success) {
        toast.success('Đã cài đặt webhook thành công!');
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error('Không thể cài đặt webhook');
    }
  };

  // Quick setup webhook with current server URL
  const handleQuickSetupWebhook = async () => {
    setQuickSetupLoading(true);
    try {
      const response = await api.post('/telegram/setup-webhook', {
        webhook_base_url: currentServerUrl
      });
      if (response.data.success) {
        toast.success('🎉 Webhook đã được cài đặt với URL hiện tại!');
        fetchWebhookConfig();
      } else {
        toast.error(response.data.message || 'Không thể cài đặt webhook');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Không thể cài đặt webhook');
    } finally {
      setQuickSetupLoading(false);
    }
  };

  const sendBulkReminders = async (reminderType) => {
    setSendingReminders(true);
    try {
      const response = await api.post('/telegram/send-bulk-reminders', {
        reminder_type: reminderType
      });
      if (response.data.success) {
        toast.success(`Đã gửi ${response.data.sent}/${response.data.total} tin nhắn`);
      }
    } catch (error) {
      toast.error('Không thể gửi nhắc nhở');
    } finally {
      setSendingReminders(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Đã sao chép!');
  };

  const webhookUrl = `${process.env.REACT_APP_BACKEND_URL}/api/webhooks/sepay`;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-heading font-bold text-slate-900 tracking-tight">
            Cài đặt
          </h1>
          <p className="text-slate-600 mt-1">Quản lý thông tin và cấu hình hệ thống</p>
        </div>

        {/* Telegram Integration */}
        <Card className="border-blue-200 bg-gradient-to-r from-blue-50/50 to-sky-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading">
              <Send className="h-5 w-5 text-blue-500" />
              Tích hợp Telegram Bot
            </CardTitle>
            <CardDescription>
              Gửi nhắc nhở đóng hụi tự động qua Telegram
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Bot Status */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-white rounded-lg border flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <MessageCircle className="h-5 w-5 text-blue-500" />
                  <span className="text-sm font-medium">Trạng thái Bot</span>
                </div>
                <Badge className={telegramSettings?.bot_configured 
                  ? 'bg-green-100 text-green-800 border-green-300' 
                  : 'bg-red-100 text-red-800 border-red-300'
                }>
                  {telegramSettings?.bot_configured ? 'Đã kết nối' : 'Chưa cấu hình'}
                </Badge>
              </div>
              
              {telegramSettings?.bot_username && (
                <div className="p-4 bg-white rounded-lg border flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Send className="h-5 w-5 text-blue-500" />
                    <span className="text-sm font-medium">Bot Username</span>
                  </div>
                  <span className="font-mono text-blue-600">@{telegramSettings.bot_username}</span>
                </div>
              )}
              
              <div className="p-4 bg-white rounded-lg border flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-blue-500" />
                  <span className="text-sm font-medium">Đã liên kết</span>
                </div>
                <span className="text-2xl font-mono font-bold text-blue-600">
                  {telegramSettings?.linked_users_count || 0}
                </span>
              </div>
            </div>

            {/* Test Bot Button */}
            <div className="flex gap-3">
              <Button 
                onClick={testTelegramBot}
                disabled={testingBot}
                variant="outline"
                className="border-blue-300 text-blue-700 hover:bg-blue-50"
              >
                {testingBot ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <CheckCircle className="h-4 w-4 mr-2" />
                )}
                Test kết nối Bot
              </Button>
              
              <Button
                onClick={setupWebhook}
                variant="outline"
                className="border-green-300 text-green-700 hover:bg-green-50"
              >
                <Webhook className="h-4 w-4 mr-2" />
                Cài đặt Webhook
              </Button>
              
              {telegramSettings?.bot_username && (
                <Button
                  variant="outline"
                  onClick={() => window.open(`https://t.me/${telegramSettings.bot_username}`, '_blank')}
                  className="border-blue-300 text-blue-700 hover:bg-blue-50"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Mở Bot
                </Button>
              )}
            </div>

            {/* Reminder Schedule Settings */}
            <div className="p-4 bg-white rounded-lg border space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-medium text-slate-900 flex items-center gap-2">
                  <Clock className="h-5 w-5 text-slate-600" />
                  Lịch gửi nhắc nhở
                </h4>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-600">Bật/Tắt</span>
                  <Switch 
                    checked={localSettings.enabled}
                    onCheckedChange={(checked) => setLocalSettings({...localSettings, enabled: checked})}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Reminder 1 - Morning */}
                <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-yellow-800">🌅 Lần 1 - Sáng</span>
                    <Switch 
                      checked={localSettings.reminder_1_enabled}
                      onCheckedChange={(checked) => setLocalSettings({...localSettings, reminder_1_enabled: checked})}
                    />
                  </div>
                  <Input
                    type="time"
                    value={localSettings.reminder_time_1}
                    onChange={(e) => setLocalSettings({...localSettings, reminder_time_1: e.target.value})}
                    className="bg-white"
                    disabled={!localSettings.reminder_1_enabled}
                  />
                  <p className="text-xs text-yellow-700 mt-2">Bill đầy đủ + QR code</p>
                </div>
                
                {/* Reminder 2 - Afternoon */}
                <div className="p-3 bg-orange-50 rounded-lg border border-orange-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-orange-800">🌤️ Lần 2 - Chiều</span>
                    <Switch 
                      checked={localSettings.reminder_2_enabled}
                      onCheckedChange={(checked) => setLocalSettings({...localSettings, reminder_2_enabled: checked})}
                    />
                  </div>
                  <Input
                    type="time"
                    value={localSettings.reminder_time_2}
                    onChange={(e) => setLocalSettings({...localSettings, reminder_time_2: e.target.value})}
                    className="bg-white"
                    disabled={!localSettings.reminder_2_enabled}
                  />
                  <p className="text-xs text-orange-700 mt-2">Nhắc nhở chưa đóng</p>
                </div>
                
                {/* Reminder 3 - Evening */}
                <div className="p-3 bg-red-50 rounded-lg border border-red-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-red-800">🌙 Lần 3 - Tối</span>
                    <Switch 
                      checked={localSettings.reminder_3_enabled}
                      onCheckedChange={(checked) => setLocalSettings({...localSettings, reminder_3_enabled: checked})}
                    />
                  </div>
                  <Input
                    type="time"
                    value={localSettings.reminder_time_3}
                    onChange={(e) => setLocalSettings({...localSettings, reminder_time_3: e.target.value})}
                    className="bg-white"
                    disabled={!localSettings.reminder_3_enabled}
                  />
                  <p className="text-xs text-red-700 mt-2">Nhắc cuối ngày (chưa đóng)</p>
                </div>
              </div>
              
              <Button 
                onClick={saveTelegramSettings}
                disabled={saving}
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <CheckCircle className="h-4 w-4 mr-2" />
                )}
                Lưu cài đặt
              </Button>
              
              {/* Scheduler Status */}
              {schedulerStatus && (
                <div className="mt-3 p-3 bg-green-50 rounded-lg border border-green-200">
                  <p className="text-sm font-medium text-green-800 mb-2">
                    ⏰ Lịch tự động: {schedulerStatus.running ? '✅ Đang chạy' : '❌ Tắt'}
                  </p>
                  {schedulerStatus.jobs?.length > 0 && (
                    <div className="space-y-1 text-xs text-green-700">
                      {schedulerStatus.jobs.map((job, idx) => (
                        <div key={idx}>
                          • {job.id === 'morning_reminder' ? '🌅 Sáng' : job.id === 'afternoon_reminder' ? '🌤️ Chiều' : '🌙 Tối'}: 
                          {job.next_run ? ` lần tới ${new Date(job.next_run).toLocaleString('vi-VN')}` : ' chưa lên lịch'}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Manual Send Reminders */}
            <div className="p-4 bg-white rounded-lg border space-y-3">
              <h4 className="font-medium text-slate-900 flex items-center gap-2">
                <Bell className="h-5 w-5 text-slate-600" />
                Gửi nhắc nhở thủ công
              </h4>
              <p className="text-sm text-slate-600">
                Gửi nhắc nhở đến tất cả thành viên có hụi đến hạn hôm nay và chưa đóng
              </p>
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  onClick={() => sendBulkReminders(1)}
                  disabled={sendingReminders}
                  className="border-yellow-300 text-yellow-700 hover:bg-yellow-50"
                >
                  {sendingReminders ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Play className="h-4 w-4 mr-2" />}
                  Gửi Bill sáng
                </Button>
                <Button
                  variant="outline"
                  onClick={() => sendBulkReminders(2)}
                  disabled={sendingReminders}
                  className="border-orange-300 text-orange-700 hover:bg-orange-50"
                >
                  {sendingReminders ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Play className="h-4 w-4 mr-2" />}
                  Gửi nhắc chiều
                </Button>
                <Button
                  variant="outline"
                  onClick={() => sendBulkReminders(3)}
                  disabled={sendingReminders}
                  className="border-red-300 text-red-700 hover:bg-red-50"
                >
                  {sendingReminders ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Play className="h-4 w-4 mr-2" />}
                  Gửi nhắc tối
                </Button>
              </div>
            </div>

            {/* Instructions */}
            <Card className="border-blue-200 bg-blue-50/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-heading text-blue-900">
                  Hướng dẫn liên kết Telegram
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="space-y-3 text-sm text-blue-800">
                  <li className="flex gap-2">
                    <span className="font-bold">1.</span>
                    <span>Thành viên mở Telegram và tìm bot <strong>@{telegramSettings?.bot_username || 'HuiManagerBot'}</strong></span>
                  </li>
                  <li className="flex gap-2">
                    <span className="font-bold">2.</span>
                    <span>Nhắn <code className="px-2 py-0.5 bg-blue-100 rounded">/start</code> cho bot</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="font-bold">3.</span>
                    <span>Nhập <strong>số điện thoại</strong> đã đăng ký trong hệ thống</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="font-bold">4.</span>
                    <span>Bot sẽ tự động liên kết và gửi nhắc nhở!</span>
                  </li>
                </ol>
              </CardContent>
            </Card>
          </CardContent>
        </Card>

        {/* Telegram Webhook Configuration */}
        <Card className="border-purple-200 bg-gradient-to-r from-purple-50/30 to-pink-50/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading">
              <Globe className="h-5 w-5 text-purple-500" />
              Cấu hình Webhook Telegram
            </CardTitle>
            <CardDescription>
              Webhook cho phép bot nhận tin nhắn từ Telegram. Mỗi khi đổi server/URL, cần đăng ký lại webhook.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Current Status */}
            {loadingWebhookConfig ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-purple-500" />
              </div>
            ) : (
              <>
                {/* Quick Setup Section - Most Important */}
                <div className="p-4 bg-gradient-to-r from-sky-50 to-blue-50 rounded-lg border-2 border-sky-300">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <p className="font-medium text-sky-900 mb-1">🚀 Đăng ký nhanh (1 click)</p>
                      <p className="text-sm text-sky-700 mb-2">
                        Đăng ký webhook với URL server hiện tại. Dùng khi đổi server hoặc webhook bị gỡ.
                      </p>
                      <div className="flex items-center gap-2 p-2 bg-white rounded border border-sky-200">
                        <code className="text-xs font-mono text-sky-800 truncate flex-1">
                          {currentServerUrl}/api/telegram/webhook
                        </code>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 px-2 shrink-0"
                          onClick={() => copyToClipboard(`${currentServerUrl}/api/telegram/webhook`)}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    <Button
                      onClick={handleQuickSetupWebhook}
                      disabled={quickSetupLoading}
                      className="bg-sky-600 hover:bg-sky-700 shrink-0"
                      size="lg"
                    >
                      {quickSetupLoading ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Play className="h-4 w-4 mr-2" />
                      )}
                      Đăng ký ngay
                    </Button>
                  </div>
                </div>

                {/* Webhook Status Card */}
                <div className={`p-4 rounded-lg border ${
                  webhookConfig?.webhook_active 
                    ? 'bg-green-50 border-green-200' 
                    : 'bg-yellow-50 border-yellow-200'
                }`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      {webhookConfig?.webhook_active ? (
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      ) : (
                        <AlertTriangle className="h-5 w-5 text-yellow-600" />
                      )}
                      <span className={`font-medium ${
                        webhookConfig?.webhook_active ? 'text-green-800' : 'text-yellow-800'
                      }`}>
                        {webhookConfig?.webhook_active ? 'Webhook đang hoạt động' : 'Chưa cài đặt Webhook'}
                      </span>
                    </div>
                    <Badge className={
                      webhookConfig?.webhook_active 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-yellow-100 text-yellow-800'
                    }>
                      {webhookConfig?.webhook_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  
                  {webhookConfig?.webhook_url && (
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2">
                        <Link2 className="h-4 w-4 text-slate-500" />
                        <code className="flex-1 p-2 bg-white rounded border text-xs font-mono truncate">
                          {webhookConfig.webhook_url}
                        </code>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2"
                          onClick={() => copyToClipboard(webhookConfig.webhook_url)}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                      
                      {/* Check if URL matches current server */}
                      {webhookConfig.webhook_url !== `${currentServerUrl}/api/telegram/webhook` && (
                        <div className="p-2 bg-amber-100 rounded border border-amber-300">
                          <p className="text-amber-800 text-xs">
                            ⚠️ URL webhook không khớp với server hiện tại. Nhấn "Đăng ký ngay" ở trên để cập nhật.
                          </p>
                        </div>
                      )}
                      
                      {webhookConfig.pending_updates > 0 && (
                        <p className="text-yellow-700">
                          ⏳ Có {webhookConfig.pending_updates} tin nhắn đang chờ xử lý
                        </p>
                      )}
                      
                      {webhookConfig.last_error && (
                        <p className="text-red-600 text-xs">
                          ❌ Lỗi gần nhất: {webhookConfig.last_error}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Advanced: Custom Webhook URL Input */}
                <details className="group">
                  <summary className="cursor-pointer text-sm font-medium text-slate-600 hover:text-slate-900 py-2">
                    ⚙️ Cài đặt nâng cao (cho production)
                  </summary>
                  <div className="mt-3 space-y-3 p-4 bg-slate-50 rounded-lg border">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">
                        URL Webhook tùy chỉnh (khi triển khai production)
                      </label>
                      <div className="flex gap-2">
                        <Input
                          value={customWebhookUrl}
                          onChange={(e) => setCustomWebhookUrl(e.target.value)}
                          placeholder="https://your-production-domain.com"
                          className="font-mono text-sm"
                        />
                      </div>
                      <p className="text-xs text-slate-500">
                        Webhook sẽ được đăng ký tại: <code>{customWebhookUrl || 'https://your-domain.com'}/api/telegram/webhook</code>
                      </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3">
                      <Button
                        onClick={handleSetupCustomWebhook}
                        disabled={savingWebhookUrl || !customWebhookUrl.trim()}
                        className="bg-purple-600 hover:bg-purple-700"
                        size="sm"
                      >
                        {savingWebhookUrl ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Globe className="h-4 w-4 mr-2" />
                        )}
                        Cài đặt URL này
                      </Button>
                      
                      {webhookConfig?.webhook_active && (
                        <Button
                          variant="outline"
                          onClick={handleDeleteWebhook}
                          disabled={deletingWebhook}
                          className="border-red-300 text-red-700 hover:bg-red-50"
                          size="sm"
                        >
                          {deletingWebhook ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4 mr-2" />
                          )}
                          Xóa Webhook
                        </Button>
                      )}
                    </div>
                  </div>
                </details>

                {/* Refresh Button */}
                <div className="flex justify-end">
                  <Button
                    variant="outline"
                    onClick={fetchWebhookConfig}
                    className="border-slate-300"
                    size="sm"
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Làm mới trạng thái
                  </Button>
                </div>

                {/* Instructions */}
                <Card className="border-purple-200 bg-purple-50/50">
                  <CardContent className="pt-4">
                    <p className="text-sm font-medium text-purple-800 mb-2">💡 Khi nào cần đăng ký lại webhook?</p>
                    <ul className="space-y-1 text-sm text-purple-700">
                      <li>• Khi đổi server/preview URL mới</li>
                      <li>• Khi lỡ xóa webhook</li>
                      <li>• Khi bot không nhận được tin nhắn</li>
                      <li>• Khi deploy lên production domain mới</li>
                    </ul>
                  </CardContent>
                </Card>
              </>
            )}
          </CardContent>
        </Card>

        {/* Sepay Integration */}
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading">
              <Banknote className="h-5 w-5 text-sky-500" />
              Tích hợp Sepay.vn
            </CardTitle>
            <CardDescription>
              Tự động nhận diện chuyển khoản ngân hàng để thu tiền hụi
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Status */}
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border">
              <div className="flex items-center gap-3">
                <Webhook className="h-5 w-5 text-slate-600" />
                <span className="font-medium">Trạng thái tích hợp</span>
              </div>
              <Badge className={sepayStatus?.integration_active 
                ? 'bg-green-100 text-green-800 border-green-300' 
                : 'bg-yellow-100 text-yellow-800 border-yellow-300'
              }>
                {sepayStatus?.integration_active ? 'Đã kích hoạt' : 'Chưa cấu hình'}
              </Badge>
            </div>

            {/* Webhook URL */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Webhook URL</label>
              <div className="flex gap-2">
                <Input
                  value={webhookUrl}
                  readOnly
                  className="font-mono text-sm bg-slate-50"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyToClipboard(webhookUrl)}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-slate-500">
                Nhập URL này vào cấu hình webhook của Sepay.vn
              </p>
            </div>

            {/* Statistics */}
            {sepayStatus?.statistics && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-3 bg-slate-50 rounded-lg text-center">
                  <p className="text-2xl font-mono font-bold text-slate-900">
                    {sepayStatus.statistics.total_webhooks}
                  </p>
                  <p className="text-xs text-slate-600">Tổng webhook</p>
                </div>
                <div className="p-3 bg-green-50 rounded-lg text-center">
                  <p className="text-2xl font-mono font-bold text-green-600">
                    {sepayStatus.statistics.success}
                  </p>
                  <p className="text-xs text-green-700">Thành công</p>
                </div>
                <div className="p-3 bg-red-50 rounded-lg text-center">
                  <p className="text-2xl font-mono font-bold text-red-600">
                    {sepayStatus.statistics.failed}
                  </p>
                  <p className="text-xs text-red-700">Thất bại</p>
                </div>
                <div className="p-3 bg-yellow-50 rounded-lg text-center">
                  <p className="text-2xl font-mono font-bold text-yellow-600">
                    {sepayStatus.statistics.pending_review}
                  </p>
                  <p className="text-xs text-yellow-700">Cần xem xét</p>
                </div>
              </div>
            )}

            {/* Setup Instructions */}
            <Card className="border-sky-200 bg-sky-50/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-heading text-sky-900">
                  Hướng dẫn cấu hình Sepay.vn
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="space-y-3 text-sm text-sky-800">
                  <li className="flex gap-2">
                    <span className="font-bold">1.</span>
                    <span>Đăng nhập vào <a href="https://my.sepay.vn" target="_blank" rel="noopener noreferrer" className="text-sky-600 underline inline-flex items-center gap-1">Sepay.vn <ExternalLink className="h-3 w-3" /></a></span>
                  </li>
                  <li className="flex gap-2">
                    <span className="font-bold">2.</span>
                    <span>Vào mục <strong>Cài đặt &gt; Webhook</strong></span>
                  </li>
                  <li className="flex gap-2">
                    <span className="font-bold">3.</span>
                    <span>Thêm webhook mới với URL ở trên</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="font-bold">4.</span>
                    <span>Chọn sự kiện: <strong>Giao dịch tiền vào (Transfer In)</strong></span>
                  </li>
                  <li className="flex gap-2">
                    <span className="font-bold">5.</span>
                    <span>Lưu và kiểm tra bằng cách chuyển khoản thử</span>
                  </li>
                </ol>
              </CardContent>
            </Card>
          </CardContent>
        </Card>

        {/* Account Settings */}
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading">
              <User className="h-5 w-5 text-sky-500" />
              Thông tin Chủ hụi
            </CardTitle>
            <CardDescription>
              Cập nhật thông tin cá nhân hiển thị trong hệ thống và trên bill
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Profile Info */}
            <div className="p-4 bg-slate-50 rounded-lg border space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-medium text-slate-900 flex items-center gap-2">
                  <User className="h-4 w-4 text-slate-600" />
                  Thông tin cơ bản
                </h4>
                {!editingProfile && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingProfile(true)}
                    className="text-sky-600 hover:bg-sky-50"
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Sửa
                  </Button>
                )}
              </div>
              
              {editingProfile ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Họ và tên *</Label>
                    <Input
                      id="name"
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      placeholder="Nhập họ và tên..."
                    />
                    <p className="text-xs text-slate-500">Tên này sẽ hiển thị trên bill và thông báo</p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="phone">Số điện thoại *</Label>
                    <Input
                      id="phone"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      placeholder="Nhập số điện thoại..."
                    />
                    <p className="text-xs text-slate-500">Số điện thoại để đăng nhập và liên hệ</p>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button
                      onClick={handleSaveProfile}
                      disabled={savingProfile}
                      className="bg-sky-600 hover:bg-sky-700"
                    >
                      {savingProfile ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4 mr-2" />
                      )}
                      Lưu thay đổi
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setEditingProfile(false);
                        setProfileForm({
                          name: user?.name || '',
                          phone: user?.phone || ''
                        });
                      }}
                    >
                      Hủy
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between py-2 border-b border-slate-200">
                    <span className="text-sm text-slate-600 flex items-center gap-2">
                      <User className="h-4 w-4" />
                      Họ và tên
                    </span>
                    <span className="font-medium text-slate-900">{user?.name || 'Chưa cập nhật'}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-slate-200">
                    <span className="text-sm text-slate-600 flex items-center gap-2">
                      <Phone className="h-4 w-4" />
                      Số điện thoại
                    </span>
                    <span className="font-mono text-slate-900">{user?.phone || 'Chưa cập nhật'}</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm text-slate-600">Vai trò</span>
                    <Badge className="bg-sky-100 text-sky-800 border-sky-300">
                      {user?.role === 'owner' ? 'Chủ hụi' : user?.role === 'staff' ? 'Nhân viên' : 'Thành viên'}
                    </Badge>
                  </div>
                </div>
              )}
            </div>
            
            {/* Change Password */}
            <div className="p-4 bg-slate-50 rounded-lg border space-y-4">
              <h4 className="font-medium text-slate-900 flex items-center gap-2">
                <Lock className="h-4 w-4 text-slate-600" />
                Đổi mật khẩu
              </h4>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="current_password">Mật khẩu hiện tại</Label>
                  <Input
                    id="current_password"
                    type="password"
                    value={passwordForm.current_password}
                    onChange={(e) => setPasswordForm({ ...passwordForm, current_password: e.target.value })}
                    placeholder="Nhập mật khẩu hiện tại..."
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="new_password">Mật khẩu mới</Label>
                    <Input
                      id="new_password"
                      type="password"
                      value={passwordForm.new_password}
                      onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
                      placeholder="Ít nhất 6 ký tự..."
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="confirm_password">Xác nhận mật khẩu mới</Label>
                    <Input
                      id="confirm_password"
                      type="password"
                      value={passwordForm.confirm_password}
                      onChange={(e) => setPasswordForm({ ...passwordForm, confirm_password: e.target.value })}
                      placeholder="Nhập lại mật khẩu..."
                    />
                  </div>
                </div>
                
                <Button
                  onClick={handleChangePassword}
                  disabled={changingPassword}
                  variant="outline"
                  className="border-slate-300"
                >
                  {changingPassword ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Lock className="h-4 w-4 mr-2" />
                  )}
                  Đổi mật khẩu
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Settings;
