export interface LanguageDefinition {
  code: string;
  name: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
  status: 'full' | 'fallback';
  speechLocale?: string;
}

export const SUPPORTED_LANGUAGES: LanguageDefinition[] = [
  { code: 'en', name: 'English', nativeName: 'English', dir: 'ltr', status: 'full', speechLocale: 'en-IN' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', dir: 'ltr', status: 'full', speechLocale: 'hi-IN' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', dir: 'ltr', status: 'full', speechLocale: 'bn-IN' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', dir: 'ltr', status: 'full', speechLocale: 'mr-IN' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', dir: 'ltr', status: 'full', speechLocale: 'te-IN' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', dir: 'ltr', status: 'full', speechLocale: 'ta-IN' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', dir: 'ltr', status: 'full', speechLocale: 'gu-IN' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', dir: 'ltr', status: 'full', speechLocale: 'kn-IN' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', dir: 'ltr', status: 'full', speechLocale: 'ml-IN' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', dir: 'ltr', status: 'full', speechLocale: 'pa-IN' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', dir: 'ltr', status: 'full', speechLocale: 'or-IN' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', dir: 'rtl', status: 'full', speechLocale: 'ur-IN' },
];

export type TranslationKeys =
  | 'nav.home'
  | 'nav.howItWorks'
  | 'nav.organisations'
  | 'nav.features'
  | 'nav.liveBoard'
  | 'nav.accessibility'
  | 'nav.login'
  | 'nav.getStarted'
  | 'nav.registerOrg'
  | 'nav.dashboard'
  | 'nav.logout'
  | 'hero.label'
  | 'hero.title'
  | 'hero.subtitle'
  | 'hero.ctaToken'
  | 'hero.ctaExplore'
  | 'hero.ctaRegisterOrg'
  | 'how.title'
  | 'how.step1'
  | 'how.step2'
  | 'how.step3'
  | 'how.step4'
  | 'how.readGuide'
  | 'book.title'
  | 'book.stepRegion'
  | 'book.stepOrg'
  | 'book.stepBranch'
  | 'book.stepService'
  | 'book.stepSlot'
  | 'book.stepPerson'
  | 'book.stepPriority'
  | 'book.stepReview'
  | 'book.confirm'
  | 'book.voiceStart'
  | 'common.country'
  | 'common.state'
  | 'common.district'
  | 'common.city'
  | 'common.locality'
  | 'common.search'
  | 'common.next'
  | 'common.back'
  | 'common.cancel'
  | 'common.save'
  | 'common.easyAccess'
  | 'common.askQueueLess'
  | 'common.nowServing'
  | 'common.yourPosition'
  | 'common.estWait'
  | 'footer.privacy'
  | 'footer.terms';

type Dictionary = Record<TranslationKeys, string>;

const EN: Dictionary = {
  'nav.home': 'Home',
  'nav.howItWorks': 'How It Works',
  'nav.organisations': 'Organisations',
  'nav.features': 'Features',
  'nav.liveBoard': 'Live Board',
  'nav.accessibility': 'Accessibility',
  'nav.login': 'Login',
  'nav.getStarted': 'Get Started',
  'nav.registerOrg': 'Register Your Organisation',
  'nav.dashboard': 'Dashboard',
  'nav.logout': 'Sign Out',
  'hero.label': 'SmartQueue Digital Queue Platform',
  'hero.title': 'Your Time Matters. Leave the Queue Behind.',
  'hero.subtitle': 'Book your token online, track your queue in real time and arrive when your turn approaches.',
  'hero.ctaToken': 'Get Your Token',
  'hero.ctaExplore': 'Explore Organisations',
  'hero.ctaRegisterOrg': 'Register Your Organisation',
  'how.title': 'How SmartQueue Works',
  'how.step1': 'Select Region & Organisation',
  'how.step2': 'Choose a Service and Counter',
  'how.step3': 'Receive Your Digital QR Token',
  'how.step4': 'Track Your Position and Arrive on Time',
  'how.readGuide': 'Read Full Guide',
  'book.title': 'Book a Digital Queue Token',
  'book.stepRegion': 'Region & Location',
  'book.stepOrg': 'Organisation',
  'book.stepBranch': 'Branch',
  'book.stepService': 'Service & Checklist',
  'book.stepSlot': 'Counter & Time Slot',
  'book.stepPerson': 'Who Is Visiting',
  'book.stepPriority': 'Senior Citizen Priority',
  'book.stepReview': 'Review & Confirm',
  'book.confirm': 'Confirm & Generate QR Token',
  'book.voiceStart': 'Use Voice Booking',
  'common.country': 'Country',
  'common.state': 'State / Union Territory',
  'common.district': 'District',
  'common.city': 'City / Town',
  'common.locality': 'Locality / Area',
  'common.search': 'Search',
  'common.next': 'Continue',
  'common.back': 'Back',
  'common.cancel': 'Cancel',
  'common.save': 'Save Changes',
  'common.easyAccess': 'Easy Access Mode',
  'common.askQueueLess': 'Ask SmartQueue',
  'common.nowServing': 'Now Serving',
  'common.yourPosition': 'Your Position',
  'common.estWait': 'Estimated Wait',
  'footer.privacy': 'Privacy Policy',
  'footer.terms': 'Terms of Service',
};

const HI: Dictionary = {
  'nav.home': 'होम',
  'nav.howItWorks': 'यह कैसे काम करता है',
  'nav.organisations': 'संस्थान',
  'nav.features': 'विशेषताएँ',
  'nav.liveBoard': 'लाइव बोर्ड',
  'nav.accessibility': 'सुलभता',
  'nav.login': 'लॉगिन',
  'nav.getStarted': 'शुरू करें',
  'nav.registerOrg': 'अपना संस्थान पंजीकृत करें',
  'nav.dashboard': 'डैशबोर्ड',
  'nav.logout': 'साइन आउट',
  'hero.label': 'SmartQueue डिजिटल कतार प्लेटफ़ॉर्म',
  'hero.title': 'आपका समय कीमती है। कतार को पीछे छोड़ें।',
  'hero.subtitle': 'ऑनलाइन टोकन बुक करें, वास्तविक समय में अपनी कतार ट्रैक करें और अपनी बारी आने पर पहुँचें।',
  'hero.ctaToken': 'अपना टोकन प्राप्त करें',
  'hero.ctaExplore': 'संस्थान खोजें',
  'hero.ctaRegisterOrg': 'संस्थान पंजीकृत करें',
  'how.title': 'SmartQueue कैसे काम करता है',
  'how.step1': 'क्षेत्र और संस्थान चुनें',
  'how.step2': 'सेवा और काउंटर चुनें',
  'how.step3': 'अपना डिजिटल QR टोकन प्राप्त करें',
  'how.step4': 'अपनी स्थिति ट्रैक करें और समय पर पहुँचें',
  'how.readGuide': 'पूरा गाइड पढ़ें',
  'book.title': 'डिजिटल कतार टोकन बुक करें',
  'book.stepRegion': 'क्षेत्र और स्थान',
  'book.stepOrg': 'संस्थान',
  'book.stepBranch': 'शाखा',
  'book.stepService': 'सेवा और दस्तावेज़ सूची',
  'book.stepSlot': 'काउंटर और समय',
  'book.stepPerson': 'किसके लिए बुकिंग',
  'book.stepPriority': 'वरिष्ठ नागरिक प्राथमिकता',
  'book.stepReview': 'समीक्षा और पुष्टि',
  'book.confirm': 'पुष्टि करें और QR टोकन बनाएं',
  'book.voiceStart': 'आवाज़ से बुकिंग करें',
  'common.country': 'देश',
  'common.state': 'राज्य / केंद्र शासित प्रदेश',
  'common.district': 'ज़िला',
  'common.city': 'शहर / कस्बा',
  'common.locality': 'क्षेत्र / मोहल्ला',
  'common.search': 'खोजें',
  'common.next': 'आगे बढ़ें',
  'common.back': 'पीछे',
  'common.cancel': 'रद्द करें',
  'common.save': 'परिवर्तन सहेजें',
  'common.easyAccess': 'आसान उपयोग मोड',
  'common.askQueueLess': 'SmartQueue से पूछें',
  'common.nowServing': 'वर्तमान सेवा',
  'common.yourPosition': 'आपकी स्थिति',
  'common.estWait': 'अनुमानित प्रतीक्षा',
  'footer.privacy': 'गोपनीयता नीति',
  'footer.terms': 'सेवा की शर्तें',
};

const BN: Dictionary = {
  ...EN,
  'nav.home': 'হোম',
  'nav.howItWorks': 'কীভাবে কাজ করে',
  'nav.organisations': 'প্রতিষ্ঠান',
  'nav.features': 'বৈশিষ্ট্য',
  'nav.liveBoard': 'লাইভ বোর্ড',
  'nav.accessibility': 'অ্যাক্সেসিবিলিটি',
  'nav.login': 'লগইন',
  'nav.getStarted': 'শুরু করুন',
  'nav.registerOrg': 'আপনার প্রতিষ্ঠান নিবন্ধন করুন',
  'nav.dashboard': 'ড্যাশবোর্ড',
  'nav.logout': 'সাইন আউট',
  'hero.label': 'SmartQueue ডিজিটাল কিউ প্ল্যাটফর্ম',
  'hero.title': 'আপনার সময় মূল্যবান। লাইনে দাঁড়ানো ছাড়ুন।',
  'hero.subtitle': 'অনলাইনে টোকেন বুক করুন, রিয়েল-টাইমে আপনার অবস্থান দেখুন এবং পালা এলে পৌঁছান।',
  'hero.ctaToken': 'আপনার টोकেন নিন',
  'hero.ctaExplore': 'প্রতিষ্ঠান খুঁজুন',
  'hero.ctaRegisterOrg': 'প্রতিষ্ঠান নিবন্ধন করুন',
  'how.title': 'SmartQueue কীভাবে কাজ করে',
  'how.step1': 'অঞ্চল ও প্রতিষ্ঠান নির্বাচন করুন',
  'how.step2': 'পরিষেবা এবং কাউন্টার বেছে নিন',
  'how.step3': 'ডিজিটাল QR টোকেন পান',
  'how.step4': 'অবস্থান ট্র্যাক করুন ও সময়মতো পৌঁছান',
  'how.readGuide': 'সম্পূর্ণ নির্দেশিকা পড়ুন',
  'book.title': 'ডিজিটাল কিউ টোকেন বুক করুন',
  'book.confirm': 'নিশ্চিত করুন ও QR টোকেন তৈরি করুন',
  'common.country': 'দেশ',
  'common.state': 'রাজ্য / কেন্দ্রশাসিত অঞ্চল',
  'common.district': 'জেলা',
  'common.city': 'শহর',
  'common.locality': 'এলাকা',
  'common.next': 'পরবর্তী',
  'common.back': 'পিছনে',
  'common.easyAccess': 'সহজ অ্যাক্সেস মোড',
  'common.nowServing': 'এখন পরিবেশন হচ্ছে',
  'common.yourPosition': 'আপনার অবস্থান',
  'common.estWait': 'আনুমানিক অপেক্ষা',
};

const MR: Dictionary = {
  ...EN,
  'nav.home': 'मुख्यपृष्ठ',
  'nav.howItWorks': 'हे कसे कार्य करते',
  'nav.organisations': 'संस्था',
  'nav.features': 'वैशिष्ट्ये',
  'nav.liveBoard': 'थेट फलक',
  'nav.accessibility': 'सुलभता',
  'nav.login': 'लॉगिन',
  'nav.getStarted': 'सुरू करा',
  'nav.registerOrg': 'तुमची संस्था नोंदवा',
  'nav.dashboard': 'डॅशबोर्ड',
  'nav.logout': 'बाहेर पडा',
  'hero.label': 'SmartQueue डिजिटल रांग प्लॅटफॉर्म',
  'hero.title': 'तुमचा वेळ महत्त्वाचा आहे. रांग मागे सोडा.',
  'hero.subtitle': 'ऑनलाइन टोकन बुक करा, थेट रांगेची स्थिती पहा आणि तुमची पाळी आल्यावर पोहोचा.',
  'hero.ctaToken': 'तुमचे टोकन मिळवा',
  'hero.ctaExplore': 'संस्था शोधा',
  'hero.ctaRegisterOrg': 'संस्था नोंदवा',
  'how.title': 'SmartQueue कसे काम करते',
  'how.step1': 'विभाग व संस्था निवडा',
  'how.step2': 'सेवा आणि काउंटर निवडा',
  'how.step3': 'डिजिटल QR टोकन मिळवा',
  'how.step4': 'स्थिती ट्रॅक करा व वेळेत पोहोचा',
  'book.title': 'डिजिटल रांग टोकन बुक करा',
  'common.country': 'देश',
  'common.state': 'राज्य / केंद्रशासित प्रदेश',
  'common.district': 'जिल्हा',
  'common.city': 'शहर',
  'common.locality': 'परिसर',
  'common.next': 'पुढे जा',
  'common.back': 'मागे',
  'common.easyAccess': 'सोपे प्रवेश मोड',
};

const TE: Dictionary = {
  ...EN,
  'nav.home': 'హోమ్',
  'nav.howItWorks': 'ఇది ఎలా పనిచేస్తుంది',
  'nav.organisations': 'సంస్థలు',
  'nav.features': 'ఫీచర్లు',
  'nav.liveBoard': 'లైవ్ బోర్డు',
  'nav.accessibility': 'అందుబాటు',
  'nav.login': 'లాగిన్',
  'nav.getStarted': 'ప్రారంభించండి',
  'nav.registerOrg': 'మీ సంస్థను నమోదు చేయండి',
  'hero.label': 'SmartQueue డిజిటల్ క్యూ ప్లాట్‌ఫారమ్',
  'hero.title': 'మీ సమయం విలువైనది. క్యూను వదిలేయండి.',
  'hero.subtitle': 'ఆన్‌లైన్‌లో టోకెన్ బుక్ చేయండి, మీ వంతును రియల్ టైమ్‌లో ట్రాక్ చేయండి.',
  'hero.ctaToken': 'మీ టోకెన్ పొందండి',
  'hero.ctaExplore': 'సంస్థలను చూడండి',
  'common.country': 'దేశం',
  'common.state': 'రాష్ట్రం',
  'common.district': 'జిల్లా',
  'common.city': 'నగరం',
  'common.locality': 'ప్రాంతం',
  'common.next': 'కొనసాగండి',
  'common.back': 'వెనుకకు',
  'common.easyAccess': 'సులభ యాక్సెస్ మోడ్',
};

const TA: Dictionary = {
  ...EN,
  'nav.home': 'முகப்பு',
  'nav.howItWorks': 'எப்படி செயல்படுகிறது',
  'nav.organisations': 'நிறுவனங்கள்',
  'nav.features': 'அம்சங்கள்',
  'nav.liveBoard': 'நேரலை பலகை',
  'nav.accessibility': 'அணுகல்தன்மை',
  'nav.login': 'உள்நுழைக',
  'nav.getStarted': 'தொடங்குங்கள்',
  'nav.registerOrg': 'உங்கள் நிறுவனத்தை பதிவு செய்க',
  'hero.label': 'SmartQueue டிஜிட்டல் வரிசை தளம்',
  'hero.title': 'உங்கள் நேரம் மதிப்புமிக்கது. வரிசையை விட்டுவிடுங்கள்.',
  'hero.subtitle': 'ஆன்லைனில் டோக்கன் பதிவு செய்து, உங்கள் வரிசை நிலையை நேரலையில் கண்காணிக்கவும்.',
  'hero.ctaToken': 'டோக்கன் பெறுங்கள்',
  'hero.ctaExplore': 'நிறுவனங்களைக் காண்க',
  'common.country': 'நாடு',
  'common.state': 'மாநிலம்',
  'common.district': 'மாவட்டம்',
  'common.city': 'நகரம்',
  'common.locality': 'பகுதி',
  'common.next': 'தொடரவும்',
  'common.back': 'பின்செல்',
  'common.easyAccess': 'எளிய அணுகல் பயன்முறை',
};

const GU: Dictionary = {
  ...EN,
  'nav.home': 'હોમ',
  'nav.howItWorks': 'કેવી રીતે કામ કરે છે',
  'nav.organisations': 'સંસ્થાઓ',
  'nav.features': 'વિશેષતાઓ',
  'nav.liveBoard': 'લાઇવ બોર્ડ',
  'nav.accessibility': 'સુલભતા',
  'nav.login': 'લોગિન',
  'nav.getStarted': 'શરૂ કરો',
  'nav.registerOrg': 'તમારી સંસ્થા નોંધાવો',
  'hero.label': 'SmartQueue ડિજિટલ કતાર પ્લેટફોર્મ',
  'hero.title': 'તમારો સમય મહત્વનો છે. કતારને પાછળ છોડો.',
  'hero.subtitle': 'ઓનલાઇન ટોકન બુક કરો, રિયલ ટાઇમમાં તમારી કતાર ટ્રેક કરો અને સમયસર પહોંચો.',
  'hero.ctaToken': 'તમારું ટોકન મેળવો',
  'hero.ctaExplore': 'સંસ્થાઓ શોધો',
  'common.state': 'રાજ્ય',
  'common.district': 'જિલ્લો',
  'common.city': 'શહેર',
  'common.locality': 'વિસ્તાર',
  'common.next': 'આગળ વધો',
  'common.back': 'પાછળ',
  'common.easyAccess': 'સરળ ઉપયોગ મોડ',
};

const KN: Dictionary = {
  ...EN,
  'nav.home': 'ಮುಖಪುಟ',
  'nav.howItWorks': 'ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ',
  'nav.organisations': 'ಸಂಸ್ಥೆಗಳು',
  'nav.features': 'ವೈಶಿಷ್ಟ್ಯಗಳು',
  'nav.liveBoard': 'ಲೈವ್ ಬೋರ್ಡ್',
  'nav.accessibility': 'ಪ್ರವೇಶಸಾಧ್ಯತೆ',
  'nav.login': 'ಲಾಗಿನ್',
  'nav.getStarted': 'ಪ್ರಾರಂಭಿಸಿ',
  'nav.registerOrg': 'ನಿಮ್ಮ ಸಂಸ್ಥೆಯನ್ನು ನೋಂದಾಯಿಸಿ',
  'hero.label': 'SmartQueue ಡಿಜಿಟಲ್ ಸರತಿ ವೇದಿಕೆ',
  'hero.title': 'ನಿಮ್ಮ ಸಮಯ ಅಮೂಲ್ಯ. ಸರತಿಯನ್ನು ಬಿಟ್ಟುಬಿಡಿ.',
  'hero.subtitle': 'ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಟೋಕನ್ ಬುಕ್ ಮಾಡಿ ಮತ್ತು ನಿಮ್ಮ ಸರತಿಯನ್ನು ಲೈವ್ ಆಗಿ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ.',
  'hero.ctaToken': 'ನಿಮ್ಮ ಟೋಕನ್ ಪಡೆಯಿರಿ',
  'hero.ctaExplore': 'ಸಂಸ್ಥೆಗಳನ್ನು ಅನ್ವೇಷಿಸಿ',
  'common.state': 'ರಾಜ್ಯ',
  'common.district': 'ಜಿಲ್ಲೆ',
  'common.city': 'ನಗರ',
  'common.locality': 'ಪ್ರದೇಶ',
  'common.next': 'ಮುಂದುವರಿಸಿ',
  'common.back': 'ಹಿಂದೆ',
};

const ML: Dictionary = {
  ...EN,
  'nav.home': 'ഹോം',
  'nav.howItWorks': 'എങ്ങനെ പ്രവർത്തിക്കുന്നു',
  'nav.organisations': 'സ്ഥാപനങ്ങൾ',
  'nav.features': 'സവിശേഷതകൾ',
  'nav.liveBoard': 'ലൈവ് ബോർഡ്',
  'nav.accessibility': 'പ്രവേശനക്ഷമത',
  'nav.login': 'ലോഗിൻ',
  'nav.getStarted': 'ആരംഭിക്കുക',
  'nav.registerOrg': 'സ്ഥാപനം രജിസ്റ്റർ ചെയ്യുക',
  'hero.label': 'SmartQueue ഡിജിറ്റൽ ക്യൂ പ്ലാറ്റ്ഫോം',
  'hero.title': 'നിങ്ങളുടെ സമയം വിലപ്പെട്ടതാണ്. ക്യൂ ഒഴിവാക്കൂ.',
  'hero.subtitle': 'ഓൺലൈനായി ടോക്കൺ ബുക്ക് ചെയ്യുക, നിങ്ങളുടെ ഊഴം തത്സമയം ട്രാക്ക് ചെയ്യുക.',
  'hero.ctaToken': 'ടോക്കൺ നേടുക',
  'hero.ctaExplore': 'സ്ഥാപനങ്ങൾ കാണുക',
  'common.state': 'സംസ്ഥാനം',
  'common.district': 'ജില്ല',
  'common.city': 'നഗരം',
  'common.next': 'തുടരുക',
  'common.back': 'തിരികെ',
};

const PA: Dictionary = {
  ...EN,
  'nav.home': 'ਹੋਮ',
  'nav.howItWorks': 'ਇਹ ਕਿਵੇਂ ਕੰਮ ਕਰਦਾ ਹੈ',
  'nav.organisations': 'ਸੰਸਥਾਵਾਂ',
  'nav.features': 'ਵਿਸ਼ੇਸ਼ਤਾਵਾਂ',
  'nav.liveBoard': 'ਲਾਈਵ ਬੋਰਡ',
  'nav.accessibility': 'ਪਹੁੰਚਯੋਗਤਾ',
  'nav.login': 'ਲੌਗਇਨ',
  'nav.getStarted': 'ਸ਼ੁਰੂ ਕਰੋ',
  'nav.registerOrg': 'ਆਪਣੀ ਸੰਸਥਾ ਰਜਿਸਟਰ ਕਰੋ',
  'hero.label': 'SmartQueue ਡਿਜੀਟਲ ਕਤਾਰ ਪਲੇਟਫਾਰਮ',
  'hero.title': 'ਤੁਹਾਡਾ ਸਮਾਂ ਕੀਮਤੀ ਹੈ। ਕਤਾਰ ਨੂੰ ਪਿੱਛੇ ਛੱਡੋ।',
  'hero.subtitle': 'ਆਨਲਾਈਨ ਟੋਕਨ ਬੁੱਕ ਕਰੋ, ਰੀਅਲ-ਟਾਈਮ ਵਿੱਚ ਆਪਣੀ ਵਾਰੀ ਟ੍ਰੈਕ ਕਰੋ ਅਤੇ ਸਮੇਂ ਸਿਰ ਪਹੁੰਚੋ।',
  'hero.ctaToken': 'ਆਪਣਾ ਟੋਕਨ ਲਓ',
  'hero.ctaExplore': 'ਸੰਸਥਾਵਾਂ ਵੇਖੋ',
  'common.state': 'ਰਾਜ',
  'common.district': 'ਜ਼ਿਲ੍ਹਾ',
  'common.city': 'ਸ਼ਹਿਰ',
  'common.next': 'ਅੱਗੇ ਵਧੋ',
  'common.back': 'ਪਿੱਛੇ',
};

const OR: Dictionary = {
  ...EN,
  'nav.home': 'ହୋମ୍',
  'nav.howItWorks': 'ଏହା କିପରି କାମ କରେ',
  'nav.organisations': 'ସଂସ୍ଥାଗୁଡ଼ିକ',
  'nav.features': 'ବୈଶିଷ୍ଟ୍ୟ',
  'nav.liveBoard': 'ଲାଇଭ୍ ବୋର୍ଡ',
  'nav.accessibility': 'ସୁଲଭତା',
  'nav.login': 'ଲଗଇନ୍',
  'nav.getStarted': 'ଆରମ୍ଭ କରନ୍ତୁ',
  'nav.registerOrg': 'ଆପଣଙ୍କ ସଂସ୍ଥା ପଞ୍ଜିକରଣ କରନ୍ତୁ',
  'hero.label': 'SmartQueue ଡିଜିଟାଲ୍ ଧାଡ଼ି ପ୍ଲାଟଫର୍ମ',
  'hero.title': 'ଆପଣଙ୍କ ସମୟ ମୂଲ୍ୟବାନ। ଧାଡ଼ି ଛାଡ଼ନ୍ତୁ।',
  'hero.subtitle': 'ଅନଲାଇନରେ ଟୋକେନ୍ ବୁକ୍ କରନ୍ତୁ ଏବଂ ରିଅଲ୍-ଟାଇମରେ ଆପଣଙ୍କ ସ୍ଥିତି ଦେଖନ୍ତୁ।',
  'hero.ctaToken': 'ଟୋକେନ୍ ପାଆନ୍ତୁ',
  'hero.ctaExplore': 'ସଂସ୍ଥା ଖୋଜନ୍ତୁ',
  'common.state': 'ରାଜ୍ୟ',
  'common.district': 'ଜିଲ୍ଲା',
  'common.city': 'ସହର',
  'common.next': 'ଆଗକୁ ବଢ଼ନ୍ତୁ',
  'common.back': 'ପଛକୁ',
};

const UR: Dictionary = {
  ...EN,
  'nav.home': 'ہوم',
  'nav.howItWorks': 'یہ کیسے کام کرتا ہے',
  'nav.organisations': 'ادارے',
  'nav.features': 'خصوصیات',
  'nav.liveBoard': 'لائیو بورڈ',
  'nav.accessibility': 'رسائی',
  'nav.login': 'لاگ ان',
  'nav.getStarted': 'شروع کریں',
  'nav.registerOrg': 'اپنا ادارہ رجسٹر کریں',
  'nav.dashboard': 'ڈیش بورڈ',
  'nav.logout': 'سائن آؤٹ',
  'hero.label': 'SmartQueue ڈیجیٹل قطار پلیٹ فارم',
  'hero.title': 'آپ کا وقت قیمتی ہے۔ قطار کو پیچھے چھوڑیں۔',
  'hero.subtitle': 'آن لائن ٹوکن بک کریں، حقیقی وقت میں اپنی باری دیکھیں اور وقت پر پہنچیں۔',
  'hero.ctaToken': 'اپنا ٹوکن حاصل کریں',
  'hero.ctaExplore': 'ادارے تلاش کریں',
  'hero.ctaRegisterOrg': 'ادارہ رجسٹر کریں',
  'how.title': 'SmartQueue کیسے کام کرتا ہے',
  'how.step1': 'علاقہ اور ادارہ منتخب کریں',
  'how.step2': 'خدمت اور کاؤنٹر منتخب کریں',
  'how.step3': 'اپنا ڈیجیٹل QR ٹوکن حاصل کریں',
  'how.step4': 'اپنی باری ٹریک کریں اور وقت پر پہنچیں',
  'book.title': 'ڈیجیٹل قطار ٹوکن بک کریں',
  'common.country': 'ملک',
  'common.state': 'ریاست / مرکز کے زیر انتظام علاقہ',
  'common.district': 'ضلع',
  'common.city': 'شہر',
  'common.locality': 'علاقہ',
  'common.next': 'آگے بڑھیں',
  'common.back': 'واپس',
  'common.easyAccess': 'آسان رسائی موڈ',
  'common.askQueueLess': 'SmartQueue سے پوچھیں',
  'common.nowServing': 'موجودہ خدمت',
  'common.yourPosition': 'آپ کی پوزیشن',
  'common.estWait': 'متوقع انتظار',
};

export const TRANSLATION_RESOURCES: Record<string, Dictionary> = {
  en: EN,
  hi: HI,
  bn: BN,
  mr: MR,
  te: TE,
  ta: TA,
  gu: GU,
  kn: KN,
  ml: ML,
  pa: PA,
  or: OR,
  ur: UR,
};

export function translate(lang: string, key: TranslationKeys, customOverrides?: Record<string, Record<string, string>>): string {
  if (customOverrides?.[lang]?.[key]) {
    return customOverrides[lang][key];
  }
  const dict = TRANSLATION_RESOURCES[lang];
  if (dict && dict[key]) return dict[key];
  return EN[key] ?? key;
}

export function getLanguageDef(code: string): LanguageDefinition {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) ?? SUPPORTED_LANGUAGES[0];
}
