import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react';

interface ModuleLoadingProps {
  title: string;
  description: string;
}

export function ModuleLoading({ title, description }: ModuleLoadingProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-10 flex flex-col items-center justify-center text-center min-h-[320px]">
      <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mb-4" />
      <h3 className="text-lg font-semibold text-slate-900 mb-1">{title}</h3>
      <p className="text-sm text-slate-500 max-w-md">{description}</p>
    </div>
  );
}

interface ModuleErrorProps {
  message: string;
  onRetry: () => void;
}

export function ModuleError({ message, onRetry }: ModuleErrorProps) {
  return (
    <div className="bg-white border border-red-200 rounded-xl p-8 flex flex-col items-center justify-center text-center min-h-[260px]">
      <div className="w-11 h-11 rounded-lg bg-red-50 text-red-600 flex items-center justify-center mb-3">
        <AlertTriangle className="w-5 h-5" />
      </div>
      <h3 className="text-base font-semibold text-slate-900 mb-1">Xatolik yuz berdi</h3>
      <p className="text-sm text-slate-600 max-w-lg mb-5">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <RefreshCw className="w-4 h-4" />
        Qayta urinish
      </button>
    </div>
  );
}
