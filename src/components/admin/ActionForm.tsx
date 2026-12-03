"use client";

import { createContext, useActionState, useContext, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ActionState = { ok: boolean; message?: string; errors?: Record<string, string>; data?: Record<string, string> } | null;
export type FormAction = (prev: ActionState, fd: FormData) => Promise<ActionState>;

const ErrorsContext = createContext<Record<string, string>>({});
export const useFieldError = (name: string) => useContext(ErrorsContext)[name];

/**
 * Form bound to an admin server action. Shows a success / error banner and passes
 * field errors down to <AField> via context.
 */
export function ActionForm({
  action,
  children,
  className,
  submitLabel = "Save changes",
  confirm,
  resetOnSuccess = false,
  hideSubmit = false,
  submitClassName,
  inlineStatus = false,
  onSuccess,
}: {
  action: FormAction;
  children?: React.ReactNode;
  className?: string;
  submitLabel?: React.ReactNode;
  confirm?: string;
  resetOnSuccess?: boolean;
  hideSubmit?: boolean;
  submitClassName?: string;
  inlineStatus?: boolean;
  onSuccess?: (state: NonNullable<ActionState>) => void;
}) {
  const [state, formAction] = useActionState(action, null);
  const formRef = useRef<HTMLFormElement>(null);
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  useEffect(() => {
    if (state?.ok) {
      if (resetOnSuccess) formRef.current?.reset();
      onSuccessRef.current?.(state);
    }
  }, [state, resetOnSuccess]);

  return (
    <ErrorsContext.Provider value={state?.errors ?? {}}>
      <form
        ref={formRef}
        action={formAction}
        className={className}
        onSubmit={(e) => {
          if (confirm && !window.confirm(confirm)) e.preventDefault();
        }}
      >
        {!inlineStatus && <StatusBanner state={state} />}
        {children}
        {!hideSubmit && (
          <div className={cn("flex flex-wrap items-center gap-3", !inlineStatus && "mt-5")}>
            <SubmitButton className={submitClassName}>{submitLabel}</SubmitButton>
            {inlineStatus && state?.message && (
              <span className={cn("text-sm", state.ok ? "text-green-700" : "text-red-700")} role="status">
                {state.message}
              </span>
            )}
          </div>
        )}
      </form>
    </ErrorsContext.Provider>
  );
}

export function StatusBanner({ state }: { state: ActionState }) {
  if (!state?.message) return null;
  return (
    <div
      role={state.ok ? "status" : "alert"}
      className={cn(
        "mb-4 flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm",
        state.ok ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-800",
      )}
    >
      {state.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
      <span className="whitespace-pre-line">{state.message}</span>
    </div>
  );
}

export function SubmitButton({ children, className }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={cn("admin-btn admin-btn-primary disabled:opacity-60", className)}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

/** A single button that runs an action (with optional hidden values and confirmation). */
export function ActionButton({
  action,
  values = {},
  children,
  confirm,
  variant = "secondary",
  className,
}: {
  action: FormAction;
  values?: Record<string, string>;
  children: React.ReactNode;
  confirm?: string;
  variant?: "primary" | "secondary" | "danger";
  className?: string;
}) {
  return (
    <ActionForm action={action} confirm={confirm} inlineStatus submitLabel={children} submitClassName={cn(`admin-btn-${variant}`, className)}>
      {Object.entries(values).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
    </ActionForm>
  );
}
