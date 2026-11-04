# Gestion des LED du Xone:K3 dans Mixxx

## Source du comportement

Le comportement est dans `api/k3-mixxx-pilot.js`, puis exporté dans `exports/Mixette-K3.mixxx-pilot.js`. Le XML ne contient que les contrôles MIDI et leurs commentaires. Le HTML n’est pas une source de code et ne doit pas être modifié.

## Protocole RGB

Le K3 reçoit les couleurs par SysEx RGB :

```text
F0 00 00 1A 50 15 00 0E index R G B luminosité F7
```

Les composantes RGB et la luminosité vont de `0` à `127`. Une LED éteinte utilise `R=0`, `G=0`, `B=0`, `luminosité=0`. Le pilote utilise `midi.sendSysexMsg`; il n’envoie pas de fausses couleurs par notes MIDI.

## Index utilisés par le pilote

| Fonction | Platine 1 | Platine 2 |
| --- | ---: | ---: |
| LED du bouton de tonalité | 12 | 15 |
| LED de l’encodeur LOOP/tonalité | 30 | 33 |
| LED H1 / scrubbing | 13 | 14 |

États actuellement prévus :

- mode tonalité actif : bleu vif (`0, 0, 127, 127`) sur le bouton et l’encodeur de la colonne correspondante ;
- mode tonalité inactif : extinction de ces deux LED ;
- mode LOOP actif hors tonalité : vert vif (`0, 127, 0, 127`) sur l’encodeur ;
- scrubbing actif : vert vif sur la LED H1 ; extinction à la sortie.

## Contrat de documentation

Les changements attendus sont décrits dans les commentaires JSON du XML avec `led.changes` :

```json
"led": {
  "changes": [
    {"state":"tone_mode_inactive","color":"unspecified","brightness":"off"},
    {"state":"tone_mode_active","color":"blue","brightness":"full"}
  ]
}
```

Le manifeste de format impose cette structure. Il n’y a pas de fallback note MIDI : si SysEx RGB n’est pas disponible, le pilote n’invente pas un autre protocole.

## Vérification

Après modification, recharger ensemble le JavaScript et le XML dans Mixxx. Vérifier dans le journal Mixxx que les changements de mode déclenchent les sorties SysEx, puis contrôler physiquement les LED du bouton et de l’encodeur concernés.
