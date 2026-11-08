# MiniLab mkII · repères Mixxx — mode d'emploi

## Contenu du dossier

- `MiniLab-mkII-mapping.html` — la page elle-même (autonome, ouvrez-la dans un navigateur).
- `check_mapping.py` — le validateur du mapping, utilisable sans brancher le contrôleur.

Le preset et son contrat MCC sont dans [`../minilab/`](../minilab/).

## Usage

La page ne contient **aucune donnée par défaut**. Au premier chargement elle affiche
« Aucun fichier chargé » : le plan est là, mais les 39 repères sont vides.

Deux façons de charger des commandes :

- **Importer un fichier…** — ouvre le sélecteur de fichier de votre système, fonctionne partout
  (y compris en ouvrant le HTML en double-clic). Sélection multiple acceptée.
- **Charger** (champ « nom-fichier.xml (même dossier) ») — récupère un fichier par son nom.
  Ne fonctionne que si la page est servie par un serveur web, par restriction du navigateur.
  Depuis la racine du dépôt :

  ```sh
  python -m http.server 8000
  # puis http://localhost:8000/minilab_help/MiniLab-mkII-mapping.html
  # et dans le champ : ../minilab/Mixette-MiniLab-mkII.midi.xml
  ```

Chaque import **s'ajoute** aux données déjà chargées — fusion, pas remplacement — et réimporter
deux fois le même fichier n'ajoute rien. Les données sont conservées dans le navigateur
(`localStorage`) : un rafraîchissement ne les efface pas. Le lien **vider** sous « Source » repart
à zéro.

Cliquer un repère du plan met en évidence sa fiche et l'amène à l'écran.

**Mode édition** : « Modifier les libellés » rend chaque ligne cliquable. On y change le libellé du
contrôle, le texte, le type de geste (qui fixe l'icône) et les indicateurs SHIFT / LED.
**Exporter le XML** télécharge l'état courant, modifications comprises ; **Exporter en PDF**
imprime la page en paysage.

## Le plan et sa numérotation

Les numéros du schéma sont la clé entre la page, le XML et la documentation. Ils ne changent pas.

| Numéros | Contrôles |
| --- | --- |
| 1-8 | encodeurs de la rangée haute (platine 1) |
| 9-16 | encodeurs de la rangée basse (platine 2) |
| 17 | clic de l'encodeur 1 — le SHIFT logiciel |
| 18 | clic de l'encodeur 9 — charger / ouvrir |
| 19-26 | pads en banque 1 (hotcues) |
| 27-34 | pads en banque 2 (transport) |
| 35-36 | rubans pitch et modulation |
| 37-38 | bouton de banque et Shift **matériels** |
| 39 | clavier 25 touches |

Les pads portent deux numéros parce qu'un même pad physique envoie une note différente selon la
banque. Les repères 37, 38 et 39 figurent sur le plan **sans liaison MIDI** : ils sont là pour
qu'on sache pourquoi ils n'en ont pas — les deux boutons sont traités en interne par le MiniLab et
n'émettent rien, le clavier est délibérément laissé sur le canal 2.

## Formats de fichier reconnus

La page détecte le format toute seule. Les quatre sont lus par le même pipeline et produisent les
mêmes fiches.

### 1. Commentaire JSON dans un XML — le format de référence

Un objet JSON complet par commentaire, n'importe où dans un vrai preset Mixxx :

```xml
<!-- {"physicalNumber":17,"control":"ENC-1-PUSH","gesture":"press","modifiers":[],
     "action":"modifier.shift","explanation":"Maintenir pour les fonctions secondaires."} -->
```

Champs : `physicalNumber` (obligatoire), `control`, `gesture`, `modifiers`, `action`,
`explanation`, et optionnellement `led`. `gesture` vaut `press`, `double_press`, `long_press` ou
`turn` ; `modifiers` vaut `["SHIFT"]` ou `[]`. C'est le même format que celui du K3, décrit par
[`../mixxx_help/manifeste-schema-commentaire.json`](../mixxx_help/manifeste-schema-commentaire.json) —
un champ `device` facultatif permet de distinguer les appareils sans rien casser.

### 2. Manifeste JSON simple

```json
{ "controls": [
  { "physicalNumber": 1, "control": "ENC-1", "gesture": "turn", "modifiers": [], "explanation": "…" }
] }
```

### 3. Commentaire en prose

`3 / ENC-C : rotation = longueur de boucle ; double appui = LOOP platine 2` — la page extrait le
numéro, le libellé, et une ligne par clause séparée par `;`, en devinant le geste et le SHIFT par
mots-clés. Moins fiable que le format structuré : à n'utiliser que si le fichier n'a pas de
commentaires JSON.

### 4. XML exporté par la page

`<control physicalNumber="1" control="ENC-1" gesture="turn" modifiers="SHIFT" led="true">texte</control>`
— relu à l'identique. L'aller-retour export → réimport est vérifié : il ne perd rien.

## Liaisons MIDI sans commentaire

Un preset ne commente pas forcément toutes ses liaisons. Celles qui ne correspondent à aucun
commentaire restent invisibles des fiches, mais rien n'est perdu : le lien **« N liaisons MIDI
brutes »** sous « Source » ouvre la liste complète (clé, status, midino) pour les retrouver et
leur écrire un commentaire dans le fichier source.

## Valider le mapping

```sh
python check_mapping.py
```

Vérifie que le XML parse, que chaque `key` pointe vers une fonction réellement définie dans le JS,
qu'aucun couple status/midino n'est lié deux fois, que les numéros du XML sont bien ceux de la
table `MixetteMiniLab.MIDI`, et que les 39 numéros physiques ont tous un commentaire. Ce qui exige
le matériel — que le MiniLab envoie effectivement ces numéros — n'est pas testé ici : voir
[`../minilab/MCC-PRESET.md`](../minilab/MCC-PRESET.md).
