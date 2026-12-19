import React from 'react';

export default function Input({ 
  label, 
  error, 
  type = 'text',
  fullWidth = true,
  className = '',
  ...props 
}) {
  const widthClass = fullWidth ? 'w-full' : '';
  const inputId = props.id || props.name;
  
  return (
    <div className={widthClass}>
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-slate-700 mb-2">
          {label}
        </label>
      )}
      <input
        id={inputId}
        type={type}
        className={`${widthClass} px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent ${
          error ? 'border-red-500 focus:ring-red-500' : ''
        } ${className}`}
        {...props}
      />
      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
    </div>
  );
}
