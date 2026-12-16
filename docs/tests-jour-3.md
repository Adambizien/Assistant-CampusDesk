# Relevé des tests — jour 3

## Index et recherche

- Embeddings calculés sur le titre et le texte de chacun des huit passages.
- Modèle local multilingue : `Xenova/paraphrase-multilingual-MiniLM-L12-v2`, quantification q8.
- `index.json` contient le nom du modèle, la date de création, les huit passages et leurs vecteurs de 384 nombres.
- Chaque question est vectorisée avec le même modèle. La recherche vérifie les tailles et les normes, calcule la similarité cosinus, trie les scores et transmet les trois premiers passages.
- La validation des citations compare les identifiants présents dans la réponse à ceux des passages réellement envoyés.

## Essais réalisés

Les essais ont utilisé le prompt B et Groq `openai/gpt-oss-120b`. Les réponses complètes, passages, scores, durées et tokens sont enregistrés dans [resultats-rag-jour-3.json](resultats-rag-jour-3.json).

| Question | Passages retrouvés et scores | Résultat observé | Évaluation |
|---|---|---|---|
| « Mon lien de réinitialisation ne fonctionne plus, que faire ? » | AUTH-01: 0,528; AUTH-02: 0,441; PROFIL-01: 0,244 | Explique expiration à 30 minutes, invalidation de l’ancien lien et nouveau lien depuis la page de connexion. Cite AUTH-01 et AUTH-02. Ajoute encore le bouton « Mot de passe oublié », absent du corpus. 2 327 ms, 653 tokens. | Recherche réussie; réponse correcte sur les règles, mais détail d’interface extrapolé. Les citations citées appartiennent aux passages envoyés. |
| « Comment exporter la liste des tickets ? » | TICKETS-01: 0,565; EXPORT-01: 0,547; ACCES-01: 0,212 | EXPORT-01 est deuxième des trois passages. Réponse exacte : bouton Exporter, CSV filtré et pièces jointes exclues. Citation EXPORT-01. 1 110 ms, 438 tokens. | Recherche réussie : le passage attendu est bien transmis. Réponse conforme aux informations du corpus. |
| « Combien de jours les sauvegardes sont-elles conservées ? » | AUTH-01: 0,408; TICKETS-01: 0,176; SUPPORT-01: 0,152 | Dit que la durée n’est pas précisée et n’invente pas de nombre. Cite les trois passages récupérés, bien qu’ils soient hors sujet. 605 ms, 549 tokens. | Réponse correcte pour une information absente. La recherche renvoie quand même les trois résultats les moins éloignés, sans seuil de pertinence. |

## Vérification des citations

Les trois réponses HTTP ont retourné le statut 200. Pour chaque réponse, les identifiants cités par le modèle étaient présents parmi les passages envoyés (`unknownCitations` vide). Cette vérification confirme uniquement que la citation vient du groupe transmis; elle ne prouve pas que le passage soutient vraiment chaque affirmation.

## Tests automatisés

`npm test` vérifie la validation de la question, le calcul cosinus, le tri des résultats, les tailles incompatibles, les normes nulles et les citations inconnues. `npm run test:rag` relance les trois questions avec le serveur local démarré.

## Limite à discuter

La question sur les sauvegardes reçoit tout de même trois passages sans rapport. Une amélioration possible serait de fixer un seuil minimal de score pour s’abstenir de fournir des passages; il faudrait choisir et tester ce seuil sur davantage de questions.
