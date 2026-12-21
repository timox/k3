# Travail sur le mapping K3

- Sources exécutables : le XML et le JS à la racine de ce dossier. Conserver leurs
  noms pour la compatibilité avec l'installation Mixxx existante.
- Toute modification d'un geste doit mettre à jour son commentaire JSON dans le
  XML : repère physique vérifié, geste, modificateurs, explication, LED et bindings.
  Une fonction JS existante ne prouve pas qu'elle est liée dans le XML.
- Ne pas inventer de repère ou de message MIDI. Distinguer export Xone, observation
  matérielle et comportement JS. Voir MIXXX_K3_MIDI_REFERENCE.md.
- Le contrat est manifeste-schema-commentaire.json. K3-controls.json est généré,
  ce n'est pas ce schéma. Les modifications dans le navigateur ne modifient pas le preset.
- `modifiers` est documentaire : seul SHIFT maintenu est reconnu. Une liste vide
  n'impose pas SHIFT relâché. Documenter les conditions de mode dans explanation
  et lire docs/MODIFIERS_MIXXX.md avant de modifier un geste conditionnel.
- Depuis ce dossier : `python -m unittest discover -s tests -v`, puis
  `node --test tests/mapping-help.test.cjs` et `python tools/workflow.py build`.
  Ouvrir Xone-K3-mapping-deux-platines.html (historique généré, préchargé) et regarder
  build/K3-coverage.md. Toute nouvelle fonction ou fonction modifiée doit être documentée.
- `Xone-K3-mapping.html` est le point d’entrée vers la notice actuelle quatre
  platines dans cue-trial. Ne pas l’écraser avec la notice historique deux platines.
- Le modèle du visualiseur est help/viewer-template.html. Ne pas éditer le HTML
  généré à la racine. Les 52 repères et tous les callbacks doivent être documentés ;
  build refuse les oublis. Un contrôle sans liaison a mappingStatus=unmapped et bindings=[].
- Livraison demandée : `python tools/workflow.py deliver`. Cette commande reconstruit
  toujours l'aide et copie la livraison complète dans %LOCALAPPDATA%/Mixxx/controllers,
  avec sauvegarde dans %LOCALAPPDATA%/Mixxx/K3-backups et comparaison des octets.
  Ne pas copier le seul JS ou XML. Pour une modification JS avec liaisons XML
  identiques, utiliser `cue-trial/build.py --hot-reload` : sauvegarde, contrôle
  du XML et rechargement automatique, sans désactivation ni débranchement,
  conformément à la demande utilisateur. Une modification des liaisons XML
  nécessite un rechargement du preset ; ne pas interrompre une session audio sans consigne.
- Ne pas modifier les exports ../xone_editor ni les autres presets sans demande.
- Dire précisément ce qui a été testé automatiquement et ce qui attend le test physique.
