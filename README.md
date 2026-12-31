# JPrestige Cannes — Location automobile & conciergerie Côte d'Azur

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/Abrahamtch/jprestige-cannes)

Site vitrine éditorial et interactif en 8 chapitres pour **JPrestige** (`12 Chemin des Arbousiers, 06400 Cannes`), en direction artistique **Villa Riviera** (pierre calcaire `#F5F2EC`, noir minéral `#101113`, bronze Estérel `#9A5B32`, typographie *Cormorant Garamond* + *DM Sans*).

## Architecture

1. **Hero showroom & moteur 360° hybride** (`hero360.js`) : prêt pour la 3D WebGL (`.glb` Three.js) et les séquences turntable 36–72 frames WebP, avec bascule fluide sur 3 angles studio (`Trois-quarts`, `Profil`, `Détail`) et transition blackout LED entre la `Porsche Cayenne`, la `Mercedes-Benz Classe E` et la `Mercedes-Benz CLE Cabriolet`.
2. **L'engagement JPrestige** : promesse éditoriale et 3 repères opérationnels (`24/7`, `200 km`, `15 min`).
3. **Ouverture du garage au scroll** : porte sectionnelle synchronisée au défilement et travelling intérieur sur les trois véhicules (GSAP ScrollTrigger + Lenis).
4. **Configurateur de séjour unifié** : profils cotés, paliers de durée (`1 j` à `30 j`), curseur fin, bascule conduite libre / avec chauffeur, fiche technique et comparatif instantané des trois modèles.
5. **Galerie nocturne** : planche éditoriale principale et triptyque de finitions sur fond sombre.
6. **Conciergerie & protocole** : carte vectorielle Cannes–Monaco des points de livraison et schéma zénithal d'état des lieux contradictoire.
7. **Carnet de routes** : six itinéraires depuis Cannes avec estimation carburant calculée en direct selon le modèle choisi et planche Estérel.
8. **FAQ & demande de disponibilité** : formulaire de conciergerie structuré (dates, lieu de remise, n° de vol ou hôtel) connecté à WhatsApp et e-mail.

Toutes les données métier se pilotent depuis [`site.config.js`](./site.config.js).

## Lancer en local

Sous Windows PowerShell (sans dépendance) :

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\server.ps1 -Port 3300
```

Puis ouvrir `http://localhost:3300`.

## Publier une mise à jour (GitHub → Netlify automatique)

Une fois le dépôt relié au projet **jprestige-cannes** dans Netlify (Continuous Deployment sur la branche `main`), toute mise à jour se diffuse automatiquement en une commande :

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\publish.ps1 "Description de la modification"
```

Le script envoie uniquement les fichiers modifiés sur GitHub (`main`), déclenchant un déploiement atomique sur Netlify.
