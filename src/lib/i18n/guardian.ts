/**
 * Strings for the guardian page, the one screen most likely to be opened by someone who
 * doesn't read English. Kept short and plain; reviewed by a native speaker before any pilot.
 */
export type Lang = 'en' | 'hi' | 'or';

export const LANGS: { id: Lang; label: string; locale: string }[] = [
  { id: 'en', label: 'English', locale: 'en-IN' },
  { id: 'hi', label: 'हिंदी', locale: 'hi-IN' },
  { id: 'or', label: 'ଓଡ଼ିଆ', locale: 'or-IN' },
];

type Summary = { child: string; month: string; present: number; days: number; meals: number };

export const T: Record<
  Lang,
  {
    greeting: (name: string) => string;
    summary: (s: Summary) => string;
    daysPresent: string;
    schoolDays: string;
    meals: string;
    question: string;
    yes: string;
    no: string;
    whatWrong: string;
    reasons: Record<'absent_marked_present' | 'meals_not_received' | 'other', string>;
    details: string;
    send: string;
    back: string;
    privacy: string;
    thanks: string;
    sent: (ref: string) => string;
    already: string;
    expired: string;
    error: string;
  }
> = {
  en: {
    greeting: (n) => `Namaste, ${n}`,
    summary: (s) =>
      `In ${s.month}, the school recorded ${s.child} as present on ${s.present} of ${s.days} school days, with ${s.meals} mid-day meals.`,
    daysPresent: 'Days present',
    schoolDays: 'School days',
    meals: 'Meals',
    question: 'Is this right?',
    yes: 'Yes, this is right',
    no: 'No, something is wrong',
    whatWrong: 'What is wrong?',
    reasons: {
      absent_marked_present: 'My child was absent on some days shown as present',
      meals_not_received: "My child didn't get some of these meals",
      other: 'Something else',
    },
    details: 'Tell us more (optional)',
    send: 'Send to the district auditor',
    back: 'Back',
    privacy: 'This goes to the district auditor, not the school. The school cannot see or change it.',
    thanks: 'Thank you. Your answer has been recorded.',
    sent: (r) => `Sent. Your reference number is ${r}. An auditor will look into it.`,
    already: 'You have already answered for this month. Thank you.',
    expired: 'This link has expired or is not valid.',
    error: 'Something went wrong. Please try again.',
  },
  hi: {
    greeting: (n) => `नमस्ते, ${n}`,
    summary: (s) =>
      `${s.month} में स्कूल ने ${s.child} को ${s.days} में से ${s.present} दिन उपस्थित दर्ज किया है, और ${s.meals} दिन मध्याह्न भोजन।`,
    daysPresent: 'उपस्थित दिन',
    schoolDays: 'स्कूल के दिन',
    meals: 'भोजन',
    question: 'क्या यह सही है?',
    yes: 'हाँ, यह सही है',
    no: 'नहीं, कुछ गलत है',
    whatWrong: 'क्या गलत है?',
    reasons: {
      absent_marked_present: 'मेरा बच्चा कुछ दिन अनुपस्थित था, पर उपस्थित दिखाया गया',
      meals_not_received: 'मेरे बच्चे को इनमें से कुछ भोजन नहीं मिला',
      other: 'कुछ और',
    },
    details: 'थोड़ा और बताएँ (वैकल्पिक)',
    send: 'जिला ऑडिटर को भेजें',
    back: 'वापस',
    privacy: 'यह स्कूल को नहीं, सीधे जिला ऑडिटर को जाता है। स्कूल इसे देख या बदल नहीं सकता।',
    thanks: 'धन्यवाद। आपका उत्तर दर्ज कर लिया गया है।',
    sent: (r) => `भेज दिया गया। आपकी संदर्भ संख्या ${r} है। ऑडिटर इसकी जाँच करेंगे।`,
    already: 'आप इस महीने का उत्तर पहले ही दे चुके हैं। धन्यवाद।',
    expired: 'यह लिंक पुराना हो गया है या सही नहीं है।',
    error: 'कुछ गलत हो गया। कृपया फिर से कोशिश करें।',
  },
  or: {
    greeting: (n) => `ନମସ୍କାର, ${n}`,
    summary: (s) =>
      `${s.month} ରେ ବିଦ୍ୟାଳୟ ${s.child}ଙ୍କୁ ${s.days} ଦିନ ମଧ୍ୟରୁ ${s.present} ଦିନ ଉପସ୍ଥିତ ଏବଂ ${s.meals} ଥର ମଧ୍ୟାହ୍ନ ଭୋଜନ ପାଇଥିବା ରେକର୍ଡ କରିଛି।`,
    daysPresent: 'ଉପସ୍ଥିତ ଦିନ',
    schoolDays: 'ବିଦ୍ୟାଳୟ ଦିନ',
    meals: 'ଭୋଜନ',
    question: 'ଏହା ଠିକ୍ କି?',
    yes: 'ହଁ, ଏହା ଠିକ୍',
    no: 'ନା, କିଛି ଭୁଲ ଅଛି',
    whatWrong: "କ'ଣ ଭୁଲ ଅଛି?",
    reasons: {
      absent_marked_present: 'ମୋ ପିଲା କିଛି ଦିନ ଅନୁପସ୍ଥିତ ଥିଲା, କିନ୍ତୁ ଉପସ୍ଥିତ ଦେଖାଯାଇଛି',
      meals_not_received: 'ମୋ ପିଲା ଏଥିରୁ କିଛି ଭୋଜନ ପାଇନାହିଁ',
      other: 'ଅନ୍ୟ କିଛି',
    },
    details: 'ଅଧିକ ଜଣାନ୍ତୁ (ଇଚ୍ଛାଧୀନ)',
    send: 'ଜିଲ୍ଲା ଅଡିଟରଙ୍କୁ ପଠାନ୍ତୁ',
    back: 'ପଛକୁ',
    privacy: 'ଏହା ବିଦ୍ୟାଳୟକୁ ନୁହେଁ, ସିଧାସଳଖ ଜିଲ୍ଲା ଅଡିଟରଙ୍କ ପାଖକୁ ଯାଏ। ବିଦ୍ୟାଳୟ ଏହାକୁ ଦେଖି କିମ୍ବା ବଦଳାଇ ପାରିବ ନାହିଁ।',
    thanks: 'ଧନ୍ୟବାଦ। ଆପଣଙ୍କ ଉତ୍ତର ରେକର୍ଡ ହୋଇଛି।',
    sent: (r) => `ପଠାଗଲା। ଆପଣଙ୍କ ସନ୍ଦର୍ଭ ସଂଖ୍ୟା ${r}। ଜଣେ ଅଡିଟର ଏହାର ଯାଞ୍ଚ କରିବେ।`,
    already: 'ଆପଣ ଏହି ମାସ ପାଇଁ ପୂର୍ବରୁ ଉତ୍ତର ଦେଇସାରିଛନ୍ତି। ଧନ୍ୟବାଦ।',
    expired: 'ଏହି ଲିଙ୍କର ସମୟ ସମାପ୍ତ ହୋଇଛି କିମ୍ବା ଏହା ଠିକ୍ ନୁହେଁ।',
    error: 'କିଛି ଭୁଲ ହେଲା। ଦୟାକରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।',
  },
};
