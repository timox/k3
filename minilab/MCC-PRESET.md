# Preset MIDI Control Center — MiniLab mkII pour Mixxx

Le preset MCC et le mapping Mixxx sont **les deux faces d'un même contrat**. On fige le preset
selon la table ci-dessous, on charge le preset Mixxx correspondant — aucune capture, aucune
collision, aucune surprise. Si un numéro doit bouger, il bouge **des deux côtés** : dans ce
document, dans `MixetteMiniLab.MIDI` en tête du JS, et dans le XML. `check_mapping.py` vérifie
que les trois restent d'accord.

## 1. La table

Tout sur **canal 1**, sauf le clavier. Les ids sont ceux affichés par MCC quand on sélectionne
un contrôle ; ils sont rappelés parce que l'ordre des encodeurs dans le fichier de preset ne
suit pas l'ordre physique.

| Contrôle physique | id MCC | Option MCC | Canal | Numéro |
| --- | ---: | --- | ---: | ---: |
| Encodeur 1 | 48 | Control · **Relative #1** | 1 | CC 102 |
| Encodeur 2 | 1 | Control · Relative #1 | 1 | CC 103 |
| Encodeur 3 | 2 | Control · Relative #1 | 1 | CC 104 |
| Encodeur 4 | 9 | Control · Relative #1 | 1 | CC 105 |
| Encodeur 5 | 11 | Control · Relative #1 | 1 | CC 106 |
| Encodeur 6 | 12 | Control · Relative #1 | 1 | CC 107 |
| Encodeur 7 | 13 | Control · Relative #1 | 1 | CC 108 |
| Encodeur 8 | 14 | Control · Relative #1 | 1 | CC 109 |
| Encodeur 9 | 51 | Control · Relative #1 | 1 | CC 110 |
| Encodeur 10 | 3 | Control · Relative #1 | 1 | CC 111 |
| Encodeur 11 | 4 | Control · Relative #1 | 1 | CC 112 |
| Encodeur 12 | 10 | Control · Relative #1 | 1 | CC 113 |
| Encodeur 13 | 5 | Control · Relative #1 | 1 | CC 114 |
| Encodeur 14 | 6 | Control · Relative #1 | 1 | CC 115 |
| Encodeur 15 | 7 | Control · Relative #1 | 1 | CC 116 |
| Encodeur 16 | 8 | Control · Relative #1 | 1 | CC 117 |
| **Clic encodeur 1** | 49 | Switched control · **Gate** | 1 | CC 118 |
| **Clic encodeur 9** | 52 | Switched control · Gate | 1 | CC 119 |
| Pads banque 1 (1-8) | 112-119 | Note · **Gate** | 1 | Notes 36-43 |
| Pads banque 2 (9-16) | 120-127 | Note · Gate | 1 | Notes 44-51 |
| Ruban de modulation | 64 | Control | 1 | CC 1 |
| Ruban de pitch | 65 | Pitch Bend | 1 | — |
| Clavier 25 touches | — | Note | **2** | — |

Puis **Store To** vers une mémoire du MiniLab.

### Pourquoi ces choix

**CC 102-119** — la plage 102-119 est libre dans la spec MIDI : ni bank select, ni data entry,
ni channel mode. Aucun risque qu'un autre logiciel ou qu'un réglage global interprète ces
messages à notre place.

**Relative #1** — chaque cran envoie `64 + delta` (65 = +1, 63 = −1). Le JS lit la valeur
courante du paramètre dans Mixxx, la décale et la réécrit : l'accumulateur, c'est Mixxx. Un
encodeur sans fin n'a pas de position physique, donc le soft-takeover absolu reviendrait à
rattraper une valeur à l'aveugle ; en relatif le problème n'existe pas, et un réglage changé à
la souris est pris en compte au cran suivant.

**Gate** sur les clics et les pads — on a besoin de l'appui *et* du relâché : le SHIFT est un
maintien, et le pad CUE joue tant qu'il est tenu. En mode Toggle, le relâché n'est pas émis.

**Clavier sur canal 2** — Mixxx n'écoute que le canal 1, donc les 25 touches ne déclenchent rien
par accident et restent utilisables par un autre logiciel pendant le mix.

### Le piège à ne pas rater

**Knob Acceleration = None.** Avec l'accélération, un cran rapide n'envoie plus `64 ± 1` mais un
delta amplifié de façon non linéaire : l'accumulation dérive et le réglage devient imprévisible.
C'est le même piège que celui documenté dans `mx666/docs/MAPPING.md`.

**Ne plus changer de preset en jouant.** Sur le MiniLab, **Shift + pad change de mémoire (1-8)**
et réaffecte d'un coup tous les CC et toutes les notes. Pendant le mix, n'utiliser que le bouton
**Pad 1-8 / 9-16**.

## 2. Couleurs de repos des pads

Réglées dans MCC, pas pilotées par Mixxx. Elles servent à distinguer les deux banques au coup
d'œil, puisque Mixxx ne sait pas laquelle est affichée.

| Pads | Rôle | Couleur suggérée |
| --- | --- | --- |
| Banque 1, rangée haute | hotcues platine 1 | bleu |
| Banque 1, rangée basse | hotcues platine 2 | cyan |
| Banque 2, rangée haute | transport platine 1 | vert |
| Banque 2, rangée basse | transport platine 2 | jaune |

## 3. LED pilotées — non vérifié

Le pilote sait envoyer une trame SysEx Arturia pour changer la couleur d'un pad en direct :

```text
F0 00 20 6B 7F 42 02 00 10 <pad> <couleur> F7
```

`<pad>` va de `0x70` à `0x7F`. `<couleur>` est un masque de bits : bit 0 = rouge, bit 2 = vert,
bit 4 = bleu — d'où `0x00` éteint, `0x01` rouge, `0x04` vert, `0x05` jaune, `0x10` bleu,
`0x11` magenta, `0x14` cyan, `0x7F` blanc.

**Cette trame n'a pas été vérifiée sur l'appareil**, donc `MixetteMiniLab.padLeds` vaut `false`
et le mapping fonctionne entièrement sans elle. Pour la valider :

1. mettre `MixetteMiniLab.padLeds = true` en tête du JS ;
2. recharger le preset dans Mixxx (décocher puis recocher) ;
3. au démarrage, `init` éteint les seize pads — si les couleurs de repos MCC disparaissent,
   la trame est bonne ;
4. si rien ne change, remettre `false`. **Ne pas chercher un protocole de repli** : s'il n'y a
   pas de SysEx, il n'y a pas de LED pilotées, point — c'est la règle posée par
   `mixxx_help/MIXXX_K3_LEDS.md` et elle vaut ici aussi.

## 4. Ruban de pitch

Volontairement **non assigné** : le tempo se règle à l'encodeur de la colonne 7, et le ruban
revient au centre dès qu'on le lâche, ce qui en fait un mauvais réglage persistant.

Si tu veux lui donner une fonction plus tard, attention : le Pitch Bend occupe deux octets de
données et Mixxx compare `midino` au **premier** octet, qui est le LSB et varie en continu. Une
liaison `<status>0xE0</status><midino>0x00</midino>` n'attraperait qu'une fraction des messages.
Deux sorties propres : soit passer le ruban en **Control / CC** dans MCC et le lier comme un CC
ordinaire, soit garder le Pitch Bend et le traiter par une liaison dédiée au statut seul. La
première est la plus simple et c'est celle que je recommande.

## 5. Vérifier

```sh
python ../minilab_help/check_mapping.py
```

Contrôle le XML, les fonctions JS, les doublons de liaison, la cohérence avec la table
`MixetteMiniLab.MIDI` et la couverture des numéros physiques. Ce qui demande le matériel —
que le MiniLab envoie bien ces numéros — se vérifie en branchant le contrôleur et en lisant le
journal de Mixxx, ou avec `midi_dump.py` du dépôt `td333`.
