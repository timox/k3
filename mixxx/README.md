# Xone:K3 pour Mixxx — point d’entrée

La [notice actuelle](Xone-K3-mapping.html) ouvre la version quatre platines.

La version quatre platines en cours d’essai se trouve dans
[cue-trial](cue-trial/README.md), avec sa [notice interactive agrandie](cue-trial/Xone-K3-CUE-4.html).
Elle comprend CUE, transport, boucle/tonalité, EQ, casque et faders volume/vitesse
avec reprise de position. La documentation ci-dessous concerne le preset historique deux platines.

Pour aligner les quatre voies affichées sur le K3, la variante
[LateNight1234](skins/LateNight1234/README.md) fournit le mélangeur en ordre
1–2–3–4, avec ses trois modèles XML suivis dans Git. Le thème officiel reste disponible.

Ce dossier rassemble les sources du mapping deux platines et sa chaîne de livraison.
Commencer par [l’état des lieux](docs/ETAT_DES_LIEUX.md) avant de modifier les gestes.

## Où intervenir

| Fichier / dossier | Rôle | Édition |
| --- | --- | --- |
| `Mixette-K3.mixxx-pilot_2026-11-04_v1.midi.xml` | Liaisons MIDI et commentaires JSON des gestes | Source principale des affectations et de l’aide |
| `Mixette-K3.mixxx-pilot.js` | Comportement des callbacks Mixxx | Source du comportement ; dernière définition d’une fonction prioritaire |
| `Xone-K3-mapping-deux-platines.html` | Aide complète préchargée, générée par build | Ouvrir directement ; ne pas éditer les affectations ici |
| `help/viewer-template.html` | Modèle du visualiseur et ressources embarquées | Infrastructure de l’aide uniquement |
| `manifeste-schema-commentaire.json` | Contrat documentaire, version 3 | Format des commentaires ; ce n’est pas une liste de gestes |
| `MIXXX_K3_MIDI_REFERENCE.md` | Exports et captures MIDI déjà rapportées | Compléter après observation matérielle |
| `MIXXX_K3_LEDS.md` | Contrat LED actuel | Mettre à jour si le protocole change |
| `tools/workflow.py` | Validation, génération et livraison | Outil Python standard + Node.js |
| `tests/` | Vérification de la chaîne | Tests Python unittest |
| `docs/` | État des lieux et plan de remise en ordre | Documentation du projet |
| `build/` | Livraison complète générée, ignorée par Git | Ne jamais éditer |
| `../xone_editor/` | Deux exports pour Xone Controller Editor | Configuration matérielle distincte du preset Mixxx |

Les noms XML/JS historiques sont conservés pour la compatibilité avec Mixxx.
Les presets d’horloge et les autres contrôleurs restent hors de ce périmètre.

## Commandes depuis k3/mixxx

Prérequis : Python 3.10+ et Node.js dans PATH. Aucune dépendance à installer.

```powershell
python -m unittest discover -s tests -v
node --test tests/mapping-help.test.cjs
python tools/workflow.py check
python tools/workflow.py build
```

`check` vérifie le XML, les commentaires selon le contrat, les doublons MIDI,
la déclaration du script et la présence de tous les callbacks, init et shutdown.
Il refuse aussi toute liaison sans fiche et tout contrôle absent de l’inventaire
des 52 repères. Il évalue uniquement les déclarations JS ; il n’appelle pas le moteur Mixxx.
`build` fait les mêmes vérifications et génère :

- la paire XML + JS ;
- `Xone-K3-mapping-deux-platines.html`, avec le XML de cette livraison intégré et chargé automatiquement ;
- `K3-controls.json`, manifeste des commentaires, liaisons et liaisons sans fiche ;
- `K3-coverage.md`, liste explicite des callbacks restant à documenter ;
- le contrat `manifeste-schema-commentaire.json` ;
- `K3-release.json`, empreintes SHA-256 des six autres fichiers.

Ouvrir **Xone-K3-mapping-deux-platines.html** par double-clic. La même aide est aussi dans build.
Elle fonctionne sans serveur, se recharge depuis le XML intégré et peut défiler
pour afficher tous les gestes. Le modèle est isolé dans help/viewer-template.html.
Les fiches sont maintenant affichées en 16 px, avec une lecture agrandie en
18 px au clic sur une fiche ou un repère. La recherche accepte une commande,
un texte, SHIFT ou `#22` ; Précédent/Suivant parcourt les repères filtrés.
La présentation s’adapte aux petits écrans et les fiches sont accessibles au clavier.
L’aide générée reprend le XML livré à chaque ouverture et ignore les imports
conservés précédemment dans le navigateur. Les imports manuels restent possibles
pendant la consultation. La liste brute affiche toutes les 84 liaisons.

## Modifier un geste

1. Identifier son repère physique et son message MIDI dans la référence et l’export
   Xone. Si nécessaire, capturer le message ; ne pas deviner une note ou un canal.
2. Modifier la liaison XML et/ou le callback JS nécessaire.
3. Modifier au même moment le commentaire JSON du geste dans le XML, y compris
   bindings, explication, modificateurs et états LED. Une fiche par geste.
4. Lancer les tests et build. Lire le rapport de couverture et ouvrir l’aide.
5. Désactiver le contrôleur dans Mixxx pendant la copie, livrer, puis le réactiver
   dans Préférences → Contrôleurs. Tester le geste et ses LED physiquement.

Exemple de commentaire accepté :

```xml
<!-- {"physicalNumber":22,"control":"A-TONE","gesture":"press","modifiers":[],"bindings":["MixetteK3Pilot.pad1_0"],"action":"deck1.tone.toggle","explanation":"Bascule le mode tonalité de la platine 1."} -->
```

`gesture` : press, double_press, long_press, turn, move (fader). `modifiers` : [] ou ["SHIFT"].
Ce champ décrit une condition pour l’aide ; le JavaScript doit l’implémenter.
`["SHIFT"]` exige SHIFT maintenu ; `[]` n’exige aucun état SHIFT et ne signifie
pas « SHIFT relâché ». Les modes Tone/FX et les couches matérielles sont distincts.
Voir [la convention complète et les projets étudiés](docs/MODIFIERS_MIXXX.md).
`bindings` contient les clés exactes du XML : une référence absente bloque la livraison.
Pour les LED, utiliser `led.changes` comme dans les commentaires existants.
Les couleurs décrivent la configuration Xone ; le script actuel allume ou éteint les LED.

L’aide complète couvre **53 callbacks / 84 liaisons MIDI**, en **82 fiches de gestes**,
réparties sur **52 repères physiques**. SHIFT, modes, appuis et rotations sont décrits
séparément. Cinq contrôles sans liaison Mixxx sont explicitement marqués : 36 et 49–52.
Une fiche `mappingStatus: "unmapped"` a `bindings: []` ; une fiche affectée doit
référencer au moins un callback. Le contrôle automatique valide la structure et la
couverture ; les tests avec moteur simulé vérifient les principaux comportements.
Ils ne remplacent pas une vérification matérielle de chaque geste.

Le canal attendu est **MIDI 1** (status 0x90, 0x80 et 0xB0). Les repères ne sont
pas des notes MIDI. Les nouveaux repères 49–52 complètent les quatre positions
centrales omises dans le dessin initial ; voir la référence MIDI pour leur position.

Le mode édition du navigateur sert à préparer des libellés. Son export XML est
un document d’aide, **pas un preset Mixxx exécutable**. Reporter les changements
retenus dans les commentaires du preset source, puis reconstruire.

## Livrer dans Mixxx

```powershell
python tools/workflow.py deliver
```

Cette commande reconstruit toujours l’aide avant de copier les **sept fichiers** dans
`C:\Users\timo\AppData\Local\Mixxx\controllers` (via LOCALAPPDATA).
Elle sauvegarde les fichiers remplacés dans `C:\Users\timo\AppData\Local\Mixxx\K3-backups`
et compare les octets après copie. En cas d’erreur de copie, elle tente de restaurer
les fichiers précédents. Les autres presets ne sont pas modifiés.
Les sauvegardes sont hors du dossier controllers afin d’éviter leur détection comme presets.

Pour tester une destination isolée :

```powershell
python tools/workflow.py deliver --destination .\build\controllers-test
```

Ne pas copier seulement le JS : XML, JS et aide constituent une même livraison.
La copie n’active ni ne recharge automatiquement le contrôleur dans Mixxx.
La copie de plusieurs fichiers n’est pas atomique : garder le contrôleur désactivé
jusqu’à la fin. Pour revenir en arrière, contrôleur désactivé, restaurer les fichiers
sauvegardés ensemble ; retirer les nouveaux fichiers qui n’existaient pas auparavant.

## Documents complémentaires

- [État des lieux et projets GitHub consultés](docs/ETAT_DES_LIEUX.md)
- [Référence MIDI](MIXXX_K3_MIDI_REFERENCE.md)
- [Modifiers, SHIFT, modes et couches](docs/MODIFIERS_MIXXX.md)
- [Gestion des LED](MIXXX_K3_LEDS.md)
- [Consignes pour les prochaines interventions](AGENTS.md)
