# Essai réel des gestes CUE — 21 décembre 2026

## Correction du point d’entrée de la notice

La capture utilisateur montrait l’ancienne aide deux platines : A-SCRUB, B-TONE,
ENC-B dédié à la longueur de boucle et actions Play différentes. Le fichier
`mixxx/Xone-K3-mapping.html` ouvre maintenant la notice actuelle quatre platines.
L’aide historique est conservée dans `Xone-K3-mapping-deux-platines.html`, avec
un titre ARCHIVE, et sa génération ne peut plus écraser le point d’entrée courant.
La livraison du preset courant comprend également le point d’entrée adapté au
dossier controllers, soit huit fichiers au total.

La notice actuelle regroupe les douze EQ, les boutons des trois rangées et
les quatre faders correctement ; l’ancien groupe « Effets · trois slots par
platine » est retiré de cette version. Les 52 repères apparaissent chacun dans
un seul groupe. La fiche du mode fader affiche appui normal et SHIFT + retour
au volume ensemble ; SHIFT décrit aussi ses autres fonctions.

Vérification réelle dans Chromium : le point d’entrée redirige vers la bonne
page, le titre indique quatre platines, aucun A-SCRUB n’est affiché et le clic
sur la fiche du mode fader montre les deux gestes, dont la sortie explicite.
Tests de génération et de l’aide historique réussis. Aucun code de mapping modifié.

## Sortie explicite du mode vitesse vers le volume

À la demande de l’utilisateur, SHIFT + appui sur le bouton supérieur de rangée 2
force maintenant le retour au volume de cette colonne. L’appui sans SHIFT garde
la bascule volume/vitesse. La sortie explicite ne modifie pas le tempo du morceau
et réarme la reprise de position ; le fader doit rejoindre le volume affiché
avant de le modifier.

Le test automatisé vérifie les quatre colonnes, la répétition du geste lorsque
le volume est déjà actif et le réarmement des deux cibles. Le correctif a été
livré par rechargement automatique du JS, avec liaisons XML inchangées.
Dans Mixxx, les quatre colonnes ont ensuite été passées en vitesse puis sorties
avec SHIFT, et un deuxième SHIFT + appui les a laissées au volume. Volumes,
tempos, EQ, casques et CUE sont inchangés. Relevés :
`build/live-explicit-volume-exit.json`. Le geste physique reste à confirmer.

## Correction après essai physique des commandes supérieures

Le retour utilisateur « rien ne passe au-delà des boutons en bas » a révélé
deux omissions : les poussoirs des encodeurs avaient été liés aux SwitchIndex
0–3 (notes 48–51), au lieu de 30–33 (notes 52–55), et les commandes EQ, casque
et faders approuvées n’étaient pas encore transposées. Les essais MIDI précédents
validaient donc les actions logicielles des poussoirs, mais pas leur association
physique. Le test de construction vérifie maintenant les bonnes notes et les
adresses de toutes les nouvelles commandes.

Le preset est complété : EQ aigus/médiums/graves sur CC 4–15, faders CC 16–19,
switches volume/vitesse notes 44–47, casque notes 40–43. CC16 est bien le fader
de gauche, précisé par l’utilisateur. Volume, vitesse et EQ utilisent la reprise
native Mixxx ; le changement de mode réarme volume et vitesse. La valeur MIDI
64 représente exactement le centre pour tempo et EQ.

Après rechargement par l’utilisateur, les essais MIDI réels ont vérifié :

- Les quatre faders : variation du volume puis retour à la valeur initiale.
- Les quatre switches volume/vitesse : modes indépendants, retour volume.
- Les quatre boutons casque : bascule et restauration de PFL.
- Les douze potentiomètres : action sur la bonne bande et retour exact à 1 au centre.
- Les quatre poussoirs notes 52–55 : bascule SHIFT/tonalité puis retour au mode boucle.
- Le poussoir note 55 : activation et sortie de boucle sur la platine 4, sans
  changer lecture/pause, position ni CUE. Les platines 2 et 3 étaient à la fin
  du morceau ; une création de boucle sur la platine 2 y a été refusée par Mixxx.
- Sur la platine 2, reprise volume puis vitesse : les valeurs éloignées restent
  sans effet, la cible rejointe autorise le mouvement ; le retour au mode volume
  réarme la reprise. Même vérification pour les trois bandes EQ.

Volumes, EQ, casques et modes testés sont restaurés ; les quatre platines restent
arrêtées. Le tempo préexistant de la platine 1 n’a pas été modifié. Les CUE
présents avant ces derniers tests sont conservés. Une boucle d’essai désactivée
reste définie sur la platine 4. Relevés : `build/live-complete-controls.json`.
43 tests automatisés réussis et vérification TypeScript réussie. La réception
depuis les commandes physiques et les changements externes à la souris restent
à vérifier ; ces essais utilisent Gr 5 et la reprise native Mixxx.

Essai dans Mixxx avec les morceaux chargés par l’utilisateur, lecture autorisée
et son coupé par l’utilisateur. Commandes envoyées via TimoxVasio Gr 1 → Gr 5 ;
chaque résultat est vérifié par réponse MIDI SysEx corrélée. Il s’agit du vrai
moteur Mixxx ; les gestes sont émis par l’outil, pas par un appui physique sur le K3.

## Résultats avant le correctif de prélecture

| Platine | Vérification | Résultat |
| --- | --- | --- |
| 1 | Appui court à l’arrêt | Un CUE posé ; lecture et curseur conservés |
| 1 | Appui court pendant la lecture | Second CUE posé au premier appui ; lecture conservée |
| 1 | SHIFT + double pendant la lecture | Sélection du CUE précédent ; lecture conservée |
| 1 | Double pendant la lecture | Sélection du CUE suivant ; lecture conservée |
| 1 | Maintien | Suppression du seul CUE sélectionné, sans création au relâchement |
| 1 | Navigation à l’arrêt | Sélection du CUE précédent, sans démarrer la lecture |
| 1 | Appui court sur un CUE existant | Aucun doublon |
| 1 | Double / SHIFT + double sans CUE | Aucun CUE créé ; SHIFT relâché après la séquence |
| 2 et 3 | Court puis maintien | Création puis suppression vérifiées séparément sur chaque colonne |
| 4 | Court avec curseur avant le fichier | Défaut reproduit : création à une position négative, ensuite ignorée par la navigation |

Tous les CUE créés pendant ces essais ont été supprimés. Après nettoyage,
les quatre platines sont revenues exactement aux états relevés avant les tests :
morceaux chargés, lecture arrêtée, positions initiales, aucun CUE et aucune sélection.
Le navigateur reste dans son état initial.

## Correctif du cas de prélecture

La platine 4 était initialement à environ −15 766 samples. Le script conservait
cette position négative lors de la pose, alors que la navigation ignore les
positions négatives. La position capturée est maintenant bornée entre 0 et
`track_samples`, sans déplacer le curseur ni changer lecture/pause.

Un test automatisé reproduit l’échec puis vérifie la pose à 0 en prélecture et
à la fin du morceau en cas de dépassement. Le contrat du geste dans le XML et
l’aide générée sont mis à jour.

Le correctif a ensuite été livré avec sauvegarde, sans désactivation ni
débranchement. Le contrôle préalable a confirmé des liaisons XML identiques ;
Mixxx a rechargé automatiquement le JS. Sur la platine 4 toujours en prélecture,
un appui court a créé un CUE normal à exactement 0, sans déplacer le curseur ni
démarrer la lecture. Le maintien l’a supprimé et les quatre platines ont retrouvé
exactement leur état initial.

## Validation sur le K3 physique

Le 21 décembre 2026, après installation du correctif, l’utilisateur a testé les
gestes CUE sur le K3 physique et confirmé : « testé ça fonctionne très bien ».
La version du commit `dec1475` constitue donc la référence validée pour les
gestes CUE, en complément des essais MIDI et des tests automatisés.
Cette confirmation ne vaut pas validation des autres fonctions du mapping.

## Validation complémentaire des commandes

L’utilisateur a ensuite confirmé les potentiomètres des rangées 1, 2 et 3,
ainsi que les quatre faders pour le volume : colonne 1 → platine 1,
colonne 2 → platine 2, colonne 3 → platine 3, colonne 4 → platine 4.
Cette confirmation est consignée comme accord utilisateur sur ces commandes ;
le preset d’essai CUE ne les affectait pas encore à ce stade. Elles sont depuis
transposées et vérifiées dans Mixxx : voir la correction en tête de ce rapport.

## Extension encodeurs boucle / tonalité

Fonctionnement approuvé par l’utilisateur : appui simple pour démarrer ou
désactiver une boucle, rotation pour sa longueur, SHIFT + appui pour basculer
la rotation en réglage de tonalité par demi-tons. L’appui simple continue de
piloter la boucle dans les deux modes. Chaque colonne reste indépendante.

L’extension est implémentée et couverte par les tests automatisés : quatre
platines, relâchements ignorés, aucune action sur platine vide, valeurs relatives,
bornes de longueur, modes indépendants et retour au mode boucle au chargement.
Le diagnostic expose aussi la boucle et le mode de chaque platine.

Les nouvelles liaisons XML ont été livrées avec sauvegarde puis rechargées par
l’utilisateur pour Gr 5. Les quatre colonnes répondent aux commandes MIDI réelles :
longueur doublée puis restaurée, mode tonalité activé puis quitté, tonalité
augmentée d’un demi-ton puis restaurée. Les modes restent indépendants et les
CUE, positions et états de lecture sont conservés. Une différence numérique
résiduelle de tonalité de 3,84 × 10⁻¹⁵ demi-ton est négligeable.

Sur la platine 1 arrêtée, l’appui a créé une boucle active ; la rotation l’a
doublée puis réduite à sa longueur initiale, vérification des positions de
début/fin comprise. L’appui suivant a désactivé la boucle. Le curseur, les CUE
et lecture/pause sont restés inchangés. Les bornes de cette boucle d’essai
restent visibles, boucle désactivée. Relevés : `build/live-upper-encoders.json`.
L’essai des encodeurs physiques reste à effectuer.

Le rechargement automatique du JS seul ne recharge pas les nouvelles liaisons
XML ; l’API MIDI TimoxVasio ne commande pas les préférences Mixxx.

## Nettoyage des CUE de test

À la demande explicite de l’utilisateur, les CUE de test restants ont été
supprimés via les gestes de navigation et de maintien. La vérification finale
confirme zéro CUE sur les quatre platines, toutes arrêtées. Les platines 2 et 3
partageaient le même morceau : la suppression sur l’une s’est répercutée sur
l’autre. Les curseurs ont suivi les CUE pendant ce nettoyage.
Relevé : `build/cleared-user-test-cues.json`.

## Notice agrandie et interactive

La notice commune propose des fiches en 16 px, un lecteur agrandi en 18 px,
une recherche par commande, explication, SHIFT ou `#repère`, et une navigation
Précédent/Suivant parmi les résultats. Deux tests de comportement sont passés.
Le rendu et les interactions ont été vérifiés dans Chromium à 1280 et 390 px,
sans débordement horizontal sur mobile. L’export PDF n’a pas été vérifié visuellement.

Les relevés bruts locaux sont conservés dans le dossier ignoré `build/` :
`live-cue-test.json`, `live-cue-columns.json`, `live-cue-preroll.json` et
`live-cue-hot-reload.json`.
