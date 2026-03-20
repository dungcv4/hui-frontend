export const formatVND = (amount) => {
  if (typeof amount !== 'number') {
    amount = parseFloat(amount) || 0;
  }
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
};

export const formatDate = (date) => {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('vi-VN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
};

export const formatDateTime = (date) => {
  if (!date) return '-';
  return new Date(date).toLocaleString('vi-VN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getCycleLabel = (cycle) => {
  const labels = {
    daily: 'Ngày',
    weekly: 'Tuần',
    monthly: 'Tháng',
  };
  return labels[cycle] || cycle;
};

export const getPaymentStatusLabel = (status) => {
  const labels = {
    pending: 'Đang chờ',
    verified: 'Đã xác nhận',
    failed: 'Thất bại',
    overdue: 'Quá hạn',
  };
  return labels[status] || status;
};

export const getPaymentStatusColor = (status) => {
  const colors = {
    pending: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    failed: 'bg-red-50 text-red-700 border-red-200',
    overdue: 'bg-orange-50 text-orange-700 border-orange-200',
  };
  return colors[status] || 'bg-gray-50 text-gray-700 border-gray-200';
};

export const getRiskLevelColor = (level) => {
  const colors = {
    low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    medium: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    high: 'bg-orange-50 text-orange-700 border-orange-200',
    critical: 'bg-red-50 text-red-700 border-red-200',
  };
  return colors[level] || 'bg-gray-50 text-gray-700 border-gray-200';
};