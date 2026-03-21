import { useEffect, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { clsx } from 'clsx';

interface AutosaveIndicatorProps {
  isSaving: boolean;
  lastSaved: Date | null;
  className?: string;
}

export function AutosaveIndicator({ isSaving, lastSaved, className }: AutosaveIndicatorProps) {
  const [showSaved, setShowSaved] = useState(false);

  useEffect(() => {
    if (!isSaving && lastSaved) {
      setShowSaved(true);
      const timer = setTimeout(() => setShowSaved(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [isSaving, lastSaved]);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  return (
    <div className={clsx('flex items-center gap-2 text-sm', className)}>
      {isSaving ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin text-primary-600" />
          <span className="text-gray-500">Saving...</span>
        </>
      ) : showSaved && lastSaved ? (
        <>
          <Check className="w-4 h-4 text-success-500" />
          <span className="text-success-600">Saved at {formatTime(lastSaved)}</span>
        </>
      ) : null}
    </div>
  );
}
