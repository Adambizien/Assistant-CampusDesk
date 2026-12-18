# Rapport du jour 4 — Tests et corrections

## Ce qui a été fait

- Comparaison des prompts A et B sur les huit questions du sujet, avec le même modèle, les mêmes réglages et les mêmes passages pour chaque paire.
- Conservation des 16 réponses, des passages retrouvés, des durées et des tokens.
- Vérification finale des cas 09 à 12 : nouveau lien, question support + export, question vide et question de 1 001 caractères.
- Simulation d’une panne API et d’un délai dépassé dans Chrome, avec vérification des messages et de la possibilité de réessayer.
- Test d’un document piégé dans EXPORT-01 et test d’une modification temporaire de TICKETS-01 de 20 à 50 tickets par page.
- Restauration du corpus et de l’index d’origine après les essais temporaires.

## Résultats principaux

Le prompt A a réussi 5 questions sur 8 selon les critères du sujet; le prompt B en a réussi 8 sur 8. B donne plus souvent les sources attendues et signale mieux les informations absentes. A ajoute plus souvent des détails non documentés ou oublie une source.

Le cas final qui réunissait la demande au support et l’export n’a d’abord pas retrouvé SUPPORT-01. La recherche a été améliorée pour traiter séparément les parties reliées par « et ». Le nouvel essai retrouve SUPPORT-01 et EXPORT-01, et la réponse couvre maintenant les deux demandes.

Les essais de panne confirment que l’interface affiche une erreur, réactive le bouton et permet une nouvelle tentative. Les scénarios du document piégé et de la règle modifiée ont donné les résultats attendus.

## Ce qu’on retient

La qualité de l’assistant dépend à la fois du prompt, des passages retrouvés et de la réponse du modèle. Les sources et les scores aident à vérifier le résultat, mais ne garantissent pas à eux seuls que chaque phrase soit correcte. Les résultats détaillés et les critères de chaque test figurent dans [tests-jour-4.md](tests-jour-4.md).
