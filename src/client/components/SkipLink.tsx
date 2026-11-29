import React from "react";
import { useI18n } from "../i18n/index.js";

export function SkipLink(): React.JSX.Element {
  const { t } = useI18n();

  return (
    <a href="#main-content" className="skip-link">
      {t("app.skipToContent")}
    </a>
  );
}
