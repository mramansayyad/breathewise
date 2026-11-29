import React, { useState } from "react";
import type { AirSnapshot } from "@shared/types.js";
import { Card } from "../../components/Card.js";
import { Button } from "../../components/Button.js";
import { useI18n } from "../../i18n/index.js";
import styles from "./CommunityView.module.css";

export interface CommunityViewProps {
  air: AirSnapshot;
}

export function CommunityView({ air }: CommunityViewProps): React.JSX.Element {
  const [copied, setCopied] = useState<boolean>(false);
  const { language, t } = useI18n();

  const isHindi = language === "hi";

  const advisoryNotice = isHindi
    ? `📢 [आपातकालीन वायु गुणवत्ता परामर्श — हाउसिंग सोसायटी / आरडब्ल्यूए]\n\nस्थान: ${air.location.name}\nवर्तमान AQI: ${air.current.aqi} (${air.current.category})\nप्रमुख प्रदूषक: PM2.5 (${Math.round(air.current.pollutants.pm25)} µg/m³)\n\nआदरणीय निवासियों,\nवर्तमान शीतकालीन स्मॉग और वायु प्रदूषण को देखते हुए, सभी निवासियों और प्रबंधन समिति से निम्नलिखित कदमों का पालन करने का अनुरोध किया जाता है:\n\n1. पत्तियां और कचरा जलाने पर पूर्ण प्रतिबंध: परिसर के भीतर या आसपास सूखी पत्तियां, प्लास्टिक या कचरा जलाना सख्त मना है।\n2. सुरक्षा प्रहरियों के लिए स्वच्छ हीटिंग: गार्ड केबिन में खुले कोयले या लकड़ी के अलाव के स्थान पर इलेक्ट्रिक ब्लोअर/ऑयल हीटर उपलब्ध कराएं।\n3. बच्चों और बुजुर्गों की सुरक्षा: सुबह 10 बजे से पहले बुजुर्गों और 5 वर्ष से कम उम्र के बच्चों की बाहरी गतिविधियों को टालें।\n4. साझा आवागमन: काम पर जाने के लिए मेट्रो का उपयोग करें या पड़ोसियों के साथ कारपूल करें।\n\nआइए एक-दूसरे के स्वास्थ्य और पर्यावरण की रक्षा करें।\n— ब्रीदवाइज़ (BreatheWise) समुदाय पहल`
    : `📢 [URGENT AIR QUALITY ADVISORY — RESIDENT WELFARE ASSOCIATION / HOUSING SOCIETY]\n\nLocation: ${air.location.name}\nCurrent AQI: ${air.current.aqi} (${air.current.category})\nDominant Pollutant: PM2.5 (${Math.round(air.current.pollutants.pm25)} µg/m³)\n\nDear Residents,\nGiven the severe winter smog conditions currently affecting our locality, all residents and society management are urged to adopt the following collective precautions:\n\n1. ZERO WASTE & LEAF BURNING: Open burning of garden leaves, wood, or waste is strictly prohibited within and around society premises.\n2. CLEAN HEATING FOR SECURITY STAFF: Provide electric room heaters or heavy winter thermal gear to night guards. Replace hazardous smoldering coal/wood angithis.\n3. PROTECT VULNERABLE RESIDENTS: Keep children under 5 and seniors indoors during peak morning inversion hours (06:00 - 10:00).\n4. CARPOOL & TRANSIT: Prioritize metro transit or carpooling for work commutes to cut local traffic congestion and emissions.\n\nLet us cooperate to protect community health and clean our shared air.\n— BreatheWise Community Action`;

  const handleCopy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(advisoryNotice);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      // Fallback
      setCopied(true);
    }
  };

  const handleShare = async (): Promise<void> => {
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({
          title: `Smog Advisory - ${air.location.name}`,
          text: advisoryNotice,
        });
      } catch {
        // User cancelled or share failed
      }
    } else {
      await handleCopy();
    }
  };

  return (
    <div className={styles.container}>
      <Card header={<h2>🏘️ {t("community.title")}</h2>}>
        <p style={{ color: "var(--color-text-secondary)" }}>
          Generate a shareable, localized winter smog advisory for your resident WhatsApp groups,
          apartment notice boards, or Resident Welfare Association (RWA).
        </p>

        <div className={styles.noticePreview}>{advisoryNotice}</div>

        <div className={styles.actionsRow}>
          <Button variant="primary" size="lg" onClick={handleCopy}>
            📋 {t("community.copyNotice")}
          </Button>

          {typeof navigator !== "undefined" && "share" in navigator && (
            <Button variant="secondary" size="lg" onClick={handleShare}>
              📲 {t("community.shareNotice")}
            </Button>
          )}

          {copied && (
            <div className={styles.toast} role="status">
              <span>✓</span>
              <span>{t("community.copied")}</span>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
