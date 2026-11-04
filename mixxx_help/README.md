# Xone:K3 · repères Mixxx — mode d'emploi

## Contenu du dossier

- `Xone-K3-mapping.html` — la page elle-même (autonome, ouvrez-la dans un navigateur).
- `manifeste-schema-commentaire.json` — le schéma décrivant le format de commentaire reconnu (référence, pas à charger dans la page).
- `exemple-preset-avec-commentaires-json.xml` — un exemple de fichier chargeable (preset Mixxx réel + commentaires JSON).

## Usage

La page ne contient **aucune donnée par défaut**. Au premier chargement elle est vide ("Aucun fichier chargé").

Deux façons de charger des commandes :
- **Importer un fichier…** — ouvre le sélecteur de fichier de votre système, fonctionne partout (y compris en ouvrant le HTML en double-clic).
- **Charger** (champ "nom-fichier.xml (même dossier)") — récupère par son nom un fichier placé à côté du HTML (pratique pour naviguer entre plusieurs XML d'un même dossier). Ne fonctionne que si la page est servie par un serveur web (pas en double-clic local, par restriction du navigateur).

Chaque import s'ajoute aux données déjà chargées (fusion, pas de remplacement) — vous pouvez par exemple charger un manifeste puis un preset pour cumuler leurs informations. Les données chargées sont conservées dans le navigateur (localStorage) : un rafraîchissement ne les efface pas. Le lien **vider** sous "Source" repart à zéro.

**Mode édition** : le bouton "Modifier les libellés" permet de cliquer un repère (sur le schéma ou dans les fiches) pour éditer son libellé, son texte, son type de geste (fixe l'icône) et l'indicateur SHIFT/LED. **Exporter le XML** télécharge l'état courant (y compris vos modifications) dans le format commentaire décrit ci-dessous. **Exporter en PDF** imprime la page telle quelle (sur une seule feuille).

## Formats de fichier reconnus

La page détecte automatiquement le format du fichier importé :

### 1. JSON "manifeste" simple
```json
{ "controls": [
  { "physicalNumber": 1, "control": "ENC-A", "gesture": "double_press", "modifiers": [], "explanation": "…" }
] }
```
`gesture` : `press` · `double_press` · `long_press` · `turn`. `modifiers` : `["SHIFT"]` ou `[]`.

### 2. Commentaire JSON structuré dans un XML (format "mixette-k3-comment")
Un objet JSON complet par commentaire, n'importe où dans le fichier XML (y compris un vrai preset Mixxx `<MixxxControllerPreset>`) :
```xml
<!-- {"physicalNumber":22,"control":"A-TONE","gesture":"press","modifiers":[],"explanation":"Active ou désactive le mode tonalité.","led":{"changes":[{"state":"tone_mode_active","color":"blue","brightness":"full"}]}} -->
```
Champs reconnus : `physicalNumber` (obligatoire), `control`, `gesture`, `modifiers`, `explanation`, et optionnellement `led` — soit `{"changes":[{"state","color","brightness"}, …]}` (un état par ligne, le premier `brightness` ≠ "off" détermine l'icône LED affichée), soit l'ancienne forme `{"color","brightness","state"}`. C'est le format que produit aussi le bouton **Exporter le XML**. Le schéma complet est dans `manifeste-schema-commentaire.json`.

### 3. Commentaire "prose" (preset Mixxx réel, sans JSON)
Phrases libres du style `Encodeur 1 / ENC-A : double appui = LOOP platine 1 ; rotation = longueur de boucle.` — la page extrait numéro, libellé et une ligne par clause séparée par `;`, et devine le geste (rotation/appui/double appui/appui long) et SHIFT/LED par mots-clés. Moins fiable que le format structuré (texte libre) : utilisez-le seulement si le fichier n'a pas de commentaires JSON.

### 4. XML exporté par la page elle-même
`<control physicalNumber="1" control="ENC-A" gesture="turn" modifiers="SHIFT" led="true">texte</control>` — relu tel quel (c'est le format d'**Exporter le XML**).

## Liaisons MIDI sans commentaire

Un preset Mixxx réel ne commente pas forcément toutes ses liaisons `<control>`. Celles qui ne matchent aucun commentaire reconnu restent invisibles des fiches, mais rien n'est perdu : le lien "N liaisons MIDI brutes" (sous "Source") ouvre la liste complète (clé/status/midino) pour les retrouver et leur écrire un commentaire dans le fichier source.
