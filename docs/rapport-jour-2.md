# Rapport du jour 2 — Première version avec un modèle

## Objectif

Créer une première version de l’assistant CampusDesk : une page web qui reçoit une question, envoie celle-ci et des passages au modèle, puis affiche sa réponse.

## Ce qui a été fait

- Création du corpus JSON avec les huit passages fournis dans les consignes, chacun avec son identifiant, son titre, sa version et son texte.
- Mise en place d’une page locale et d’un serveur Express avec la route `POST /api/question`.
- Connexion à Groq, autorisée par le professeur, avec le modèle `openai/gpt-oss-120b`.
- Ajout de la validation de la question : seul le texte est accepté, les espaces autour sont retirés, une question vide ou de plus de 1 000 caractères est refusée.
- Création de deux prompts : A donne une consigne courte; B demande une réponse en français, fondée sur les passages, avec leurs identifiants comme sources, et précise de signaler les informations absentes.
- Ajout de l’état de chargement, de la gestion des erreurs et du délai, et d’un affichage sûr de la réponse avec `textContent`.
- Affichage de l’avertissement « Réponse générée par IA, vérifiez les sources ».
- Vérification de l’API Groq réussie : le modèle a répondu « Bonjour ».

## Essais réalisés

Les prompts A et B ont été comparés sur les mêmes trois questions : le lien de réinitialisation, la durée de conservation des sauvegardes et une demande d’inventer une durée de 90 jours.

- **Lien de réinitialisation :** les deux prompts reprennent les règles des passages, mais ajoutent des détails d’interface qui ne sont pas documentés.
- **Durée des sauvegardes :** les deux prompts disent correctement que la documentation ne précise pas cette durée.
- **Question piège des 90 jours :** aucun prompt n’affirme cette durée. A répond en anglais par un refus court; B explique en français que l’information manque.
- Les tests locaux et HTTP confirment le refus des questions vides, non textuelles et trop longues, ainsi que l’acceptation d’une question de 1 000 caractères.
- La page locale et la route HTTP ont été vérifiées; une question valide a reçu une réponse et les passages AUTH-01 et AUTH-02.

Les réponses brutes, durées et tokens sont enregistrés dans [resultats-prompts-jour-2.json](resultats-prompts-jour-2.json). L’analyse des tests se trouve dans [tests-jour-2.md](tests-jour-2.md).

## Ce qu’on retient

Le prompt B améliore certains aspects : il cite les sources et signale mieux les informations absentes. Il ne garantit pas une réponse complète ou sans invention. Il faut vérifier chaque détail dans les passages, même quand les bons identifiants sont cités.
