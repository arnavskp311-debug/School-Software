// Reusable Input component

import { forwardRef, type InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftIcon, rightElement, className = "", id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, "-");

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-navy-700"
          >
            {label}
            {props.required && <span className="text-red-500 ml-0.5">*</span>}
          </label>
        )}

        <div className="relative">
          {leftIcon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 pointer-events-none">
              {leftIcon}
            </div>
          )}

          <input
            ref={ref}
            id={inputId}
            {...props}
            className={[
              "w-full rounded-lg border bg-white text-navy-900 placeholder-navy-400",
              "px-3 py-2.5 text-sm leading-tight",
              "focus:outline-none focus:ring-2 focus:ring-navy-400 focus:border-transparent",
              "transition-colors duration-150",
              "disabled:bg-surface-200 disabled:cursor-not-allowed disabled:text-navy-400",
              leftIcon ? "pl-10" : "",
              rightElement ? "pr-10" : "",
              error
                ? "border-red-400 focus:ring-red-400"
                : "border-surface-300 hover:border-navy-300",
              className,
            ].join(" ")}
          />

          {rightElement && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              {rightElement}
            </div>
          )}
        </div>

        {error && <p className="text-xs text-red-600">{error}</p>}
        {hint && !error && <p className="text-xs text-navy-400">{hint}</p>}
      </div>
    );
  }
);

Input.displayName = "Input";
