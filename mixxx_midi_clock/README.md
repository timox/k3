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
