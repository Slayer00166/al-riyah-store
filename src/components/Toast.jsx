import { AlertCircle, Check, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';

export default function Toast() {
  const { toast, dismissToast, cartOpen } = useStore();
  if (!toast) return null;
  const Icon = toast.tone === 'error' ? AlertCircle : Check;
  return (
    <div
      className={`toast toast--${toast.tone}${cartOpen ? ' toast--lifted' : ''}`}
      role="status"
      aria-live="polite"
      data-testid="toast"
    >
      <span className="toast__icon">
        <Icon size={16} />
      </span>
      <span className="toast__text">{toast.message}</span>
      <button type="button" className="toast__close" onClick={dismissToast} aria-label="Dismiss notification">
        <X size={15} />
      </button>
    </div>
  );
}
