# Assistant CampusDesk — jalon jour 2

Première version locale d’un assistant de questions/réponses avec Express et l’API Groq. Le modèle reçoit la question et les deux passages AUTH-01 et AUTH-02. Le jalon jour 3 (recherche documentaire / RAG) n’est pas inclus.

## Installation et lancement

Prérequis : Node.js et npm. Depuis ce dossier :

```sh
npm install
cp .env.example .env
```

Renseignez dans `.env` votre clé Groq (`GROQ_API_KEY`) et un identifiant de modèle Groq (`GROQ_MODEL`) autorisé par l’enseignant. Les identifiants de modèles changent; choisissez-en un dans la [liste Groq](https://console.groq.com/docs/models). Ne partagez pas ce fichier. Vérifiez l’accès puis démarrez le serveur :

```sh
npm run check-api
npm start
```

Ouvrez http://localhost:3000. Le serveur lit `corpus.json`; seul AUTH-01 et AUTH-02 est transmis au modèle au jour 2.

## Vérifier la validation locale

Les règles de validation peuvent être vérifiées sans dépendances ni appel API :

```sh
npm run test:validation
```

## Prompts et essais

Les deux prompts sont dans [prompts.md](prompts.md). Choisissez A ou B dans l’interface pour garder les mêmes questions et les mêmes passages. Consignez les réponses observées dans [docs/tests-jour-2.md](docs/tests-jour-2.md). Ne considérez pas un résultat attendu comme un résultat réellement mesuré.

Après avoir configuré `.env`, les six essais reproductibles peuvent être relancés avec `node essais-prompts-jour-2.mjs`. Les réponses complètes, durées et tokens sont enregistrés dans `docs/resultats-prompts-jour-2.json`.

## Fonctionnement

Le navigateur envoie la question et le choix de prompt à `POST /api/question`. Le serveur nettoie les espaces, valide le type et la longueur, compose l’entrée avec les deux passages, puis appelle Groq avec le SDK `groq-sdk`. La clé reste côté serveur. La réponse est insérée dans la page avec `textContent`.

## Limites connues

- Le jour 2 ne recherche que dans AUTH-01 et AUTH-02; les autres sujets du corpus ne sont pas disponibles au modèle.
- La qualité factuelle varie selon le modèle et le prompt; les réponses doivent être vérifiées avec les passages affichés.
- Les essais comparatifs nécessitent un accès API autorisé et leurs résultats dépendent du modèle configuré.
