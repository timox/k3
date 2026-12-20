# Organisation du travail K3 / Mixxx

Objectif : chaque livraison contient le preset, son script et une aide issue des
commentaires du même preset. Les affectations et le comportement restent inchangés.

Choix : conserver les noms et le visualiseur existants, ajouter un outil Python
sans dépendance externe (Node vérifie les callbacks JavaScript). Déplacer ou
renommer les presets risquerait de casser la sélection déjà enregistrée dans Mixxx.
Réécrire le visualiseur ou adopter un mapping tiers dépasserait cette remise en ordre.

Périmètre : README local, état des lieux, contrat des commentaires, outil de
validation/génération/livraison, tests et consignes pour les prochaines modifications.
Les exports Xone Editor restent dans ../xone_editor, les horloges restent séparées.

- [x] Inventorier et comparer dépôt, exports Xone et installation.
- [x] Tester le rejet des commentaires invalides, callbacks absents et collisions MIDI.
- [x] Générer une aide préchargée, le manifeste des gestes et la couverture documentaire.
- [x] Tester une livraison avec sauvegarde et vérification, sans toucher aux autres presets.
- [x] Livrer dans le dossier utilisateur et vérifier les octets copiés.

Limites à rendre visibles : documentation partielle, état réel du matériel non
vérifié, nécessité de recharger le preset dans Mixxx après copie. La copie de
plusieurs fichiers exige que le contrôleur soit désactivé pendant la livraison.
