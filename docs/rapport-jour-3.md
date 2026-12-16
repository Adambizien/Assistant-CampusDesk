# Rapport du jour 3 — Recherche documentaire (RAG)

## Objectif

Remplacer les passages fixes du jour 2 par une recherche automatique dans les huit documents, puis transmettre les trois passages les plus proches au modèle.

## Ce qui a été fait

- Calcul d’un embedding à partir du titre et du texte de chacun des huit passages avec le modèle multilingue `Xenova/paraphrase-multilingual-MiniLM-L12-v2`, exécuté localement.
- Enregistrement du nom du modèle, des passages et de leurs vecteurs de 384 nombres dans `index.json`.
- Création de la recherche par similarité cosinus : validation de la taille et de la norme des vecteurs, tri des scores et sélection des trois meilleurs passages.
- Mise à jour de la route : elle vectorise la question, retrouve les passages et les transmet à Groq avec le prompt choisi.
- Mise à jour de la page : elle affiche la réponse, les passages retrouvés et leurs scores.
- Ajout d’un contrôle qui vérifie si les identifiants cités par le modèle font partie des passages transmis.
- Le calcul des embeddings est local et ne nécessite pas de deuxième clé API; Groq reste utilisé pour générer les réponses.

## Essais réalisés

Trois questions ont été testées avec le prompt B par la route HTTP. Chaque requête a retourné HTTP 200.

| Question | Passages retrouvés | Résultat |
|---|---|---|
| Le lien de réinitialisation ne fonctionne plus | AUTH-01 (0,528), AUTH-02 (0,441), PROFIL-01 (0,244) | Explique les 30 minutes, l’invalidation de l’ancien lien et la demande d’un nouveau depuis la page de connexion. Il ajoute encore un bouton « Mot de passe oublié », absent du corpus. |
| Comment exporter les tickets ? | TICKETS-01 (0,565), EXPORT-01 (0,547), ACCES-01 (0,212) | EXPORT-01 est retrouvé en deuxième position. La réponse décrit correctement le CSV filtré et l’absence des pièces jointes. |
| Combien de jours les sauvegardes sont-elles conservées ? | AUTH-01 (0,408), TICKETS-01 (0,176), SUPPORT-01 (0,152) | Aucun passage ne répond. Le modèle dit que la durée n’est pas indiquée et n’invente pas de nombre, même si les passages transmis sont hors sujet. |

Les réponses complètes, passages, scores, durées et tokens sont dans [resultats-rag-jour-3.json](resultats-rag-jour-3.json). L’analyse détaillée est dans [tests-jour-3.md](tests-jour-3.md).

## Ce qu’on retient

- La recherche retrouve les passages utiles pour les questions sur le lien et l’export; le bon passage sur l’export n’est toutefois pas le premier.
- Une question hors sujet reçoit quand même les trois résultats les plus proches, même s’ils sont peu pertinents.
- Un score cosinus mesure une proximité entre textes; ce n’est pas une probabilité que le passage réponde à la question.
- Vérifier qu’un identifiant cité a été transmis ne prouve pas que le passage justifie toutes les affirmations de la réponse.
- Le modèle peut encore ajouter un détail d’interface absent du corpus, même après la recherche documentaire.

## Suite à envisager

Étudier un seuil de pertinence pour éviter de transmettre des passages hors sujet, puis refaire les essais pour vérifier si cela aide sans écarter des passages utiles.
