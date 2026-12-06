"use client";

import { AlertTriangle, CheckCircle2, Info, LoaderCircle, XCircle } from "lucide-react";
import { Toaster, toast } from "sonner";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "./lib/utils";

type ToastOptions = Parameters<typeof toast.success>[1];
const activeNotifications = new Set<string>();
function notify(
  kind: "success" | "error" | "warning" | "info",
  message: string,
  options?: ToastOptions,
) {
  const id = options?.id?.toString() ?? `${kind}:${message}`;
  if (activeNotifications.has(id)) return id;
  activeNotifications.add(id);
  const result = toast[kind](message, {
    ...options,
    id,
    onDismiss: (toastData) => {
      activeNotifications.delete(id);
      options?.onDismiss?.(toastData);
    },
  });
  return result;
}
export const feedbackToast = {
  success: (message: string, options?: ToastOptions) => notify("success", message, options),
  error: (message: string, options?: ToastOptions) => notify("error", message, options),
  warning: (message: string, options?: ToastOptions) => notify("warning", message, options),
  info: (message: string, options?: ToastOptions) => notify("info", message, options),
};
export { feedbackToast as toast };

export function FeedbackProvider({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <Toaster
        position="top-right"
        closeButton
        richColors
        toastOptions={{ className: "ui-toast" }}
      />
    </>
  );
}

export function InlineAlert({
  variant = "error",
  title,
  description,
}: {
  variant?: "success" | "error" | "warning" | "info";
  title: string;
  description?: string;
}) {
  const Icon =
    variant === "success"
      ? CheckCircle2
      : variant === "warning"
        ? AlertTriangle
        : variant === "info"
          ? Info
          : XCircle;
  return (
    <div
      className={cn("ui-alert", `ui-alert-${variant}`)}
      role={variant === "error" ? "alert" : "status"}
    >
      <Icon aria-hidden="true" size={18} />
      <div>
        <strong>{title}</strong>
        {description ? <p>{description}</p> : null}
      </div>
    </div>
  );
}

export function FormFieldError({ message }: { message?: string }) {
  return message ? (
    <span className="ui-field-error" role="alert">
      {message}
    </span>
  ) : null;
}

export function LoadingState({ label = "กำลังโหลด…" }: { label?: string }) {
  return (
    <div className="ui-loading" role="status">
      <LoaderCircle aria-hidden="true" className="ui-spin" size={18} />
      {label}
    </div>
  );
}

export function ErrorState({
  title = "เกิดข้อผิดพลาด",
  description = "กรุณาลองใหม่อีกครั้ง",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="ui-state" role="alert">
      <XCircle aria-hidden="true" size={22} />
      <strong>{title}</strong>
      <p>{description}</p>
      {onRetry ? (
        <button type="button" className="ui-text-button" onClick={onRetry}>
          ลองอีกครั้ง
        </button>
      ) : null}
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="ui-state" role="status">
      <Info aria-hidden="true" size={22} />
      <strong>{title}</strong>
      {description ? <p>{description}</p> : null}
    </div>
  );
}

export function ConfirmationDialog({
  open,
  title,
  description,
  confirmLabel = "ยืนยัน",
  onConfirm,
  onCancel,
  pending = false,
  destructive = false,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  pending?: boolean;
  destructive?: boolean;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    cancelRef.current?.focus();
    return () => previous?.focus();
  }, [open]);
  if (!open) return null;
  return (
    <div className="ui-dialog-backdrop" role="presentation">
      <div
        className="ui-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="feedback-dialog-title"
        aria-describedby={description ? "feedback-dialog-description" : undefined}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !pending) {
            event.preventDefault();
            onCancel();
          }
          if (event.key === "Tab") {
            const current = document.activeElement;
            if (event.shiftKey && current === cancelRef.current) {
              event.preventDefault();
              confirmRef.current?.focus();
            } else if (!event.shiftKey && current === confirmRef.current) {
              event.preventDefault();
              cancelRef.current?.focus();
            }
          }
        }}
      >
        <h2 id="feedback-dialog-title">{title}</h2>
        {description ? <p id="feedback-dialog-description">{description}</p> : null}
        <div className="ui-dialog-actions">
          <button
            ref={cancelRef}
            type="button"
            className="ui-secondary-button"
            onClick={onCancel}
            disabled={pending}
          >
            ยกเลิก
          </button>
          <button
            ref={confirmRef}
            type="button"
            className={destructive ? "ui-button ui-button-destructive" : "ui-button"}
            onClick={onConfirm}
            disabled={pending}
          >
            {pending ? "กำลังดำเนินการ…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
