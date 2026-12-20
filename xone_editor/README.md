# Configuration matérielle Xone K3

**Référence active : [maptrakktor.xml](maptrakktor.xml).**

Le 20 décembre 2026, l’utilisateur a confirmé avoir chargé cette configuration
sur le K3 avec Xone Editor. Cette confirmation concerne le chargement ; aucune
nouvelle capture MIDI n’a été effectuée par l’agent. L’emplacement mémoire du
K3 n’est pas consigné. L’utilisateur confirme que le K3 émet sur le **canal MIDI 1**.
La valeur `Channel=16` du fichier désigne ici Global, résolu à 1 ; ce n’est pas
une émission sur le canal MIDI 16. Mixxx devra recevoir les status `0x90`
(Note On), `0x80` (Note Off) et `0xB0` (Control Change).

Cet export constitue la référence MIDI matérielle commune pour Traktor et Mixxx :
mêmes messages pour un même contrôle, geste et couche. La traduction des fonctions
revient au TSI Traktor et au XML/JavaScript Mixxx. L’adaptation de Mixxx reste à faire ;
le chargement de l’export ne prouve pas sa compatibilité avec le preset actuel.

## Fonctions validées pour Mixxx

L’utilisateur valide les blocs de l’inventaire Traktor **Navigation / LAYER /
SHIFT** et **grille, rangées 2, 3 et 4**. Mixxx devra suivre ces fonctionnalités
selon la couche sélectionnée. Les autres blocs restent à valider.

En couche Base, cela comprend la navigation dossiers (rotation, appui pour
déplier/replier), la navigation pistes (rotation, appui pour agrandir le
navigateur), puis les rangées **Play/Pause**, Sync (SHIFT : leader) et Load.
Précision utilisateur : la rangée 2 de la couche Base bascule entre lecture et
pause ; elle ne commande pas Stop.
Les mêmes positions ont les fonctions décrites dans l’inventaire des couches
Effets et Hotcues. LAYER sélectionne la couche ; SHIFT est maintenu pour les
gestes secondaires. Les détails encore marqués « à confirmer » dans l’inventaire
restent ouverts : ordre des voies, orientation des encodeurs inférieurs,
navigation hors Base, sélection exacte des FX et numéro des hotcues.
Cette validation constitue la cible fonctionnelle, pas une adaptation déjà réalisée.

## Rangée 1 de la grille — précision utilisateur

En couche Base, un appui court pose un point CUE. L’association au reverse
décrite dans le PDF Traktor est rejetée et ne doit pas être transposée dans Mixxx.
Il faut également pouvoir parcourir les points CUE déjà présents dans le morceau,
dans les deux directions.

Proposition à valider : SHIFT + rotation de l’encodeur supérieur de la même
colonne, gauche pour le CUE précédent et droite pour le suivant. Cette combinaison
n’est pas encore approuvée ni implémentée. Le comportement pendant la lecture,
aux extrémités de la liste et sans CUE reste à préciser avant implémentation.

Les autres exports sont conservés sans changement dans [archive/](archive/) :

- `mapXoneeditiork3.xml` : ancienne configuration Mixxx.
- `mapXoneeditiork3-1et4blue.xml` : variante historique de couleur.
- `xonemap-mixxxp.xml` : export Mixxx comparé le 20 décembre, remplacé comme référence.

Ces archives servent aux comparaisons et au retour arrière ; elles ne sont plus
des configurations actives recommandées. Le fichier `Traktor 4.xml` fourni avec
le dossier Traktor est conservé comme source de son inventaire ; sa SurfaceMap
est identique à la référence active.

Voir le [rapport de comparaison](COMPARAISON_MAPPING_XONE.md) pour les différences
historiques et les collisions conditionnelles de l’ancien export Mixxx.
