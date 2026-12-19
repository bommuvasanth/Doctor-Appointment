import React from 'react';

export default function Textarea({ 
  label, 
  error, 
  fullWidth = true,
  rows = 4,
  className = '',
  ...props 
}) {
  const widthClass = fullWidth ? 'w-full' : '';
  const textareaId = props.id || props.name;
  
  return (
    <div className={widthClass}>
      {label && (
        <label htmlFor={textareaId} className="block text-sm font-medium text-slate-700 mb-2">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        rows={rows}
        className={`${widthClass} px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent resize-none ${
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
