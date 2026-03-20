import React, { useState, useEffect } from 'react';
import { customerPortalAPI, customerAuthAPI } from '../../services/api';
import CustomerLayout from '../../components/customer/CustomerLayout';
import {
    User, Phone, Mail, MapPin, CreditCard, Lock,
    Save, CheckCircle2, AlertCircle, Eye, EyeOff
} from 'lucide-react';

export default function CustomerProfile() {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Edit state
    const [editing, setEditing] = useState(false);
    const [editData, setEditData] = useState({ name: '', email: '', address: '' });
    const [saving, setSaving] = useState(false);
    const [saveMessage, setSaveMessage] = useState(null);

    // Password change state
    const [showPasswordForm, setShowPasswordForm] = useState(false);
    const [passwordData, setPasswordData] = useState({ current_password: '', new_password: '', confirm_password: '' });
    const [showCurrentPwd, setShowCurrentPwd] = useState(false);
    const [showNewPwd, setShowNewPwd] = useState(false);
    const [passwordSaving, setPasswordSaving] = useState(false);
    const [passwordMessage, setPasswordMessage] = useState(null);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await customerPortalAPI.getProfile();
                setProfile(res.data);
                setEditData({
                    name: res.data.name || '',
                    email: res.data.email || '',
                    address: res.data.address || '',
                });
            } catch (err) {
                setError(err.response?.data?.detail || 'Không thể tải thông tin');
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, []);

    const handleSaveProfile = async () => {
        setSaving(true);
        setSaveMessage(null);
        try {
            const res = await customerPortalAPI.updateProfile(editData);
            setProfile({ ...profile, ...res.data.member });
            setEditing(false);
            setSaveMessage({ type: 'success', text: 'Cập nhật thành công!' });
            setTimeout(() => setSaveMessage(null), 3000);
        } catch (err) {
            setSaveMessage({ type: 'error', text: err.response?.data?.detail || 'Cập nhật thất bại' });
        } finally {
            setSaving(false);
        }
    };

    const handleChangePassword = async () => {
        if (passwordData.new_password !== passwordData.confirm_password) {
            setPasswordMessage({ type: 'error', text: 'Mật khẩu xác nhận không khớp' });
            return;
        }
        if (passwordData.new_password.length < 6) {
            setPasswordMessage({ type: 'error', text: 'Mật khẩu mới phải có ít nhất 6 ký tự' });
            return;
        }

        setPasswordSaving(true);
        setPasswordMessage(null);
        try {
            await customerAuthAPI.changePassword({
                current_password: passwordData.current_password,
                new_password: passwordData.new_password,
            });
            setPasswordMessage({ type: 'success', text: 'Đổi mật khẩu thành công!' });
            setPasswordData({ current_password: '', new_password: '', confirm_password: '' });
            setShowPasswordForm(false);
            setTimeout(() => setPasswordMessage(null), 3000);
        } catch (err) {
            setPasswordMessage({ type: 'error', text: err.response?.data?.detail || 'Đổi mật khẩu thất bại' });
        } finally {
            setPasswordSaving(false);
        }
    };

    if (loading) {
        return (
            <CustomerLayout>
                <div className="flex items-center justify-center py-20">
                    <div className="w-8 h-8 border-3 border-sky-500 border-t-transparent rounded-full animate-spin" />
                </div>
            </CustomerLayout>
        );
    }

    if (error) {
        return (
            <CustomerLayout>
                <div className="text-center py-20">
                    <AlertCircle className="mx-auto mb-3 text-red-400" size={40} />
                    <p className="text-slate-600">{error}</p>
                </div>
            </CustomerLayout>
        );
    }

    return (
        <CustomerLayout>
            <h1 className="text-xl font-heading font-bold text-slate-900 tracking-tight mb-6">
                Thông tin tài khoản
            </h1>

            {/* Success/Error message */}
            {saveMessage && (
                <div className={`mb-4 px-4 py-3 rounded-xl text-sm flex items-center gap-2 ${saveMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
                    }`}>
                    {saveMessage.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                    {saveMessage.text}
                </div>
            )}
            {passwordMessage && (
                <div className={`mb-4 px-4 py-3 rounded-xl text-sm flex items-center gap-2 ${passwordMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
                    }`}>
                    {passwordMessage.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                    {passwordMessage.text}
                </div>
            )}

            {/* Profile Card */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 mb-4">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="font-heading font-semibold text-slate-900 text-sm flex items-center gap-2">
                        <User size={16} strokeWidth={1.5} />
                        Thông tin cá nhân
                    </h2>
                    {!editing ? (
                        <button
                            onClick={() => setEditing(true)}
                            className="text-sm text-sky-600 hover:text-sky-700 font-medium"
                        >
                            Chỉnh sửa
                        </button>
                    ) : (
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => {
                                    setEditing(false);
                                    setEditData({ name: profile.name || '', email: profile.email || '', address: profile.address || '' });
                                }}
                                className="text-sm text-slate-500 hover:text-slate-700"
                            >
                                Hủy
                            </button>
                            <button
                                onClick={handleSaveProfile}
                                disabled={saving}
                                className="flex items-center gap-1.5 bg-slate-900 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-slate-800 disabled:opacity-50"
                            >
                                <Save size={14} />
                                {saving ? 'Đang lưu...' : 'Lưu'}
                            </button>
                        </div>
                    )}
                </div>

                <div className="space-y-4">
                    {/* Name - editable */}
                    <ProfileField
                        icon={User}
                        label="Họ tên"
                        value={profile.name}
                        editing={editing}
                        editValue={editData.name}
                        onChange={(v) => setEditData({ ...editData, name: v })}
                    />

                    {/* Phone - read only */}
                    <ProfileField
                        icon={Phone}
                        label="Số điện thoại"
                        value={profile.phone}
                        readOnly
                    />

                    {/* Email - editable */}
                    <ProfileField
                        icon={Mail}
                        label="Email"
                        value={profile.email || 'Chưa cập nhật'}
                        editing={editing}
                        editValue={editData.email}
                        onChange={(v) => setEditData({ ...editData, email: v })}
                        placeholder="email@example.com"
                    />

                    {/* Address - editable */}
                    <ProfileField
                        icon={MapPin}
                        label="Địa chỉ"
                        value={profile.address || 'Chưa cập nhật'}
                        editing={editing}
                        editValue={editData.address}
                        onChange={(v) => setEditData({ ...editData, address: v })}
                        placeholder="Nhập địa chỉ"
                    />

                    {/* CCCD - read only */}
                    <ProfileField
                        icon={CreditCard}
                        label="CCCD/CMND"
                        value={profile.cccd || 'Chưa cập nhật'}
                        readOnly
                    />
                </div>
            </div>

            {/* Stats */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 mb-4">
                <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-50 rounded-lg p-3">
                        <span className="text-xs text-slate-500 block mb-1">Tham gia</span>
                        <span className="text-sm font-mono font-medium text-slate-900">
                            {profile.total_memberships || 0} dây hụi
                        </span>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-3">
                        <span className="text-xs text-slate-500 block mb-1">Ngày tham gia</span>
                        <span className="text-sm font-mono font-medium text-slate-900">
                            {profile.created_at ? new Date(profile.created_at).toLocaleDateString('vi-VN') : '—'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Change Password */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden mb-4">
                <button
                    onClick={() => setShowPasswordForm(!showPasswordForm)}
                    className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
                >
                    <span className="font-heading font-semibold text-sm text-slate-900 flex items-center gap-2">
                        <Lock size={16} strokeWidth={1.5} />
                        Đổi mật khẩu
                    </span>
                    <span className="text-xs text-slate-400">{showPasswordForm ? '▲' : '▼'}</span>
                </button>

                {showPasswordForm && (
                    <div className="border-t border-slate-200 p-5 space-y-4">
                        {/* Current password */}
                        <div>
                            <label className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5 block">
                                Mật khẩu hiện tại
                            </label>
                            <div className="relative">
                                <input
                                    type={showCurrentPwd ? 'text' : 'password'}
                                    value={passwordData.current_password}
                                    onChange={(e) => setPasswordData({ ...passwordData, current_password: e.target.value })}
                                    className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowCurrentPwd(!showCurrentPwd)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                                >
                                    {showCurrentPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        {/* New password */}
                        <div>
                            <label className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5 block">
                                Mật khẩu mới
                            </label>
                            <div className="relative">
                                <input
                                    type={showNewPwd ? 'text' : 'password'}
                                    value={passwordData.new_password}
                                    onChange={(e) => setPasswordData({ ...passwordData, new_password: e.target.value })}
                                    className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowNewPwd(!showNewPwd)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                                >
                                    {showNewPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        {/* Confirm */}
                        <div>
                            <label className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5 block">
                                Xác nhận mật khẩu mới
                            </label>
                            <input
                                type="password"
                                value={passwordData.confirm_password}
                                onChange={(e) => setPasswordData({ ...passwordData, confirm_password: e.target.value })}
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
                            />
                        </div>

                        <button
                            onClick={handleChangePassword}
                            disabled={passwordSaving}
                            className="w-full bg-slate-900 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 transition"
                        >
                            {passwordSaving ? 'Đang xử lý...' : 'Đổi mật khẩu'}
                        </button>
                    </div>
                )}
            </div>
        </CustomerLayout>
    );
}

function ProfileField({ icon: Icon, label, value, editing, editValue, onChange, readOnly, placeholder }) {
    return (
        <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center shrink-0 mt-0.5">
                <Icon size={14} className="text-slate-400" strokeWidth={1.5} />
            </div>
            <div className="flex-1 min-w-0">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest block mb-0.5">
                    {label}
                    {readOnly && <span className="ml-1 text-slate-300">(không thể sửa)</span>}
                </label>
                {editing && !readOnly ? (
                    <input
                        type="text"
                        value={editValue}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder={placeholder}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
                    />
                ) : (
                    <p className={`text-sm ${value && value !== 'Chưa cập nhật' ? 'text-slate-900' : 'text-slate-400 italic'}`}>
                        {value}
                    </p>
                )}
            </div>
        </div>
    );
}
