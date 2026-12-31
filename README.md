# JPrestige Cannes — Showroom 3D WebGL & Location Supercars

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/Abrahamtch/jprestige-cannes)

Expérience vitrine en **Editorial Dark Luxury** (obsidienne `#050608`, champagne Riviera `#D6B485`, typographie *Outfit* + *Instrument Serif* + *Inter*) avec **showroom WebGL 3D temps réel à 60 FPS** pour **JPrestige** (`12 Chemin des Arbousiers, 06400 Cannes`).

## Fonctionnalités clés

1. **Showroom 3D temps réel (`hero360.js`)** : Three.js WebGL + décodeur Draco local (`assets/draco/`) affichant 3 supercars interactives à 360° (`Porsche 911 Carrera 4S`, `Ferrari 458 Spider`, `McLaren P1`) sur cyclorama obsidienne infini avec éclairage softbox PMREM, ombre de contact douce, changement de teinte carrosserie clearcoat en direct (5 finitions), 4 angles caméra animés par GSAP et bascule `Studio / Nuit`.
2. **Garage Chemin des Arbousiers au scroll** : ouverture synchronisée de la porte sectionnelle et travelling intérieur sur la collection Grand Tourisme (`Mercedes Classe E`, `CLE Cabriolet`, `Porsche Cayenne`).
3. **Configurateur de séjour & télémétrie** : toute la flotte (6 modèles), paliers rapides (`1 j` à `30 j`), curseur au jour près, option chauffeur privé (`+350 €/j`), barres de performances, devis TTC instantané et tableau comparatif.
4. **Carnet de routes & conciergerie 24h/24** : panorama Estérel, 6 itinéraires depuis Cannes avec calcul carburant dynamique, carte nocturne télémétrique Cannes–Monaco, schéma zénithal d'état des lieux et formulaire de conciergerie connecté à WhatsApp et e-mail.

Toutes les données (flotte, tarifs, teintes, itinéraires, conciergerie) se pilotent depuis [`site.config.js`](./site.config.js).

## Lancer en local

Sous Windows PowerShell (sans dépendance) :

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\server.ps1 -Port 3300
```

Puis ouvrir `http://localhost:3300`.

## Publier une mise à jour (GitHub → Netlify automatique)

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\publish.ps1 "Description de la modification"
```
