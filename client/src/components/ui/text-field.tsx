import { forwardRef, useId } from "react";
import { cn } from "@/lib/utils";
import { Input, type InputProps } from "./input";

interface TextFieldProps extends InputProps {
  label: string;
  hint?: string;
  error?: string;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  ({ label, hint, error, id, className, "aria-describedby": describedBy, ...props }, ref) => {
    const generated = useId();
    const fieldId = id ?? generated;
    const description = [describedBy, hint && generated + "-hint", error && generated + "-error"]
      .filter(Boolean).join(" ");
    return (
      <div className="grid gap-1.5 text-sm">
        <label htmlFor={fieldId} className="font-medium">{label}</label>
        <Input {...props} ref={ref} id={fieldId} aria-invalid={error ? true : props["aria-invalid"]}
          aria-describedby={description || undefined}
          className={cn("fs-focus min-h-11 rounded-fs-control border-fs-edge bg-fs-reading text-base text-fs-ink placeholder:text-fs-muted focus-visible:ring-0 sm:text-sm",
            error && "border-fs-danger", className)} />
        {hint && <p id={generated + "-hint"} className="text-fs-muted">{hint}</p>}
        {error && <p role="alert" id={generated + "-error"} className="text-fs-danger">{error}</p>}
      </div>
    );
  }
);
TextField.displayName = "TextField";
