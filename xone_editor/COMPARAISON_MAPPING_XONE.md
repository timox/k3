# Comparaison des nouveaux exports Xone — 20 décembre 2026

Statut : comparaison historique des exports. Les fichiers sources comparés n’ont pas été modifiés.

Mise à jour : le 20 décembre 2026, l’utilisateur a confirmé avoir chargé
`maptrakktor.xml` sur le K3. Cet export devient la référence MIDI commune.
Les trois autres exports Xone sont conservés dans `archive/` ; les comparaisons
ci-dessous décrivent leur état historique. L’adaptation XML/JS Mixxx a depuis
été réalisée pour la couche Base, en quatre platines : voir le
[README principal](../README.md). Ce rapport conserve les constats de comparaison
des exports ; il ne décrit pas l’état de validation du logiciel courant.

L’utilisateur confirme l’émission sur le canal MIDI 1. La résolution Global=1
employée ici correspond à cette configuration déclarée ; aucune nouvelle capture
MIDI n’a été effectuée par l’agent.

## Principe commun

Le K3 doit émettre les mêmes codes pour une position, une couche et un geste
donnés, quel que soit le logiciel. La traduction des fonctions appartient au XML/JS
de Mixxx et au TSI de Traktor. Les retours LED constituent un contrat distinct.

## Sources

- `maptrakktor.xml` : SHA-256 `f05c4562f18a0163748d001938ac2dd858b7d7cdd34985c251b351738bb97e5e`.
- `archive/xonemap-mixxxp.xml` : SHA-256 `a9b8dda269abadabce1db37e51e107eff4202d183127690b1e6962696df9abd4`.

Chaque fichier contient trois couches : 36 Switch, 16 Analogue, six Encoder et
34 LED par couche. Les 36 Switch incluent les poussoirs des six encodeurs :
cela correspond aux 52 positions physiques du visualiseur.

## Différences des entrées

Valeurs brutes des canaux : 16 signifie Global selon la convention documentée du
projet ; 1, 2 et 3 sont des canaux explicitement configurés. Indices Xone Editor,
distincts des repères du visualiseur.

| Couche index | SwitchIndex | Traktor : canal / note | Mixxx : canal / note |
| --- | --- | --- | --- |
| 0 | 0 | 16 / 48 | 1 / 48 |
| 0 | 2 | 16 / 50 | 1 / 40 |
| 0 | 3 | 16 / 51 | 1 / 36 |
| 0 | 4 | 16 / 44 | 1 / 32 |
| 0 | 5 | 16 / 45 | 1 / 28 |
| 0 | 6 | 16 / 46 | 1 / 29 |
| 0 | 7 | 16 / 47 | 1 / 30 |
| 0 | 8 | 16 / 40 | 1 / 31 |
| 0 | 9 | 16 / 41 | 1 / 24 |
| 0 | 10 | 16 / 42 | 1 / 25 |
| 0 | 11 | 16 / 43 | 1 / 26 |
| 0 | 12 | 16 / 36 | 1 / 27 |
| 0 | 13 | 16 / 37 | 1 / 15 |
| 0 | 14 | 16 / 38 | 1 / 52 |
| 0 | 15 | 16 / 39 | 1 / 53 |
| 0 | 16 | 16 / 32 | 1 / 54 |
| 0 | 17 | 16 / 33 | 1 / 55 |
| 1 | 0 | 16 / 84 | 2 / 15 |
| 2 | 0 | 16 / 120 | 3 / 49 |
| 2 | 1 | 16 / 121 | 3 / 50 |
| 2 | 2 | 16 / 122 | 3 / 15 |
| 2 | 3 | 16 / 123 | 3 / 52 |
| 2 | 4 | 16 / 116 | 3 / 53 |
| 2 | 5 | 16 / 117 | 3 / 54 |

24 boutons diffèrent : 17 en couche 0, un en couche 1 et six en couche 2.
23 de ces boutons changent aussi de note. Les rotations des encodeurs,
potentiomètres et faders sont identiques entre ces deux nouveaux exports.
Les modes et valeurs appui/relâchement sont identiques. 83 couleurs LED diffèrent ;
leurs autres champs restent identiques.

La SurfaceMap du nouvel export Traktor est identique à celle du Traktor 4.xml
fourni avec le preset initial.

## Collisions sous l’hypothèse Global = canal 1

| Couche index | Type / canal / code | SwitchIndex en collision dans le nouvel export Mixxx |
| --- | --- | --- |
| 0 | note / 1 / 28 | 5, 20 |
| 0 | note / 1 / 29 | 6, 21 |
| 0 | note / 1 / 30 | 7, 22 |
| 0 | note / 1 / 31 | 8, 23 |
| 0 | note / 1 / 24 | 9, 24 |
| 0 | note / 1 / 25 | 10, 25 |
| 0 | note / 1 / 26 | 11, 26 |
| 0 | note / 1 / 27 | 12, 27 |
| 0 | note / 1 / 15 | 13, 29 |
| 0 | note / 1 / 52 | 14, 30 |
| 0 | note / 1 / 53 | 15, 31 |
| 0 | note / 1 / 54 | 16, 32 |
| 0 | note / 1 / 55 | 17, 33 |

Sous cette hypothèse, 13 paires de boutons de la couche 0 du nouvel export Mixxx
émettent la même note sur le même canal. Le logiciel ne peut pas les distinguer
à partir de ces messages seuls. Aucune collision note/CC détectée au sein de
chaque couche du nouvel export Traktor sous la même hypothèse.

Le précédent diagnostic de collision CC62 concernait l’ancien
mapXoneeditiork3.xml. Ce défaut n’existe plus dans xonemap-mixxxp.xml.

## Proposition à valider

Prendre les affectations d’entrée du nouvel export Traktor comme base commune :
elles correspondent déjà à la SurfaceMap fournie avec le preset Traktor et ne
présentent pas les collisions observées dans le nouvel export Mixxx sous Global=1.
Garder le canal Global du K3 identique entre les usages et le confirmer par capture.

Après validation : établir la table commune par position/couche/geste, aligner
l’export matériel Mixxx, adapter son XML/JS puis vérifier le TSI contre la même
table. Traiter les relâchements, changements de couche et retours LED.
Conserver les exports originaux pour comparaison. Les fonctions de chaque
logiciel restent à valider séparément de la normalisation des codes MIDI.

## Vérifications et limites

Comparaison XML de tous les contrôles par couche/type/index ; assertions des
comptages et champs modifiés ; recherche de collisions avec résolution Global=1.
Aucun chargement matériel ni modification du TSI ou du XML/JS Mixxx.
Les liaisons exécutées du TSI ne sont pas interprétées ici. Le canal Global
réel et les messages effectivement émis restent à confirmer sur le K3.
