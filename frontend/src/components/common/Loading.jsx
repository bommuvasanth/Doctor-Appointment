import React from 'react';
import { Loader2 } from 'lucide-react';

export default function Loading({ message = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50">
      <Loader2 className="w-12 h-12 text-teal-600 animate-spin" />
      <p className="mt-4 text-slate-600">{message}</p>
    </div>
  );
}
