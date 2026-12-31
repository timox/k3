# Essai CUE quatre platines — Mixxx 2.4+

Preset distinct : **Mixette K3 — ESSAI CUE quatre platines**. Configuration matérielle :
`xone_editor/maptrakktor.xml`, chargée par l’utilisateur, canal MIDI 1, couche Base.
Colonnes de gauche à droite : platines Mixxx 1, 2, 3 et 4. Activer quatre platines
dans Mixxx et sélectionner ce preset pour le K3, à la place du preset principal.

Le LateNight standard affiche les faders en ordre 3–1–2–4 : CC16, affecté à la
platine 1, y déplace donc le deuxième fader affiché. Pour conserver le mapping
1–2–3–4 et obtenir le même ordre visuel, sélectionner la variante
[LateNight1234](../skins/LateNight1234/README.md). Ses modèles XML sont dans Git ;
le mapping et le thème officiel restent inchangés.

## Gestes à essayer sur la première rangée de la grille

| Geste CUE | Action |
| --- | --- |
| Court sans SHIFT | Pose un hotcue normal au point du premier appui, borné entre début et fin du morceau ; action différée de 300 ms après relâchement |
| Long, 600 ms | Supprime le dernier CUE posé ou sélectionné par ce bouton |
| Double sans SHIFT | Va au CUE suivant |
| SHIFT maintenu + double | Va au CUE précédent |

Second appui commencé dans les 300 ms suivant le premier relâchement. SHIFT doit
être maintenu pendant les deux appuis pour reculer. Court avec SHIFT : aucune action.
Un appui long remplace toute action de clic et n’enchaîne pas de création au relâchement.
Chaque platine possède ses propres temporisations et sa propre sélection.

Les CUE parcourus sont les hotcues normaux numérotés 1–36, triés par position dans
le morceau ; les boucles sauvegardées sont ignorées. La liste ne reboucle pas.
Navigation conserve lecture/pause. La navigation part du dernier CUE sélectionné
avec ce bouton ; sans sélection, elle part de la position de lecture au premier appui.
Un appui court utilise le premier slot libre et n’écrase jamais un hotcue ou une boucle.
Sans place libre, aucune création. Les marqueurs CUE principal, intro/outro et boucle
ne font pas partie de cette navigation. Aucun CUE n’est supprimé sans sélection
préalable par le bouton ; une sélection déplacée ou supprimée extérieurement est invalidée.

Le changement de piste, la réception du bouton LAYER et le déchargement du preset
annulent les actions différées. Relâcher CUE avant de changer de couche ; l’émission
du bouton LAYER et les transitions réelles restent à confirmer sur le matériel.

## Autres commandes de cet essai

- Grille rangée 2 : Play/Pause, SHIFT sans effet.
- Grille rangée 3 : bascule Sync ; SHIFT + appui : bascule leader.
- Grille rangée 4 : Load, refusé si la platine joue déjà.
- Encodeur inférieur gauche : dossiers, appui déplier/replier.
- Encodeur inférieur droit : pistes, appui agrandir/réduire le navigateur.
- SHIFT est reconnu dans les trois couches, mais la grille et la navigation de
  cet essai ne sont affectées que dans la couche Base.

Maintenir le bouton supérieur de rangée 1 et tourner l’encodeur du haut de la même colonne déplace le curseur d’un temps par cran, ou toute la boucle si elle est active. Tourner à droite avance, à gauche recule. Relâcher rend à l’encodeur sa fonction boucle ou tonalité. Les effets et la couche Hotcues ne sont pas transposés. Les autres commandes approuvées sont maintenant affectées. Aucun retour LED logiciel n’est ajouté ; les
couleurs matérielles ne prouvent pas l’état des CUE. L’aide HTML décrit les 52 positions.

## Encodeurs supérieurs : boucle et tonalité

Les quatre encodeurs pilotent respectivement les platines 1–4, en couche Base :

| Geste | Action |
| --- | --- |
| Appui sans SHIFT | Démarre une boucle avec la longueur sélectionnée ; si une boucle est active, la désactive |
| Rotation en mode boucle | Droite : longueur doublée ; gauche : divisée par deux ; ¼ à 512 temps |
| SHIFT + appui | Bascule cette colonne entre mode boucle et mode tonalité |
| Rotation en mode tonalité | Droite : +1 demi-ton par cran ; gauche : −1, sans changer le tempo |

L’appui simple garde son action sur la boucle en mode tonalité. Changer de mode
ne change ni la tonalité ni la boucle. Chaque colonne a son propre mode ; le
chargement d’un morceau, LAYER et le rechargement du script rétablissent le mode
boucle. Aucun geste ne démarre une platine arrêtée.

La longueur existante de Mixxx est conservée (normalement 4 temps) ; sans valeur
valide, le script prend 4 temps. Quantize et l’ancrage de boucle suivent les
réglages Mixxx. Sans grille rythmique, Mixxx utilise des secondes. Le
redimensionnement natif s’applique si la boucle correspond à la longueur
sélectionnée ; une boucle manuelle de longueur différente doit être recréée
avec cet encodeur. Redimensionner une boucle sauvegardée peut modifier sa
longueur enregistrée, conformément au [fonctionnement Mixxx](https://manual.mixxx.org/2.6/en/chapters/appendix/mixxx_controls).

Les liaisons sont CC 0–3 et notes **52–55**, canal 1, extraites de
`maptrakktor.xml`. Leur ajout modifie le XML : le preset doit être rechargé une
fois dans Mixxx. Les gestes CUE déjà validés restent inchangés. Après cette
reprise, les fonctions ont été vérifiées par MIDI dans Mixxx, mais les poussoirs
étaient initialement liés par erreur aux notes 48–51 (boutons supérieurs rangée 1).
Leur correction aux notes 52–55 a été vérifiée après rechargement du XML,
avec les quatre switches SHIFT/tonalité et une activation/sortie de boucle sur
la platine 4. L’essai des encodeurs physiques reste à effectuer. Les essais antérieurs vérifient les
actions logicielles, pas la bonne association des poussoirs physiques.

## Notice interactive

Ouvrir `mixxx/Xone-K3-mapping.html` (point d’entrée) ou `Xone-K3-CUE-4.html` : texte des fiches agrandi, recherche par commande
ou `#repère`, clic sur une fiche ou un repère pour une lecture agrandie.
Un clic sur un bouton du schéma agrandit la photo autour de lui. Un clic sur une fiche agrandit son texte et fait clignoter les repères associés, dont SHIFT pour les combinaisons. Les loupes de la fiche montrent leur emplacement. Un second clic sur la sélection ferme le zoom. Précédent/Suivant parcourt les résultats. La présentation s’adapte au mobile
et les fiches sont accessibles au clavier. Cette notice décrit les commandes
effectivement affectées ; les fonctions futures restent signalées comme non affectées.
Le titre « notice actuelle · quatre platines » distingue cette version de
`Xone-K3-mapping-deux-platines.html`, conservée comme archive. Les mentions
A-SCRUB, B-TONE et l’ancien fonctionnement à deux platines appartiennent à cette
archive, pas au preset courant. Les douze EQ et les boutons de modes/casque
sont regroupés par rangée et colonne, sans l’ancien groupe « Effets ».

## Égalisation, casque et faders

- Potentiomètres : rangée 1 = aigus, rangée 2 = médiums, rangée 3 = graves,
  une colonne par platine ; CC 4–7, 8–11 et 12–15 respectivement.
- Boutons supérieurs, rangée 3 : préécoute casque (PFL), une platine par colonne.
  Notes 40–43, appui pour basculer, relâchement ignoré.
- Boutons supérieurs, rangée 2 : interrupteur logiciel indépendant par colonne ;
  ON affecte le fader à la vitesse, OFF au volume de la même platine ; notes 44–47.
  **SHIFT + appui force le retour au volume**, même si celui-ci est déjà actif.
  Ce geste quitte le mode vitesse sans remettre le tempo du morceau à zéro.
- Faders : colonnes 1–4 pour les platines 1–4. Reprise de position requise pour
  le volume comme pour la vitesse, au changement de mode et après une modification
  externe : aucun changement tant que le fader n’a pas rejoint la valeur Mixxx.

CC 16 = fader gauche, puis 17, 18 et 19 vers la droite. Le script utilise la
reprise native `engine.softTakeover` pour volume, vitesse et EQ ; le changement
de mode réarme les deux cibles avec `softTakeoverIgnoreNextValue`.
Un fader éloigné de la valeur Mixxx ne produit donc pas de changement immédiat :
le déplacer doucement jusqu’à rejoindre la position affichée. Le réglage de
vitesse est centré au milieu et respecte la plage de tempo configurée dans Mixxx.
Le preset démarre en mode volume. SHIFT + bouton rangée 2 est la sortie explicite
vers le volume ; SHIFT ne change pas les gestes des faders, de l’EQ et du casque. Les
changements de piste et de couche réarment la reprise, et les changements
externes sont pris en charge par la reprise native.

Ces affectations sont implémentées, testées automatiquement et vérifiées via
MIDI dans Mixxx : les quatre faders, switches et casques, ainsi que les douze
potentiomètres répondent. La reprise volume/vitesse, son réarmement au changement
de mode et la reprise EQ ont été vérifiés sur la platine 2. Les valeurs testées
ont été restaurées ; aucune lecture lancée. L’essai physique reste à effectuer.

## Construire et installer

Depuis la racine du dépôt :

```powershell
node --test mixxx/cue-trial/tests/cue.test.cjs
python mixxx/cue-trial/build.py
```

Contrôleur K3 désactivé dans Mixxx pendant la copie :

```powershell
python mixxx/cue-trial/build.py --deliver
```

La commande reconstruit les huit fichiers (dont le point d’entrée de la notice), utilise la sauvegarde et la comparaison
des octets du workflow existant et conserve les fichiers du preset principal.
Puis choisir le preset d’essai et réactiver le contrôleur. Pour revenir en arrière,
sélectionner le preset principal. Ne pas activer les deux mappings sur le même port.

Pendant les itérations JavaScript, l’utilisateur souhaite garder les contrôleurs
actifs. Mixxx recharge automatiquement les scripts modifiés. Utiliser :

```powershell
python mixxx/cue-trial/build.py --hot-reload
```

Cette commande compare le XML installé au nouveau XML hors commentaires et
espaces de mise en forme. Elle refuse les changements de liaisons, reconstruit
et sauvegarde la livraison complète, puis laisse Mixxx recharger le JavaScript.
Vérifier ensuite le comportement avec `remote.py query`. Il n’est pas nécessaire
de débrancher le K3 ou de désactiver les contrôleurs pour une correction JS seule.
Le rechargement réinitialise les séquences d’appuis et sélections privées du script :
le faire entre deux gestes de test. Un changement de liaisons XML demande une
étape distincte de rechargement du mapping.
[Référence Mixxx](https://github.com/mixxxdj/mixxx/wiki/midi-scripting).

Commencer sur un morceau de test : la création et la suppression de hotcues
modifient les marqueurs enregistrés dans la bibliothèque Mixxx.

Référence : [commandes Mixxx](https://manual.mixxx.org/2.5/en/chapters/appendix/mixxx_controls),
`hotcue_X_setcue`, `hotcue_X_type`, `hotcue_X_position`, `hotcue_X_goto`, `hotcue_X_clear`.
Les tests utilisent un moteur simulé ; ils ne prouvent pas le comportement dans
Mixxx ou la réception du K3. L’accès automatisé à la fenêtre Mixxx est indisponible.

## Vérification de l’API installée

Le [billet Mixxx sur les déclarations de l’API contrôleur](https://mixxx.org/news/2024-08-18-controller-api-declartions/)
décrit l’API JavaScript interne, pas un serveur de commande distant. Le preset
utilise cette API une fois sélectionné et activé dans Mixxx. `jsconfig.json`
référence les déclarations présentes dans l’installation Windows de cette machine.

```powershell
npx --yes --package typescript tsc --project mixxx/cue-trial/jsconfig.json
```

Ce contrôle valide les appels déclarés sans exécuter Mixxx. Il ne valide pas les
messages réellement reçus, les temps de réaction ni les effets des commandes sur
un morceau. Les noms de contrôles construits dynamiquement restent couverts par
les tests et la documentation des contrôles. Aucun pont de commande réseau ajouté.

## Ports MIDI pour l’interaction de l’agent

La paire Windows MIDI Services « Codex Mixxx Agent ↔ Codex Mixxx TimoxVasio »
a été supprimée à la demande de l’utilisateur, ainsi que son enregistrement
persistant. Son absence a été vérifiée dans `midi loopback list` et
`midi enumerate endpoints`. Aucun routage n’avait été ajouté ni message de test
envoyé. Les autres ports restent inchangés. Le transport et le retour d’état
pour l’interaction de l’agent ne sont pas configurés par cette ancienne paire.

L’utilisateur a ensuite ajouté le port dans son interface TimoxVasio existante :
**TimoxVasio Gr 5** est le port réservé à l’agent. Vérification des propriétés de
Windows MIDI Services : endpoint `midiu_apppub_timox-bridge`, bloc fonctionnel
`TimoxVasio codexcontrol`, groupe 5 (index UMP 4), bidirectionnel. Le bloc
`TimoxVasio mixxx` est le groupe 4, exposé comme **TimoxVasio Gr 4** aux API MIDI 1.0.
Les groupes sont distincts des canaux MIDI ; les gestes K3 restent sur le canal 1.

Le service Windows MIDI fonctionne en mode Windows MIDI Services. Les ports des
groupes 4 et 5 sont présents dans son énumération MIDI 1.0. Mixxx utilise PortMidi /
WinMM sur cette installation, au-dessus du nouveau service. Lors du diagnostic,
le service avait redémarré à 23 h 24 après le lancement de Mixxx à 23 h 05 ;
Mixxx signalait `PortMidi: Host error` et n’apparaissait plus parmi les sessions
connectées au service. Relancer Mixxx seul est l’étape de récupération proposée,
sans basculer Windows en mode MIDI historique ni redémarrer à nouveau le service.
Après relance de Mixxx et activation de Gr 5, la reconnexion et les échanges
ont été vérifiés ; voir le diagnostic à distance ci-dessous.

## Diagnostic à distance — groupes 1 et 5

Avec l’accord de l’utilisateur, le groupe 1 « TimoxVasio » sert d’extrémité pour
l’agent ; Mixxx écoute Gr 5. Deux routes ordinaires sont ajoutées par l’API locale :

- `codex-mixxx-requests` : Gr 1 → Gr 5, notes et CC sur canaux 1 et 16.
- `codex-mixxx-replies` : Gr 5 → Gr 1, SysEx uniquement.

Les routes existantes, Gr 4 et les réglages d’horloge sont conservés. Une sauvegarde
JSON de la configuration précédente est écrite dans `build/timox-midi-before-*.json`
avant l’ajout. Aucun port Windows n’est créé et le service MIDI n’est pas redémarré.
Une ancienne tentative Gr 5 → Gr 5 a été rejetée par TimoxVasio sans ajout de route.

La requête est un CC127 sur le canal 16, valeur 1–127 comme identifiant. Le canal 1
reste celui des gestes K3. `MixetteK3CueTrial.report` lit l’état des quatre platines
et des CUE, sans écrire de contrôle moteur. Il répond par SysEx non commercial
`F0 7D 4B 33 <JSON ASCII> F7`. Une copie `K3_CUE_STATE` est aussi émise via
`console.log`, visible dans le journal si la journalisation contrôleur le permet.
Le diagnostic n’a pas de repère physique sur le K3 ; il est documenté séparément
dans le XML. La requête ne change ni lecture/pause, ni position, ni CUE.

Depuis la racine du dépôt :

```powershell
python mixxx/cue-trial/remote.py setup-route
python mixxx/cue-trial/remote.py query
python mixxx/cue-trial/remote.py browser
```

`setup-route` utilise l’API TimoxVasio à `127.0.0.1:52525`, sauvegarde et préserve
la configuration ; il ne remplace jamais une route de même identifiant modifiée
par ailleurs. `query` envoie via l’outil officiel `midi` de Windows MIDI Services
et reçoit la réponse MIDI réelle sur Gr 1. Un moniteur officiel temporaire capture
les paquets UMP, l’outil réassemble le SysEx7 du groupe 1 et vérifie l’identifiant
de requête. Le moniteur de l’outil est fermé après chaque requête, même en cas
d’erreur. Aucun accès à la fenêtre ou au journal Mixxx n’est nécessaire.

Les commandes `cue`, `next`, `previous`, `clear` avec `--deck 1` à `--deck 4`
rejouent les gestes du bouton ; elles modifient potentiellement les CUE du morceau.
Elles utilisent un fichier UMP envoyé sur une connexion unique pour respecter les
60 ms entre messages du double appui et les 650 ms de maintien. Les relâchements
sont réémis en fin d’envoi, même en cas d’erreur. Les tester sur un morceau de test.

L’ajout initial du callback de diagnostic modifie les liaisons XML et nécessite
de recharger le mapping. Les corrections JS suivantes passent par `--hot-reload`.
Un succès d’envoi MIDI ne prouve pas l’exécution dans Mixxx : attendre la réponse
corrélée de `query`.

## Validation réelle du raccordement

Le 20 décembre 2026, la requête d’état a obtenu une réponse MIDI réelle de Mixxx,
réassemblée automatiquement sur Gr 1 : quatre platines vides, arrêtées, sans CUE.
Le navigateur a ensuite été commandé à distance et vérifié par requêtes d’état :
**0 → 1 → 0** (normal, agrandi, restauré). Les quatre états de platine étaient
identiques avant et après. Les compteurs TimoxVasio confirment les deux routes
actives ; les routes préexistantes et Gr 4 ont été préservés.

Les tests automatiques couvrent aussi la distinction groupe/canal, les séquences
de gestes, la préservation des routes, le décodage SysEx et les relâchements CUE /
SHIFT malgré un échec d’envoi. La vérification TypeScript utilise les déclarations
de l’API du Mixxx installé. Les gestes ont ensuite été essayés dans Mixxx avec
les morceaux chargés par l’utilisateur : voir [le rapport réel](VALIDATION_REELLE.md).
Le 21 décembre 2026, l’utilisateur a également testé les gestes CUE sur le K3
physique et confirmé : « testé ça fonctionne très bien ». Cette version constitue
la référence validée pour les gestes CUE. Il a également confirmé les
potentiomètres des rangées 1–3 et les quatre faders de volume, colonnes 1–4
pour les platines 1–4. Ces commandes sont désormais transposées et vérifiées via
MIDI dans Mixxx ; voir les sections de commandes et le rapport réel.

Pour retirer ce raccordement, supprimer seulement les routes
`codex-mixxx-requests` et `codex-mixxx-replies` dans TimoxVasio. Ne pas restaurer
aveuglément toute une ancienne configuration si d’autres routes ont évolué depuis.
