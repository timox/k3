# Essai réel des gestes CUE — 21 décembre 2026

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
le preset d’essai CUE ne les affecte pas encore. Leur transposition dans ce
preset et leur vérification dans Mixxx restent à effectuer.

## Extension encodeurs boucle / tonalité

Fonctionnement approuvé par l’utilisateur : appui simple pour démarrer ou
désactiver une boucle, rotation pour sa longueur, SHIFT + appui pour basculer
la rotation en réglage de tonalité par demi-tons. L’appui simple continue de
piloter la boucle dans les deux modes. Chaque colonne reste indépendante.

L’extension est implémentée et couverte par les tests automatisés : quatre
platines, relâchements ignorés, aucune action sur platine vide, valeurs relatives,
bornes de longueur, modes indépendants et retour au mode boucle au chargement.
Le diagnostic expose aussi la boucle et le mode de chaque platine.

Les nouvelles liaisons XML sont livrées avec sauvegarde. Un envoi réel de CC 0
a confirmé qu’elles ne sont pas encore chargées par Mixxx ; aucune valeur n’a
changé pendant cette vérification. La reprise du preset dans Mixxx puis les
essais réels des boucles et de la tonalité restent à effectuer. Le rechargement
automatique du JS seul ne recharge pas les nouvelles liaisons XML ; l’API MIDI
TimoxVasio ne commande pas les préférences Mixxx.

Les relevés bruts locaux sont conservés dans le dossier ignoré `build/` :
`live-cue-test.json`, `live-cue-columns.json`, `live-cue-preroll.json` et
`live-cue-hot-reload.json`.
