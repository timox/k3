# Xone K3 — Mixxx quatre platines et référence commune Traktor

Ce dépôt contient la configuration MIDI du Xone K3, son adaptation pour
**Mixxx quatre platines**, les notices et les outils de vérification.
Le travail actuel porte sur la couche **Base**, avec une colonne du K3 par
platine : **1, 2, 3, 4 de gauche à droite**, sur le **canal MIDI 1**.

**Pour consulter les commandes, ouvrir la [notice actuelle](mixxx/Xone-K3-mapping.html).**
Elle est autonome, préchargée et fonctionne par double-clic dans un navigateur.
Le preset courant conserve son nom d’essai dans Mixxx :
**Mixette K3 — ESSAI CUE quatre platines**. Malgré ce nom historique, il comprend
maintenant aussi transport, boucles, tonalité, EQ, casque et faders volume/vitesse.

## 1. Le principe retenu

Le K3 doit toujours émettre les **mêmes messages MIDI**, quel que soit le logiciel.
On conserve donc une seule référence matérielle ; chaque application traduit
ensuite ces messages vers ses propres fonctions :

| Élément | Rôle | Référence actuelle |
| --- | --- | --- |
| Xone Editor | Programme les messages émis par le K3 | [maptrakktor.xml](xone_editor/maptrakktor.xml) |
| Mixxx | Lie les messages aux commandes et gère les gestes | [XML + JavaScript quatre platines](mixxx/cue-trial/) |
| Traktor | Assure la traduction via un mapping TSI | [Inventaire et sources Traktor](traktor/README.md) |
| Notice | Explique les commandes du preset livré | [Notice quatre platines](mixxx/Xone-K3-mapping.html) |

L’utilisateur a confirmé le chargement de `maptrakktor.xml` dans le K3 le
20 décembre 2026. Dans cet export, `Channel=16` signifie **Global**, réglé ici
sur **1** : le K3 n’émet pas sur le canal MIDI 16.

Les autres exports Xone sont conservés dans [archive](xone_editor/archive/).
Leur comparaison a permis de repérer des inversions et collisions possibles ;
ils ne sont plus les configurations actives recommandées. Voir le
[rapport de comparaison](xone_editor/COMPARAISON_MAPPING_XONE.md).

La couche Base a été transposée dans Mixxx. L’alignement fonctionnel complet
avec Traktor reste à réaliser : les TSI n’ont pas été réécrits pendant ce travail.

## 2. Les commandes actuelles

Toutes les fonctions ci-dessous concernent la couche **Base**. Une colonne
pilote toujours la platine de même numéro. Les couches matérielles Effets et
Hotcues ne sont pas encore transposées dans ce preset.

### Grille du bas

| Rangée, du haut vers le bas | Appui normal | Avec SHIFT |
| --- | --- | --- |
| 1 — CUE | Court : poser ; long : supprimer ; double : CUE suivant | Double : CUE précédent |
| 2 — Play/Pause | Basculer lecture/pause | Même action |
| 3 — Sync | Activer/désactiver Sync | Basculer le rôle de leader |
| 4 — Load | Charger la piste sélectionnée si la platine est arrêtée | Même action |

Le bouton Play/Pause ne commande pas Stop. L’association CUE/Reverse du document
Traktor initial a été rejetée ; aucun Reverse n’a été ajouté à cette rangée.

**Détail des gestes CUE :**

- Appui court sans SHIFT : pose un hotcue normal au point du **premier appui**.
  L’action attend 300 ms après le relâchement pour distinguer le double appui.
- Maintien de 600 ms : supprime uniquement le dernier CUE posé ou sélectionné
  avec ce bouton, si sa position n’a pas changé. Sans sélection, aucune suppression.
  SHIFT ne change pas cette action de maintien.
- Double appui : va au CUE suivant ; le second appui doit commencer dans les
  300 ms suivant le premier relâchement.
- SHIFT maintenu pendant les deux appuis : va au CUE précédent.
- Appui court isolé avec SHIFT : aucune action.

La navigation suit l’ordre des positions dans le morceau, parmi les hotcues
normaux 1–36. Elle ignore les boucles sauvegardées et ne reboucle pas en fin de
liste. La pose utilise un emplacement libre, sans écrasement ni doublon au même
point. Lecture/pause est conservé. La position capturée est bornée entre le début
et la fin du fichier : une pose en prélecture ne crée plus de CUE négatif.

Chaque platine possède ses propres temporisations. Un chargement de piste,
LAYER ou le déchargement du script annule les gestes CUE en attente.

### Encodeurs supérieurs : boucle et tonalité

| Geste | Action |
| --- | --- |
| Appui sans SHIFT, hors boucle | Créer et activer une boucle avec la longueur sélectionnée |
| Appui sans SHIFT, boucle active | Désactiver la boucle et poursuivre la lecture si elle était en cours |
| Rotation en mode boucle | Droite : doubler la longueur ; gauche : la diviser par deux |
| SHIFT + appui | Basculer cette colonne entre mode boucle et mode tonalité |
| Rotation en mode tonalité | Modifier la tonalité de ±1 demi-ton par cran, sans changer le tempo |

L’appui simple continue de piloter la boucle en mode tonalité. Les quatre modes
sont indépendants ; chargement de piste, LAYER et rechargement du script
rétablissent le mode boucle. Une platine arrêtée ne démarre pas pour ces gestes.

Les longueurs proposées vont de **¼ à 512 temps**, par puissances de deux.
La longueur déjà sélectionnée dans Mixxx est conservée ; sans valeur valide,
le script utilise 4 temps. Quantize et l’ancrage suivent les réglages Mixxx.
Sans grille rythmique, Mixxx utilise des secondes. Le redimensionnement natif
s’applique à une boucle correspondant à la longueur sélectionnée ; une boucle
manuelle de longueur différente doit être recréée avec l’encodeur. La modification
d’une boucle sauvegardée peut modifier sa longueur enregistrée.

### Potentiomètres, boutons supérieurs et faders

| Position | Fonction |
| --- | --- |
| Potentiomètres, rangée 1 | EQ aigus de chaque platine |
| Potentiomètres, rangée 2 | EQ médiums de chaque platine |
| Potentiomètres, rangée 3 | EQ graves de chaque platine |
| Boutons supérieurs, rangée 1 | Non affectés ; fonction restant à définir |
| Boutons supérieurs, rangée 2 | Basculer le fader de la colonne entre volume et vitesse |
| SHIFT + bouton supérieur, rangée 2 | **Forcer le retour au volume**, même si celui-ci est déjà actif |
| Boutons supérieurs, rangée 3 | Activer/désactiver la préécoute casque PFL |
| Quatre faders | Volume par défaut ; vitesse si le mode de la colonne est activé |

Le mode vitesse règle le **tempo**, pas la position dans le morceau. Le mot
« scrubbing » a été employé pendant les échanges et figure dans l’ancienne
notice deux platines ; le preset courant n’implémente pas ce déplacement de lecture.

Le retour au volume ne remet pas le tempo du morceau à zéro. Un appui normal
sur le bouton de mode rebascule aussi entre les deux fonctions. SHIFT + appui
donne une sortie explicite, sans avoir à connaître l’état précédent.

**Reprise de position :** volume, vitesse et EQ utilisent la reprise native
Mixxx. Une commande physique éloignée de la valeur affichée ne la modifie pas
immédiatement : il faut la rejoindre doucement. Le changement de mode réarme
volume et vitesse ; les changements de piste/couche réarment aussi la reprise.
Les modifications externes sont prises en charge par le mécanisme natif.
La valeur MIDI 64 correspond exactement au centre de l’EQ et du tempo ; la
plage de tempo reste celle configurée dans Mixxx.

Aucun retour LED logiciel n’est encore raccordé pour ce preset quatre platines.
Les couleurs du K3 ne constituent donc pas une preuve de l’état du logiciel.

### Navigation, SHIFT et LAYER

- Encodeur de navigation dossiers : parcourir ; appui pour déplier/replier.
- Encodeur de navigation pistes : parcourir ; appui pour agrandir/réduire le navigateur.
- SHIFT : maintenir pour les actions secondaires décrites dans les tableaux.
- LAYER : changement de couche matérielle ; le script annule les actions CUE
  en attente, rétablit le mode boucle et réarme la reprise de position.

SHIFT et LAYER sont reconnus dans les trois couches. Cela ne signifie pas que
les autres commandes des couches Effets et Hotcues sont déjà implémentées.

## 3. Messages MIDI de la couche Base

Les listes suivent les colonnes 1 à 4, de gauche à droite. Les numéros inscrits
sur le dessin de la notice sont des **repères physiques**, distincts des notes/CC.

| Commande | Message sur canal MIDI 1 |
| --- | --- |
| Rotation des encodeurs supérieurs | CC 0, 1, 2, 3 ; valeurs relatives |
| Poussoirs des encodeurs supérieurs | Notes **52, 53, 54, 55** |
| EQ aigus / médiums / graves | CC 4–7 / 8–11 / 12–15 |
| Faders | CC **16, 17, 18, 19** |
| Switches volume/vitesse | Notes 44–47 |
| Casque PFL | Notes 40–43 |
| Grille CUE / Play-Pause / Sync / Load | Notes 36–39 / 32–35 / 28–31 / 24–27 |
| Navigation dossiers | CC20 ; poussoir note13 |
| Navigation pistes | CC21 ; poussoir note14 |
| LAYER / SHIFT | Notes 12 / 15 |

Les poussoirs des encodeurs ont été corrigés : les notes 48–51 désignent les
boutons supérieurs de rangée 1, pas ces poussoirs. Les fichiers installés et
les tests de construction vérifient maintenant les bonnes adresses.

## 4. Affichage Mixxx : LateNight1234

LateNight affiche normalement les voies du mélangeur en **3–1–2–4**, avec 1 et 2
au centre. Cela expliquait pourquoi CC16, correctement lié à la platine 1,
faisait bouger le deuxième fader affiché : aucun fader ne manquait.

Nous avons conservé le mapping **1–2–3–4** et créé
[LateNight1234](mixxx/skins/LateNight1234/README.md), qui réordonne les voies
complètes du mélangeur en **1–2–3–4**. Le thème original reste disponible.
Les trois templates XML et leur générateur sont dans Git. Ils réutilisent les
ressources du LateNight installé ; les panneaux de platines et les formes d’onde
ne sont pas réorganisés.

Les chemins locaux du thème ont été corrigés en `skin:` après une erreur de
chargement constatée dans le journal. Le chargement corrigé a ensuite été
confirmé dans le journal et l’utilisateur a jugé le rendu correct.

## 5. La notice actuelle et les archives

La [notice principale](mixxx/Xone-K3-mapping.html) ouvre la version **quatre platines**.
Elle contient les 52 repères, les gestes du preset courant, une recherche par
commande ou `#repère`, une fiche de lecture agrandie et Précédent/Suivant.
Les fiches sont accessibles au clavier et la présentation s’adapte au mobile.

La notice est générée depuis la même description que le XML livré. Les douze
EQ et les boutons de modes/casque ne sont plus rangés dans l’ancien groupe FX.
Le bouton de mode fader affiche ensemble la bascule normale et SHIFT + retour volume.

L’[ancienne notice deux platines](mixxx/Xone-K3-mapping-deux-platines.html)
est conservée avec un titre **ARCHIVE**. A-SCRUB, B-TONE et les anciennes actions
de cette page ne décrivent pas le preset actuel. Sa génération ne peut plus
écraser le point d’entrée courant.

Les imports et modifications dans la page HTML servent à préparer la documentation.
Leur export XML n’est pas un mapping exécutable Mixxx ou Traktor.

## 6. Installer ou mettre à jour sous Windows

Prérequis de construction : Python et Node.js. Les commandes partent de la
racine du dépôt. Le fonctionnement matériel suppose la configuration Xone de référence.

```powershell
# Construire la version quatre platines
python mixxx/cue-trial/build.py

# Livrer dans %LOCALAPPDATA%/Mixxx/controllers
python mixxx/cue-trial/build.py --deliver

# Installer la variante d’affichage
python mixxx/tools/skin_order.py --install
```

La livraison comprend **huit fichiers** : XML, JS, notice HTML, point d’entrée
HTML, manifeste des commandes, schéma, README et manifeste des empreintes.
Les fichiers remplacés sont sauvegardés dans `%LOCALAPPDATA%/Mixxx/K3-backups`
et leur copie est vérifiée.

Dans Mixxx, activer quatre platines et choisir **Mixette K3 — ESSAI CUE quatre
platines** pour le K3. Choisir **LateNight1234** dans Préférences → Interface →
Habillage. Si un nouveau thème n’apparaît pas encore, relancer Mixxx.

Lorsqu’une livraison ajoute ou change des **liaisons XML**, recharger le preset
dans Mixxx une fois la copie terminée. Si Gr 5 sert aussi aux essais, le recharger
également. La copie des fichiers seule ne recharge pas ces liaisons.

Pour une correction **JS seule**, il n’est pas nécessaire de débrancher le K3
ni de désactiver les contrôleurs à chaque fois :

```powershell
python mixxx/cue-trial/build.py --hot-reload
```

Cette commande refuse une modification du XML exécutable, sauvegarde et livre
l’ensemble ; Mixxx recharge automatiquement le JS. Le rechargement réinitialise
les modes et sélections privés du script : le faire entre deux gestes.

## 7. Essais à distance avec TimoxVasio

Nous réutilisons l’interface et les ports virtuels **TimoxVasio existants**.
La paire virtuelle expérimentale créée au début a été retirée ; elle n’est pas
nécessaire. Les groupes MIDI et les canaux MIDI sont deux notions différentes.

| Chemin | Usage |
| --- | --- |
| Gr 1 → Gr 5 | Commandes de test envoyées par l’outil |
| Gr 5 → Gr 1 | Réponses SysEx de Mixxx, réassemblées et corrélées à la requête |
| Gr 4 | Chemin utilisateur préexistant, préservé pendant les essais |

Gr 5 porte le preset courant dans Mixxx. Le diagnostic utilise un CC logiciel
sur le canal 16, distinct des commandes physiques du K3 sur le canal 1.

```powershell
python mixxx/cue-trial/remote.py query
python mixxx/cue-trial/remote.py browser
```

Le script fournit aussi `cue`, `next`, `previous` et `clear`, avec `--deck 1` à
`--deck 4` ; ces commandes agissent réellement sur les CUE des morceaux.
Voir le [protocole et la configuration des routes](mixxx/cue-trial/README.md).

L’API de contrôleur Mixxx s’exécute **dans Mixxx**. Ses déclarations TypeScript
aident à vérifier le JS ; elles ne constituent pas une API HTTP de télécommande.
L’API TimoxVasio configure et observe le routage MIDI. Notre échange MIDI permet
de piloter et vérifier le moteur Mixxx, mais pas de sélectionner un thème ou de
recharger les liaisons XML dans ses préférences.

Les réponses réelles ont été observées dans le monitoring TimoxVasio, y compris
les fragments UMP du SysEx. Un simple succès d’envoi ou un Active Sensing ne
prouve pas l’exécution : les essais attendent une réponse d’état corrélée.
Le problème connu de Windows MIDI Services lors de changements de ports virtuels
a été rencontré ; aucun nouveau port n’est requis pour les essais actuels.

## 8. Ce qui a été vérifié

| Niveau | Résultat et portée |
| --- | --- |
| Utilisateur, K3 physique | Gestes CUE testés et déclarés fonctionnels ; choix fonctionnels des autres commandes approuvés |
| Vrai moteur Mixxx via MIDI | Navigation du navigateur, CUE à l’arrêt/en lecture, quatre colonnes, boucles, tonalité, douze EQ, quatre faders, switches et casques |
| Reprise de position | Volume/vitesse, réarmement au changement de mode et EQ vérifiés dans Mixxx ; valeur centrale exacte |
| Sortie explicite | SHIFT + bouton de rangée 2 vérifié sur les quatre colonnes ; répétition sans retour accidentel en vitesse |
| Protection des données | Nettoyage des CUE de test réalisé à la demande ; les essais suivants ont conservé les CUE présents |
| Notice | Redirection vers la bonne version, groupes et fiche SHIFT vérifiés dans Chromium ; rendu ordinateur/mobile vérifié |
| Thème | XML, ordre et références testés ; chargement corrigé constaté dans le journal ; retour visuel utilisateur favorable |
| Automatisation | Tests JS/Python et vérification TypeScript avec les déclarations de l’API Mixxx installée |

Les essais via Gr 5 ne remplacent pas une validation physique exhaustive du K3.
La reprise après modification à la souris repose sur le mécanisme natif et reste
à vérifier manuellement. L’export PDF de la notice n’a pas été vérifié visuellement.
Le [rapport détaillé](mixxx/cue-trial/VALIDATION_REELLE.md) conserve les résultats,
corrections et limites ; les relevés bruts locaux sont dans les dossiers `build/`
ignorés par Git.

Pour relancer les suites concernées :

```powershell
node --test mixxx/cue-trial/tests/cue.test.cjs mixxx/tests/mapping-help.test.cjs mixxx/tests/viewer.test.cjs traktor/tests/inventory.test.cjs
python -m unittest discover -s mixxx/cue-trial/tests -v
python -m unittest discover -s mixxx/tests -v
npx.cmd --yes --package typescript tsc --project mixxx/cue-trial/jsconfig.json
```

## 9. Traktor et travail restant

L’[inventaire Traktor](traktor/Xone-K3-Traktor-inventaire.html) reprend le même
visualiseur et les mêmes repères, avec trois couches. Ses 206 fiches viennent
du PDF et des exports Xone ; elles ne prouvent pas les liaisons réellement
exécutées par les TSI. Le principal et Backup 1 ne sont pas présumés équivalents.
Les deux exports TSI présents localement restent inchangés et ne sont pas inclus
dans les commits actuels.

Il reste à définir les boutons supérieurs de rangée 1, transposer les couches
Effets/Hotcues, établir les retours LED du preset courant, terminer les validations
physiques et reporter les fonctions retenues dans le TSI Traktor. Les exports
matériels ne doivent pas être changés pour compenser une différence logicielle.

## 10. Où trouver les sources

| Dossier | Contenu |
| --- | --- |
| [mixxx/cue-trial](mixxx/cue-trial/) | Preset actuel, générateur, client MIDI et rapport des essais |
| [mixxx/help](mixxx/help/) | Source commune du visualiseur ; HTML générés à reconstruire |
| [mixxx/skins/LateNight1234](mixxx/skins/LateNight1234/) | Templates du mélangeur 1–2–3–4, licence et installation |
| [xone_editor](xone_editor/) | Référence matérielle, archives et comparaison |
| [traktor](traktor/) | Inventaire, sources et état de l’adaptation Traktor |
| [mixxx](mixxx/README.md) | Point d’entrée technique et fichiers du preset historique deux platines |
| [mixxx_midi_clock](mixxx_midi_clock/) | Horloge MIDI standard, distincte du mapping K3 |
| [minilab](minilab/) et [minilab_help](minilab_help/) | Autres mappings et aide MiniLab, hors du chantier K3 actuel |

Pour le preset actuel, modifier le comportement dans `Mixette-K3-CUE-4.js` et
les liaisons/descriptions dans `mixxx/cue-trial/build.py`, puis reconstruire.
Les commentaires du XML, le manifeste JSON et la notice sont générés ensemble.
Une modification dans le navigateur ne modifie pas le mapping installé.
