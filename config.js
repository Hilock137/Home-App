// ============================================================
//  EINSTELLUNGEN – hier musst du nur einmal etwas eintragen
// ============================================================
//
// 1) Sync zwischen euren beiden iPhones (kostenlos über Firebase)
//    Solange "firebase" auf null steht, speichert die App alles
//    nur auf dem jeweiligen Handy (gut zum Ausprobieren).
//    Wie du die Werte bekommst, steht in der ANLEITUNG.md.
//
//    Beispiel, wie es danach aussieht:
//    firebase: {
//      apiKey: "AIza....",
//      authDomain: "unser-zuhause-123.firebaseapp.com",
//      projectId: "unser-zuhause-123",
//      appId: "1:1234567890:web:abc123"
//    },
//
// 2) Themen fürs Glücksrad (aus eurem Themenkochen-Glücksrad): werden beim ersten Start eingetragen.
//    Danach kannst du sie direkt in der App bearbeiten.

window.APP_CONFIG = {
  firebase: {
    apiKey: "AIzaSyAq0QJFOOjcMWRyseyciTR5pET8_WDzz7o",
    authDomain: "home-app54.firebaseapp.com",
    projectId: "home-app54",
    storageBucket: "home-app54.firebasestorage.app",
    messagingSenderId: "231232315221",
    appId: "1:231232315221:web:d40d23a2826ab0af2a19dc"
  },

  // Eure Themen aus dem Themenkochen-Glücksrad (Gruppe A = Länderküchen, B = Deutschland & Nachbarn)
  startThemen: [
    { name: "Griechisch", emoji: "🫒", group: "A", dishes: ["Gyros mit Tzatziki", "Moussaka", "Souvlaki", "Bifteki", "Bauernsalat"] },
    { name: "Italienisch", emoji: "🍝", group: "A", dishes: ["Pasta (z. B. Carbonara)", "Risotto", "Saltimbocca", "Pizza", "Tiramisu"] },
    { name: "Spanisch", emoji: "🥘", group: "A", dishes: ["Tapas-Abend", "Paella", "Tortilla de patatas", "Gazpacho", "Churros"] },
    { name: "Mexikanisch", emoji: "🌮", group: "A", dishes: ["Tacos", "Enchiladas", "Chili con Carne", "Quesadillas", "Guacamole"] },
    { name: "Indisch", emoji: "🍛", group: "A", dishes: ["Butter Chicken", "Dal", "Naan", "Chana Masala", "Mango Lassi"] },
    { name: "Thailändisch", emoji: "🥥", group: "A", dishes: ["Grünes Curry", "Pad Thai", "Tom Kha Gai", "Massaman Curry", "Klebreis mit Mango"] },
    { name: "Japanisch", emoji: "🍣", group: "A", dishes: ["Ramen", "Teriyaki-Hähnchen", "Sushi", "Gyoza", "Okonomiyaki"] },
    { name: "Türkisch", emoji: "🥙", group: "A", dishes: ["Köfte", "Lahmacun", "Linsensuppe", "Pide", "Börek"] },
    { name: "Amerikanisch", emoji: "🍔", group: "A", dishes: ["Burger", "Pulled Pork", "Mac & Cheese", "Spareribs", "Pancakes"] },
    { name: "Skandinavisch", emoji: "🐟", group: "A", title: "Skandinavische Woche", greeting: "Smaklig måltid! · Hyvää ruokahalua!",
      dishes: ["Vegetarische Köttbullar", "Lachs mit Dillkartoffeln", "Karjalanpiirakka", "Raggmunk"] },
    { name: "Orientalisch", emoji: "🧆", group: "A", dishes: ["Falafel", "Hummus", "Shakshuka", "Couscous-Salat", "Baklava"] },
    { name: "Koreanisch", emoji: "🍚", group: "A", dishes: ["Bibimbap", "Bulgogi", "Kimchi-Pfanne", "Japchae", "Korean Fried Chicken"] },
    { name: "DDR-Küche", emoji: "🥫", group: "B", dishes: ["Soljanka", "Jägerschnitzel mit Nudeln", "Würzfleisch", "Tote Oma", "Kalter Hund"] },
    { name: "Omas Küche", emoji: "👵", group: "B", dishes: ["Rinderrouladen", "Frikadellen", "Grünkohl", "Linseneintopf", "Herrencreme"] },
    { name: "Bayerisch", emoji: "🥨", group: "B", dishes: ["Schweinebraten mit Knödeln", "Obatzda", "Weißwurstfrühstück", "Kässpatzen", "Dampfnudeln"] },
    { name: "Bergisches Land", emoji: "☕", group: "B", dishes: ["Bergische Kaffeetafel", "Panhas", "Reibekuchen", "Himmel un Ääd", "Waffeln mit Kirschen"] },
    { name: "Österreichisch", emoji: "🍰", group: "B", dishes: ["Wiener Schnitzel", "Gulasch", "Tafelspitz", "Käsespätzle", "Kaiserschmarrn"] },
    { name: "Schweizerisch", emoji: "🧀", group: "B", dishes: ["Rösti", "Zürcher Geschnetzeltes", "Raclette", "Älplermagronen", "Käsefondue"] }
  ],

  // Schon gedrehte Wochen, die beim ersten Start eingetragen werden
  festeWochen: {
    // 7.–13. Dezember 2026. Tage geraten (Mo, Di, Do, Sa), in der App verschiebbar.
    "2026-W50": { theme: "Skandinavisch", emoji: "🐟",
      meals: { 0: "Vegetarische Köttbullar", 1: "Lachs mit Dillkartoffeln", 3: "Karjalanpiirakka", 5: "Raggmunk" } },
    // 21.–27. Dezember 2026: Mo, Di und So (Schweizerisch, kalorienarm)
    "2026-W52": { theme: "Schweizerisch", emoji: "🧀",
      meals: { 0: "Älplermagronen", 1: "Raclette", 6: "Rösti" } },
    // 28. Dezember 2026 bis 3. Januar 2027: Flexibel (kein festes Thema, zählt nicht für das Glücksrad)
    "2026-W53": { theme: "Flexibel", emoji: "🔀", counted: false, override: true },
    // 4.–10. Januar 2027: Italienisch (Gerichte in der App auf Tage verteilen)
    "2027-W01": { theme: "Italienisch", emoji: "🍝", override: true }
  }
};
