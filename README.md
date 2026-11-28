# Léoparle — Entraînement à la fluence de lecture

**Léoparle** (« léopard » + « parle ») fait partie de la suite d'applications éducatives [**Faunedamental**](https://faunedamental.fr/). Cette application Web (PWA installable hors-ligne) et mobile (`www/`) aide les enfants du CP au CM2 à entraîner leur fluence de lecture à voix haute de manière bienveillante et sans distraction.

## Accès à l'application

- **Portail Faunedamental :** [faunedamental.fr/leoparle](https://faunedamental.fr/leoparle/)
- **Application Web / PWA (Cloudflare) :** [leoparle.faunedamental.fr](https://leoparle.faunedamental.fr/)

## Fonctionnalités pédagogiques

- **3 niveaux progressifs chronométrés** (séries réglables de **10, 20, 30, 50 ou 100 cartes**) :
  1. **Mots usuels :** 160 mots les plus fréquents de la langue française.
  2. **Groupes nominaux :** 110 groupes nominaux variés.
  3. **Petites phrases :** 105 phrases courtes adaptées aux enfants.
- **Navigation ultra-rapide :** touche **Espace** ou **Entrée** sur ordinateur, simple appui sur l'écran sur tablette et téléphone.
- **Piste des animaux (repères bienveillants CP → CM2, sans classement compétitif) :** Tortue Tranquille, Lapin Curieux, Renard Agile, Léopard Rapide et Guépard Éclair.
- **Aides d'accessibilité incluses :**
  - **Synthèse vocale** (`fr-FR`, touche `A` ou bouton *Écouter*) en cas de blocage sur un mot.
  - **Mode Confort / Dyslexie :** fond papier chaud et espacement agrandi des lettres et des mots.
  - **Option « Chrono discret » :** mesure le rythme sans stress visuel pendant la lecture.
  - **Progrès & Trophées locaux :** historique, records personnels et 9 trophées positifs enregistrés sur l'appareil.

## Gratuit et Pass Éducatif Pro

- **Gratuit (sans compte requis) :** les **3 niveaux complets**, séries de 10 à 50 cartes, synthèse vocale, mode Confort / Dyslexie, chrono discret, piste des animaux et trophées.
- **Pass Éducatif Pro (`2,95 € / mois` ou `29,95 € / an`, -15 %) :**
  - **Séries longues de 100 cartes.**
  - **Mode accompagnateur** (touche `Effacer` / `Backspace` pour noter discrètement les mots hésités et les réviser en fin de séance).
  - **Bilan PDF imprimable** pour les parents, enseignants ou suivis orthophoniques.
  - **Un seul compte Google et un seul abonnement** valables sur **Léoparle**, **CaméléMots**, **Calculosore** et toutes les applications Faunedamental (avec grâce hors-ligne de 7 jours).

## Tester en local et déployer

- **Test rapide sur Windows :** double-cliquez sur `start-leoparle.bat` (démarre un serveur local sur `http://localhost:5173` avec PWA active) ou ouvrez directement `www/index.html`.
- **Déploiement Web (Cloudflare) :** le fichier `wrangler.jsonc` déploie automatiquement le dossier `./www` sur **Cloudflare Workers** à chaque `git push` sur `main`. Une fois en ligne en HTTPS, Léoparle est installable sur l'écran d'accueil (Android, iOS, Windows) et fonctionne hors-ligne.
- **Build mobile natif (Capacitor) :**

```bash
npm install
npx cap add android
npx cap sync
```

## Contact

Questions, retours d'enseignants ou demandes d'améliorations : **faunedamental@gmail.com** — [faunedamental.fr](https://faunedamental.fr/)
