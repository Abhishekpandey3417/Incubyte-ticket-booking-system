import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingSpinner: React.FC<{ label?: string }> = ({ label = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center py-12 gap-3 text-slate-600" role="status">
    <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
    <span className="text-sm font-medium">{label}</span>
  </div>
);
