# Inventaire K3 / Traktor à valider

Référence matérielle commune : [`../xone_editor/maptrakktor.xml`](../xone_editor/maptrakktor.xml).
L’utilisateur a confirmé son chargement sur le K3 le 20 décembre 2026.
Les autres exports Xone sont dans [`../xone_editor/archive/`](../xone_editor/archive/).
La couche Base a depuis été adaptée dans le [preset Mixxx quatre platines](../mixxx/cue-trial/README.md).
Des essais MIDI dans Mixxx et une validation physique des gestes CUE ont été
réalisés ; voir le [rapport](../mixxx/cue-trial/VALIDATION_REELLE.md).
Les TSI Traktor n’ont pas été modifiés : leur alignement fonctionnel reste à faire.

Canal MIDI émis : **1**, confirmé par l’utilisateur ; `Channel=16` dans l’export
désigne Global. Fonctions validées pour Mixxx : **Navigation / LAYER / SHIFT**
et **grille, rangées 2, 3 et 4**, selon la couche. Voir le
[détail de cette validation](../xone_editor/README.md#fonctions-validées-pour-mixxx).

Ouvrir `Xone-K3-Traktor-inventaire.html` : même visualiseur et mêmes 52 repères
que l’aide Mixxx, avec trois boutons de sélection de couche. Le document est
autonome et préchargé. Les fonctions viennent de la lecture visuelle des trois
pages de `Xone_K3_Traktor_Mapping Overview.pdf` ; les adresses MIDI sont extraites
de `Traktor 4.xml`. Les fichiers fournis restent inchangés.

Chaque couche répertorie les 52 positions, même quand la légende n’indique aucune
fonction. Les rotations et poussoirs sont séparés, comme les gestes avec SHIFT.
Le JSON conserve la couche, le contrôle, le geste, les modificateurs, la provenance
et les adresses MIDI. L’inventaire contient 206 fiches, y compris les gestes CUE
retenus pour Mixxx (court, long, double et SHIFT + double), distincts du reverse
initialement décrit dans le PDF et rejeté par l’utilisateur.

Ce document décrit l’intention du PDF, pas les liaisons exécutées du TSI :
son champ Controller est un bloc binaire encodé en base64, non interprété ici.
Le fichier Backup 1 n’est pas présumé équivalent au TSI principal. L’ordre des
platines, les commandes non renseignées et les gestes ambigus restent à confirmer.
Les numéros du PDF sont des catégories répétées, distinctes des repères du HTML.
Les couleurs du dessin ne valident pas les retours LED du mapping.

Le panneau « Points à valider » rassemble les écarts et les questions avant
transposition vers Mixxx. Une collision CC62 est identifiée dans l’export Xone
Mixxx existant (couche index 2, AnalogueIndex 7 et 14), pas dans l’export Traktor
sur ces deux contrôles. Ce constat décrit les exports historiques ; il ne signifie
pas que le preset Mixxx actuel utilise encore l’ancienne configuration.

Les nouveaux exports `xone_editor/maptrakktor.xml` et `xonemap-mixxxp.xml` font
l’objet du [rapport de comparaison](../xone_editor/COMPARAISON_MAPPING_XONE.md).
Le défaut CC62 ci-dessus concerne l’ancien export et a disparu du nouveau.
Le nouvel export Mixxx présente en revanche 13 collisions de notes dans la
première couche sous l’hypothèse Global=1. Le nouvel export Traktor conserve
la SurfaceMap utilisée pour cet inventaire. L’utilisateur a retenu cet export
Traktor comme référence matérielle commune et confirmé son chargement. Les
différences du nouvel export Mixxx concernent désormais la copie archivée.

Reconstruire depuis la racine du dépôt :

```powershell
python traktor/tools/build_inventory.py
node --test traktor/tests/inventory.test.cjs
```

La génération réutilise `mixxx/help/viewer-template.html` sans modifier l’aide
Mixxx. Les boutons d’import et d’édition concernent uniquement les fiches de
consultation ; leur export XML ne constitue pas un preset Traktor ni Mixxx.
