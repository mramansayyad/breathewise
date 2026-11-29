import React, { type HTMLAttributes, type ReactNode } from "react";
import styles from "./Card.module.css";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  as?: "div" | "article" | "section";
  elevated?: boolean;
  bordered?: boolean;
  highlight?: "none" | "danger" | "warning";
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

export function Card({
  as: Component = "div",
  elevated = false,
  bordered = true,
  highlight = "none",
  header,
  footer,
  className = "",
  children,
  ...props
}: CardProps): React.JSX.Element {
  const highlightClass =
    highlight === "danger"
      ? styles.dangerHighlight
      : highlight === "warning"
        ? styles.warningHighlight
        : "";

  return (
    <Component
      className={`${styles.card ?? ""} ${elevated ? (styles.elevated ?? "") : ""} ${bordered ? (styles.bordered ?? "") : ""} ${highlightClass ?? ""} ${className}`.trim()}
      {...props}
    >
      {header && <div className={styles.header}>{header}</div>}
      <div className={styles.body}>{children}</div>
      {footer && <div className={styles.footer}>{footer}</div>}
    </Component>
  );
}
