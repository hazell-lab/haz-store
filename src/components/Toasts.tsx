import { useToast } from "../context/ToastContext.tsx";
import { Icon } from "./Icon.tsx";

// short messages at the bottom of the screen, read out by screen readers.
// on phones they sit above the product page buy bar (see overlays.css)
export function Toasts() {
  const { toasts, dismiss } = useToast();

  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((toast) => (
        <div className="toast" key={toast.id} role="status">
          <span className="toast-message">{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              className="toast-action"
              onClick={() => {
                toast.action?.onClick();
                dismiss(toast.id);
              }}
            >
              {toast.action.label}
            </button>
          )}
          <button type="button" className="toast-close" onClick={() => dismiss(toast.id)} aria-label="Dismiss message">
            <Icon name="close" />
          </button>
        </div>
      ))}
    </div>
  );
}
