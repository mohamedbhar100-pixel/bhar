# Le Défi Culture — version en ligne

Le jeu utilise un petit serveur Node.js pour synchroniser la salle, les questions et les scores entre les téléphones et les ordinateurs.

## Mise en ligne sur Render

1. Crée un dépôt Git avec le contenu de ce dossier.
2. Dans Render, crée un **Web Service** relié à ce dépôt.
3. Choisis `Node` comme environnement.
4. Mets `npm install` comme commande de construction et `npm start` comme commande de lancement.
5. Déploie le service. Render fournit une adresse web à partager aux joueurs.

Les joueurs ouvrent cette adresse, une personne crée une salle et partage le code affiché. Les autres entrent ce code pour rejoindre depuis leur propre appareil.

Les salles sont gardées en mémoire par le serveur : elles se terminent si le serveur redémarre. Aucune base de données ni aucun compte joueur ne sont nécessaires pour cette version.
