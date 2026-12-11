// Example calls for the sales page demo panel (mazkira.html).
// Data only: add or edit a trade here. "ai" lines are the answering service, "caller" lines are the customer.
// Every script must open with the service saying it is an automatic answer.
window.MKAI_CALL_SCRIPTS = [
  {
    id: "electrician",
    label: "בעל מקצוע",
    lines: [
      ["ai", "שלום, הגעתם לחשמלאי. זה מענה אוטומטי, ואני רושמת את הפרטים כדי שיחזרו אליכם. במה אפשר לעזור?"],
      ["caller", "קפץ לי החשמל בכל הבית והוא לא עולה."],
      ["ai", "רשמתי. איך קוראים לך?"],
      ["caller", "יוסי."]
    ],
    note: { who: "יוסי", what: "החשמל קפץ בכל הבית", back: "למספר שהתקשר" }
  },
  {
    id: "shop",
    label: "חנות",
    lines: [
      ["ai", "שלום, הגעתם לחנות. זה מענה אוטומטי. במה אפשר לעזור?"],
      ["caller", "עד מתי אתם פתוחים היום? ורציתי לדעת אם הגיע הסט החדש."],
      ["ai", "היום עד שבע בערב. על הסט אני לא יודעת, אז אני רושמת ויחזרו אלייך. מה השם?"],
      ["caller", "רחל."]
    ],
    note: { who: "רחל", what: "שואלת אם הגיע הסט החדש", back: "למספר שהתקשר" }
  },
  {
    id: "clinic",
    label: "קליניקה",
    lines: [
      ["ai", "שלום, הגעתם לקליניקה. זה מענה אוטומטי, ואני רושמת את הפרטים כדי שיחזרו אליכם. במה אפשר לעזור?"],
      ["caller", "רציתי לקבוע תור ראשון."],
      ["ai", "בשמחה. המטפלת תחזור אלייך לתאם. מה השם?"],
      ["caller", "שרה כהן."]
    ],
    note: { who: "שרה כהן", what: "רוצה לקבוע תור ראשון", back: "למספר שהתקשר" }
  },
  {
    id: "hall",
    label: "אולם",
    lines: [
      ["ai", "שלום, הגעתם לאולם. זה מענה אוטומטי. במה אפשר לעזור?"],
      ["caller", "רציתי לבדוק אם תאריך מסוים באדר פנוי."],
      ["ai", "רשמתי. יחזרו אליך לגבי התאריך. איך קוראים לך?"],
      ["caller", "משה."]
    ],
    note: { who: "משה", what: "בודק תאריך פנוי באדר", back: "למספר שהתקשר" }
  }
];
