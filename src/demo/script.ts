// Guided demo: simulated utterances fed through the SAME dispatch() as real input.
// Every utterance is labelled "Simulated input" in the UI. Names are synthetic.
export type DemoBeat = { utterance: string; label: { hi: string; en: string } };

export const DEMO_SCRIPT: DemoBeat[] = [
  { utterance: 'Namaste, mere paas ration card nahi hai, naya banwana hai', label: { hi: 'इरादा पहचानना (रोमन हिंग्लिश)', en: 'Intent from Roman Hinglish' } },
  { utterance: 'Patna nahi, Gaya zila', label: { hi: 'सुधार: "X नहीं, Y"', en: 'Correction: "not X, Y"' } },
  { utterance: 'हम गाँव में रहते हैं', label: { hi: 'देवनागरी इनपुट', en: 'Devanagari input' } },
  { utterance: 'hum paanch log hain', label: { hi: 'संख्या शब्द', en: 'Number words' } },
  { utterance: 'patni, maa aur do bachche', label: { hi: 'एक वाक्य में कई सदस्य', en: 'Several members in one sentence' } },
  { utterance: 'mera naam Ramesh Kumar hai, 40 saal', label: { hi: 'नाम और उम्र एक साथ', en: 'Name and age together' } },
  { utterance: 'Sunita, 35', label: { hi: 'छोटा जवाब', en: 'Short answer' } },
  { utterance: 'kitna rashan milega?', label: { hi: 'बीच में सवाल, फिर वापसी', en: 'Side question, then resume' } },
  { utterance: 'Kamla Devi, 62 saal', label: { hi: 'वापस मुख्य सवाल पर', en: 'Back on track' } },
  { utterance: 'Aman, 12 saal', label: { hi: 'बच्चा 1', en: 'Child 1' } },
  { utterance: 'Pooja, 8 saal', label: { hi: 'बच्चा 2', en: 'Child 2' } },
  { utterance: 'Sunita ki umar 35 nahi, 33 hai', label: { hi: 'पहले दिए जवाब में सुधार', en: 'Correcting an earlier answer' } },
  { utterance: 'haan, maa ka naam purane card par hai', label: { hi: 'दूसरे कार्ड पर नाम: निर्भरता दर्ज', en: 'Name on another card: dependency flagged' } },
  { utterance: 'hum ati pichhda varg se hain', label: { hi: 'वर्ग → जाति प्रमाण पत्र ज़रूरी', en: 'Category → caste certificate needed' } },
  { utterance: 'sab kagaz hai, bas aay praman nahi hai', label: { hi: 'कई दस्तावेज़ एक जवाब में', en: 'Many documents in one answer' } },
  { utterance: 'English mein bolo', label: { hi: 'भाषा बदलना', en: 'Language switch' } },
  { utterance: 'yes, everything is correct', label: { hi: 'जाँच की पुष्टि → ड्राफ़्ट', en: 'Confirm review → draft' } },
];
