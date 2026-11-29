import React, { type HTMLAttributes, type ReactNode } from "react";
import styles from "./Badge.module.css";

export type BadgeVariant =
  | "good"
  | "satisfactory"
  | "moderate"
  | "poor"
  | "veryPoor"
  | "severe"
  | "info"
  | "warning"
  | "danger"
  | "success";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: "sm" | "md" | "lg";
  children: ReactNode;
}

export function Badge({
  variant = "info",
  size = "sm",
  className = "",
  children,
  ...props
}: BadgeProps): React.JSX.Element {
  return (
    <span
      className={`${styles.badge ?? ""} ${styles[variant] ?? ""} ${styles[size] ?? ""} ${className}`.trim()}
      {...props}
    >
      {children}
    </span>
  );
}
