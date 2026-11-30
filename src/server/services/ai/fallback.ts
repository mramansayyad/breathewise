import type { UserContext } from "../../../shared/types.js";
import { generateAssistantPlan } from "../../../shared/engine/index.js";

export interface SuggestedQuestion {
  id: string;
  question: string;
  questionHi: string;
}

export const SUGGESTED_QUESTIONS: SuggestedQuestion[] = [
  {
    id: "q-best-window",
    question: "When is the safest time for outdoor errands today?",
    questionHi: "आज बाहर जाने के लिए सबसे सुरक्षित समय कौन सा है?",
  },
  {
    id: "q-purifier-optimal",
    question: "How should I run my bedroom purifier tonight?",
    questionHi: "आज रात बेडरूम प्यूरीफायर को कैसे चलाना चाहिए?",
  },
  {
    id: "q-child-safety",
    question: "Is it safe for my child to play outdoors this morning?",
    questionHi: "क्या आज सुबह बच्चे को बाहर खेलने भेजना सुरक्षित है?",
  },
  {
    id: "q-mask-guidance",
    question: "Which mask should our family wear today?",
    questionHi: "आज हमारे परिवार को कौन सा मास्क पहनना चाहिए?",
  },
  {
    id: "q-metro-impact",
    question: "How much exposure and emissions do I save by taking the metro?",
    questionHi: "मेट्रो से यात्रा करने पर कितना प्रदूषण और उत्सर्जन कम होगा?",
  },
  {
    id: "q-inversion-myth",
    question: "Why is air pollution worse in the morning during winter?",
    questionHi: "सर्दियों में सुबह के समय वायु प्रदूषण अधिक क्यों होता है?",
  },
];

/**
 * Returns deterministic, high-quality answers to suggested questions when AI is offline or unkeyed.
 */
export function getDeterministicAnswer(
  questionId: string,
  context: UserContext,
  language: "en" | "hi" = "en"
): string {
  const plan = generateAssistantPlan(context);
  const air = context.air;
  const bestWindow = plan.bestWindows[0];

  if (language === "hi") {
    switch (questionId) {
      case "q-best-window":
        return bestWindow
          ? `आज का सबसे सुरक्षित समय: ${bestWindow.recommendation}`
          : "आज सभी समय वायु गुणवत्ता अत्यधिक खराब है। घर के अंदर रहना ही सबसे सुरक्षित है।";
      case "q-purifier-optimal":
        return "प्यूरीफायर को सोने से 60 मिनट पहले मध्यम या उच्च गति पर चलाएं। कमरे के दरवाजे और खिड़कियां पूरी तरह बंद रखें ताकि हवा लगातार साफ होती रहे।";
      case "q-child-safety":
        return `वर्तमान वायु गुणवत्ता ${air.current.category} है। छोटे बच्चों के फेफड़े नाजुक होते हैं। कृपया उन्हें सुबह के समय बाहरी खेल और खुले मैदान में जाने से रोकें।`;
      case "q-mask-guidance":
        return "वयस्कों के लिए प्रमाणित N95 या FFP2 रेस्पिरेटर मास्क अनिवार्य है। 5 वर्ष से छोटे बच्चों के लिए मास्क के बजाय उन्हें स्वच्छ कमरे में रखना सबसे सुरक्षित उपाय है।";
      case "q-metro-impact":
        return `मेट्रो से यात्रा करने पर आपके परिवार का यात्रा उत्सर्जन लगभग 85% कम होता है, जिससे प्रति सप्ताह लगभग ${plan.impacts.avoidedCo2eKgPerWeek} किग्रा CO₂e की बचत होती है।`;
      case "q-inversion-myth":
        return "सर्दियों की रातों में ठंडी हवा जमीन के पास जमा हो जाती है, जो धुएं और वाहन प्रदूषण को ऊपर उठने नहीं देती। दोपहर में धूप खिलने के बाद ही प्रदूषण कुछ कम होता है।";
      default:
        return `BreatheWise का AI वर्तमान में ऑफलाइन मोड में काम कर रहा है। आज का AQI ${air.current.aqi} (${air.current.category}) है और आपके परिवार का जोखिम स्तर '${plan.risk.label}' है।`;
    }
  }

  switch (questionId) {
    case "q-best-window":
      return bestWindow
        ? `Safest outdoor window today: ${bestWindow.recommendation}`
        : "All daytime hours remain in the Very Poor or Severe band today. Indoor activity is strongly advised.";
    case "q-purifier-optimal":
      return `For your bedroom, run the purifier continuously on medium/high with doors and windows tightly closed. This establishes a clean-room refuge with an estimated ${plan.impacts.pm25ExposureReductionPct}% reduction in overnight particulate inhalation.`;
    case "q-child-safety":
      return `With ambient PM2.5 at ${air.current.pollutants.pm25} µg/m³ (${air.current.category}), children should not participate in outdoor sports or morning playground sessions. Developing airways are especially vulnerable to fine soot.`;
    case "q-mask-guidance":
      return "Adults should wear a certified, well-fitted N95 or FFP2 respirator outdoors. Cloth and surgical masks do not seal against fine PM2.5. For toddlers under 5, do not use adult respirators; keep them in a filtered indoor clean room instead.";
    case "q-metro-impact":
      return `Shifting your commute to the electric metro rail saves an estimated ${plan.impacts.avoidedCo2eKgPerWeek} kg of CO₂e and ${plan.impacts.avoidedNoxGramsPerWeek} g of NOx weekly, while shielding you from direct roadside exhaust plumes.`;
    case "q-inversion-myth":
      return "During winter nights, the ground cools rapidly, creating a temperature inversion layer that acts like a thermal lid trapping soot and vehicle exhaust near ground level. Only as afternoon solar heating warms the earth does the boundary layer rise to disperse pollution.";
    default:
      return `BreatheWise is running in offline deterministic mode. Today's AQI is ${air.current.aqi} (${air.current.category}) and your household risk score is ${plan.risk.score}/100 (${plan.risk.label}). All recommendations remain fully accessible in your plan.`;
  }
}
