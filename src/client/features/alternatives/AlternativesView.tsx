import React from "react";
import { Card } from "../../components/Card.js";
import { Badge } from "../../components/Badge.js";
import { useI18n } from "../../i18n/index.js";

export function AlternativesView(): React.JSX.Element {
  const { t } = useI18n();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-6)" }}>
      {/* Transit Alternatives */}
      <Card header={<h2>🚇 {t("alternatives.transitTitle")}</h2>}>
        <p style={{ color: "var(--color-text-secondary)" }}>{t("alternatives.transitDesc")}</p>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "16px",
            marginTop: "12px",
          }}
        >
          <div
            style={{
              backgroundColor: "var(--color-bg-base)",
              padding: "16px",
              borderRadius: "10px",
              border: "1px solid var(--color-border-subtle)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "8px",
              }}
            >
              <strong style={{ color: "var(--color-text-primary)" }}>
                Delhi Metro / Rapid Rail
              </strong>
              <Badge variant="success">Recommended</Badge>
            </div>
            <p style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-secondary)" }}>
              Underground and elevated coaches run continuous industrial HVAC filtration. Shifting 5
              commute days/week avoids ~15.4 kg CO2e and reduces direct inhaled particulate dose by
              70%.
            </p>
          </div>

          <div
            style={{
              backgroundColor: "var(--color-bg-base)",
              padding: "16px",
              borderRadius: "10px",
              border: "1px solid var(--color-border-subtle)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "8px",
              }}
            >
              <strong style={{ color: "var(--color-text-primary)" }}>
                Driving: Recirculation Mode
              </strong>
              <Badge variant="info">In-Vehicle Hack</Badge>
            </div>
            <p style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-secondary)" }}>
              If driving is mandatory, switch AC to internal air recirculation and install an
              aftermarket HEPA/activated carbon cabin filter. Cuts in-cabin PM2.5 by up to 80% in
              heavy traffic.
            </p>
          </div>
        </div>
      </Card>

      {/* Cooking & Heating Swaps */}
      <Card header={<h2>🔥 {t("alternatives.cookingTitle")}</h2>}>
        <p style={{ color: "var(--color-text-secondary)" }}>{t("alternatives.cookingDesc")}</p>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "16px",
            marginTop: "12px",
          }}
        >
          <div
            style={{
              backgroundColor: "var(--color-bg-base)",
              padding: "16px",
              borderRadius: "10px",
              border: "1px solid var(--color-border-subtle)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "8px",
              }}
            >
              <strong style={{ color: "var(--color-text-primary)" }}>Induction Cooktops</strong>
              <Badge variant="success">Zero Emission</Badge>
            </div>
            <p style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-secondary)" }}>
              Zero combustion emissions, zero NO2, and zero carbon monoxide indoors. Rapid thermal
              efficiency reduces cooking time by 30%.
            </p>
          </div>

          <div
            style={{
              backgroundColor: "var(--color-bg-base)",
              padding: "16px",
              borderRadius: "10px",
              border: "1px solid var(--color-border-subtle)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "8px",
              }}
            >
              <strong style={{ color: "var(--color-text-primary)" }}>Electric Oil Radiators</strong>
              <Badge variant="warning">Winter Heating</Badge>
            </div>
            <p style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-secondary)" }}>
              Replaces smoldering coal angithis, charcoal braziers, or kerosene heaters with
              closed-element electric oil heaters. Eliminates fatal carbon-monoxide poisoning risks.
            </p>
          </div>
        </div>
      </Card>

      {/* Incense & Mosquito Coils Swaps */}
      <Card header={<h2>🦟 {t("alternatives.incenseTitle")}</h2>}>
        <p style={{ color: "var(--color-text-secondary)" }}>{t("alternatives.incenseDesc")}</p>
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "12px" }}>
          <div
            style={{
              backgroundColor: "var(--color-bg-base)",
              padding: "16px",
              borderRadius: "10px",
              border: "1px solid var(--color-border-subtle)",
            }}
          >
            <strong
              style={{ color: "var(--color-text-primary)", display: "block", marginBottom: "4px" }}
            >
              The Mosquito Coil Reality:
            </strong>
            <p style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-secondary)" }}>
              Peer-reviewed studies (Liu et al., 2003) show burning one mosquito coil releases PM2.5
              mass equal to roughly 75–100 burning cigarettes, spiking bedroom PM2.5 above 1,000
              µg/m³.
            </p>
            <div style={{ marginTop: "10px", display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <Badge variant="info">Swap: Mesh Window Screens</Badge>
              <Badge variant="info">Swap: Liquid Electric Vaporizer</Badge>
              <Badge variant="info">Swap: Bed Mosquito Nets</Badge>
            </div>
          </div>
        </div>
      </Card>

      {/* Community Action */}
      <Card header={<h2>🏘️ {t("alternatives.societyTitle")}</h2>}>
        <p style={{ color: "var(--color-text-secondary)" }}>{t("alternatives.societyDesc")}</p>
        <div
          style={{
            backgroundColor: "var(--color-bg-base)",
            padding: "16px",
            borderRadius: "10px",
            border: "1px solid var(--color-border-subtle)",
            marginTop: "12px",
          }}
        >
          <strong style={{ color: "var(--color-text-primary)" }}>
            Zero Biomass & Leaf Burning:
          </strong>
          <p
            style={{
              fontSize: "var(--font-size-sm)",
              color: "var(--color-text-secondary)",
              marginTop: "6px",
            }}
          >
            Smoldering dry leaves at street corners generates dense carcinogenic polycyclic aromatic
            hydrocarbons (PAHs). Report burning immediately to local municipal hotlines (e.g. MCD
            311 / Green Delhi App).
          </p>
        </div>
      </Card>
    </div>
  );
}
