import React from 'react';

export default function Card({ children, className = '', hover = false, ...props }) {
  const hoverClass = hover ? 'transition-shadow duration-200 hover:shadow-md' : '';
  
  return (
    <div {...props} className={`rounded-2xl border border-[#E6EEEC] bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.08)] sm:p-6 ${hoverClass} ${className}`}>
      {children}
    </div>
  );
}
