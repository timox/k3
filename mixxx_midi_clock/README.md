# Mixette MIDI Clock

Ce mapping de sortie pour Mixxx 2.4+ pilote un séquenceur externe. Il utilise la grille de la platine leader. Il fonctionne sans K3, SuperCollider, Link ou générateur externe.

## Installation sous Windows

1. Copier `MixetteMidiClock.js` et `MixetteMidiClock.midi.xml` ensemble dans `%LOCALAPPDATA%\Mixxx\controllers`. Relancer Mixxx.
2. Dans **Préférences → Contrôleurs**, sélectionner le port MIDI relié au séquenceur ou un groupe TimoxVasio dédié à Mixxx. Choisir **Mixette MIDI Clock** et activer ce contrôleur.
3. Charger un morceau analysé avec une grille correcte. Désigner une seule platine leader de synchronisation parmi les quatre premières. Lancer la lecture.
4. Si TimoxVasio sert de routeur, relier la sortie du groupe Mixxx à l’entrée de la TD‑3. Laisser passer **Clock, Start et Stop**. Couper la correction pour la première mesure. Éviter toute deuxième source d’horloge sur cette destination. Sur la TD‑3, choisir la synchronisation externe correspondant au câble utilisé (USB ou MIDI DIN).

## Contrôle du signal

Ouvrir le moniteur de réception du groupe Mixxx avant de lancer la lecture. Désactiver le regroupement et afficher les ticks. Les trois messages sont des messages MIDI System Real-Time d’un octet, sans canal. Les deux zéros de `sendShortMsg` complètent la signature de l’API Mixxx.

| Action | Octets attendus |
| --- | --- |
| Lecture de la platine leader | Un Start `FA` |
| Premier temps de la grille rencontré, puis lecture | Timing Clock `F8`, 24 impulsions par noire |
| Pause, perte du leader ou désactivation du mapping | Un Stop `FC` si le transport était actif |

À 120 BPM, viser 48 ticks par seconde, soit 20,83 ms en moyenne entre ticks. Chronométrer du premier au 97ᵉ tick pour mesurer 96 intervalles, soit 2 secondes. À 158 BPM, ces 96 intervalles durent environ 1,519 s. Comparer ensuite avec le moniteur d’envoi de la destination. Ce dernier mesure la remise au pilote. La réaction du synthé se vérifie séparément.

Un départ entre deux temps attend le prochain temps pour émettre le premier tick. Chaque nouvelle lecture repart avec Start. Le mapping n’envoie ni Continue ni position de morceau. Il ne déduit pas le premier temps d’une mesure.

## Précision et test

Le script suit les changements de [beat_distance de la platine](https://github.com/mixxxdj/mixxx/blob/2.5/src/engine/controls/bpmcontrol.cpp) et utilise [sendShortMsg](https://github.com/mixxxdj/mixxx/blob/2.5/src/controllers/midi/portmidicontroller.cpp). La précision dépend du tampon audio et du traitement des callbacks JavaScript par Mixxx. Une subdivision manquée est perdue. Il n’y a aucun rattrapage. Pour les essais, commencer à 128 ou 256 échantillons à 48 kHz si la configuration le permet. Les sauts, le scratch et la lecture inversée ne sont pas des sources de phase fiables.

Depuis la racine, `node tests/midi-clock.test.cjs` simule les contrôles Mixxx et vérifie les appels MIDI. Ce test ne mesure ni la gigue Windows ni le matériel.

## Participer à Ableton Link avec Mixette Link Peer

TimoxVasio héberge un participant du [SDK Ableton Link](https://github.com/Ableton/link/tree/fd3cc12552995f16dd91109b4122fd02d8594f9f) pour une platine Mixxx, en plus de son propre participant. Le participant délégué utilise le SDK officiel Link Audio 5.0b4 sous le nom `Mixxx via TimoxVasio`. Seuls le tempo, la phase, le transport facultatif et la découverte sont utilisés. Aucun canal audio n’est publié ou reçu. Les clients qui listent les canaux ne verront donc pas forcément ce nom. Le script communique par MIDI local avec TimoxVasio. Aucun serveur Node.js ni autre exécutable à lancer. Le nom Mixxx et la platine sont identifiés localement. Un autre logiciel Link peut simplement afficher un pair supplémentaire.

1. Dans TimoxVasio, démarrer le module MIDI, puis ouvrir **Ableton Link → Connect Mixxx**. Sélectionner le groupe bidirectionnel réservé à Mixxx, par exemple le groupe 4. Quitter Link Lead et les modes qui publient déjà Mixxx vers Link.
2. Choisir **Connect**. Si des routes concurrentes sont listées, les vérifier avant de confirmer leur désactivation. Elles resteront désactivées après déconnexion. Aucun câble manuel ni route de retour à ajouter.
3. Copier ensemble `MixetteFollow.js` et `MixettePeer.midi.xml` dans le dossier `controllers` de Mixxx. Sous Windows, utiliser `%LOCALAPPDATA%\Mixxx\controllers`. Dans **Préférences → Contrôleurs**, activer uniquement **Mixette Link Peer** sur ce groupe. Il faut que le port Mixxx puisse émettre et recevoir. Désactiver Mixette Link Follow, Mixette MIDI Clock et tout renvoi de ce groupe.
4. Charger un morceau avec grille analysée sur la platine 1. Désactiver SYNC sur cette platine. Pour choisir une autre platine, régler `deck` de 1 à 4 dans le JS. Lancer la lecture. Le curseur de vitesse doit couvrir la cible et laisser environ 2 % de marge pour le recalage. À la butée, la phase peut rester décalée. Une valeur positive de `advanceMs` avance la cible si le son est en retard. Recharger le mapping après un changement du JS.
5. Ouvrir **Ableton Link** dans TimoxVasio et vérifier **Connected · Deck 1**. Le script signale sa présence même à l’arrêt. Tester le pitch dans Mixxx pendant la lecture, puis changer le tempo dans un autre pair. Pour le changer depuis TimoxVasio, cocher **Standalone Link**. Le script suit la phase à la noire et ne déplace jamais la grille collective quand on déplace la tête de lecture.

### Démarrer sur le premier temps

1. Installer ensemble le script et le XML. Dans Mixxx 2.5 ou version suivante, ouvrir les réglages du mappage **Mixette Link Peer**, cocher **Share Start/Stop** et appliquer. Sous Mixxx 2.4, régler `MixettePeer.shareTransport` à `true` dans le script. Le partage est bidirectionnel et désactivé par défaut.
2. Laisser la platine arrêtée sur le premier temps choisi, avec SYNC désactivé. Vérifier la grille et la plage de vitesse. Activer Start/Stop Sync sur les autres participants concernés.
3. Dans TimoxVasio, cocher **Standalone Link**, vérifier **Start/Stop shared** et choisir **Start on next bar** quand le transport est arrêté. Utiliser **Cancel start** pour annuler. Le bouton Start ordinaire reste immédiat.
4. TimoxVasio maintient CC25 à 0 avant la mesure et le passe à 1 sur la première trame à partir du premier temps. Appliquer le tempo avant la lecture évite un démarrage à l’ancienne vitesse. La cadence des trames et les latences MIDI et audio limitent la précision. Le script ne recherche pas automatiquement le premier temps du morceau.

**Transport facultatif.** La première trame initialise le suivi sans lancer la platine. Les transitions suivantes peuvent lancer et arrêter la lecture à distance. Le mapping ne transmet ni le titre, ni une position absolue, ni de l’audio.

### Vérifier le suivi

**Connected · Deck 1** confirme la présence. En lecture, modifier le tempo de Renoise de 1 BPM dans la plage de vitesse de la platine. Comparer **Received** (cible reçue par le script) et **Mixxx** (commande `bpm` lue dans Mixxx). **Following tempo** indique un écart de 0,10 BPM maximum sur cet échantillon et une cible correspondant au tempo Link. Le recalage de phase peut provoquer un écart temporaire. Cette mesure ne vérifie ni la phase audio ni les délais de sortie. **Tempo unverified** indique un retour absent ou périmé. Mettre à jour le script et TimoxVasio ensemble.

### Contrat du groupe dédié

| Sens | Canal MIDI | CC | Contenu |
| --- | --- | --- | --- |
| TimoxVasio → Mixxx | 16 | 20–22, 23–24, 25 | BPM × 100 sur 3 octets de 7 bits, phase × 16384 sur 2, puis arrêt (0), lecture (1) ou transport local (2) |
| Mixxx → TimoxVasio | 15 | 26–28 | Nouveau BPM × 100, octet fort en premier, de 20 à 300 BPM |
| Mixxx → TimoxVasio | 15 | 29 | Arrêt (0) ou lecture (1) si le partage est activé |
| Mixxx → TimoxVasio | 15 | 30 | Numéro de platine, augmenté de 8 si transport partagé, toutes les 400 ms. Zéro à la fermeture |
| Mixxx → TimoxVasio | 15 | 40–42, 43–45 | Cible reçue puis BPM de platine, même encodage que CC26–28. Zéro si indisponible |
| Mixxx → TimoxVasio | 15 | 46 | 0 suivi actif, 1 trame absente, 2 pause, 3 scratch, 4 SYNC, 5 grille ou contrôles indisponibles, 6 hors plage, 7 réglage non appliqué, 8 plage ±50 % refusée ou modifiée |
| Mixxx → TimoxVasio | 15 | 47–48 | En suivi actif uniquement, écart signé Link moins platine en fractions de noire. Décoder par (128 × CC47 + CC48 − 8192) / 16384 |

Le preset **Mixette Link Peer** impose ±50 % sur la platine choisie à la première trame valide avec grille utilisable. Il restaure la plage précédente à la fermeture ou après six cycles de 100 ms sans trame si la plage est toujours ±50 %. En cas de refus ou de modification, reconnecter le script. Le preset Follow conserve la plage manuelle.

La phase est échantillonnée avant compensation et lissage. Une valeur positive indique une platine en retard sur la trame reçue. Le délai audio de la carte son reste inconnu.

Les CC40–48 suivent chaque présence non nulle, dans l’ordre et en moins de 100 ms. La mesure expire après 800 ms. Elle ne modifie jamais le tempo Link. Seuls CC26–28 proposent un changement de tempo.

Une fois connecté, TimoxVasio vise une trame toutes les 10 ms (40 ms sur les versions précédentes). Le script traite chaque trame complète à réception. Le rapport de la platine reste envoyé toutes les 400 ms. Une perte de présence de 1,5 s retire le participant délégué. Les pairs distants peuvent mettre un délai supplémentaire à constater le départ. Le script abandonne les fragments incomplets, retire la correction temporaire après environ 600 ms de silence pendant la lecture et ignore ses propres corrections. Pendant un scratch signalé par Mixxx (`scratch2_enable`), Peer et Follow suspendent le suivi. À la reprise, Peer relit les commandes sans publier le geste comme changement de tempo. Toute modification externe du curseur pendant la lecture peut être interprétée comme un geste du DJ. Éviter les autres scripts qui pilotent ce curseur.

## Suivre Ableton Link depuis TimoxVasio (réception seule)

Copier aussi **MixetteFollow.js** et **MixetteFollow.midi.xml** dans le dossier des contrôleurs. La sortie Mixette MIDI Clock existante reste inchangée.

1. Dans TimoxVasio avec Link Lead et le bloc Link, relier **Mixxx · BPM + phase** à un groupe dédié au retour puis choisir **Send tempo and phase**. Activer Standalone Link dans TimoxVasio ou connecter un autre participant sur le réseau local.
2. Dans Mixxx, choisir **Mixette Link Follow** sur ce groupe. Ne pas utiliser le même groupe pour la sortie Clock et ne pas faire suivre à la platine sa propre horloge.
3. Désactiver SYNC, charger un morceau analysé et lancer manuellement la platine 1. Modifier `deck` dans MixetteFollow.js pour une autre platine (1 à 4). Si la sortie audio de Mixxx est en retard, essayer `advanceMs: 5` puis ajuster à l’écoute. Relancer le mapping après modification.
4. Vérifier la plage du curseur de vitesse. Le script ne modifie pas une platine à l’arrêt, synchronisée par Mixxx ou dont la plage ne permet pas le tempo cible. Prévoir une marge supplémentaire de 2 % pour recaler progressivement les temps. La lecture reste manuelle. Activer le verrouillage de tonalité si nécessaire.

Ce mapping reçoit des CC 20–24 sur le canal 16. Il attend les cinq messages dans l’ordre et abandonne les trames incomplètes. Le retour transporte le tempo et la phase de la noire, sans position de morceau. En cas de perte du signal pendant environ 0,6 s, la correction temporaire est retirée si le curseur n’a pas été repris, le dernier tempo est conservé. Désactiver le mapping pour reprendre la vitesse à la main.

Tests depuis la racine avec `node tests/link-follow.test.cjs` et `node tests/midi-clock.test.cjs`.
