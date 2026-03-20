import React, { useState, useEffect } from 'react';
import { customerPortalAPI } from '../../services/api';
import {
    BarChart3, TrendingUp, TrendingDown, Wallet, ArrowUpCircle, ArrowDownCircle,
    Clock, CheckCircle, AlertTriangle, XCircle, RefreshCw, AlertCircle, Calendar
} from 'lucide-react';

const formatVND = (amount) => {
    if (!amount && amount !== 0) return '0 ₫';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(amount);
};

const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

export default function CustomerStatistics() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchStats();
    }, []);

    const fetchStats = async () => {
        try {
            setLoading(true);
            const res = await customerPortalAPI.getStatistics();
            setData(res.data);
        } catch (err) {
            setError('Không thể tải dữ liệu thống kê');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
                <RefreshCw size={32} style={{ animation: 'spin 1s linear infinite', color: '#3b82f6' }} />
                <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#ef4444' }}>
                <AlertCircle size={48} style={{ margin: '0 auto 1rem' }} />
                <p>{error}</p>
            </div>
        );
    }

    // Find max for chart scaling
    const chartMax = Math.max(
        ...data.monthly_chart.map(m => Math.max(m.paid, m.received)),
        1
    );

    return (
        <div style={{ maxWidth: '900px', margin: '0 auto', padding: '1.5rem 1rem' }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0 0 1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <BarChart3 size={24} color="#3b82f6" /> Thống kê tài chính
            </h1>

            {/* ====== OVERVIEW CARDS ====== */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem', marginBottom: '1.5rem' }}>
                <OverviewCard icon={<ArrowDownCircle size={22} />} label="Tổng đã đóng" value={formatVND(data.total_paid)} color="#ef4444" bg="#fef2f2" />
                <OverviewCard icon={<ArrowUpCircle size={22} />} label="Tổng đã nhận" value={formatVND(data.total_received)} color="#10b981" bg="#ecfdf5" />
                <OverviewCard
                    icon={data.net_position >= 0 ? <TrendingUp size={22} /> : <TrendingDown size={22} />}
                    label="Vị thế ròng"
                    value={formatVND(data.net_position)}
                    color={data.net_position >= 0 ? '#10b981' : '#ef4444'}
                    bg={data.net_position >= 0 ? '#ecfdf5' : '#fef2f2'}
                />
                <OverviewCard icon={<Wallet size={22} />} label="Còn phải đóng" value={formatVND(data.total_remaining)} color="#f59e0b" bg="#fffbeb" />
            </div>

            {/* ====== PAYMENT STATUS ====== */}
            <div style={{
                background: '#fff', borderRadius: '14px', padding: '1.25rem',
                border: '1px solid #e5e7eb', marginBottom: '1.5rem',
            }}>
                <h2 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 1rem' }}>Trạng thái thanh toán</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
                    <StatusPill icon={<CheckCircle size={16} />} label="Thành công" count={data.payment_count.verified || 0} color="#16a34a" bg="#f0fdf4" />
                    <StatusPill icon={<Clock size={16} />} label="Chờ xử lý" count={data.payment_count.pending || 0} color="#f59e0b" bg="#fffbeb" />
                    <StatusPill icon={<AlertTriangle size={16} />} label="Quá hạn" count={data.payment_count.overdue || 0} color="#ef4444" bg="#fef2f2" />
                    <StatusPill icon={<XCircle size={16} />} label="Thất bại" count={data.payment_count.failed || 0} color="#6b7280" bg="#f9fafb" />
                </div>
            </div>

            {/* ====== MONTHLY CHART ====== */}
            <div style={{
                background: '#fff', borderRadius: '14px', padding: '1.25rem',
                border: '1px solid #e5e7eb', marginBottom: '1.5rem',
            }}>
                <h2 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Calendar size={18} color="#3b82f6" /> Biểu đồ theo tháng
                </h2>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', height: '160px', padding: '0 0 24px' }}>
                    {data.monthly_chart.map((m, i) => {
                        const paidH = chartMax > 0 ? (m.paid / chartMax) * 130 : 0;
                        const recvH = chartMax > 0 ? (m.received / chartMax) * 130 : 0;
                        const monthLabel = m.month_label || m.month;

                        return (
                            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
                                <div style={{ display: 'flex', gap: '2px', alignItems: 'flex-end', height: '130px' }}>
                                    <div
                                        style={{
                                            width: '12px', height: `${Math.max(paidH, 2)}px`,
                                            background: '#ef4444', borderRadius: '3px 3px 0 0',
                                            transition: 'height 0.5s ease-out',
                                        }}
                                        title={`Đóng: ${formatVND(m.paid)}`}
                                    />
                                    <div
                                        style={{
                                            width: '12px', height: `${Math.max(recvH, 2)}px`,
                                            background: '#10b981', borderRadius: '3px 3px 0 0',
                                            transition: 'height 0.5s ease-out',
                                        }}
                                        title={`Nhận: ${formatVND(m.received)}`}
                                    />
                                </div>
                                <span style={{ fontSize: '0.6rem', color: '#9ca3af', marginTop: '4px', position: 'absolute', bottom: '-20px' }}>
                                    {monthLabel.split('/')[0]}
                                </span>
                            </div>
                        );
                    })}
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '1.5rem', marginTop: '0.5rem', fontSize: '0.8rem' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span style={{ width: 10, height: 10, background: '#ef4444', borderRadius: 2, display: 'inline-block' }} />
                        Đã đóng
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span style={{ width: 10, height: 10, background: '#10b981', borderRadius: 2, display: 'inline-block' }} />
                        Đã nhận
                    </span>
                </div>
            </div>

            {/* ====== PER-GROUP BREAKDOWN ====== */}
            <div style={{
                background: '#fff', borderRadius: '14px', padding: '1.25rem',
                border: '1px solid #e5e7eb',
            }}>
                <h2 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 1rem' }}>Chi tiết theo dây hụi</h2>
                {data.per_group.map((g, i) => (
                    <div key={i} style={{
                        padding: '1rem', borderRadius: '10px', marginBottom: '0.75rem',
                        background: '#f9fafb', border: '1px solid #e5e7eb',
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                            <div>
                                <div style={{ fontWeight: 600, fontSize: '1rem' }}>{g.group_name}</div>
                                <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>
                                    Kỳ {g.current_cycle}/{g.total_cycles} — {formatVND(g.amount_per_cycle)}/kỳ
                                </div>
                            </div>
                            <div style={{
                                padding: '2px 10px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600,
                                background: g.has_received ? '#dcfce7' : '#fef3c7',
                                color: g.has_received ? '#16a34a' : '#d97706',
                            }}>
                                {g.has_received ? `Đã hốt (${g.received_count}x)` : 'Chưa hốt'}
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', marginBottom: '0.75rem' }}>
                            <MiniStat label="Đã đóng" value={formatVND(g.total_paid)} color="#ef4444" />
                            <MiniStat label="Đã nhận" value={formatVND(g.total_received)} color="#10b981" />
                            <MiniStat label="Còn lại" value={formatVND(g.remaining_amount)} color="#f59e0b" />
                        </div>

                        {g.next_receive_date && (
                            <div style={{
                                background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '8px',
                                padding: '0.5rem 0.75rem', fontSize: '0.85rem', color: '#059669',
                                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                            }}>
                                <span>🎯 Hốt tiếp: {formatDate(g.next_receive_date)}</span>
                                <span style={{ fontWeight: 700 }}>{formatVND(g.next_receive_amount)}</span>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}

function OverviewCard({ icon, label, value, color, bg }) {
    return (
        <div style={{ background: bg, borderRadius: '12px', padding: '1rem', border: `1px solid ${color}22` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem' }}>
                <span style={{ color }}>{icon}</span>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 600, color: '#6b7280' }}>{label}</span>
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color }}>{value}</div>
        </div>
    );
}

function StatusPill({ icon, label, count, color, bg }) {
    return (
        <div style={{ background: bg, borderRadius: '10px', padding: '0.75rem', textAlign: 'center' }}>
            <div style={{ color, marginBottom: '0.25rem', display: 'flex', justifyContent: 'center' }}>{icon}</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color }}>{count}</div>
            <div style={{ fontSize: '0.7rem', color: '#6b7280' }}>{label}</div>
        </div>
    );
}

function MiniStat({ label, value, color }) {
    return (
        <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.7rem', color: '#6b7280', marginBottom: '2px' }}>{label}</div>
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color }}>{value}</div>
        </div>
    );
}
