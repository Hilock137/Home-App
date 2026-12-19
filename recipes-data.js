// Fertige Rezepte (für 2 Personen), Aufbau wie in eurem Flyer „Skandinavische Woche“.
// Wird ein Gericht im Wochenplan eingetragen, landet das Rezept bei „Rezepte“
// und die Zutaten aus "shop" automatisch (zusammengerechnet) auf der Einkaufsliste.
// shop: [Menge, Einheit, Name, Kategorie]   Kategorien: obst, kuehl, trocken
// steps: [Stichwort, Text]  – **fett** wird fett gedruckt
// Neue Themen werden jeweils nach dem Drehen ergänzt.

export const CATEGORIES = { obst: "Obst & Gemüse", kuehl: "Kühlregal", trocken: "Trockenware", sonst: "Sonstiges" };

export const DISH_RECIPES = {
  // ================= Skandinavisch =================
  "Vegetarische Köttbullar": {
    country: "Schweden", flag: "🇸🇪", color: "#006aa7",
    subtitle: "Rahmsauce, Kartoffelpüree & Preiselbeeren",
    kcal: 750, protein: 30, fat: 35, carbs: 75, duration: "ca. 45 Min.",
    tools: ["Airfryer", "Thermomix TM6", "Pfanne"],
    groups: [
      { title: "Köttbullar", items: ["400 g Veggie-Hack", "1 Zwiebel · 1 Ei", "30 g Paniermehl", "Salz, Pfeffer, etwas Öl"] },
      { title: "Püree", items: ["800 g Kartoffeln, mehligk.", "250 ml Milch · 30 g Butter", "Salz, Muskat"] },
      { title: "Sauce", items: ["200 ml Sahne", "200 ml Gemüsebrühe", "1 EL Sojasauce · 1 TL Mehl", "Preiselbeeren zum Servieren"] }
    ],
    steps: [
      ["Masse", "Zwiebel im TM6 **5 Sek./Stufe 5** zerkleinern. Mit Hack, Ei, Paniermehl, Salz und Pfeffer verkneten und ca. 20 Bällchen formen."],
      ["Airfryer", "Bällchen leicht mit Öl besprühen, bei **180 °C ca. 12–14 Min.** garen, nach der Hälfte schütteln."],
      ["Püree (TM6)", "Rühraufsatz einsetzen. Kartoffeln in Stücken, Milch und 1 TL Salz: **25 Min./98 °C/Stufe 1**. Butter und Muskat dazu, **20 Sek./Stufe 3**."],
      ["Sauce (Pfanne)", "Brühe, Sahne und Sojasauce aufkochen. Mehl in etwas Wasser glatt rühren, einrühren und 3–4 Min. köcheln lassen."],
      ["Servieren", "Köttbullar kurz in der Sauce schwenken, mit Püree und Preiselbeeren anrichten."]
    ],
    shop: [[800, "g", "Kartoffeln, mehligk.", "obst"], [1, "", "Zwiebel", "obst"], [400, "g", "Veggie-Hack", "kuehl"],
      [1, "", "Eier", "kuehl"], [250, "ml", "Milch", "kuehl"], [30, "g", "Butter", "kuehl"], [200, "ml", "Sahne", "kuehl"],
      [30, "g", "Paniermehl", "trocken"], [1, "", "Glas Preiselbeeren", "trocken"]],
    vorrat: ["Gemüsebrühe", "Sojasauce", "Mehl", "Salz", "Pfeffer", "Muskat", "Öl"]
  },
  "Lachs mit Dillkartoffeln": {
    country: "Norwegen", flag: "🇳🇴", color: "#ba0c2f",
    subtitle: "Butter, frischer Dill & Gurkensalat",
    kcal: 650, protein: 38, fat: 30, carbs: 55, duration: "ca. 35 Min.",
    tools: ["Thermomix TM6", "Airfryer oder Ofen", "Pfanne"],
    groups: [
      { title: "Lachs & Kartoffeln", items: ["2 Lachsfilets à 150 g", "600 g Kartoffeln, festk.", "30 g Butter", "1 Bund Dill · 1 Zitrone", "Salz, Pfeffer"] },
      { title: "Gurkensalat", items: ["1 Salatgurke", "100 g Schmand", "Dill, Salz, Zitronensaft"] }
    ],
    steps: [
      ["Kartoffeln (TM6)", "500 g Wasser und 1 TL Salz in den Mixtopf. Kleine oder halbierte Kartoffeln in den Gareinsatz: **25 Min./Varoma/Stufe 1**."],
      ["Lachs", "salzen, pfeffern, mit Zitronenscheiben und etwas Dill belegen. Airfryer **180 °C, 10–12 Min.** – oder Ofen **200 °C Ober-/Unterhitze, 12–15 Min.**"],
      ["Gurkensalat", "Gurke fein hobeln, mit Schmand, gehacktem Dill, Salz und einem Spritzer Zitrone verrühren."],
      ["Dillkartoffeln (Pfanne)", "Butter schmelzen, Kartoffeln mit reichlich gehacktem Dill darin schwenken."],
      ["Servieren", "mit Zitronenspalten anrichten."]
    ],
    shop: [[600, "g", "Kartoffeln, festk.", "obst"], [1, "", "Salatgurke", "obst"], [1, "Bund", "Dill", "obst"], [1, "", "Zitrone", "obst"],
      [2, "", "Lachsfilets à 150 g", "kuehl"], [30, "g", "Butter", "kuehl"], [100, "g", "Schmand", "kuehl"]],
    vorrat: ["Salz", "Pfeffer"]
  },
  "Karjalanpiirakka": {
    country: "Finnland", flag: "🇫🇮", color: "#002f6c",
    subtitle: "Karelische Piroggen mit Eierbutter",
    kcal: 700, protein: 20, fat: 30, carbs: 85, duration: "ca. 75 Min. · 8 Stück",
    tools: ["Thermomix TM6", "Ofen", "Airfryer"],
    groups: [
      { title: "Füllung", items: ["125 g Milchreis", "500 ml Milch", "½ TL Salz · 10 g Butter"] },
      { title: "Teig", items: ["150 g Roggenmehl", "50 g Weizenmehl", "120 ml Wasser · ½ TL Salz"] },
      { title: "Bestreichen", items: ["20 g Butter + 3 EL Milch"] },
      { title: "Eierbutter", items: ["3 Eier · 60 g weiche Butter", "Salz"] }
    ],
    steps: [
      ["Milchreis (TM6)", "Milch, Reis, Salz und Butter: **35 Min./90 °C/Linkslauf/Stufe 1**, Gareinsatz statt Messbecher als Spritzschutz. Abkühlen lassen."],
      ["Eier (Airfryer)", "parallel bei **150 °C ca. 14 Min.** hart garen, kalt abschrecken."],
      ["Teig (TM6)", "Mehle, Wasser und Salz **2 Min./Teigknetstufe**. In 8 Stücke teilen, jedes auf bemehlter Fläche sehr dünn oval (ca. 15 cm) ausrollen."],
      ["Formen", "je 2 EL Reis in die Mitte streichen, Ränder ca. 2 cm einschlagen und wellenförmig zusammenkneifen. Die Mitte bleibt offen."],
      ["Backen (Ofen)", "auf Backpapier bei **250 °C Ober-/Unterhitze 12–15 Min.**, bis die Ränder braun sind. Sofort mit Butter-Milch bestreichen und unter einem Tuch weich werden lassen."],
      ["Eierbutter", "Eier pellen, fein hacken, mit weicher Butter und Salz verrühren und auf die warmen Piroggen geben."]
    ],
    shop: [[500, "ml", "Milch", "kuehl"], [3, "", "Eier", "kuehl"], [90, "g", "Butter", "kuehl"],
      [125, "g", "Milchreis", "trocken"], [150, "g", "Roggenmehl", "trocken"], [50, "g", "Weizenmehl", "trocken"]],
    vorrat: ["Salz"]
  },
  "Raggmunk": {
    country: "Schweden", flag: "🇸🇪", color: "#006aa7",
    subtitle: "Kartoffelpuffer, Preiselbeeren & Schmand",
    kcal: 700, protein: 17, fat: 28, carbs: 90, duration: "ca. 40 Min.",
    tools: ["Thermomix TM6", "Pfanne", "Ofen zum Warmhalten"],
    groups: [
      { title: "Puffer", items: ["600 g Kartoffeln, mehligk.", "100 g Weizenmehl", "250 ml Milch · 1 Ei", "½ TL Salz", "Butter + Öl zum Braten"] },
      { title: "Dazu", items: ["Preiselbeeren", "100 g Schmand"] }
    ],
    steps: [
      ["Teig (TM6)", "Milch, Mehl, Ei und Salz **15 Sek./Stufe 4** verrühren, umfüllen und 10 Min. quellen lassen."],
      ["Kartoffeln (TM6)", "schälen und in Stücken **4–5 Sek./Stufe 5** grob zerkleinern (nicht zu fein). Kurz abtropfen lassen und unter den Teig heben."],
      ["Braten (Pfanne)", "Butter und Öl erhitzen. Je 2 EL Masse flach streichen und pro Seite **3–4 Min.** goldbraun und knusprig braten."],
      ["Warmhalten", "fertige Puffer im Ofen bei **100 °C** warm halten, bis alle gebraten sind."],
      ["Servieren", "mit Preiselbeeren und Schmand."]
    ],
    shop: [[600, "g", "Kartoffeln, mehligk.", "obst"], [250, "ml", "Milch", "kuehl"], [1, "", "Eier", "kuehl"], [30, "g", "Butter", "kuehl"],
      [100, "g", "Schmand", "kuehl"], [100, "g", "Weizenmehl", "trocken"], [1, "", "Glas Preiselbeeren", "trocken", "shared"]],
    vorrat: ["Salz", "Öl"]
  },
  // ================= Schweizerisch (leicht) =================
  "Älplermagronen": {
    country: "Schweiz", flag: "🇨🇭", color: "#d52b1e",
    subtitle: "Nudeln, Kartoffeln & Käse mit wenig Rahm, Apfelmus dazu",
    kcal: 480, protein: 22, fat: 14, carbs: 62, duration: "ca. 35 Min.",
    tools: ["Topf", "Pfanne", "Thermomix TM6"],
    groups: [
      { title: "Magronen", items: ["200 g Hörnli (Makkaroni)", "300 g Kartoffeln, festk.", "100 g Bergkäse, gerieben", "100 ml Milch · 50 ml Sahne", "Salz, Pfeffer, Muskat"] },
      { title: "Zwiebeln", items: ["2 Zwiebeln", "1 TL Öl"] },
      { title: "Apfelmus (Thermomix)", items: ["500 g säuerliche Äpfel (Boskoop, alternativ Elstar oder Braeburn)", "50 ml Wasser", "1 TL Zitronensaft", "1–2 EL Erythrit nach Geschmack, 1 Prise Zimt"] }
    ],
    steps: [
      ["Kochen", "Kartoffeln in kleine Würfel schneiden. Salzwasser aufkochen, Kartoffeln **5 Min.** vorgaren, dann die Hörnli dazugeben und beides **ca. 8–10 Min.** garen. Abgießen, etwas Kochwasser aufheben."],
      ["Zwiebeln", "in feinen Ringen mit dem Öl bei mittlerer Hitze **10–12 Min.** langsam goldbraun braten."],
      ["Apfelmus (TM6)", "Äpfel schälen, entkernen und vierteln, mit Wasser und Zitronensaft in den Mixtopf geben. **15 Min./100 °C/Stufe 1** kochen. Dann **10 Sek./Stufe 4** pürieren, für stückiges Mus stattdessen 5 Sek./Stufe 3. Erythrit erst nach dem Pürieren einrühren, bis es sich aufgelöst hat (es süßt etwas schwächer, also nach Geschmack nachgeben), mit Zimt abschmecken. Abkühlen lassen, das Mus wird beim Stehen fester. Boskoop schmeckt schön säuerlich zu den Magronen, Elstar ist milder."],
      ["Käse", "Milch und Sahne erwärmen, Käse einrühren, mit Pfeffer und Muskat würzen. Mit den Nudeln und Kartoffeln mischen, bei Bedarf einen Schuss Kochwasser zugeben."],
      ["Servieren", "mit den Röstzwiebeln und dem Apfelmus anrichten."]
    ],
    shop: [[300, "g", "Kartoffeln, festk.", "obst"], [2, "", "Zwiebeln", "obst"], [100, "g", "Bergkäse", "kuehl"],
      [100, "ml", "Milch", "kuehl"], [50, "ml", "Sahne", "kuehl"], [200, "g", "Hörnli (Makkaroni)", "trocken"],
      [500, "g", "Äpfel, säuerlich (Boskoop)", "obst"], [1, "", "Zitrone", "obst"]],
    vorrat: ["Salz", "Pfeffer", "Muskat", "Öl", "Erythrit", "Zimt"]
  },
  "Raclette": {
    country: "Schweiz", flag: "🇨🇭", color: "#d52b1e",
    subtitle: "Gschwellti, Gemüse und ca. 80 g Käse pro Person",
    kcal: 500, protein: 28, fat: 22, carbs: 45, duration: "ca. 40 Min.",
    tools: ["Raclette-Gerät", "Topf"],
    groups: [
      { title: "Raclette", items: ["160 g Raclette-Käse in Scheiben (80 g p. P.)", "500 g kleine Kartoffeln (Gschwellti)"] },
      { title: "Gemüse", items: ["1 Paprika · 150 g Champignons", "1 Zucchini · 8 Cherrytomaten"] },
      { title: "Dazu", items: ["Cornichons, Silberzwiebeln", "Pfeffer, Paprikapulver"] }
    ],
    steps: [
      ["Gschwellti", "Kartoffeln mit Schale in Salzwasser **20–25 Min.** garen, abgießen, warm halten."],
      ["Gemüse", "Paprika, Pilze und Zucchini in mundgerechte Stücke schneiden, Tomaten halbieren."],
      ["Raclette", "Gemüse in den Pfännchen mit je einer Käsescheibe überbacken. Pro Person nur ca. **80 g Käse** einplanen."],
      ["Servieren", "mit Pellkartoffeln, Cornichons und Silberzwiebeln, Pfeffer und Paprikapulver darüber."]
    ],
    shop: [[500, "g", "Kartoffeln, klein", "obst"], [1, "", "Paprika", "obst"], [150, "g", "Champignons", "obst"], [1, "", "Zucchini", "obst"],
      [8, "", "Cherrytomaten", "obst"], [160, "g", "Raclette-Käse", "kuehl"], [1, "", "Glas Cornichons", "trocken"], [1, "", "Glas Silberzwiebeln", "trocken"]],
    vorrat: ["Salz", "Pfeffer", "Paprikapulver"]
  },
  "Rösti": {
    country: "Schweiz", flag: "🇨🇭", color: "#d52b1e",
    subtitle: "Knusprig mit wenig Fett, Spiegelei & Salat",
    kcal: 450, protein: 17, fat: 17, carbs: 55, duration: "ca. 40 Min.",
    tools: ["Beschichtete Pfanne", "Topf"],
    groups: [
      { title: "Rösti", items: ["600 g Kartoffeln, festk.", "1 TL Butter · 1 EL Öl", "Salz, Pfeffer"] },
      { title: "Dazu", items: ["2 Eier", "Blattsalat, 1 Tomate", "1 EL Essig · 1 TL Öl · 1 TL Senf"] }
    ],
    steps: [
      ["Vorkochen", "Kartoffeln mit Schale **15 Min.** halb gar kochen, abkühlen lassen (am besten schon am Vortag), schälen und grob raspeln."],
      ["Braten", "Butter und Öl in der beschichteten Pfanne erhitzen, Raspel salzen und pfeffern, locker einfüllen und leicht andrücken. Bei mittlerer Hitze **ca. 10 Min.** pro Seite knusprig braten, mit einem Teller wenden."],
      ["Salat", "Essig, Öl, Senf und Salz verrühren, über Salat und Tomate geben."],
      ["Spiegelei", "in einer zweiten Pfanne mit wenig Fett braten und auf der Rösti anrichten."]
    ],
    shop: [[600, "g", "Kartoffeln, festk.", "obst"], [1, "", "Blattsalat", "obst"], [1, "", "Tomate", "obst"], [2, "", "Eier", "kuehl"], [1, "", "Butter (Rest)", "kuehl"]],
    vorrat: ["Salz", "Pfeffer", "Öl", "Essig", "Senf"]
  }
};
