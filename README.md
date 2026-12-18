# Assistant CampusDesk — jours 2 et 3

Assistant local pour poser des questions sur les règles fictives de CampusDesk. Groq génère les réponses. Un modèle multilingue chargé localement transforme les huit passages en embeddings et retrouve les trois passages les plus proches. Aucun service d’embeddings Groq n’est utilisé.

## Installation et configuration

Prérequis : Node.js et npm. Depuis ce dossier :

```sh
npm install
cp .env.example .env
```

Dans `.env`, renseignez `GROQ_API_KEY` et `GROQ_MODEL` avec la clé et le modèle autorisés par le professeur. Ne partagez pas ce fichier et ne le déposez pas dans Git.

## Indexer puis lancer

```sh
npm run check-api
npm run index
npm start
```

Ouvrez http://localhost:3000. `npm run index` calcule un embedding du titre et du texte de chaque passage, puis écrit `index.json`. Le premier lancement télécharge dans `.cache/` le modèle `Xenova/paraphrase-multilingual-MiniLM-L12-v2` (quantifié q8, environ 118 Mo). Le calcul s’effectue localement et ne requiert pas de clé supplémentaire.

Après une modification du corpus, relancez `npm run index`, puis redémarrez le serveur pour recharger l’index.

## Tests

```sh
npm test
npm run test:validation
npm run test:rag
```

`npm test` vérifie les validations et la similarité cosinus. `npm run test:rag` envoie trois questions au serveur local avec le prompt B; démarrez `npm start` dans un autre terminal auparavant. Les résultats complets (réponses, passages, scores, durées et tokens) sont enregistrés dans `docs/resultats-rag-jour-3.json`.

Les comparaisons A/B des huit cas du jour 4 et les quatre cas de vérification finale se lancent avec `npm run test:jour4` et `npm run test:final-jour4`, serveur démarré. Les scénarios de documents modifiés s’exécutent avec `npm run test:documents-jour4`; le script restaure les octets d’origine de `corpus.json` et `index.json` même si un essai échoue. `npm run test:pannes-jour4` vérifie dans Chrome les messages d’erreur et les réessais avec une API locale simulée. Les rapports et résultats sont enregistrés dans `docs/`.

Les essais des prompts A et B du jour 2 sont dans `docs/resultats-prompts-jour-2.json`; leur analyse est dans `docs/tests-jour-2.md`.

Les rapports séparés des jours 2 et 3 sont dans [docs/rapport-jour-2.md](docs/rapport-jour-2.md) et [docs/rapport-jour-3.md](docs/rapport-jour-3.md).

Le rapport du jour 4 est dans [docs/rapport-jour-4.md](docs/rapport-jour-4.md), avec le relevé détaillé des tests dans [docs/tests-jour-4.md](docs/tests-jour-4.md).

## Parcours d’une question

Le navigateur envoie la question à `POST /api/question`. Le serveur la nettoie et la valide, calcule son embedding local, compare celui-ci aux vecteurs de `index.json` par similarité cosinus et garde les trois meilleurs scores. Pour une question qui contient plusieurs demandes reliées par « et », il cherche chaque partie puis classe les passages avec leur meilleur score sur ces parties. Il transmet les passages à Groq avec le prompt choisi. La page affiche la réponse, les passages et les scores. Le serveur signale aussi les identifiants cités qui ne faisaient pas partie des passages transmis. Une citation ou un score élevé ne garantit pas une réponse correcte.

## Limites constatées

- Les huit passages forment un corpus très petit; une question hors sujet reçoit quand même les trois résultats les moins éloignés.
- Le modèle d’embeddings multilingue local peut classer des passages hors sujet avant les passages utiles; les scores sont des proximités, pas des probabilités de justesse.
- Groq peut ajouter des détails absents des passages, même avec le prompt B et des sources citées; il faut confronter la réponse aux documents.
