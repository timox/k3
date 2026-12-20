# k3 — Allen & Heath Xone:K3 pour Mixxx

Dépôt de mappings MIDI pour le contrôleur **Allen & Heath Xone:K3** utilisé avec **Mixxx 2.4+**,
plus la documentation et un plan de câblage interactif pour s'y retrouver.

Quatre briques indépendantes

| Dossier | Rôle |
| --- | --- |
| [`mixxx/`](#mixxx--le-pilote-k3-deux-platines) | Le preset principal : deux platines pilotées depuis le K3. |
| [`mixxx_bpmMidi/`](#mixxx_bpmmidi--pont-dhorloge-vers-supercollider) | Un preset sans contrôleur qui publie tempo/phase/leader de Mixxx en MIDI. |
| [`mixxx_midi_clock/`](mixxx_midi_clock/) | Horloge MIDI standard pour séquenceur externe. Start, 24 ticks par noire et Stop. |
| [`mixxx_help/`](#mixxx_help--documentation-et-plan-interactif) | Doc des LED, schéma du format de commentaire, page HTML de consultation. |

Chaque preset peut être installé seul.

Configuration matérielle commune du K3 : [`xone_editor/maptrakktor.xml`](xone_editor/maptrakktor.xml),
chargée sur le contrôleur par l’utilisateur le 20 décembre 2026. Les anciens exports
sont dans [`xone_editor/archive/`](xone_editor/archive/). Voir
[`xone_editor/README.md`](xone_editor/README.md) pour l’état du matériel et les limites :
l’adaptation du preset Mixxx à cette référence reste à faire.

---

## `mixxx/` — le pilote K3 deux platines

> **Mapping en cours.** Les affectations MIDI (notes, CC, numéros physiques) bougent encore :
> la source de vérité est le XML lui-même et ses commentaires JSON, pas ce README. Ce qui est
> décrit ici, ce sont les **fonctionnalités**, qui elles sont stables.

- `Mixette-K3.mixxx-pilot_2026-11-04_v1.midi.xml` — le preset (liaisons MIDI + commentaires JSON documentant chaque geste).
- `Mixette-K3.mixxx-pilot.js` — le comportement, sous le préfixe `MixetteK3Pilot`.

Tout passe par des *script bindings* : le XML route les messages MIDI bruts vers les fonctions JS,
qui décident ensuite de l'action Mixxx. Cela permet des gestes composés que le XML seul ne sait pas exprimer.

### Ce que fait le pilote

Deux platines, traitées symétriquement. Pour chacune :

**Mixage** — égaliseur 3 bandes (`EqualizerRack1`), volume, écoute casque (PFL), tempo temporaire
dans les deux sens, remise du tempo à zéro.

**Trois modes exclusifs par platine**, chacun signalé par une LED, chacun détournant un encodeur
ou un fader déjà présent plutôt que d'ajouter un contrôle :

| Mode | Entrée / sortie | Ce qu'il change |
| --- | --- | --- |
| **LOOP** | double appui sur l'encodeur de la platine | l'encodeur règle la longueur de boucle, le sélecteur déplace la boucle |
| **TONALITÉ** | appui sur le pad de tonalité | force le keylock (et restitue son état antérieur à la sortie), l'encodeur navigue par demi-tons |
| **VITESSE** | appui sur le bouton de vitesse | le fader associé pilote la vitesse de lecture au lieu de sa fonction normale |

**Sélecteur de paramètre** — un encodeur par platine fait défiler quatre destinations (tempo
permanent → beatjump → taille de beatjump → pregain) et les règle. Un seul encodeur pour quatre
réglages, au prix d'un état à retenir.

**Gestes composés**, gérés en JS avec `engine.beginTimer` puisque le XML seul ne sait pas les
exprimer : **double appui** (fenêtre 350 ms) et **appui long** (seuil 500 ms). Le bouton SYNC s'en
sert pour distinguer « activer la synchro » (appui long) de « devenir leader » (double appui) sur un
seul bouton.

**Hotcues** — quatre par platine, avec effacement sous SHIFT.

**Bibliothèque** — navigation séparée dans l'arborescence et dans la liste des pistes, chargement
dans une platine désignée ou dans la première platine arrêtée.

**SHIFT** — un bouton maintenu qui donne sa fonction secondaire à une partie des contrôles.

### LED

Le pilote indique les modes en allumant/éteignant les LED via les messages MIDI de retour affectés
aux contrôles. La couleur allumée reste configurée dans Xone Editor ; le mapping ne la modifie pas.
En mode Tone, la LED du bouton Tone et celle de l'encodeur associé s'allument. Voir la table et le
contrat dans [`mixxx_help/MIXXX_K3_LEDS.md`](mixxx_help/MIXXX_K3_LEDS.md).

---

## `mixxx_bpmMidi/` — pont d'horloge vers SuperCollider

Un preset **sans aucun contrôle en entrée** (`<controls />` vide) : il ne sert qu'à émettre.
Associé à un port MIDI virtuel, il publie en continu l'état rythmique de Mixxx pour qu'un autre
logiciel (ici sclang/SuperCollider) s'y synchronise.

- `MixetteClock.midi.xml` — le preset, qui charge les deux scripts.
- `MixetteClockConfig.js` — tous les réglages (canal, notes, CC, bornes).
- `MixetteClock.js` — la logique d'émission.

### Protocole émis (canal MIDI 15 par défaut)

| Message | Sens |
| --- | --- |
| Note 0 | présence : `127` à l'init, `0` au shutdown |
| Note 1 | front de battement du leader (détecté sur le repli de `beat_distance`) |
| Note 2 | état `play` du leader |
| CC 0 | heartbeat, toutes les 500 ms |
| CC 20 / 21 | BPM de `[InternalClock]` en MSB/LSB, échelle ×100 (plage 20 → 163.83 BPM) |
| CC 22 | numéro de la platine leader, `0` si aucune |

Garde-fous : aucun BPM n'est publié si plusieurs platines se déclarent leader, si le leader n'a pas
de grille de temps, ou si la valeur sort des bornes — chaque cas est tracé une seule fois dans le
journal Mixxx plutôt qu'à chaque tick. Le heartbeat réémet périodiquement l'état complet (BPM, leader,
play) pour qu'un client qui démarre en retard se resynchronise sans redémarrer Mixxx.

> `MixetteClockConfig.js` mentionne un pendant côté sclang (`sc/MixetteClockConfig.scd`) : il vit dans
> un autre dépôt, les deux fichiers de réglages doivent rester cohérents.

---

## `mixxx_help/` — documentation et plan interactif

- `Xone-K3-mapping.html` — page autonome : schéma du K3, fiches par contrôle, mode édition des
  libellés, export XML et export PDF. Elle ne contient **aucune donnée par défaut** ; on y importe
  un ou plusieurs fichiers, qui fusionnent et persistent en `localStorage`.
- `manifeste-schema-commentaire.json` — le schéma du format de commentaire `mixette-k3-comment`.
- `MIXXX_K3_LEDS.md` — protocole SysEx, index de LED, contrat de documentation.
- `README.md` — mode d'emploi détaillé de la page.

### Le format de commentaire

Chaque geste est documenté par un objet JSON placé dans un commentaire XML du preset, à côté des
liaisons MIDI qu'il décrit :

```xml
<!-- {"physicalNumber":22,"control":"A-TONE","gesture":"press","modifiers":[],
     "action":"deck1.tone.toggle",
     "led":{"changes":[{"state":"tone_mode_active","color":"blue","brightness":"full"}]},
     "explanation":"Active ou désactive le mode tonalité de la platine 1."} -->
```

`physicalNumber` renvoie au numéro sur le schéma de la page HTML. `gesture` vaut `press`,
`double_press`, `long_press` ou `turn`. La page sait aussi lire un manifeste JSON simple, des
commentaires en prose, et son propre format d'export.

La documentation est générée depuis la source du pilote ; le dossier `mixxx/` contient uniquement
la paire de fichiers à installer dans Mixxx.

---

## Installation

Copier les fichiers d'un dossier (XML **et** JS ensemble) dans le répertoire des contrôleurs de Mixxx :

| Système | Chemin |
| --- | --- |
| Windows | `%LOCALAPPDATA%\Mixxx\controllers` |
| macOS | `~/Library/Application Support/Mixxx/controllers` |
| Linux | `~/.mixxx/controllers` |

Puis, dans Mixxx : *Préférences → Contrôleurs*, sélectionner le périphérique, choisir le preset et
l'activer. Pour `MixetteClock`, l'associer à un port MIDI virtuel de sortie plutôt qu'au K3.

Après modification d'un mapping, recharger **le JS et le XML ensemble** (désactiver puis réactiver
le preset) et vérifier le journal Mixxx : le pilote y trace ses changements de mode, l'horloge y
trace son heartbeat et ses rejets.

## À savoir

- `MIXXX_K3_LEDS.md` décrit une chaîne de construction (`api/k3-mixxx-pilot.js` → `exports/…`) qui
  n'est pas dans ce dépôt : seul le fichier exporté y figure. Le JS est minifié sur quelques lignes
  très longues, ce qui est la conséquence de cette chaîne et non un choix d'édition manuelle.
- Le pilote K3 est en cours de mapping : des fonctions peuvent exister dans le JS sans liaison dans
  le XML, ou l'inverse. Le lien « N liaisons MIDI brutes » de la page HTML sert précisément à
  repérer les liaisons pas encore documentées.
- Le chargement par nom de fichier dans la page HTML exige un serveur web ; en double-clic, seul
  « Importer un fichier… » fonctionne.
