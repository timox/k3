# LateNight1234

Variante de LateNight pour afficher les voies du mélangeur quatre platines
de gauche à droite **1, 2, 3, 4**, comme les colonnes du mapping K3.
Le LateNight fourni avec Mixxx affiche ces voies en **3, 1, 2, 4** pour placer
les deux platines principales au centre. Le mapping MIDI reste 1, 2, 3, 4.

## Fichiers du thème

- `skin.xml` : entrée de la variante ; redirige le mélangeur et la bande des formes d’onde.
- `mixer.xml` : redirige seulement le mélangeur quatre platines.
- `mixer/mixer_4decks.xml` : réordonne les quatre voies complètes, avec leurs
  faders, EQ, casque, indicateurs et styles de crossfader associés.

Les autres ressources restent celles du LateNight installé dans Mixxx.
Il faut donc conserver ce thème de base. Les panneaux de platines entourent le mélangeur comme dans LateNight.
Dans la bande supérieure, `waveforms_container.xml` place les formes d’onde
défilantes les unes sous les autres, dans l’ordre **1, 2, 3, 4 de haut en bas**. En mode deux platines,
seules les formes d’onde 1 et 2 sont visibles.

Les redirections utilisent `skin:` pour les fichiers de cette variante
personnelle ; `skins:LateNight/…` reste réservé aux ressources du thème officiel.
La première installation utilisait `skins:LateNight1234/…`, que Mixxx ne résolvait
pas dans le dossier utilisateur : le journal signalait un mélangeur introuvable.
Ces références ont été corrigées, et le test vérifie l’emploi de `skin:`.

Ces quatre XML sont générés depuis le LateNight installé et suivis dans Git.
Depuis la racine du dépôt, sous Windows :

```powershell
python mixxx/tools/skin_order.py
python mixxx/tools/skin_order.py --install
```

La génération vérifie l’ordre initial et refuse une structure inattendue.
L’installation copie les quatre XML dans `%LOCALAPPDATA%/Mixxx/skins/LateNight1234`
et vérifie les octets. Une version personnelle déjà présente est sauvegardée
dans `%LOCALAPPDATA%/Mixxx/K3-backups/skin-…` avant remplacement.
Le thème officiel et les presets MIDI ne sont pas modifiés.

Dans Mixxx, choisir **Options → Préférences → Interface → Habillage →
LateNight1234**, puis **Appliquer**. Si la variante n’apparaît pas encore,
relancer Mixxx pour actualiser la liste. Pour revenir à l’affichage précédent,
sélectionner LateNight. Voir les [instructions officielles sur les thèmes](https://github.com/mixxxdj/mixxx/wiki/Creating-Skins).

## Vérification

Test automatisé : ordre 1–2–3–4, conservation des styles attachés à chaque
voie, références vers les deux fichiers remplacés, original inchangé et
rejet d’une structure différente. Les quatre XML installés sont valides et
leurs références de modèles sont résolues. Après correction des chemins,
le journal du 21 décembre 2026 confirme le chargement de LateNight1234 sans
nouvelle erreur de modèle sur ce chargement. L’utilisateur a ensuite indiqué
que l’affichage semblait correct. Les mappings MIDI restent inchangés.

## Origine et licence

Dérivé de **LateNight**, fourni par [Mixxx](https://mixxx.org/), de jus,
Owen Williams et ronso0 ; crédits originaux conservés dans `skin.xml`.
Modification de cette variante : ordre des voies du mélangeur, titre et
redirections des deux modèles concernés.

Les XML dérivés conservent la licence
[Creative Commons Attribution–ShareAlike 3.0 Unported](https://creativecommons.org/licenses/by-sa/3.0/).
