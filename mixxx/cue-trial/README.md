# Essai CUE quatre platines — Mixxx 2.4+

Preset distinct : **Mixette K3 — ESSAI CUE quatre platines**. Configuration matérielle :
`xone_editor/maptrakktor.xml`, chargée par l’utilisateur, canal MIDI 1, couche Base.
Colonnes de gauche à droite : platines Mixxx 1, 2, 3 et 4. Activer quatre platines
dans Mixxx et sélectionner ce preset pour le K3, à la place du preset principal.

## Gestes à essayer sur la première rangée de la grille

| Geste CUE | Action |
| --- | --- |
| Court sans SHIFT | Pose un hotcue normal au point du premier appui ; action différée de 300 ms après relâchement |
| Long, 600 ms | Supprime le dernier CUE posé ou sélectionné par ce bouton |
| Double sans SHIFT | Va au CUE suivant |
| SHIFT maintenu + double | Va au CUE précédent |

Second appui commencé dans les 300 ms suivant le premier relâchement. SHIFT doit
être maintenu pendant les deux appuis pour reculer. Court avec SHIFT : aucune action.
Un appui long remplace toute action de clic et n’enchaîne pas de création au relâchement.
Chaque platine possède ses propres temporisations et sa propre sélection.

Les CUE parcourus sont les hotcues normaux numérotés 1–36, triés par position dans
le morceau ; les boucles sauvegardées sont ignorées. La liste ne reboucle pas.
Navigation conserve lecture/pause. La navigation part du dernier CUE sélectionné
avec ce bouton ; sans sélection, elle part de la position de lecture au premier appui.
Un appui court utilise le premier slot libre et n’écrase jamais un hotcue ou une boucle.
Sans place libre, aucune création. Les marqueurs CUE principal, intro/outro et boucle
ne font pas partie de cette navigation. Aucun CUE n’est supprimé sans sélection
préalable par le bouton ; une sélection déplacée ou supprimée extérieurement est invalidée.

Le changement de piste, la réception du bouton LAYER et le déchargement du preset
annulent les actions différées. Relâcher CUE avant de changer de couche ; l’émission
du bouton LAYER et les transitions réelles restent à confirmer sur le matériel.

## Autres commandes de cet essai

- Grille rangée 2 : Play/Pause, SHIFT sans effet.
- Grille rangée 3 : bascule Sync ; SHIFT + appui : bascule leader.
- Grille rangée 4 : Load, refusé si la platine joue déjà.
- Encodeur inférieur gauche : dossiers, appui déplier/replier.
- Encodeur inférieur droit : pistes, appui agrandir/réduire le navigateur.
- SHIFT est reconnu dans les trois couches, mais la grille et la navigation de
  cet essai ne sont affectées que dans la couche Base.

La partie supérieure, les faders, les effets et la couche Hotcues ne sont pas
transposés dans cet essai ciblé. Aucun retour LED logiciel n’est ajouté ; les
couleurs matérielles ne prouvent pas l’état des CUE. L’aide HTML décrit les 52 positions.

## Construire et installer

Depuis la racine du dépôt :

```powershell
node --test mixxx/cue-trial/tests/cue.test.cjs
python mixxx/cue-trial/build.py
```

Contrôleur K3 désactivé dans Mixxx pendant la copie :

```powershell
python mixxx/cue-trial/build.py --deliver
```

La commande reconstruit les sept fichiers, utilise la sauvegarde et la comparaison
des octets du workflow existant et conserve les fichiers du preset principal.
Puis choisir le preset d’essai et réactiver le contrôleur. Pour revenir en arrière,
sélectionner le preset principal. Ne pas activer les deux mappings sur le même port.

Commencer sur un morceau de test : la création et la suppression de hotcues
modifient les marqueurs enregistrés dans la bibliothèque Mixxx.

Référence : [commandes Mixxx](https://manual.mixxx.org/2.5/en/chapters/appendix/mixxx_controls),
`hotcue_X_setcue`, `hotcue_X_type`, `hotcue_X_position`, `hotcue_X_goto`, `hotcue_X_clear`.
Les tests utilisent un moteur simulé ; ils ne prouvent pas le comportement dans
Mixxx ou la réception du K3. L’accès automatisé à la fenêtre Mixxx est indisponible.

## Vérification de l’API installée

Le [billet Mixxx sur les déclarations de l’API contrôleur](https://mixxx.org/news/2024-08-18-controller-api-declartions/)
décrit l’API JavaScript interne, pas un serveur de commande distant. Le preset
utilise cette API une fois sélectionné et activé dans Mixxx. `jsconfig.json`
référence les déclarations présentes dans l’installation Windows de cette machine.

```powershell
npx --yes --package typescript tsc --project mixxx/cue-trial/jsconfig.json
```

Ce contrôle valide les appels déclarés sans exécuter Mixxx. Il ne valide pas les
messages réellement reçus, les temps de réaction ni les effets des commandes sur
un morceau. Les noms de contrôles construits dynamiquement restent couverts par
les tests et la documentation des contrôles. Aucun pont de commande réseau ajouté.

## Ports MIDI pour l’interaction de l’agent

La paire Windows MIDI Services « Codex Mixxx Agent ↔ Codex Mixxx TimoxVasio »
a été supprimée à la demande de l’utilisateur, ainsi que son enregistrement
persistant. Son absence a été vérifiée dans `midi loopback list` et
`midi enumerate endpoints`. Aucun routage n’avait été ajouté ni message de test
envoyé. Les autres ports restent inchangés. Le transport et le retour d’état
pour l’interaction de l’agent ne sont pas configurés.
