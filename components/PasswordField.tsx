import { FormField, inputClass } from "@/components/form";
import { MIN_PASSWORD_LENGTH } from "@/lib/password";

export function PasswordField({ id, name = "password", label, current = false }: { id: string; name?: string; label: string; current?: boolean }) {
  return (
    <FormField label={label} htmlFor={id}>
      <input
        id={id}
        name={name}
        type="password"
        required
        minLength={current ? undefined : MIN_PASSWORD_LENGTH}
        autoComplete={current ? "current-password" : "new-password"}
        className={inputClass}
      />
    </FormField>
  );
}
