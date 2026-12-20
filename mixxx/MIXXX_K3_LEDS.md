# Gestion des LED du Xone:K3 dans Mixxx

## Source du comportement

Le comportement est dans `mixxx/Mixette-K3.mixxx-pilot.js`. Le XML déclare les contrôles MIDI et leurs commentaires structurés. Le HTML est uniquement le schéma d'aide.

## Retour LED

Le mapping utilise `midi.sendShortMsg` avec le Note On affecté au contrôle : vélocité `127` allume la LED en mode REMOTE, vélocité `0` l'éteint. La couleur allumée reste celle configurée dans Xone Editor ; le mapping n'impose aucune couleur.

| Fonction | Platine 1 | Platine 2 |
| --- | ---: | ---: |
| LED du bouton Tone (Note) | 36 | 39 |
| LED de l'encodeur LOOP/Tone (Note) | 52 | 55 |
| LED H1 / scrubbing (Note) | 37 | 38 |

En mode Tone actif, les deux LED de la platine correspondante sont allumées. Hors mode Tone, elles sont éteintes. Les encodeurs reviennent alors à leur fonction loop.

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

Le manifeste de format impose cette structure. Les couleurs sont descriptives ; le script pilote seulement l'état allumé/éteint.

## Vérification

Après modification, recharger ensemble le JavaScript et le XML dans Mixxx, puis contrôler physiquement que les LED du bouton Tone et de l'encodeur associé s'allument et s'éteignent à l'activation du mode.
