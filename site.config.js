// Configuration éditoriale & commerciale — JPrestige Cannes
// Toutes les données de la flotte, des tarifs, des itinéraires et de la conciergerie.

export const SITE_CONFIG = {
  brand: {
    name: "JPrestige",
    location: "Cannes · Côte d'Azur",
    address: "12 Chemin des Arbousiers, 06400 Cannes",
    phoneDisplay: "+33 6 86 15 72 33",
    whatsappNumber: "33686157233",
    email: "contact@jprestige.fr",
    includedKmPerDay: 200,
    chauffeurDailyRate: 350,
  },

  commitments: [
    {
      figure: "24/7",
      label: "Interlocuteur direct à Cannes, y compris pour les vols tardifs et remises nocturnes.",
    },
    {
      figure: "200 km",
      label: "Inclus par journée de location, cumulables sur toute la durée de votre séjour.",
    },
    {
      figure: "15 min",
      label: "Temps moyen pour confirmer la disponibilité nominative du véhicule choisi.",
    },
  ],

  vehicles: [
    {
      id: "cayenne",
      name: "Porsche Cayenne",
      shortName: "Cayenne",
      category: "Grand SUV · V6 Turbo",
      colorName: "Bleu Nuit Métallisé",
      dailyRate: 900,
      weeklyRate: 5400,
      monthlyRate: 19500,
      consumptionL100: 10.8,
      caution: "5 000 €",
      minAge: "28 ans",
      heroLead: "353 ch, quatre roues motrices et 772 L de coffre pour relier Cannes à Courchevel ou Monaco.",
      garageNote:
        "Teinte bleu nuit profond, V6 de 353 chevaux et transmission intégrale : la polyvalence d'un grand voyageur devant un palace comme en montagne.",
      configuratorPitch:
        "Pensée pour voyager à cinq sans jamais arbitrer entre les valises et le confort. Suspension calibrée pour les longues étapes autoroutières comme pour les cols alpins.",
      specs: {
        length: "4,93 m",
        height: "1,70 m",
        power: "353 ch · V6 Turbo",
        transmission: "Tiptronic S · 8 rapports",
        trunk: "772 litres · 5 places",
        consumption: "10,8 L / 100 km",
        range: "~780 km d'autonomie",
      },
      images: {
        heroFront: "assets/images/hero-cayenne-front.webp",
        heroSide: "assets/images/hero-cayenne-side.webp",
        heroDetail: "assets/images/macro-rear-lightbar.webp",
        heroLed: "assets/images/hero-cayenne-led.webp",
        profile: "assets/images/profile-cayenne.webp",
      },
      garagePinPosition: { x: 78, y: 40 },
      // Pour activer le vrai 360° (WebGL .glb ou séquence Blender 36 frames) :
      // model3d: { src: "assets/models/cayenne.glb", targetLength: 4.93 },
      // turntable: { count: 36, pattern: "assets/turntable/cayenne/{index}.webp" },
      model3d: null,
      turntable: null,
    },
    {
      id: "classe-e",
      name: "Mercedes-Benz Classe E",
      shortName: "Classe E",
      category: "Berline affaires · Hybride léger",
      colorName: "Gris Graphite Métallisé",
      dailyRate: 250,
      weeklyRate: 1500,
      monthlyRate: 5400,
      consumptionL100: 5.8,
      caution: "2 500 €",
      minAge: "25 ans",
      heroLead: "204 ch silencieux, 5,8 L/100 km : l'alliée discrète entre l'aéroport de Nice et la Croisette.",
      garageNote:
        "Le silence d'une berline d'affaires entre le terminal privé de Nice, Sophia Antipolis et le Palais des Festivals. 204 ch hybrides, sobriété exemplaire.",
      configuratorPitch:
        "Idéale pour les journées rythmées par les rendez-vous, les transferts aéroport ou les longs déplacements discrets le long de la côte. Plus de mille kilomètres sur un plein.",
      specs: {
        length: "4,95 m",
        height: "1,47 m",
        power: "204 ch · Hybride léger",
        transmission: "9G-TRONIC · 9 rapports",
        trunk: "540 litres · 5 places",
        consumption: "5,8 L / 100 km",
        range: "~1 100 km d'autonomie",
      },
      images: {
        heroFront: "assets/images/hero-classee-front.webp",
        heroSide: "assets/images/hero-classee-side.webp",
        heroDetail: "assets/images/macro-classee-grille.webp",
        heroLed: "assets/images/hero-classee-led.webp",
        profile: "assets/images/profile-classee.webp",
      },
      garagePinPosition: { x: 20, y: 43 },
      // model3d: { src: "assets/models/classe-e.glb", targetLength: 4.95 },
      // turntable: { count: 36, pattern: "assets/turntable/classe-e/{index}.webp" },
      model3d: null,
      turntable: null,
    },
    {
      id: "cle-cab",
      name: "Mercedes-Benz CLE Cabriolet",
      shortName: "CLE Cabriolet",
      category: "Cabriolet 4 places · 4MATIC",
      colorName: "Blanc Polaire · Cuir Cognac",
      dailyRate: 490,
      weeklyRate: 2940,
      monthlyRate: 10500,
      consumptionL100: 7.1,
      caution: "3 500 €",
      minAge: "25 ans",
      heroLead: "Capote silencieuse en 20 secondes et sellerie cuir cognac pour les corniches à ciel ouvert.",
      garageNote:
        "Capote ouverte sur la Basse Corniche, sièges en cuir cognac chauffants pour les retours en soirée. Quatre vraies places taillées pour la Riviera.",
      configuratorPitch:
        "Conçue pour les échappées de week-end entre le Cap d'Antibes et Saint-Tropez. Vingt secondes suffisent pour effacer le toit en roulant jusqu'à 60 km/h.",
      specs: {
        length: "4,85 m",
        height: "1,42 m",
        power: "258 ch · 4MATIC",
        transmission: "9G-TRONIC · 9 rapports",
        trunk: "385 litres · 4 places",
        consumption: "7,1 L / 100 km",
        range: "~880 km d'autonomie",
      },
      images: {
        heroFront: "assets/images/hero-cle-front.webp",
        heroSide: "assets/images/hero-cle-side.webp",
        heroDetail: "assets/images/macro-cabin-cognac.webp",
        heroLed: "assets/images/hero-cle-led.webp",
        profile: "assets/images/profile-cle.webp",
      },
      garagePinPosition: { x: 50, y: 44 },
      // model3d: { src: "assets/models/cle-cab.glb", targetLength: 4.85 },
      // turntable: { count: 36, pattern: "assets/turntable/cle-cab/{index}.webp" },
      model3d: null,
      turntable: null,
    },
  ],

  garageOrder: ["classe-e", "cle-cab", "cayenne"],

  durationPresets: [
    { days: 1, label: "1 jour" },
    { days: 3, label: "Week-end · 3 j" },
    { days: 7, label: "Semaine · 7 j" },
    { days: 14, label: "Quinzaine · 14 j" },
    { days: 30, label: "Mois · 30 j" },
  ],

  galleryDetails: [
    {
      title: "Optiques HD-Matrix · Cayenne",
      caption: "Quatre points lumineux taillés dans la carrosserie bleu nuit, réglés pour les routes côtières sans éclairage.",
      image: "assets/images/macro-cayenne-grille.webp",
      featured: true,
    },
    {
      title: "Sellerie cognac · CLE Cabriolet",
      caption: "Cuir souple entretenu après chaque retour, pensé pour rester frais au soleil de midi.",
      image: "assets/images/macro-cabin-cognac.webp",
      featured: false,
    },
    {
      title: "Calandre étoilée · CLE Cabriolet",
      caption: "Finition blanc polaire contrôlée sous lampe d'atelier avant la remise des clés.",
      image: "assets/images/macro-cle-light.webp",
      featured: false,
    },
    {
      title: "Bandeau arrière · Cayenne",
      caption: "Signature rouge continue d'une aile à l'autre et quadruple sortie chromée.",
      image: "assets/images/macro-rear-lightbar.webp",
      featured: false,
    },
  ],

  pickupPoints: [
    {
      id: "garage",
      label: "Garage Cannes",
      shortLabel: "Arbousiers",
      fee: 0,
      feeText: "Sans supplément",
      address: "12 Chemin des Arbousiers, 06400 Cannes",
      description:
        "Accueil sur rendez-vous au calme, à sept minutes de la Croisette. Stationnement sécurisé disponible si vous arrivez avec votre propre véhicule.",
      mapPos: { x: 21, y: 43 },
    },
    {
      id: "croisette",
      label: "Palaces & Croisette",
      shortLabel: "La Croisette",
      fee: 0,
      feeText: "Offert à Cannes",
      address: "Boulevard de la Croisette & Palais des Festivals",
      description:
        "Remise devant le perron de votre hôtel ou de votre résidence à l'heure exacte convenue, avec prise en charge des bagages.",
      mapPos: { x: 27, y: 63 },
    },
    {
      id: "port-canto",
      label: "Ports & Yachts",
      shortLabel: "Port Canto",
      fee: 0,
      feeText: "Offert à Cannes",
      address: "Port Pierre Canto & Vieux-Port de Cannes",
      description:
        "Livraison au quai en coordination directe avec votre capitaine ou votre équipage, de jour comme tard le soir.",
      mapPos: { x: 40, y: 73 },
    },
    {
      id: "antibes",
      label: "Cap d'Antibes",
      shortLabel: "Cap d'Antibes",
      fee: 60,
      feeText: "+ 60 €",
      address: "Cap d'Antibes, Eden-Roc & Port Vauban",
      description:
        "Acheminement discret jusqu'à votre villa du Cap et reprise au même point à la fin du séjour.",
      mapPos: { x: 52, y: 59 },
    },
    {
      id: "aeroport-nice",
      label: "Aéroport de Nice",
      shortLabel: "Nice Côte d'Azur",
      fee: 90,
      feeText: "+ 90 €",
      address: "Terminaux 1, 2 & Terminal Aviation d'Affaires",
      description:
        "Suivi de votre numéro de vol en temps réel. Aucune navette ni attente en agence : la voiture vous attend dès votre sortie.",
      mapPos: { x: 67, y: 45 },
    },
    {
      id: "monaco",
      label: "Monaco",
      shortLabel: "Monaco",
      fee: 140,
      feeText: "+ 140 €",
      address: "Monte-Carlo, Carré d'Or & Port Hercule",
      description:
        "Mise à disposition et restitution sur toute la Principauté 7 jours sur 7.",
      mapPos: { x: 86, y: 30 },
    },
  ],

  inspectionZones: [
    {
      id: "front",
      label: "Bouclier & optiques",
      detail: "Capot, lame avant et phares contrôlés ensemble à la lumière du jour.",
      x: 50,
      y: 16,
    },
    {
      id: "left",
      label: "Flanc conducteur",
      detail: "Portières, rétroviseur et état des deux jantes côté gauche.",
      x: 27,
      y: 50,
    },
    {
      id: "roof",
      label: "Vitrage & pavillon",
      detail: "Pare-brise, toit ouvrant ou toile de capote et joints d'étanchéité.",
      x: 50,
      y: 47,
    },
    {
      id: "right",
      label: "Flanc passager",
      detail: "Ailes droites, bas de caisse et jantes côté trottoir.",
      x: 73,
      y: 50,
    },
    {
      id: "rear",
      label: "Hayon & niveau plein",
      detail: "Coffre, feu arrière, niveau de carburant et pochette des documents.",
      x: 50,
      y: 84,
    },
  ],

  itineraries: [
    {
      id: "antibes",
      name: "Cap d'Antibes",
      distanceKm: 12,
      distance: "12 km",
      duration: "22 min",
      isOneWay: false,
      note:
        "Boulevard du Bacon puis les pins de la Garoupe. Vingt minutes le long du golfe Juan pour prendre ses marques au volant.",
    },
    {
      id: "saint-paul",
      name: "Saint-Paul-de-Vence",
      distanceKm: 28,
      distance: "28 km",
      duration: "38 min",
      isOneWay: false,
      note:
        "Montée par Cagnes jusqu'aux remparts et à la Fondation Maeght. Prévoyez une demi-journée dans les collines.",
    },
    {
      id: "eze",
      name: "Èze & Moyenne Corniche",
      distanceKm: 44,
      distance: "44 km",
      duration: "48 min",
      isOneWay: false,
      note:
        "L'une des plus belles sections suspendues au-dessus de la Méditerranée. Halte au village perché avant la descente sur Saint-Jean-Cap-Ferrat.",
    },
    {
      id: "monaco",
      name: "Monaco",
      distanceKm: 52,
      distance: "52 km",
      duration: "55 min",
      isOneWay: false,
      note:
        "Port Hercule, Monte-Carlo et le Rocher en moins d'une heure par l'A8 ou la côte pour un dîner comme une journée d'affaires.",
    },
    {
      id: "saint-tropez",
      name: "Saint-Tropez par l'Estérel",
      distanceKm: 76,
      distance: "76 km",
      duration: "1 h 25",
      isOneWay: false,
      note:
        "La D559 entre roches rouges et criques jusqu'à Saint-Raphaël, puis le golfe. Partez avant 9 h pour avoir la corniche presque seul.",
    },
    {
      id: "courchevel",
      name: "Courchevel",
      distanceKm: 415,
      distance: "415 km",
      duration: "5 h 15",
      isOneWay: true,
      note:
        "Liaison directe Riviera — Tarentaise. Équipement hiver disponible en saison sur demande lors de la confirmation.",
    },
  ],

  routeScopes: [
    { id: "cote-azur", label: "Côte d'Azur (Cannes · Antibes · Nice)" },
    { id: "monaco-italie", label: "Monaco & Riviera italienne" },
    { id: "saint-tropez", label: "Var & Golfe de Saint-Tropez" },
    { id: "alpes", label: "Alpes & Suisse" },
  ],

  faq: [
    {
      q: "Le modèle réservé est-il garanti sans substitution ?",
      a: "Oui. Chaque réservation porte sur un véhicule précis de notre parc de Cannes. Si un imprévu technique survenait, nous vous prévenons immédiatement plutôt que d'imposer un autre modèle à l'arrivée.",
    },
    {
      q: "Quels documents préparer pour la remise des clés ?",
      a: "Permis de conduire en cours de validité (permis international si délivré hors Union européenne), pièce d'identité ou passeport et carte bancaire nominative pour la pré-autorisation de caution. Âge requis : 25 ans pour les Mercedes, 28 ans pour la Cayenne.",
    },
    {
      q: "Comment fonctionne la caution bancaire ?",
      a: "Il s'agit d'une empreinte non débitée : 2 500 € sur la Classe E, 3 500 € sur la CLE Cabriolet et 5 000 € sur la Porsche Cayenne. Elle est levée dès la signature de la fiche de retour.",
    },
    {
      q: "Proposez-vous la mise à disposition avec chauffeur ?",
      a: "Oui, au tarif de 350 € par journée en complément du véhicule. Le chauffeur assure les transferts aéroport, les journées sur la Croisette ou les soirées à Monaco.",
    },
    {
      q: "Quelle est la politique kilométrique et transfrontalière ?",
      a: "200 km sont inclus par jour (1 400 km pour une semaine). Les déplacements vers Monaco, le nord de l'Italie et la Suisse sont autorisés sur simple mention dans votre demande.",
    },
    {
      q: "Comment se déroule l'assistance en cas d'imprévu ?",
      a: "Vous disposez de notre ligne directe 24h/24 (+33 6 86 15 72 33). En cas d'incident mécanique ou de crevaison, nous coordonnons l'intervention et une solution de mobilité dans les meilleurs délais.",
    },
  ],
};
