# État des lieux — 20 décembre 2026

Mise à jour matérielle : l’utilisateur a confirmé le chargement de
`../../xone_editor/maptrakktor.xml` sur le K3 le 20 décembre 2026. Cet export
devient la référence commune ; les autres exports sont dans
`../../xone_editor/archive/`. Les constats ci-dessous décrivent les étapes
précédentes ; le preset Mixxx n’a pas encore été adapté à cette référence.

## Inventaire vérifié

Le dépôt local a pour origine https://github.com/timox/k3.git. Le dossier mixxx
contenait sept fichiers : le preset XML, son JavaScript, un visualiseur HTML,
le contrat JSON, la référence MIDI et la note LED, plus le README.
Le XML comporte 84 liaisons vers 53 callbacks distincts, tous présents dans le JS.
Les status MIDI utilisés correspondent au canal 1. Six commentaires structurés
décrivent les repères 1, 2, 3, 4, 22 et 25. Ce sont six fiches, pas 84 gestes documentés.

Avant intervention, le XML, le JS et le HTML installés dans
`C:\Users\timo\AppData\Local\Mixxx\controllers` étaient identiques aux sources.
Le dossier contient aussi d'anciennes archives K3 et des presets d'horloge.
Ils ne sont pas inclus dans cette livraison et restent intacts.

Le README racine renvoie à un dossier mixxx_help absent et à une chaîne de
génération absente. La documentation locale fait désormais autorité pour ce
sous-projet ; le README racine n'a pas été modifié hors du périmètre de travail.

## Configuration du matériel

Les deux exports sont présents localement et dans le dossier GitHub
[xone_editor](https://github.com/timox/k3/tree/main/xone_editor) :

- `archive/mapXoneeditiork3.xml` : ancien export de base.
- `archive/mapXoneeditiork3-1et4blue.xml` : variante de couleur historique.

Les exports déclarent Xone Editor V1.0.1 r93882 et UnitVersion V1.0.4 r93846.
La comparaison XML révèle deux LEDColor passant de 1 à 7 et une différence de
bouton sélectionné dans l'éditeur (15 contre 32). Pas de changement d'affectation
MIDI entre ces deux exports. Ces métadonnées ne prouvent pas quel export est
actuellement chargé dans le K3. Ne pas importer automatiquement un export dans le matériel.

La référence MIDI existante rapporte des captures sur le canal 1 et interprète
Channel=16 comme le canal Global dans cet export. Les couches ambre et verte
restent partiellement observées. Aucune nouvelle capture matérielle n'a été faite.

## Fragilités constatées

1. Aucune commande ne validait et livrait ensemble mapping et aide.
2. Le visualiseur démarrait vide ou avec un ancien état localStorage. L'aide
   générée démarre maintenant avec le XML exact du livrable intégré, même hors ligne.
3. La branche d'import JSON structuré n'alimentait pas rawBindings : la liste des
   liaisons brutes disparaissait précisément avec notre format documentaire.
   La génération corrige cette branche sans remplacer le visualiseur.
4. Les commentaires n'avaient aucun lien vérifiable avec les callbacks. Le champ
   bindings établit maintenant ce lien. La couverture initiale est de 6/53 callbacks,
   avec 47 callbacks restant à documenter. Une fiche ne garantit pas la couverture
   de tous les modes conditionnels d'un callback.
5. Le JS contient des redéfinitions successives, notamment pad, selectorTurn,
   encoderTurn et hotcue. La dernière définition gagne. Plusieurs fonctionnalités
   annoncées dans le README racine ne correspondent donc pas nécessairement au
   comportement final routé par le XML. Aucune suppression ni réécriture du JS
   n'a été faite pendant cette phase de remise en ordre.
6. La page affiche 48 repères documentaires, alors que le matériel possède aussi
   des contrôles inférieurs non numérotés dans la référence locale. Leur repérage
   doit être convenu avant d'ajouter des fiches ; aucun numéro n'a été inventé.

## Références externes consultées

- [Preset officiel Mixxx K1/K2/K3](https://github.com/mixxxdj/mixxx/blob/main/res/controllers/Allen%20and%20Heath%20Xone%20K2.midi.xml) :
  liaison XML vers les scripts, configurations dépendantes du canal, indication
  de firmware K3 V1.0.4 r93846. Ses canaux et gestes ne sont pas ceux de notre preset.
- [myCatnip/mixxx-k3-myCatnip](https://github.com/myCatnip/mixxx-k3-myCatnip) :
  séparation des presets et du runtime partagé, documentation des contrôles,
  copie conjointe XML/JS et rechargement du contrôleur après modification.
  Son retour LED SysEx n'est pas transposé à notre retour Note On REMOTE.

Ces projets servent de repères de méthode. Aucun code tiers n'a été incorporé.

## Résultat attendu de cette phase

Une commande reconstruit le livrable complet, sauvegarde les fichiers remplacés,
les copie dans le répertoire utilisateur et vérifie leur contenu. L'aide, le
manifeste des gestes et le rapport de couverture proviennent du même XML.
Les tests automatiques ne prouvent ni le comportement dans Mixxx ni le retour
physique des LED : recharger le preset et tester le matériel reste nécessaire.

## Vérifications et livraison effectuées

- Six tests unittest réussis : génération réelle, modification d'un commentaire,
  empreintes du livrable, erreurs de contrat, callback absent, collision MIDI,
  sauvegarde, conservation d'un preset tiers et restauration après erreur simulée.
- Navigateur : six fiches préchargées, couverture 6/53 visible, image chargée,
  liste des 84 liaisons ouverte avec succès, aucune erreur du visualiseur détectée.
  Test réalisé via serveur local ; le protocole file est bloqué par l'outil de test.
- Comparaison avec HEAD : arbre XML exécutable identique hors commentaires,
  JavaScript inchangé ; `git diff --check` sans erreur.
- Sept fichiers livrés et comparés octet par octet dans le dossier utilisateur.
  La première sauvegarde de cette intervention est
  `C:\Users\timo\AppData\Local\Mixxx\K3-backups\20261220-221321-zw2zwa7b`.
  Une seconde livraison finale, après renforcement du contrat, a sa sauvegarde
  `20261220-221401-_pe6c63k` au même endroit.
- Aucun rechargement du contrôleur, aucune nouvelle capture MIDI ni vérification
  physique des LED effectués. Aucun commit ni push effectué.

## Rectification et aide complète

L’état initial ci-dessus décrit la situation avant la reconstruction de l’aide.
Le XML actuel comporte bien des liaisons pour les deux encodeurs inférieurs
(CC20/Note13 et CC21/Note14) : l’ancienne table MIDI et la réponse les indiquant
non mappés étaient erronées. Elles sont corrigées ; aucune liaison n’a été ajoutée.
L’aide comprend maintenant 82 fiches pour les 53 callbacks, sur 52 contrôles
physiques. Cinq contrôles sans liaison sont explicitement documentés. Les repères
49–52 couvrent les positions centrales de grille précédemment absentes.
Le modèle HTML est dans help/viewer-template.html ; le fichier racine est généré
et préchargé. La livraison est bloquée si une liaison ou un repère reste sans fiche.
