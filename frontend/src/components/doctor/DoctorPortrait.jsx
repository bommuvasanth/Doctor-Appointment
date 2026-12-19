import React, { useEffect, useState } from 'react';
import api from '../../services/api';

export default function DoctorPortrait({ name, imageUrl, className = '' }) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [imageUrl]);

  const initials = (name || 'Doctor')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  const source = imageUrl ? new URL(imageUrl, api.defaults.baseURL).toString() : '';

  return (
    <div
      className={`overflow-hidden bg-gradient-to-br from-teal-50 to-sky-100 ${className}`}
      role={source && !imageFailed ? undefined : 'img'}
      aria-label={source && !imageFailed ? undefined : `${name || 'Doctor'} profile photo not provided`}
    >
      {source && !imageFailed ? (
        <img
          src={source}
          alt={`${name} profile`}
          className="h-full w-full object-cover object-[center_28%]"
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-teal-800">
          {initials}
        </div>
      )}
    </div>
  );
}
