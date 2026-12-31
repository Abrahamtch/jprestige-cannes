# JPrestige Cannes — Showroom 3D

Site vitrine immersif pour **JPrestige** (location de voitures à Cannes & Côte d'Azur).

## Aperçu

- **Hero studio interactif** : rotation au glisser-déposer et transition blackout LED entre les 3 véhicules (`Porsche Cayenne`, `Mercedes-Benz Classe E`, `Mercedes-Benz CLE Cabriolet`).
- **Visite du garage au scroll** : ouverture mécanique de la porte sectionnelle, entrée dans le showroom béton et travelling sur les trois voitures (GSAP ScrollTrigger + Lenis).
- **Modules d'aide à la décision** : profils cotés par usage, galerie macro sombre, vue conducteur avec destinations Côte d'Azur, fiche d'état des lieux interactive, calculateur tarifaire dégressif, carte vectorielle des lieux de remise et formulaire en phrase naturelle connecté à WhatsApp.
- **Configuration centralisée** : toutes les données (flotte, tarifs, trajets, zones de livraison, coordonnées) se modifient dans [`site.config.js`](./site.config.js).

## Lancer en local

Sous Windows PowerShell (sans dépendance) :

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\server.ps1 -Port 3300
```

Puis ouvrir `http://localhost:3300`.
