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
revient au TSI Traktor et au XML/JavaScript Mixxx. La couche Base est maintenant
adaptée dans le [preset Mixxx quatre platines](../mixxx/cue-trial/README.md).
Le chargement de l’export ne constitue pas à lui seul une validation physique
de tous les gestes ; le [rapport des essais](../mixxx/cue-trial/VALIDATION_REELLE.md)
distingue matériel, essais MIDI réels et tests automatisés.

## Fonctions validées pour Mixxx

L’utilisateur valide les blocs de l’inventaire Traktor **Navigation / LAYER /
SHIFT** et **grille, rangées 2, 3 et 4**. Cette validation a défini la cible de
la transposition Mixxx. La couche Base est implémentée ; les autres couches
restent à transposer. L’utilisateur a ensuite approuvé CUE, EQ, casque,
faders volume/vitesse avec reprise de position et encodeurs boucle/tonalité.

En couche Base, cela comprend la navigation dossiers (rotation, appui pour
déplier/replier), la navigation pistes (rotation, appui pour agrandir le
navigateur), puis les rangées **Play/Pause**, Sync (SHIFT : leader) et Load.
Précision utilisateur : la rangée 2 de la couche Base bascule entre lecture et
pause ; elle ne commande pas Stop.
Les mêmes positions ont les fonctions décrites dans l’inventaire des couches
Effets et Hotcues. LAYER sélectionne la couche ; SHIFT est maintenu pour les
gestes secondaires. Les détails encore marqués « à confirmer » dans l’inventaire
restent ouverts pour Traktor ou les couches non transposées : ordre des voies
du TSI, orientation des encodeurs inférieurs, navigation hors Base, sélection
exacte des FX et numéro des hotcues. Dans Mixxx Base, l’ordre des colonnes est
désormais fixé à 1–2–3–4 et les CUE suivent les gestes ci-dessous.
Pour l’état courant de la réalisation, consulter le [README principal](../README.md).

## Rangée 1 de la grille — précision utilisateur

En couche Base, un appui court pose un point CUE. L’association au reverse
décrite dans le PDF Traktor est rejetée et ne doit pas être transposée dans Mixxx.
Il faut également pouvoir parcourir les points CUE déjà présents dans le morceau,
dans les deux directions.

Combinaisons retenues : appui court pour poser ; maintien pour supprimer le CUE
sélectionné ; double appui pour le suivant ; SHIFT maintenu + double appui pour
le précédent. La proposition utilisant l’encodeur supérieur a été rejetée.

Un [preset d’essai Mixxx quatre platines](../mixxx/cue-trial/README.md) est préparé
et livré séparément : colonnes 1–4 vers platines 1–4, couche Base, canal 1.
Seuils de l’essai : double appui 300 ms, maintien 600 ms. Court différé mais
position du premier appui conservée. Navigation sans retour circulaire, parmi
les hotcues normaux 1–36, en préservant lecture/pause. Suppression limitée au
dernier point posé ou sélectionné avec le bouton. Les gestes CUE ont depuis été
validés sur le K3 physique par l’utilisateur. Le preset comprend désormais les
faders, EQ, casque et encodeurs supérieurs ; leurs essais MIDI réels et limites
sont consignés dans le rapport. Les effets et couches supplémentaires restent ouverts.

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
