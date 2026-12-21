# Xone K3 pour Mixxx — version actuelle et sources

La version actuelle pilote **quatre platines**, une par colonne, sur le canal
MIDI 1. Le [README principal](../README.md) explique l’ensemble du travail,
les commandes, l’installation, TimoxVasio, les validations et le travail restant.

**Ouvrir la [notice actuelle](Xone-K3-mapping.html).** Le point d’entrée redirige
vers la notice quatre platines ; il ne charge plus l’ancienne aide deux platines.

## Preset courant

Dans Mixxx : **Mixette K3 — ESSAI CUE quatre platines**.
Son nom a été conservé, mais il comprend maintenant CUE, Play/Pause, Sync,
Load, navigation, boucles, tonalité, EQ, casque et faders volume/vitesse.
SHIFT + bouton supérieur de rangée 2 force le retour au volume avec reprise
de position. Aucun déplacement de lecture par scrubbing n’est implémenté.

| Source | Rôle |
| --- | --- |
| [cue-trial/Mixette-K3-CUE-4.js](cue-trial/Mixette-K3-CUE-4.js) | Comportement des commandes |
| [cue-trial/build.py](cue-trial/build.py) | Liaisons MIDI et descriptions ; génère XML, manifeste et notice |
| [cue-trial/README.md](cue-trial/README.md) | Détails des gestes, du déploiement et du protocole MIDI |
| [cue-trial/VALIDATION_REELLE.md](cue-trial/VALIDATION_REELLE.md) | Résultats réels et limites des essais |
| [help/viewer-template.html](help/viewer-template.html) | Source commune du visualiseur |
| [manifeste-schema-commentaire.json](manifeste-schema-commentaire.json) | Contrat des fiches de gestes |
| [skins/LateNight1234](skins/LateNight1234/README.md) | Affichage du mélangeur dans l’ordre 1–2–3–4 |
| [MIXXX_K3_MIDI_REFERENCE.md](MIXXX_K3_MIDI_REFERENCE.md) | Référence des exports/captures, incluant l’historique |

La source matérielle commune est [maptrakktor.xml](../xone_editor/maptrakktor.xml).
Les repères sur le dessin ne sont pas les notes ou les CC. Pour les encodeurs
supérieurs, les poussoirs sont notes **52–55**, et les quatre faders sont
CC **16–19** de gauche à droite.

## Construire, livrer et vérifier

Depuis la racine du dépôt, avec Python et Node.js :

```powershell
python mixxx/cue-trial/build.py
python mixxx/cue-trial/build.py --deliver
python mixxx/tools/skin_order.py --install
```

Le preset courant livre huit fichiers, avec sauvegarde et vérification des octets.
Les ajouts de liaisons XML nécessitent une reprise du preset dans Mixxx après copie.
Pour une correction du JS sans changement des liaisons :

```powershell
python mixxx/cue-trial/build.py --hot-reload
```

Le contrôle du XML empêche une livraison à chaud de nouvelles liaisons. Mixxx
recharge automatiquement le JS : pas de débranchement ni de désactivation répétée.
Les modes et sélections privés sont réinitialisés lors de ce rechargement.

```powershell
node --test mixxx/cue-trial/tests/cue.test.cjs mixxx/tests/mapping-help.test.cjs mixxx/tests/viewer.test.cjs
python -m unittest discover -s mixxx/cue-trial/tests -v
python -m unittest discover -s mixxx/tests -v
npx.cmd --yes --package typescript tsc --project mixxx/cue-trial/jsconfig.json
python mixxx/cue-trial/remote.py query
```

La dernière commande suppose les routes TimoxVasio Gr 1/Gr 5 déjà configurées.
Elle lit l’état réel dans Mixxx, sans piloter ses préférences. Les essais MIDI,
les tests simulés et les validations physiques sont distingués dans le rapport.

## Notice : source et consultation

Le visualiseur présente les 52 repères, une recherche, une lecture agrandie,
les gestes SHIFT, une navigation entre résultats et un affichage mobile.
Ses données viennent du mapping livré ; les commandes non affectées sont indiquées.

Modifier une fonction impose de modifier sa description dans le générateur et
de reconstruire. Ne pas éditer directement les HTML générés. Les modifications
de libellés faites dans le navigateur ne changent pas le preset ; l’export XML
du visualiseur est un document d’aide, pas un mapping exécutable.

Les conventions des [modificateurs](docs/MODIFIERS_MIXXX.md) distinguent SHIFT
maintenu, mode persistant et couche matérielle. Un champ documentaire SHIFT ne
crée pas à lui seul un comportement dans le JavaScript.

## Ancien preset deux platines

Il est conservé pour consultation et retour arrière, séparément du preset courant :

- `Mixette-K3.mixxx-pilot_2026-11-04_v1.midi.xml` et `Mixette-K3.mixxx-pilot.js` ;
- [notice ARCHIVE deux platines](Xone-K3-mapping-deux-platines.html) ;
- [état des lieux initial](docs/ETAT_DES_LIEUX.md), [plan historique](docs/PLAN.md)
  et [contrat LED historique](MIXXX_K3_LEDS.md).

Ses anciens modes A-SCRUB, B-TONE, FX et ses gestes ne décrivent pas le preset actuel.
Sa chaîne `python mixxx/tools/workflow.py build` génère sa propre aide historique
et ne remplace plus le point d’entrée quatre platines. Son paquet contient sept
fichiers ; ce nombre ne concerne pas la livraison actuelle à huit fichiers.

Les noms XML/JS historiques sont conservés pour compatibilité. Les autres
contrôleurs et presets d’horloge ne doivent pas être modifiés lors d’un changement
du mapping K3. Voir [AGENTS.md](AGENTS.md) pour les consignes de travail.
