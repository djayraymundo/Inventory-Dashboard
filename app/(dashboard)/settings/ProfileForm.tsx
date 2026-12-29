"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2, UserRound } from "lucide-react";
import { modalField } from "@/components/Modal";
import { keepValues } from "@/lib/keep-values";
import { updateProfile } from "./actions";

const fieldClass = modalField;
const readOnlyClass = "w-full rounded-lg border border-line bg-surface-muted px-3 py-2 text-sm text-ink-muted";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-strong disabled:opacity-70"
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {pending ? "Saving..." : "Save Changes"}
    </button>
  );
}

interface ProfileFormProps {
  email: string;
  role: string;
  fullName: string;
  phone: string;
  address: string;
}

export default function ProfileForm({ email, role, fullName, phone, address }: ProfileFormProps) {
  const [state, formAction] = useActionState(updateProfile, {});

  return (
    <form action={formAction} onSubmit={keepValues(formAction)} className="rounded-xl border border-line bg-surface shadow-xs">
      <div className="flex items-center gap-3 border-b border-line px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-soft text-brand">
          <UserRound className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-ink">Profile</h2>
          <p className="text-xs text-ink-muted">Your name appears in the top bar and in item history.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 px-5 py-5 sm:grid-cols-2">
        <Field label="Full Name" required className="sm:col-span-2">
          <input name="fullName" required maxLength={100} defaultValue={fullName} className={fieldClass} />
        </Field>
        <Field label="Email">
          <input value={email} readOnly className={readOnlyClass} />
        </Field>
        <Field label="Role">
          <input value={role} readOnly className={readOnlyClass} />
        </Field>
        <Field label="Contact Number">
          <input
            name="phone"
            type="tel"
            maxLength={20}
            defaultValue={phone}
            placeholder="e.g. (555) 123-4567"
            className={fieldClass}
          />
        </Field>
        <Field label="Address" className="sm:col-span-2">
          <textarea
            name="address"
            rows={2}
            maxLength={300}
            defaultValue={address}
            placeholder="e.g. 123 Main St., Springfield, IL 62701"
            className={`${fieldClass} resize-none`}
          />
        </Field>

        {state.error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">
            {state.error}
          </p>
        )}
        {state.success && (
          <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 sm:col-span-2">
            {state.success}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-4">
        <p className="text-xs text-ink-subtle">Only an admin can change your email and role.</p>
        <SubmitButton />
      </div>
    </form>
  );
}

function Field({
  label,
  required,
  className = "",
  children,
}: {
  label: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-medium text-ink-muted">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </span>
      {children}
    </label>
  );
}
