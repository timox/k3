# Modifiers, SHIFT, modes et couches — convention de ce mapping

## Ce que Mixxx exécute

Le message MIDI entre dans le preset XML, qui l’envoie à un callback JavaScript.
Le callback choisit l’action Mixxx en fonction des états nécessaires. Les objets
JSON placés dans les commentaires XML servent uniquement à générer l’aide :
**écrire `"modifiers":["SHIFT"]` ne crée aucune condition dans Mixxx**.

Mixxx documente deux situations : si le matériel émet une autre adresse MIDI
sous SHIFT, le XML peut distinguer les messages ; s’il émet la même adresse,
le script doit mémoriser le modificateur et décider de l’action. C’est cette
seconde méthode qui est utilisée par notre mapping.
[Référence Mixxx](https://github.com/mixxxdj/mixxx/wiki/midi-scripting#modifier-shift-buttons-and-layered-mappings).

## Quatre notions à garder distinctes

| Notion | Exemple local | Durée / portée | Responsable |
| --- | --- | --- | --- |
| Modificateur maintenu | SHIFT | Actif pendant l’appui ; global aux deux platines | `MixetteK3Pilot.shift` |
| Mode logiciel persistant | Tone, scrubbing rapide, mode FX | Reste actif après le relâchement ; état séparé par platine | `toneMode`, `fastSeek`, `fxMode` |
| Couche matérielle | Layer 0, 1, 2 de l’export | Configuration du K3 ; peut changer les messages émis | Xone Editor et matériel |
| Geste temporel | Double appui, appui long | Séquence ou durée d’appui | Timers JavaScript et champ `gesture` |

Une couleur LED décrit un retour visuel, pas une condition d’activation.
Une couche matérielle ne prouve pas qu’un mode logiciel correspondant existe.

## Sens précis du champ modifiers

- `["SHIFT"]` : la fiche décrit une action qui exige SHIFT maintenu.
- `[]` : la fiche ne déclare aucune exigence SHIFT. Cela ne signifie **pas**
  « SHIFT doit être relâché ». Une commande qui ignore SHIFT peut rester valable
  avec ou sans SHIFT.
- Champ absent : aucun modificateur n’a été renseigné. Le visualiseur le normalise
  en liste vide ; il ne sait pas différencier une omission d’une absence de condition.
- Seule la valeur `SHIFT` est acceptée actuellement. `M1`, `M2`, `TONE`, `LOOP`,
  un nom de couche ou un nom arbitraire ne sont pas des valeurs reconnues.

Le format actuel n’exprime ni la négation (`SHIFT=false`), ni un état de mode
(`toneMode[0]=true`), ni une priorité entre plusieurs conditions. Ces contraintes
doivent être explicites dans `explanation`. Ne pas prétendre que le générateur
les vérifie : il vérifie la structure documentaire, pas l’équivalence avec le JS.

Exemple documentaire correspondant à la branche SHIFT du bouton `button1_0` :

```json
{
  "gesture": "press",
  "modifiers": ["SHIFT"],
  "bindings": ["MixetteK3Pilot.button1_0"],
  "explanation": "Maintenir SHIFT puis ce bouton : active reverse pendant l’appui."
}
```

Ce fragment doit être complété par un repère physique vérifié et un nom de
contrôle avant d’être ajouté au preset. La fiche de la branche normale doit dire
« SHIFT relâché : rate_temp_up » dans son explication : `[]` seul ne suffit pas
à exprimer cette exclusion. Aucun repère n’a été inventé pour cet exemple.

Pour ENC-A, le changement de fonction vient de `toneMode[0]`, pas de SHIFT :
« Tone inactif : déplacement de boucle ; Tone actif : changement de tonalité ».
Le champ modifiers reste sans condition SHIFT ; le mode doit apparaître dans le texte.

## Implémentation SHIFT existante

Le XML route la note 15 (`0x0F`) du canal MIDI 1 vers `shiftInput` pour Note On
(`0x90`) et Note Off (`0x80`). `pressed` reconnaît un Note On de vélocité
positive ; le Note Off et le Note On de vélocité zéro désactivent SHIFT.
Il s’agit d’un bouton momentané, pas d’une bascule à chaque appui.

Les branches finales du script utilisent SHIFT pour certains boutons de tempo,
Play/Sync, le mode FX et l’effacement du hotcue 2. Le hotcue 1 est redéfini en
bascule de scrubbing : ne pas lui attribuer la fonction d’effacement d’une
ancienne définition. Tone ne nécessite pas SHIFT. Les encodeurs documentés ne
deviennent pas automatiquement des encodeurs SHIFT.

Attention aux relâchements : `button` choisit la destination à chaque événement.
Maintenir SHIFT, appuyer sur le bouton reverse, relâcher SHIFT puis le bouton
peut envoyer la remise à zéro à `rate_temp_up` au lieu de `reverse`. C’est un
risque existant du code, pas une erreur corrigeable avec un commentaire.
Une évolution de ce comportement devra conserver la destination choisie à
l’appui jusqu’au relâchement et avoir un test dédié. Aucun correctif de geste
n’est inclus dans cette clarification.

Avant toute extension aux couches matérielles, capturer aussi l’appui et le
relâchement de SHIFT dans chacune des couches. Ne pas recopier une note issue
d’un autre projet : notre preset écoute actuellement la note 15 du canal 1.

## Apports des projets indiqués

Sources consultées le 20 décembre 2026 ; leurs configurations ne décrivent pas
nécessairement le K3 actuellement branché.

| Projet | Constat utile | Application à notre travail |
| --- | --- | --- |
| [Super Xtreme Mapper](https://github.com/SuperXtremeMapper/super-xtreme-mapper) | Éditeur TSI pour Traktor avec conditions et huit modificateurs natifs | Retenir la lisibilité des conditions ; ses M1–M8 et ses fichiers TSI ne sont pas un mécanisme natif de notre preset Mixxx |
| [myCatnip — Concepts §4–4.5](https://github.com/myCatnip/mixxx-k3-myCatnip/blob/master/docs/CONCEPTS.md) | États maintenus nommés, combinaisons et couches logicielles ; destination capturée à l’appui | Référence directe pour Mixxx, notamment pour la sûreté des relâchements ; son objet `ctrl.modifiers` appartient à son propre framework |
| [filkeith — script Ableton](https://github.com/filkeith/xone-k3-ableton-remote-script/blob/main/xonek3.py) | Couches de bindings du framework Ableton et changement de mode selon la vue | Distinguer contexte logiciel et couche matérielle ; ne pas transposer les classes Ableton `Layer` à Mixxx |
| [FedericoRatcliffe — routeur](https://github.com/FedericoRatcliffe/xone-k3-rekordbox-bridge/blob/main/src/midi_router.py) | Variable SHIFT interne et liste de notes SHIFT dépendant des couches dans sa configuration | Confirme la nécessité d’observer chaque couche ; sa note 19 en couche 2 n’est pas validée pour notre export |

Le README Ableton annonce trois couches utilisables simultanément, tandis que
`xonek3.py` remplace les bindings Session/Mixer lors des événements de couche.
Pour réutiliser une idée, vérifier le code et l’export matériel, pas seulement la
présentation du projet. Aucun de ces projets n’a été installé ni exécuté ici.

## Règle pour les prochaines modifications

Pour chaque geste conditionnel, préciser : le bouton déclencheur et son message,
l’état requis (maintenu ou persistant), sa portée (globale ou par platine),
l’action normale, l’action conditionnelle, l’ordre de priorité et ce qui se
passe au relâchement. Mettre ensuite le code et sa fiche d’aide à jour ensemble.
