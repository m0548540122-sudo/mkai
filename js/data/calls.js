// Scripted example calls for the #call simulator (js/modules/call-sim.js).
// Fictional example businesses and callers. Natural spoken Hebrew.
// who: "ai" (the MKAI line) | "caller" | "system" (status line inside the call)
// audio: recorded voice (made with tools in docs/voice/), one [start, end] per turn. Change a line = re-record it.
// Never put the owner's name or a real phone number here.

export const CALLS = [
  {
    id: "barber",
    audio: [[0.25, 4.43], [4.88, 7.51], [7.66, 10.19], [10.64, 11.11], [11.26, 14.59]], // start/end second of each turn in audio/calls/barber.mp3 (Gemini TTS, agent replies instantly)
    tab: "מספרה",
    name: "מספרת השכונה",
    icon: "barber",
    clock: "02:14",
    turns: [
      { who: "ai", text: "היי, ערב טוב! הגעתם למספרת השכונה. איך אפשר לעזור?" },
      { who: "caller", text: "יש תור לתספורת מחר?" },
      { who: "ai", text: "יש מחר בארבע. לרשום על שמך?" },
      { who: "caller", text: "כן, יוסי." },
      { who: "ai", text: "קבעתי, יוסי. שלחתי לך אישור ב־SMS. נתראה מחר!" }
    ],
    summary: [
      { k: "מי התקשר", v: "יוסי, לקוח חדש" },
      { k: "מה נקבע", v: "תספורת מחר ב־16:00, נרשם ביומן" },
      { k: "אישור", v: "נשלח ללקוח ב־SMS" }
    ]
  },
  {
    id: "dental",
    audio: [[0.25, 2.78], [3.23, 6.21], [6.36, 9.88], [10.33, 12.44], [12.59, 15.77]], // start/end second of each turn in audio/calls/dental.mp3 (Gemini TTS, agent replies instantly)
    tab: "מרפאת שיניים",
    name: "מרפאת השיניים",
    icon: "tooth",
    clock: "07:42",
    turns: [
      { who: "ai", text: "בוקר טוב, מרפאת השיניים. במה אפשר לעזור?" },
      { who: "caller", text: "יש לי כאב חזק והלחי נפוחה." },
      { who: "ai", text: "זה דחוף. יש תור פנוי היום בתשע. לקבוע לך?" },
      { who: "caller", text: "כן, רחל." },
      { who: "ai", text: "קבעתי, רחל, היום בתשע. הודעתי לצוות שזה דחוף." }
    ],
    summary: [
      { k: "מי התקשרה", v: "רחל, מטופלת" },
      { k: "מה קרה", v: "כאב חזק ונפיחות" },
      { k: "מה נקבע", v: "תור דחוף היום ב־09:00, הצוות עודכן" }
    ]
  },
  {
    id: "pizza",
    audio: [[0.25, 2.92], [3.37, 7.35], [7.5, 9.01], [9.46, 10.54], [10.69, 14.53]], // start/end second of each turn in audio/calls/pizza.mp3 (Gemini TTS, agent replies instantly)
    tab: "פיצרייה",
    name: "פיצריית הפינה",
    icon: "pizza",
    clock: "20:31",
    turns: [
      { who: "ai", text: "ערב טוב, פיצריית הפינה! משלוח או איסוף?" },
      { who: "caller", text: "משלוח. שתי משפחתיות, זיתים ופטריות." },
      { who: "ai", text: "רשמתי. לאיזו כתובת?" },
      { who: "caller", text: "הגפן 12." },
      { who: "ai", text: "ההזמנה כבר במטבח. אצלך תוך כ־40 דקות. בתיאבון!" }
    ],
    summary: [
      { k: "הזמנה", v: "2 משפחתיות, זיתים ופטריות" },
      { k: "משלוח", v: "רחוב הגפן 12, תוך כ־40 דקות" },
      { k: "סטטוס", v: "עברה למטבח" }
    ]
  },
  {
    id: "bikes",
    audio: [[0.25, 2.77], [3.22, 5.72], [5.87, 8.59], [9.04, 9.96], [10.11, 13.27]], // start/end second of each turn in audio/calls/bikes.mp3 (Gemini TTS, agent replies instantly)
    tab: "חנות אופניים",
    name: "חנות האופניים",
    icon: "bike",
    clock: "13:05",
    turns: [
      { who: "ai", text: "צהריים טובים, חנות האופניים. במה אפשר לעזור?" },
      { who: "caller", text: "הבלם האחורי חורק. אפשר לתקן היום?" },
      { who: "ai", text: "יש לנו מקום היום בשש. לרשום אותך?" },
      { who: "caller", text: "כן, דוד." },
      { who: "ai", text: "רשמתי, דוד, היום בשש. נתראה!" }
    ],
    summary: [
      { k: "מי התקשר", v: "דוד" },
      { k: "מה ביקש", v: "תיקון בלם אחורי" },
      { k: "מה נקבע", v: "היום ב־18:00, נרשם ביומן" }
    ]
  }
];
