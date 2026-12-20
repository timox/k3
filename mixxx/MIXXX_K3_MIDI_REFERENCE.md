# Référence des repères documentaires et des messages MIDI du Xone:K3

Ce tableau sépare le repère imprimé sur le schéma du code MIDI. Le repère aide à identifier le contrôle et n'est jamais un numéro MIDI. Les messages « observés » viennent du moniteur Windows MIDI Services sur l'endpoint `XONE:K3 TimoXone`. Dans l'export Xone utilisé ici, `Channel=16` désigne le canal Global/défaut ; avec le canal Global réglé à 1, les messages reçus sur le canal 1 sont donc attendus, pas une divergence.

| Repère du schéma | Contrôle documenté | Geste | Xone Editor : layer / index / affectation exportée | Message observé en direct | Liaison du preset Mixxx restauré | État |
|---:|---|---|---|---|---|---|
| 22 | A-TONE | Appui / relâchement | Layer 0, SwitchIndex 12, Note 36, canal Global (`Channel=16` dans l'export) | Groupe 1, canal 1 : Note On `0x90 0x24 0x7F`; Note Off `0x80 0x24 0x00` | `pad1_0`, Note 36, canal 1 | Capture directe ; numéro et note concordent |
| 25 | B-TONE | Appui / relâchement | Layer 0, SwitchIndex 15, Note 39, canal Global (`Channel=16` dans l'export) | Groupe 1, canal 1 : Note On `0x90 0x27 0x7F`; Note Off `0x80 0x27 0x00` | `pad2_0`, Note 39, canal 1 | Capture directe ; numéro et note concordent |
| 1 | ENC-A | Rotation / poussoir | Layer 0, EncoderIndex 0, CC 0 / poussoir Note 52, canal Global (`Channel=16` dans l'export) | Rotation observée : Groupe 1, canal 1, CC 0 `0xB0 0x00 0x01` ; poussoir à confirmer en capture dédiée | `encoderTurn1` : déplace la loop, ou change la tonalité si Tone est actif ; `loopToggle1` : bascule loop 4 temps | Rotation observée ; poussoir défini par l'export Xone |
| 2 | ENC-B | Rotation / poussoir | Layer 0, EncoderIndex 1, CC 1 / poussoir Note 53, canal Global (`Channel=16` dans l'export) | Pas encore capturé seul | `loopLength1` : modifie la longueur ; `cueSet1` : pose un cue | Affectation exportée ; capture directe manquante |
| 3 | ENC-C | Rotation / poussoir | Layer 0, EncoderIndex 2, CC 2 / poussoir Note 54, canal Global (`Channel=16` dans l'export) | Pas encore capturé seul | `loopStart2` : déplace la loop ; `loopToggle2` : bascule loop 4 temps | Affectation exportée ; capture directe manquante |
| 4 | ENC-D | Rotation / poussoir | Layer 0, EncoderIndex 3, CC 3 / poussoir Note 55, canal Global (`Channel=16` dans l'export) | Rotation observée : Groupe 1, canal 1, CC 3 `0xB0 0x03 0x01` ; poussoir à confirmer en capture dédiée | `encoderTurn2` : règle la longueur, ou change la tonalité si Tone est actif ; `cueSet2` : pose un cue | Rotation observée ; poussoir défini par l'export Xone |
| 32 | A-LOAD | Appui / relâchement | Layer 0, SwitchIndex 24, Note 24, canal Global (`Channel=16` dans l'export) | Groupe 1, canal 1 : Note On `0x90 0x18 0x7F`; Note Off `0x80 0x18 0x00` | `pad1_3`, Note 24, canal 1 | Capture directe ; le bouton chargeur est bien repère 32 |
| non numéroté (encodeur bas droit, premier du parcours) | Encodeur inférieur droit, EncoderIndex 4 | Rotation droite/gauche et poussoir | Layer 0, EncoderIndex 4, CC 20 et Note 13, canal Global (`Channel=16` dans l'export) | Groupe 1, canal 1 : CC 20 valeurs 1/127 ; poussoir Note 13 On/Off | `libraryTree` : CC20 ; `libraryTreePush` : Note13 (repère 34 du schéma) | Liaison XML vérifiée ; orientation physique à confirmer |
| non numéroté (encodeur inférieur suivant) | Encodeur inférieur, EncoderIndex 5 | Rotation droite/gauche et poussoir | Layer 0, EncoderIndex 5, CC 21 et Note 14, canal Global (`Channel=16` dans l'export) | Groupe 1, canal 1 : CC 21 valeurs 1/127 ; poussoir Note 14 On/Off | `libraryTracks` : CC21 ; `libraryLoad` : Note14 (repère 35 du schéma) | Liaison XML vérifiée ; canal cohérent avec Global=1 |
| non numéroté (bouton SHIFT) | SHIFT | Appui / relâchement | Layer 0, SwitchIndex 29, Note 15, canal Global (`Channel=16` dans l'export) | Groupe 1, canal 1 : Note On/Off, note 15 | `shiftInput`, Note 15, canal 1 | Capture directe ; export et live concordent |

## Règle de mise à jour

Ajouter une ligne après avoir observé le contrôle dans le moniteur MIDI Windows. Garder distincts : (1) le repère documentaire, (2) le nom du contrôle, (3) l'index interne Xone Editor, (4) les valeurs exportées par couche et (5) le message réellement reçu. Interpréter `Channel=16` dans cet export comme Global/défaut ; le canal réellement émis dépend du réglage Global. Ne modifier le preset Mixxx qu'à partir du message observé pour le layer testé.

## Qualité des captures

Les captures rouges des repères 1, 4, 22, 25 et 32, ainsi que la capture de la rangée inférieure, sont exploitables. Les captures des couches ambre et verte contiennent des événements de transition ou sont incomplètes ; elles ne permettent pas encore de valider une table complète par couche. Aucun décalage de canal n'est établi : les événements directs observés sur le canal 1 concordent avec Global=1.

## Complément du schéma — aide complète

La lecture du XML actuel corrige l’ancienne mention « aucun binding » pour les
encodeurs inférieurs : CC20/Note13 et CC21/Note14 sont bien liés. Leur fonction
est maintenant décrite dans l’aide. L’orientation rapportée lors de la capture
(« inférieur droit, premier du parcours ») reste à confronter à la convention du
schéma 34/35 ; les valeurs MIDI et fonctions sont certaines dans le XML.

Les quatre positions centrales des rangées 3 et 4 de la grille manquaient dans le
dessin. Les repères documentaires suivants sont ajoutés sans changer les 48 existants :

| Nouveau repère | Position de face | SwitchIndex, couche 0 | Note dans l’export | Liaison Mixxx canal 1 |
| --- | --- | --- | --- | --- |
| 49 | Rangée 3, colonne 2 | 21 | 29 | Aucune |
| 50 | Rangée 3, colonne 3 | 22 | 30 | Aucune |
| 51 | Rangée 4, colonne 2 | 25 | 25 | Aucune |
| 52 | Rangée 4, colonne 3 | 26 | 26 | Aucune |

Le bouton LAYER (repère 36, SwitchIndex 28, note 12) n’a pas non plus de liaison
Mixxx. Une éventuelle action sur les couches du matériel reste indépendante.
SHIFT est le repère 37 (note 15). Toutes les 84 liaisons du preset attendent le
canal MIDI 1. Aucun message des autres couches n’est déclaré comme validé ici.
