import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { customerPortalAPI } from '../../services/api';
import { useCustomerAuth } from '../../contexts/CustomerAuthContext';
import {
    TrendingUp, TrendingDown, Wallet, Calendar, Clock,
    ChevronRight, ArrowUpCircle, ArrowDownCircle, Target,
    AlertCircle, Gift, Star, RefreshCw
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

const formatDateShort = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: 'short' });
};

export default function CustomerDashboard() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const { member } = useCustomerAuth();
    const navigate = useNavigate();

    useEffect(() => {
        fetchDashboard();
    }, []);

    const fetchDashboard = async () => {
        try {
            setLoading(true);
            const res = await customerPortalAPI.getDashboard();
            setData(res.data);
        } catch (err) {
            setError('Không thể tải dữ liệu');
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
                <p>{error || 'Không có dữ liệu'}</p>
            </div>
        );
    }

    const today = new Date().toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

    return (
        <div style={{ maxWidth: '900px', margin: '0 auto', padding: '1.5rem 1rem' }}>
            {/* Header greeting */}
            <div style={{ marginBottom: '1.5rem' }}>
                <h1 style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0 }}>
                    Xin chào, {data.member_name} 👋
                </h1>
                <p style={{ color: '#6b7280', margin: '0.25rem 0 0', fontSize: '0.9rem' }}>
                    Tổng quan hôm nay — {today}
                </p>
            </div>

            {/* ====== NEXT PAYOUT CARD ====== */}
            {data.next_payout && (
                <div style={{
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    borderRadius: '16px', padding: '1.25rem 1.5rem', marginBottom: '1.25rem',
                    color: 'white', cursor: 'pointer', transition: 'transform 0.2s',
                    boxShadow: '0 4px 15px rgba(16, 185, 129, 0.3)',
                }}
                    onClick={() => navigate(`/customer/hui/${data.next_payout.group_id}`)}
                    onMouseOver={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                    onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                        <Gift size={20} />
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', opacity: 0.9 }}>
                            Kỳ hốt tiếp theo
                        </span>
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                        {formatVND(data.next_payout.estimated_amount)}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity: 0.9 }}>
                        <span>
                            📅 {formatDate(data.next_payout.date)} — Kỳ {data.next_payout.cycle_number}
                        </span>
                        <span style={{ fontSize: '0.85rem' }}>
                            {data.next_payout.group_name} →
                        </span>
                    </div>
                </div>
            )}

            {/* ====== FINANCIAL OVERVIEW ====== */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1.25rem' }}>
                <StatCard
                    icon={<ArrowDownCircle size={20} />}
                    label="Đã đóng"
                    value={formatVND(data.total_paid_all_time)}
                    color="#ef4444"
                    bgColor="#fef2f2"
                />
                <StatCard
                    icon={<ArrowUpCircle size={20} />}
                    label="Đã nhận"
                    value={formatVND(data.total_received_all_time)}
                    color="#10b981"
                    bgColor="#ecfdf5"
                />
                <StatCard
                    icon={<Target size={20} />}
                    label="Còn phải đóng"
                    value={formatVND(data.total_remaining_to_pay)}
                    color="#f59e0b"
                    bgColor="#fffbeb"
                />
            </div>

            {/* ====== TODAY SUMMARY ====== */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem', marginBottom: '1.5rem' }}>
                <div style={{
                    background: data.total_due_today > 0 ? '#fef2f2' : '#f0fdf4',
                    borderRadius: '12px', padding: '1rem 1.25rem',
                    border: `1px solid ${data.total_due_today > 0 ? '#fecaca' : '#bbf7d0'}`,
                }}>
                    <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 600, color: '#6b7280', marginBottom: '0.5rem' }}>
                        Cần đóng hôm nay
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: data.total_due_today > 0 ? '#dc2626' : '#16a34a' }}>
                        {formatVND(data.total_due_today)}
                    </div>
                </div>
                <div style={{
                    background: data.total_receive_today > 0 ? '#ecfdf5' : '#f9fafb',
                    borderRadius: '12px', padding: '1rem 1.25rem',
                    border: `1px solid ${data.total_receive_today > 0 ? '#a7f3d0' : '#e5e7eb'}`,
                }}>
                    <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 600, color: '#6b7280', marginBottom: '0.5rem' }}>
                        Được nhận hôm nay
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: data.total_receive_today > 0 ? '#059669' : '#6b7280' }}>
                        {formatVND(data.total_receive_today)}
                    </div>
                </div>
            </div>

            {/* ====== UPCOMING PAYMENTS ====== */}
            {data.upcoming_payments && data.upcoming_payments.length > 0 && (
                <div style={{ marginBottom: '1.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                        <h2 style={{ fontSize: '1rem', fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Clock size={18} color="#3b82f6" /> Lịch đóng tiền sắp tới
                        </h2>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {data.upcoming_payments.map((p, i) => (
                            <div key={i} style={{
                                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                background: '#fff', borderRadius: '10px', padding: '0.75rem 1rem',
                                border: '1px solid #e5e7eb',
                            }}>
                                <div>
                                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{p.group_name}</div>
                                    <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>
                                        Kỳ {p.cycle_number} — {formatDate(p.date)}
                                    </div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <div style={{ fontWeight: 700, color: '#dc2626' }}>{formatVND(p.amount)}</div>
                                    {p.days_until !== null && (
                                        <div style={{
                                            fontSize: '0.75rem', fontWeight: 600,
                                            color: p.days_until <= 3 ? '#ef4444' : p.days_until <= 7 ? '#f59e0b' : '#6b7280',
                                        }}>
                                            {p.days_until === 0 ? 'Hôm nay' : `Còn ${p.days_until} ngày`}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* ====== HUI GROUPS LIST ====== */}
            <div style={{ marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <h2 style={{ fontSize: '1rem', fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        🔗 Dây hụi đang tham gia
                    </h2>
                    <span style={{ fontSize: '0.8rem', color: '#3b82f6', fontWeight: 600 }}>
                        {data.total_hui_groups} dây
                    </span>
                </div>
                {data.hui_groups.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '2rem', color: '#9ca3af', background: '#f9fafb', borderRadius: '12px' }}>
                        Bạn chưa tham gia dây hụi nào
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {data.hui_groups.map(g => (
                            <div
                                key={g.hui_group_id}
                                onClick={() => navigate(`/customer/hui/${g.hui_group_id}`)}
                                style={{
                                    background: '#fff', borderRadius: '12px', padding: '1rem 1.25rem',
                                    border: '1px solid #e5e7eb', cursor: 'pointer', transition: 'all 0.2s',
                                }}
                                onMouseOver={e => { e.currentTarget.style.borderColor = '#3b82f6'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(59,130,246,0.1)'; }}
                                onMouseOut={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.boxShadow = 'none'; }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div style={{ fontWeight: 600, fontSize: '1rem' }}>{g.hui_group_name}</div>
                                    <ChevronRight size={18} color="#9ca3af" />
                                </div>
                                {/* Progress bar */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', margin: '0.5rem 0' }}>
                                    <div style={{ flex: 1, height: '6px', background: '#e5e7eb', borderRadius: '3px', overflow: 'hidden' }}>
                                        <div style={{ width: `${g.progress}%`, height: '100%', background: '#3b82f6', borderRadius: '3px', transition: 'width 0.5s' }} />
                                    </div>
                                    <span style={{ fontSize: '0.8rem', color: '#6b7280', whiteSpace: 'nowrap' }}>Kỳ {g.current_cycle}/{g.total_cycles}</span>
                                </div>
                                <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', color: '#6b7280', flexWrap: 'wrap' }}>
                                    <span>{formatVND(g.amount_per_cycle)}/kỳ</span>
                                    <span style={{ color: '#3b82f6' }}>{g.slot_count} chân</span>
                                    <span style={{ color: g.has_received ? '#16a34a' : '#f59e0b' }}>
                                        {g.has_received ? '✅ Đã hốt' : 'Chưa hốt'}
                                    </span>
                                    {g.total_paid > 0 && (
                                        <span>Đã đóng: {formatVND(g.total_paid)}</span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* ====== COMPLETION PROGRESS ====== */}
            {data.financial_summary && (
                <div style={{
                    background: '#f0f9ff', borderRadius: '12px', padding: '1rem 1.25rem',
                    border: '1px solid #bae6fd',
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#0369a1' }}>
                            <Star size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: '4px' }} />
                            Tiến độ tổng
                        </span>
                        <span style={{ fontSize: '1rem', fontWeight: 700, color: '#0369a1' }}>
                            {data.financial_summary.completion_percentage}%
                        </span>
                    </div>
                    <div style={{ height: '8px', background: '#bae6fd', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{
                            width: `${Math.min(data.financial_summary.completion_percentage, 100)}%`,
                            height: '100%', background: 'linear-gradient(90deg, #3b82f6, #0ea5e9)',
                            borderRadius: '4px', transition: 'width 1s ease-out',
                        }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', fontSize: '0.8rem', color: '#6b7280' }}>
                        <span>Tổng vị thế: {formatVND(data.financial_summary.net_position)}</span>
                        <span>{data.total_hui_groups} dây hụi</span>
                    </div>
                </div>
            )}
        </div>
    );
}

function StatCard({ icon, label, value, color, bgColor }) {
    return (
        <div style={{
            background: bgColor, borderRadius: '12px', padding: '0.75rem 1rem',
            border: `1px solid ${color}22`,
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.5rem' }}>
                <span style={{ color }}>{icon}</span>
                <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', fontWeight: 600, color: '#6b7280' }}>{label}</span>
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, color }}>{value}</div>
        </div>
    );
}
