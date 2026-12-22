import type { ComponentPropsWithoutRef, ReactNode } from "react";

// everything an input takes; as="select" swaps the control and shows the children as its options
interface FormFieldProps extends Omit<ComponentPropsWithoutRef<"input">, "onChange" | "onBlur"> {
  id: string;
  label: string;
  error?: string;
  full?: boolean;
  as?: "input" | "select";
  children?: ReactNode;
  onChange?: (event: { target: { value: string } }) => void;
  onBlur?: () => void;
}

// label, input (or select) and error message wired together for screen readers
export function FormField({ id, label, error, full = false, as = "input", children, ...inputProps }: FormFieldProps) {
  const errorId = id + "Error";
  const Control = as as "input";
  const className = "form-control" + (error ? " input-error" : "");

  return (
    <div className={"form-group" + (full ? " full" : "")}>
      <label htmlFor={id}>{label}</label>
      <Control id={id} name={id} className={className} aria-describedby={errorId} aria-invalid={error ? "true" : "false"} {...inputProps}>
        {children}
      </Control>
      <span className="error-message" id={errorId}>
        {error || ""}
      </span>
    </div>
  );
}
