import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { customerPortalAPI } from '../../services/api';
import CustomerLayout from '../../components/customer/CustomerLayout';
import {
    Layers, ChevronRight, AlertCircle, CheckCircle2, Clock,
    Calendar, Banknote
} from 'lucide-react';

function formatVND(amount) {
    if (!amount && amount !== 0) return '0 ₫';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

const cycleTypeLabel = { daily: 'Ngày', weekly: 'Tuần', monthly: 'Tháng' };

export default function CustomerHuiGroups() {
    const [groups, setGroups] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetch = async () => {
            try {
                const res = await customerPortalAPI.getHuiGroups();
                setGroups(res.data);
            } catch (err) {
                setError(err.response?.data?.detail || 'Không thể tải dữ liệu');
            } finally {
                setLoading(false);
            }
        };
        fetch();
    }, []);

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
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-xl font-heading font-bold text-slate-900 tracking-tight flex items-center gap-2">
                    <Layers size={22} strokeWidth={1.5} />
                    Dây hụi của tôi
                </h1>
                <span className="text-xs font-mono text-slate-400 bg-slate-100 px-2.5 py-1 rounded-lg">
                    {groups.length} dây
                </span>
            </div>

            {groups.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
                    <Layers className="mx-auto mb-3 text-slate-300" size={44} />
                    <p className="text-sm text-slate-500">Bạn chưa tham gia dây hụi nào</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {groups.map((hui) => (
                        <Link
                            key={hui.membership_id}
                            to={`/customer/hui/${hui.hui_group_id}`}
                            className="block bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-shadow group"
                        >
                            {/* Title */}
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="font-heading font-semibold text-slate-900 group-hover:text-sky-600 transition-colors">
                                    {hui.hui_group_name}
                                </h3>
                                <ChevronRight size={16} className="text-slate-400 group-hover:text-sky-500 transition-colors" />
                            </div>

                            {/* Progress */}
                            <div className="flex items-center gap-3 mb-3">
                                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-sky-500 rounded-full transition-all"
                                        style={{ width: `${hui.progress}%` }}
                                    />
                                </div>
                                <span className="text-xs font-mono text-slate-500 shrink-0">
                                    {hui.current_cycle}/{hui.total_cycles}
                                </span>
                            </div>

                            {/* Info Grid */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                                <div className="flex items-center gap-1.5 text-slate-500">
                                    <Banknote size={12} className="text-slate-400" />
                                    {formatVND(hui.amount_per_cycle)}/kỳ
                                </div>
                                <div className="flex items-center gap-1.5 text-slate-500">
                                    <Calendar size={12} className="text-slate-400" />
                                    {cycleTypeLabel[hui.cycle_type] || hui.cycle_type}
                                </div>
                                <div>
                                    {hui.has_received ? (
                                        <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                                            <CheckCircle2 size={12} /> Đã hốt {hui.received_cycle ? `(kỳ ${hui.received_cycle})` : ''}
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                                            <Clock size={12} /> Chưa hốt
                                        </span>
                                    )}
                                </div>
                                {hui.slot_count > 1 && (
                                    <span className="text-sky-600 font-medium">
                                        {hui.slot_count} chân
                                    </span>
                                )}
                            </div>

                            {/* Paid cycles info */}
                            <div className="mt-2 text-[11px] text-slate-400">
                                Đã đóng {hui.total_paid_cycles || 0} kỳ
                                {hui.start_date && <> • Bắt đầu {new Date(hui.start_date).toLocaleDateString('vi-VN')}</>}
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </CustomerLayout>
    );
}
