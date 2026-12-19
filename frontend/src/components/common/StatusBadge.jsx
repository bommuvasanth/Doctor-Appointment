import React from 'react';

const statusStyles = {
  pending: 'border-amber-200 bg-amber-50 text-amber-800',
  confirmed: 'border-blue-200 bg-blue-50 text-blue-800',
  completed: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  approved: 'border-[#B8E1DB] bg-[#E8F5F2] text-[#087F73]',
  active: 'border-[#B8E1DB] bg-[#E8F5F2] text-[#087F73]',
  rejected: 'border-red-200 bg-red-50 text-red-800',
  cancelled: 'border-slate-200 bg-slate-100 text-slate-700',
  no_show: 'border-slate-200 bg-slate-100 text-slate-700',
  inactive: 'border-slate-200 bg-slate-100 text-slate-700',
};

export default function StatusBadge({ status, label, className = '' }) {
  const displayLabel = label || (status || 'unknown').split('_').join(' ');

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold capitalize ${statusStyles[status] || 'border-slate-200 bg-slate-100 text-slate-700'} ${className}`}
    >
      {displayLabel}
    </span>
  );
}
