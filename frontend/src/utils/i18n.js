export const LANG_OPTIONS = [
  { value: "both", label: "Both" },
  { value: "hi", label: "हिन्दी" },
  { value: "en", label: "EN" },
  { value: "bn", label: "বাংলা" },
  { value: "mr", label: "मराठी" },
  { value: "ta", label: "தமிழ்" },
  { value: "te", label: "తెలుగు" },
  { value: "gu", label: "ગુજરાતી" },
  { value: "pa", label: "ਪੰਜਾਬੀ" },
];

const UI_MAP = {
  "Eligible Schemes": {
    bn: "যোগ্য প্রকল্পসমূহ",
    mr: "पात्र योजना",
    ta: "தகுதியான திட்டங்கள்",
    te: "అర్హమైన పథకాలు",
    gu: "પાત્ર યોજનાઓ",
    pa: "ਯੋਗ ਯੋਜਨਾਵਾਂ",
  },
  "All Schemes": {
    bn: "সব প্রকল্প",
    mr: "सर्व योजना",
    ta: "அனைத்து திட்டங்கள்",
    te: "అన్ని పథకాలు",
    gu: "બધી યોજનાઓ",
    pa: "ਸਾਰੀਆਂ ਯੋਜਨਾਵਾਂ",
  },
  "Your Details": {
    bn: "আপনার তথ্য দিন",
    mr: "तुमची माहिती भरा",
    ta: "உங்கள் விவரங்கள்",
    te: "మీ వివరాలు",
    gu: "તમારી વિગતો",
    pa: "ਤੁਹਾਡੇ ਵੇਰਵੇ",
  },
  "Check Eligibility": {
    bn: "যোগ্যতা যাচাই করুন",
    mr: "पात्रता तपासा",
    ta: "தகுதியைச் சரிபார்க்கவும்",
    te: "అర్హతను తనిఖీ చేయండి",
    gu: "પાત્રતા તપાસો",
    pa: "ਯੋਗਤਾ ਜਾਂਚੋ",
  },
  "Checking...": {
    bn: "যাচাই হচ্ছে...",
    mr: "तपासत आहे...",
    ta: "சரிபார்க்கிறது...",
    te: "తనిఖీ చేస్తోంది...",
    gu: "તપાસી રહ્યું છે...",
    pa: "ਜਾਂਚ ਹੋ ਰਹੀ ਹੈ...",
  },
  "Almost Eligible": {
    bn: "প্রায় যোগ্য",
    mr: "जवळपास पात्र",
    ta: "கிட்டத்தட்ட தகுதி",
    te: "దాదాపు అర్హులు",
    gu: "લગભગ પાત્ર",
    pa: "ਲਗਭਗ ਯੋਗ",
  },
  "Required Documents": {
    bn: "প্রয়োজনীয় নথিপত্র",
    mr: "आवश्यक कागदपत्रे",
    ta: "தேவையான ஆவணங்கள்",
    te: "అవసరమైన పత్రాలు",
    gu: "જરૂરી દસ્તાવેજો",
    pa: "ਲੋੜੀਂਦੇ ਦਸਤਾਵੇਜ਼",
  },
  "How to Apply": {
    bn: "কিভাবে আবেদন করবেন",
    mr: "अर्ज कसा करावा",
    ta: "விண்ணப்பிப்பது எப்படி",
    te: "దరఖాస్తు చేసే విధానం",
    gu: "અરજી કેવી રીતે કરવી",
    pa: "ਅਰਜ਼ੀ ਕਿਵੇਂ ਦੇਣੀ ਹੈ",
  },
  "Government Scheme Eligibility Register": {
    bn: "সরকারি প্রকল্প যোগ্যতা রেজিস্টার",
    mr: "शासकीय योजना पात्रता रजिस्टर",
    ta: "அரசு திட்ட தகுதி பதிவேடு",
    te: "ప్రభుత్వ పథకాల అర్హత రిజిస్టర్",
    gu: "સરકારી યોજના પાત્રતા રજિસ્ટર",
    pa: "ਸਰਕਾਰੀ ਯੋਜਨਾ ਯੋਗਤਾ ਰਜਿਸਟਰ",
  },
  "For information only": {
    bn: "শুধুমাত্র তথ্যের জন্য",
    mr: "केवळ माहितीसाठी",
    ta: "தகவலுக்காக மட்டும்",
    te: "సమాచారం కోసం మాత్రమే",
    gu: "માત્ર માહિતી માટે",
    pa: "ਸਿਰਫ਼ ਜਾਣਕਾਰੀ ਲਈ",
  },
  "Age (years)": {
    bn: "বয়স (বছর)",
    mr: "वय (वर्षे)",
    ta: "வயது (ஆண்டுகள்)",
    te: "వయస్సు (సంవత్సరాలు)",
    gu: "ઉંમર (વર્ષ)",
    pa: "ਉਮਰ (ਸਾਲ)",
  },
  "Gender": {
    bn: "লিঙ্গ",
    mr: "लिंग",
    ta: "பாலினம்",
    te: "లింగం",
    gu: "લિંગ",
    pa: "ਲਿੰਗ",
  },
  "State or UT": {
    bn: "রাজ্য / কেন্দ্রশাসিত অঞ্চল",
    mr: "राज्य / केंद्रशासित प्रदेश",
    ta: "மாநிலம் / யூனியன் பிரதேசம்",
    te: "రాష్ట్రం / కేంద్రపాలిత ప్రాంతం",
    gu: "રાજ્ય / કેન્દ્રશાસિત પ્રદેશ",
    pa: "ਰਾਜ / ਕੇਂਦਰ ਸ਼ਾਸਿਤ ਪ੍ਰਦੇਸ਼",
  },
  "Annual Family Income": {
    bn: "বার্ষিক পারিবারিক আয়",
    mr: "वार्षिक कौटुंबिक उत्पन्न",
    ta: "ஆண்டு குடும்ப வருமானம்",
    te: "వార్షిక కుటుంబ ఆదాయం",
    gu: "વાર્ષિક કૌટુંબિક આવક",
    pa: "ਸਾਲਾਨਾ ਪਰਿਵਾਰਕ ਆਮਦਨ",
  },
  "Education": {
    bn: "শিক্ষা",
    mr: "शिक्षण",
    ta: "கல்வி",
    te: "విద్య",
    gu: "શિક્ષણ",
    pa: "ਸਿੱਖਿਆ",
  },
  "Occupation": {
    bn: "পেশা",
    mr: "व्यवसाय",
    ta: "தொழில்",
    te: "వృత్తి",
    gu: "વ્યવસાય",
    pa: "ਕਿੱਤਾ",
  },
  "Category": {
    bn: "বিভাগ",
    mr: "प्रवर्ग",
    ta: "வகை",
    te: "వర్గం",
    gu: "શ્રેણી",
    pa: "ਸ਼੍ਰੇਣੀ",
  },
};

export function t(lang, hi, en) {
  if (lang === "hi") return hi;
  if (lang === "en") return en;
  if (lang !== "both" && UI_MAP[en]?.[lang]) return UI_MAP[en][lang];
  if (lang !== "both") return en;
  return `${hi} / ${en}`;
}

export function splitLabel(lang, bilingual) {
  if (!bilingual || !bilingual.includes(" / ")) return bilingual;
  const [hi, en] = bilingual.split(" / ");
  if (lang === "hi") return hi;
  if (lang === "both") return bilingual;
  return en;
}

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
