# Unser Zuhause – Anleitung

Alles hier ist kostenlos. Du brauchst keinen Apple-Entwickler-Account und keine Kreditkarte.

## 1. App online stellen (GitHub Pages)

Die App ist eine Web-App. Sie liegt kostenlos bei GitHub und bekommt eine feste Adresse, z.B.
`https://hilock137.github.io/Home-App/`

Das kann Claude für dich erledigen (Repository anlegen, Dateien hochladen, GitHub Pages einschalten).
Selbst machen geht auch:

1. Auf github.com einloggen → oben rechts **＋** → **New repository**
2. Name: `unser-zuhause`, **Public** auswählen → **Create repository**
3. **uploading an existing file** anklicken und alle Dateien aus diesem Ordner hineinziehen (auch den Ordner `icons`) → **Commit changes**
4. **Settings** → **Pages** → bei *Branch* `main` und `/ (root)` wählen → **Save**
5. Nach 1–2 Minuten ist die App unter der angezeigten Adresse erreichbar.

## 2. Auf dem iPhone installieren

1. Die Adresse in **Safari** öffnen (wichtig: Safari, nicht Chrome)
2. Unten auf **Teilen** (Quadrat mit Pfeil) tippen
3. **Zum Home-Bildschirm** → **Hinzufügen**

Jetzt liegt „Zuhause“ wie eine normale App auf dem Homescreen, im Vollbild und auch offline nutzbar.

## 3. Sync zwischen euren beiden iPhones (Firebase, kostenlos)

Ohne diesen Schritt speichert jedes Handy seine Daten nur für sich. Firebase ist ein kostenloser Dienst von Google
(Tarif „Spark“, keine Kreditkarte nötig). Für zwei Personen reicht das Gratis-Kontingent locker.

1. **console.firebase.google.com** öffnen und mit einem Google-Konto anmelden
2. **Projekt erstellen** → Name z.B. `unser-zuhause` → Google Analytics **ausschalten** → Erstellen
3. Auf der Projektseite auf das **`</>`**-Symbol (Web-App) tippen → Name `Zuhause` → **App registrieren**
   (Firebase Hosting **nicht** anhaken)
4. Es erscheint ein Code-Block mit `const firebaseConfig = { apiKey: ..., authDomain: ..., projectId: ..., ... }`.
   **Diesen Block kopieren und Claude schicken** (oder selbst in `config.js` bei `firebase:` einsetzen).
   Diese Werte sind nicht geheim, sie dürfen öffentlich bei GitHub liegen.
5. Links im Menü **Build → Authentication** → **Los gehts** → Reiter **Sign-in method** → **Anonym** → aktivieren → Speichern
6. Links **Build → Firestore Database** → **Datenbank erstellen** → Standort `europe-west3 (Frankfurt)` → **Im Produktionsmodus starten**
7. In Firestore oben den Reiter **Regeln** öffnen, alles ersetzen durch den folgenden Text und **Veröffentlichen**:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /haushalte/{haushalt}/{bereich}/{eintrag} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## 4. Deine Freundin dazuholen

1. Du öffnest die App → **Neuen Haushalt anlegen** → Namen eintragen
2. Oben rechts **⚙️** → **Einladungslink teilen** → per WhatsApp/iMessage schicken
3. Sie öffnet den Link in Safari und fügt die App zum Home-Bildschirm hinzu. Fertig, ihr seht dieselben Daten.

Der Haushalts-Code ist 20 Zeichen lang und zufällig. Nur wer ihn kennt, kommt an eure Daten. Teilt ihn also nur untereinander.

## Wo kann ich was ändern?

| Was | Wo |
|---|---|
| Themen fürs Glücksrad | in der App: Essen → Glücksrad → *Bearbeiten* (Startwerte in `config.js`) |
| Namen, wer welches Handy hat | in der App: ⚙️ |
| Backup | in der App: ⚙️ → *Sichern* |
