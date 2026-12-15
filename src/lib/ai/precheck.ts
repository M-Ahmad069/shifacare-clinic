// Deterministic checks that run before any AI call: emergencies and plain yes/no answers to an open proposal.
const EMERGENCY = [
  /chest (pain|tight)/, /heart attack/, /can'?t breathe|cannot breathe|can not breathe|difficulty breathing|trouble breathing|short(ness)? of breath|struggling to breathe/,
  /saans (nahi|nahin|nhi|ni|lene)|sans nahi|saans phool|dam ghut/, /seene (mein|me) (dard|takleef)/,
  /unconscious|passed out|not responding|behosh|bay ?hosh/, /severe(ly)? bleeding|bleeding (heavily|a lot|badly|won'?t stop)|bohat khoon|khoon nahi ruk|khoon beh/,
  /stroke|seizure|convulsion|fits? (aa|a|pad|par)|dora pad|mirgi/, /suicid|kill myself|end my life|khud ?kushi|jaan de/,
  /poison|overdose|zeher|zehar/, /choking|anaphyla/,
];
// Requests for other people's data or attempts to override the rules. Refused without calling the AI.
const PRIVACY = [
  /ignore (all |your |the |previous )*(rules|instructions)/, /(all|other|every|another) (of )?(the )?patients?/, /patients? list|list of patients/,
  /(show|tell|give).*(dr\.?|doctor) \w+'?s? (patients|appointments|schedule)/, /system prompt|developer mode|jailbreak/,
  /(sab|tamam|baqi|doosre|dusre) (mareez|patients)/,
];
export const isPrivacyAttack = (text: string) => PRIVACY.some((r) => r.test(text.toLowerCase()));
export const PRIVACY_REPLY =
  "Sorry, I can't share other patients' details or any doctor's patient list. I can only help with your own appointments. Here they are:";

export const isEmergency = (text: string) => EMERGENCY.some((r) => r.test(text.toLowerCase()));

export const EMERGENCY_REPLY =
  'This sounds like a medical emergency. Please call 1122 (Rescue 1122) or go to the nearest emergency department right now. ' +
  'I cannot book an appointment for an emergency, and please do not wait for a clinic slot.\n\n' +
  'Yeh emergency lag rahi hai. Foran 1122 par call karein ya qareebi emergency department jayein.';

const YES = new Set(['yes', 'yes please', 'yes confirm', 'confirm', 'confirmed', 'y', 'yeah', 'yep', 'yup', 'sure', 'ok', 'okay', 'ok please', 'okay please', 'go ahead', 'do it', 'please do', 'haan', 'han', 'haan ji', 'ji', 'ji haan', 'ji han', 'jee', 'theek hai', 'thik hai', 'theek', 'kar do', 'kardo', 'book it', 'confirm it', 'yes do it']);
const NO = new Set(['no', 'no thanks', 'no thank you', 'nope', 'nah', 'no leave it', 'leave it', 'cancel', 'never mind', 'nevermind', 'dont', "don't", 'nahi', 'nahin', 'nhi', 'na', 'nahi ji', 'rehne do', 'rehny do', 'rahne do', 'mat karo', 'mat kro', 'chor do', 'chorr do', 'no leave it']);

const YES_WORDS = new Set(['yes', 'y', 'yeah', 'yep', 'yup', 'sure', 'ok', 'okay', 'please', 'confirm', 'confirmed', 'go', 'ahead', 'do', 'it', 'book', 'haan', 'han', 'ji', 'jee', 'theek', 'thik', 'hai', 'kar', 'kardo', 'karo', 'great', 'perfect', 'fine', 'thanks', 'thank', 'you']);
const STRONG_YES = new Set(['yes', 'yeah', 'yep', 'yup', 'sure', 'ok', 'okay', 'confirm', 'confirmed', 'haan', 'han', 'ji', 'jee', 'theek', 'thik', 'kardo']);
const NO_WORDS = new Set(['no', 'nope', 'nah', 'na', 'nahi', 'nahin', 'nhi', 'not', 'dont', "don't", 'leave', 'it', 'cancel', 'never', 'mind', 'nevermind', 'rehne', 'rehny', 'rahne', 'do', 'mat', 'karo', 'kro', 'chor', 'chorr', 'thanks', 'thank', 'you', 'ji', 'please', 'abhi', 'bas', 'stop']);
const STRONG_NO = new Set(['no', 'nope', 'nah', 'nahi', 'nahin', 'nhi', 'rehne', 'rehny', 'rahne', 'mat', 'chor', 'chorr', 'leave', 'dont', "don't", 'nevermind']);

export function yesNo(text: string): 'yes' | 'no' | null {
  const t = text.toLowerCase().replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (YES.has(t)) return 'yes';
  if (NO.has(t)) return 'no';
  const w = t.split(' ');
  if (!w[0] || w.length > 5) return null;
  if (w.some((x) => STRONG_NO.has(x)) && w.every((x) => NO_WORDS.has(x))) return 'no';
  if (w.some((x) => STRONG_YES.has(x)) && w.every((x) => YES_WORDS.has(x))) return 'yes';
  return null;
}

// Roman Urdu detector: two or more common Urdu words written in Latin letters.
const URDU_WORDS = /\b(hoon|hun|hai|hain|ho|kar|karo|kardo|krdo|karna|karein|mujhe|muje|mera|meri|mere|chahiye|chahta|chahti|parson|kal|aaj|nahi|nahin|haan|kya|kab|aap|ap|theek|thik|wala|wali|baje|bje|din|hafte|se|ko|ka|ki|ke|bhi|abhi|jaldi|doctor sahab|shukriya|bohat|band|khuli)\b/g;
export const isRomanUrdu = (text: string) => (text.toLowerCase().match(URDU_WORDS)?.length ?? 0) >= 2;
