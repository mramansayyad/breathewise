import React, { type ButtonHTMLAttributes, type ReactNode } from "react";
import styles from "./Button.module.css";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  loadingText?: string;
  children: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  loadingText,
  disabled,
  className = "",
  children,
  type = "button",
  ...props
}: ButtonProps): React.JSX.Element {
  const isActionDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isActionDisabled}
      aria-busy={loading ? "true" : undefined}
      className={`${styles.button ?? ""} ${styles[variant] ?? ""} ${styles[size] ?? ""} ${className}`.trim()}
      {...props}
    >
      {loading ? (
        <>
          <span className={styles.spinner} aria-hidden="true" />
          <span>{loadingText || children}</span>
          <span className="sr-only">Loading...</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
