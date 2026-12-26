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

## Suivre Ableton Link depuis TimoxVasio

Copier aussi **MixetteFollow.js** et **MixetteFollow.midi.xml** dans le dossier des contrôleurs. La sortie Mixette MIDI Clock existante reste inchangée.

1. Dans TimoxVasio avec Link Lead et le bloc Link, relier **Mixxx · BPM + phase** à un groupe dédié au retour puis choisir **Send tempo and phase**. Activer Link sur un autre participant du réseau local.
2. Dans Mixxx, choisir **Mixette Link Follow** sur ce groupe. Ne pas utiliser le même groupe pour la sortie Clock et ne pas faire suivre à la platine sa propre horloge.
3. Désactiver SYNC, charger un morceau analysé et lancer manuellement la platine 1. Modifier `deck` dans MixetteFollow.js pour une autre platine (1 à 4). Si la sortie audio de Mixxx est en retard, essayer `advanceMs: 5` puis ajuster à l’écoute. Relancer le mapping après modification.
4. Vérifier la plage du curseur de vitesse. Le script ne modifie pas une platine à l’arrêt, synchronisée par Mixxx ou dont la plage ne permet pas le tempo cible. Prévoir une marge supplémentaire de 2 % pour recaler progressivement les temps. La lecture reste manuelle. Activer le verrouillage de tonalité si nécessaire.

Ce mapping reçoit des CC 20–24 sur le canal 16. Il attend les cinq messages dans l’ordre et abandonne les trames incomplètes. Le retour transporte le tempo et la phase de la noire, sans position de morceau. En cas de perte du signal pendant environ 0,6 s, la correction temporaire est retirée si le curseur n’a pas été repris, le dernier tempo est conservé. Désactiver le mapping pour reprendre la vitesse à la main.

Tests depuis la racine avec `node tests/link-follow.test.cjs` et `node tests/midi-clock.test.cjs`.
