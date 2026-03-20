import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { customerPortalAPI } from '../../services/api';
import {
    ArrowLeft, Calendar, Users, DollarSign, TrendingUp, ChevronDown, ChevronUp,
    QrCode, CheckCircle, Clock, AlertCircle, Gift, Target, Wallet,
    ArrowDownCircle, ArrowUpCircle, RefreshCw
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

export default function CustomerHuiDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showQR, setShowQR] = useState(false);
    const [showTimeline, setShowTimeline] = useState(true);

    useEffect(() => {
        fetchDetail();
    }, [id]);

    const fetchDetail = async () => {
        try {
            setLoading(true);
            const res = await customerPortalAPI.getHuiGroupDetail(id);
            setData(res.data);
        } catch {
            setData(null);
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

    if (!data) {
        return (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#ef4444' }}>
                <AlertCircle size={48} style={{ margin: '0 auto 1rem' }} />
                <p>Không tìm thấy dây hụi</p>
                <button onClick={() => navigate(-1)} style={{ color: '#3b82f6', background: 'none', border: 'none', cursor: 'pointer' }}>
                    ← Quay lại
                </button>
            </div>
        );
    }

    const { hui_group: group, membership, financial, next_receive_info, next_payment_info, schedule_timeline, qr_data } = data;
    const progress = group.total_cycles ? ((group.current_cycle / group.total_cycles) * 100).toFixed(1) : 0;

    return (
        <div style={{ maxWidth: '900px', margin: '0 auto', padding: '1.5rem 1rem' }}>
            {/* Back button */}
            <button onClick={() => navigate(-1)} style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'none',
                border: 'none', cursor: 'pointer', color: '#3b82f6', fontWeight: 600,
                fontSize: '0.9rem', marginBottom: '1rem', padding: 0,
            }}>
                <ArrowLeft size={18} /> Quay lại
            </button>

            {/* Group Header */}
            <div style={{
                borderRadius: '16px', padding: '1.25rem 1.5rem', marginBottom: '1rem',
                background: 'linear-gradient(135deg, #1e40af 0%, #3b82f6 100%)', color: '#fff',
            }}>
                <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0 0 0.25rem' }}>{group.name}</h1>
                <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.85 }}>
                    Chủ hụi: {group.owner_name} — Mã: {membership.payment_code}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.75rem' }}>
                    <div style={{ flex: 1, height: '6px', background: 'rgba(255,255,255,0.25)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{ width: `${progress}%`, height: '100%', background: '#fff', borderRadius: '3px' }} />
                    </div>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Kỳ {group.current_cycle}/{group.total_cycles}</span>
                </div>
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '0.75rem', fontSize: '0.8rem', opacity: 0.9 }}>
                    <span>{formatVND(group.amount_per_cycle)}/kỳ</span>
                    <span>{group.total_members} người</span>
                    <span>{membership.slot_count} chân</span>
                    <span style={{ color: membership.has_received ? '#86efac' : '#fcd34d' }}>
                        {membership.has_received ? `✅ Đã hốt (${membership.received_count}x)` : '⏳ Chưa hốt'}
                    </span>
                </div>
            </div>

            {/* ====== NEXT RECEIVE CARD ====== */}
            {next_receive_info && (
                <div style={{
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    borderRadius: '14px', padding: '1rem 1.25rem', marginBottom: '0.75rem',
                    color: '#fff', boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                        <Gift size={18} />
                        <span style={{ fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            Kỳ hốt tiếp theo
                        </span>
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{formatVND(next_receive_info.estimated_amount)}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.25rem', opacity: 0.9 }}>
                        <span>📅 {formatDate(next_receive_info.date)} — Kỳ {next_receive_info.cycle_number}</span>
                        {next_receive_info.days_until !== null && next_receive_info.days_until !== undefined && (
                            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                                {next_receive_info.days_until === 0 ? '🎉 Hôm nay!' : `Còn ${next_receive_info.days_until} ngày`}
                            </span>
                        )}
                    </div>
                </div>
            )}

            {/* ====== NEXT PAYMENT CARD ====== */}
            {next_payment_info && (
                <div style={{
                    background: '#fef2f2', borderRadius: '14px', padding: '1rem 1.25rem', marginBottom: '0.75rem',
                    border: '1px solid #fecaca',
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                        <Clock size={18} color="#dc2626" />
                        <span style={{ fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', color: '#991b1b' }}>
                            Kỳ đóng tiếp theo
                        </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#dc2626' }}>{formatVND(next_payment_info.amount)}</div>
                            <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>
                                Kỳ {next_payment_info.cycle_number} — {formatDate(next_payment_info.date)}
                            </div>
                        </div>
                        {next_payment_info.days_until !== null && next_payment_info.days_until !== undefined && (
                            <span style={{
                                padding: '4px 12px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 600,
                                background: next_payment_info.days_until <= 3 ? '#fecaca' : '#fef3c7',
                                color: next_payment_info.days_until <= 3 ? '#dc2626' : '#d97706',
                            }}>
                                {next_payment_info.days_until === 0 ? 'Hôm nay!' : `${next_payment_info.days_until} ngày`}
                            </span>
                        )}
                    </div>
                </div>
            )}

            {/* ====== FINANCIAL SUMMARY ====== */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', marginBottom: '1rem' }}>
                <FinCard icon={<ArrowDownCircle size={16} />} label="Đã đóng" value={formatVND(financial.total_paid)} color="#ef4444" bg="#fef2f2" />
                <FinCard icon={<ArrowUpCircle size={16} />} label="Đã nhận" value={formatVND(financial.total_received)} color="#10b981" bg="#ecfdf5" />
                <FinCard icon={<Target size={16} />} label={`Còn ${financial.remaining_cycles} kỳ`} value={formatVND(financial.remaining_amount)} color="#f59e0b" bg="#fffbeb" />
            </div>

            {/* ====== GROUP INFO ====== */}
            <div style={{
                background: '#fff', borderRadius: '14px', padding: '1rem 1.25rem', marginBottom: '1rem',
                border: '1px solid #e5e7eb',
            }}>
                <h3 style={{ fontSize: '0.9rem', fontWeight: 600, margin: '0 0 0.75rem' }}>Thông tin dây hụi</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem 1rem', fontSize: '0.85rem' }}>
                    <InfoRow label="Cách hốt" value={group.hui_method === 'assigned' ? 'Chỉ định' : group.hui_method === 'lottery' ? 'Bốc thăm' : 'Đấu giá'} />
                    <InfoRow label="Chu kỳ" value={`${group.cycle_interval || 1} ${group.cycle_type === 'daily' ? 'ngày' : group.cycle_type === 'weekly' ? 'tuần' : 'tháng'}`} />
                    <InfoRow label="Phí chủ hụi" value={group.fee_type === 'percentage' ? `${group.fee_value}%` : formatVND(group.fee_value)} />
                    <InfoRow label="Lãi hụi sống" value={group.interest_per_cycle ? formatVND(group.interest_per_cycle) : 'Không'} />
                    <InfoRow label="Bắt đầu" value={formatDate(group.start_date)} />
                    <InfoRow label="Kết thúc" value={formatDate(group.end_date)} />
                    <InfoRow label="Điểm uy tín" value={`${membership.credit_score}/100`} />
                    <InfoRow label="Mức rủi ro" value={membership.risk_level === 'low' ? '🟢 Thấp' : membership.risk_level === 'medium' ? '🟡 Trung bình' : '🔴 Cao'} />
                </div>
            </div>

            {/* ====== QR CODE ====== */}
            {qr_data && qr_data.qr_url && (
                <div style={{
                    background: '#fff', borderRadius: '14px', marginBottom: '1rem',
                    border: '1px solid #e5e7eb', overflow: 'hidden',
                }}>
                    <button onClick={() => setShowQR(!showQR)} style={{
                        width: '100%', padding: '1rem 1.25rem', background: 'none', border: 'none',
                        cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, fontSize: '0.9rem' }}>
                            <QrCode size={18} color="#3b82f6" /> QR Thanh toán
                        </span>
                        {showQR ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                    {showQR && (
                        <div style={{ padding: '0 1.25rem 1.25rem', textAlign: 'center' }}>
                            <img src={qr_data.qr_url} alt="QR Code" style={{ maxWidth: '280px', borderRadius: '8px' }} />
                            <div style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: '#6b7280' }}>
                                <div><strong>{qr_data.bank_name}</strong> — {qr_data.account_number}</div>
                                <div>Số tiền: <strong style={{ color: '#dc2626' }}>{qr_data.amount_formatted}</strong></div>
                                <div>Nội dung: <strong>{qr_data.transfer_content}</strong></div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ====== SCHEDULE TIMELINE ====== */}
            <div style={{
                background: '#fff', borderRadius: '14px',
                border: '1px solid #e5e7eb', overflow: 'hidden',
            }}>
                <button onClick={() => setShowTimeline(!showTimeline)} style={{
                    width: '100%', padding: '1rem 1.25rem', background: 'none', border: 'none',
                    cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, fontSize: '0.9rem' }}>
                        <Calendar size={18} color="#3b82f6" /> Lịch sử kỳ ({schedule_timeline.length} kỳ)
                    </span>
                    {showTimeline ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
                {showTimeline && (
                    <div style={{ padding: '0 1.25rem 1.25rem' }}>
                        {schedule_timeline.map((s, i) => {
                            const isCurrent = s.cycle_number === group.current_cycle;
                            const isPast = s.is_completed;

                            let statusIcon, statusColor, statusText;
                            if (s.is_receiver) {
                                statusIcon = <Gift size={16} />;
                                statusColor = '#10b981';
                                statusText = `Hốt — ${formatVND(s.distribution_amount)}`;
                            } else if (s.payment_status === 'verified') {
                                statusIcon = <CheckCircle size={16} />;
                                statusColor = '#16a34a';
                                statusText = 'Đã đóng';
                            } else if (s.payment_status === 'pending') {
                                statusIcon = <Clock size={16} />;
                                statusColor = '#f59e0b';
                                statusText = 'Chờ xác nhận';
                            } else if (s.payment_status === 'overdue') {
                                statusIcon = <AlertCircle size={16} />;
                                statusColor = '#ef4444';
                                statusText = 'Quá hạn';
                            } else if (isPast) {
                                statusIcon = <Clock size={16} />;
                                statusColor = '#9ca3af';
                                statusText = 'Chưa đóng';
                            } else {
                                statusIcon = <Clock size={16} />;
                                statusColor = '#9ca3af';
                                statusText = 'Sắp tới';
                            }

                            return (
                                <div key={i} style={{
                                    display: 'flex', gap: '0.75rem', padding: '0.6rem 0',
                                    borderBottom: i < schedule_timeline.length - 1 ? '1px solid #f3f4f6' : 'none',
                                    opacity: isPast && !s.is_receiver ? 0.7 : 1,
                                    background: isCurrent ? '#eff6ff' : 'transparent',
                                    borderRadius: isCurrent ? '8px' : 0,
                                    padding: isCurrent ? '0.6rem 0.5rem' : '0.6rem 0',
                                }}>
                                    {/* Timeline dot */}
                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '24px' }}>
                                        <div style={{
                                            width: isCurrent ? 12 : 8, height: isCurrent ? 12 : 8, borderRadius: '50%',
                                            background: statusColor, border: isCurrent ? '3px solid #3b82f6' : 'none',
                                        }} />
                                        {i < schedule_timeline.length - 1 && (
                                            <div style={{ width: 2, flex: 1, background: '#e5e7eb', marginTop: 2 }} />
                                        )}
                                    </div>

                                    {/* Content */}
                                    <div style={{ flex: 1 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ fontWeight: isCurrent ? 700 : 500, fontSize: '0.9rem' }}>
                                                Kỳ {s.cycle_number}
                                                {isCurrent && <span style={{ fontSize: '0.7rem', color: '#3b82f6', marginLeft: '6px' }}>● Hiện tại</span>}
                                            </span>
                                            <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>{formatDate(s.due_date)}</span>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2px' }}>
                                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', color: statusColor }}>
                                                {statusIcon} {statusText}
                                            </span>
                                            {!s.is_receiver && s.amount_to_pay > 0 && (
                                                <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{formatVND(s.amount_to_pay)}</span>
                                            )}
                                        </div>
                                        {s.receiver_name && !s.is_receiver && (
                                            <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '2px' }}>
                                                Người hốt: {s.receiver_name}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

function FinCard({ icon, label, value, color, bg }) {
    return (
        <div style={{ background: bg, borderRadius: '10px', padding: '0.6rem 0.75rem', border: `1px solid ${color}22`, textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', marginBottom: '4px' }}>
                <span style={{ color }}>{icon}</span>
                <span style={{ fontSize: '0.65rem', textTransform: 'uppercase', fontWeight: 600, color: '#6b7280' }}>{label}</span>
            </div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color }}>{value}</div>
        </div>
    );
}

function InfoRow({ label, value }) {
    return (
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #f3f4f6' }}>
            <span style={{ color: '#6b7280' }}>{label}</span>
            <span style={{ fontWeight: 500 }}>{value}</span>
        </div>
    );
}
