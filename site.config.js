// Configuration — JPrestige Cannes
// Tarifs, flotte, trajets, points de remise et coordonnées.

export const SITE_CONFIG = {
  brand: {
    name: "JPrestige",
    tagline: "Location de voitures à Cannes",
    city: "Cannes",
    region: "Côte d'Azur",
    country: "France",
    address: "12 Chemin des Arbousiers, 06400 Cannes",
    phoneDisplay: "+33 (0)6 86 15 72 33",
    whatsappNumber: "33686157233",
    email: "contact@jprestige.fr",
    hours: "7j/7",
    includedKmPerDay: 200,
    chauffeurDailyRate: 350,
    currencySymbol: "€",
  },

  manifesto: {
    words: [
      "Souvent,", "la", "photo", "montre", "une", "voiture", "et", "l'agence", "en", "livre", "une", "autre.",
      "Ici,", "chacune", "a", "sa", "place", "au", "garage,", "son", "prix", "écrit", "et", "son", "nom", "sur", "votre", "contrat."
    ],
  },

  vehicles: [
    {
      id: "cayenne",
      name: "Cayenne",
      fullName: "Porsche Cayenne",
      article: "la",
      category: "Grand SUV",
      colorName: "Bleu Nuit Métallisé",
      plate: "CAYENNE",
      dailyRate: 900,
      weeklyRate: 5400,
      monthlyRate: 19500,
      consumptionL100: 10.8,
      caution: "5 000 €",
      minAge: "28 ans",
      garageDescription:
        "La plus grande des trois. 353 chevaux, quatre roues motrices et 772 litres de coffre : elle aime les longues routes.",
      specs: {
        length: "4,93 m",
        height: "1,70 m",
        power: "353 ch · V6 Turbo",
        consumption: "10,8 L / 100 km",
        range: "environ 780 km",
        gearbox: "Automatique 8 rapports",
        trunk: "772 litres · 5 places",
      },
      images: {
        heroFront: "assets/images/hero-cayenne-front.webp",
        heroSide: "assets/images/hero-cayenne-side.webp",
        heroDetail: "assets/images/macro-rear-lightbar.webp",
        heroLed: "assets/images/hero-cayenne-led.webp",
        profile: "assets/images/profile-cayenne.webp",
        macro: "assets/images/macro-cayenne-grille.webp",
      },
      // Activer le vrai 360° dès qu'un modèle .glb ou une séquence Blender 36 frames est ajouté :
      // model3d: { src: "assets/models/cayenne.glb", targetLength: 4.93 },
      // turntable: { count: 36, pattern: "assets/turntable/cayenne/{index}.webp" },
      model3d: null,
      turntable: null,
      garagePinPosition: { x: 78, y: 40 },
    },
    {
      id: "classe-e",
      name: "Classe E",
      fullName: "Mercedes-Benz Classe E",
      article: "la",
      category: "Berline",
      colorName: "Gris Graphite",
      plate: "CLASSE E",
      dailyRate: 250,
      weeklyRate: 1500,
      monthlyRate: 5400,
      consumptionL100: 5.8,
      caution: "2 500 €",
      minAge: "25 ans",
      garageDescription:
        "Discrète, silencieuse, 204 chevaux. La plus sobre des trois : 5,8 litres aux 100 entre l'aéroport de Nice et la Croisette.",
      specs: {
        length: "4,95 m",
        height: "1,47 m",
        power: "204 ch · Hybride léger",
        consumption: "5,8 L / 100 km",
        range: "environ 1 100 km",
        gearbox: "Automatique 9 rapports",
        trunk: "540 litres · 5 places",
      },
      images: {
        heroFront: "assets/images/hero-classee-front.webp",
        heroSide: "assets/images/hero-classee-side.webp",
        heroDetail: "assets/images/macro-classee-grille.webp",
        heroLed: "assets/images/hero-classee-led.webp",
        profile: "assets/images/profile-classee.webp",
        macro: "assets/images/macro-classee-grille.webp",
      },
      // model3d: { src: "assets/models/classe-e.glb", targetLength: 4.95 },
      // turntable: { count: 36, pattern: "assets/turntable/classe-e/{index}.webp" },
      model3d: null,
      turntable: null,
      garagePinPosition: { x: 20, y: 43 },
    },
    {
      id: "cle-cab",
      name: "CLE Cabriolet",
      fullName: "Mercedes-Benz CLE Cabriolet",
      article: "la",
      category: "Cabriolet",
      colorName: "Blanc Polaire · Cuir Cognac",
      plate: "CLE CAB",
      dailyRate: 490,
      weeklyRate: 2940,
      monthlyRate: 10500,
      consumptionL100: 7.1,
      caution: "3 500 €",
      minAge: "25 ans",
      garageDescription:
        "Quatre vraies places à ciel ouvert. La capote s'efface en vingt secondes, l'intérieur est en cuir cognac.",
      specs: {
        length: "4,85 m",
        height: "1,42 m",
        power: "258 ch · 4MATIC",
        consumption: "7,1 L / 100 km",
        range: "environ 880 km",
        gearbox: "Automatique 9 rapports",
        trunk: "385 litres · 4 places",
      },
      images: {
        heroFront: "assets/images/hero-cle-front.webp",
        heroSide: "assets/images/hero-cle-side.webp",
        heroDetail: "assets/images/macro-cabin-cognac.webp",
        heroLed: "assets/images/hero-cle-led.webp",
        profile: "assets/images/profile-cle.webp",
        macro: "assets/images/macro-cle-light.webp",
      },
      // model3d: { src: "assets/models/cle-cab.glb", targetLength: 4.85 },
      // turntable: { count: 36, pattern: "assets/turntable/cle-cab/{index}.webp" },
      model3d: null,
      turntable: null,
      garagePinPosition: { x: 50, y: 44 },
    },
  ],

  garageOrder: ["classe-e", "cle-cab", "cayenne"],

  scenarios: [
    {
      id: "croisette",
      label: "Des rendez-vous en ville",
      vehicleId: "classe-e",
      pitch:
        "La Classe E. Silencieuse, sobre, 5,8 litres aux 100. Elle va de l'aéroport de Nice à la Croisette puis à Sophia Antipolis sans se faire remarquer.",
    },
    {
      id: "cabriolet",
      label: "Un week-end sur la côte",
      vehicleId: "cle-cab",
      pitch:
        "La CLE Cabriolet. Vingt secondes pour replier la capote, 385 litres de coffre pour deux sacs et quatre vraies places jusqu'à Saint-Tropez.",
    },
    {
      id: "famille-alpes",
      label: "Cinq adultes et les bagages",
      vehicleId: "cayenne",
      pitch:
        "La Cayenne. 772 litres de coffre sans rabattre la banquette, quatre roues motrices : les valises passent et elle monte à Courchevel d'une traite.",
    },
    {
      id: "ceremonie",
      label: "Un mariage, une soirée",
      vehicleId: "cayenne",
      pitch:
        "La Cayenne. Bleu nuit, jantes claires, quatre points de lumière à l'avant : on la voit arriver.",
    },
  ],

  macros: [
    {
      vehicle: "Cayenne",
      caption: "Quatre points LED dans l'optique avant. On la reconnaît dans le rétroviseur.",
      image: "assets/images/macro-cayenne-grille.webp",
    },
    {
      vehicle: "CLE Cabriolet",
      caption: "Un trait de lumière net au-dessus de la calandre étoilée.",
      image: "assets/images/macro-cle-light.webp",
    },
    {
      vehicle: "CLE Cabriolet",
      caption: "Quatre places, sellerie cuir cognac.",
      image: "assets/images/macro-cabin-cognac.webp",
    },
    {
      vehicle: "Cayenne",
      caption: "Le feu arrière court d'une aile à l'autre, au-dessus de la quadruple sortie.",
      image: "assets/images/macro-rear-lightbar.webp",
    },
  ],

  destinations: [
    {
      id: "antibes",
      name: "Cap d'Antibes",
      distanceKm: 12,
      distance: "12 km",
      duration: "22 min",
      isOneWay: false,
      summary:
        "Le sentier du littoral et les criques de la Garoupe. À vingt minutes du garage, idéal pour le premier tour de roue.",
    },
    {
      id: "saint-paul",
      name: "Saint-Paul-de-Vence",
      distanceKm: 28,
      distance: "28 km",
      duration: "38 min",
      isOneWay: false,
      summary:
        "Les remparts et la Fondation Maeght. Une route calme dans l'arrière-pays, comptez une demi-journée sur place.",
    },
    {
      id: "eze",
      name: "Èze-Village",
      distanceKm: 44,
      distance: "44 km",
      duration: "48 min",
      isOneWay: false,
      summary:
        "La Moyenne Corniche au-dessus de la mer. Arrêtez-vous au village avant de redescendre vers Beaulieu.",
    },
    {
      id: "monaco",
      name: "Monaco",
      distanceKm: 52,
      distance: "52 km",
      duration: "55 min",
      isOneWay: false,
      summary:
        "Le Rocher, le Port Hercule et la place du Casino. Moins d'une heure par l'A8 ou la côte.",
    },
    {
      id: "saint-tropez",
      name: "Saint-Tropez",
      distanceKm: 76,
      distance: "76 km",
      duration: "1 h 25",
      isOneWay: false,
      summary:
        "La Corniche d'Or par les roches rouges de l'Estérel, puis le golfe. Partez tôt le matin pour profiter de la route.",
    },
    {
      id: "courchevel",
      name: "Courchevel",
      distanceKm: 415,
      distance: "415 km",
      duration: "5 h 15",
      isOneWay: true,
      summary:
        "De la côte aux stations de Tarentaise dans la journée. Le trajet se fait sur un seul plein.",
    },
  ],

  inspectionPoints: [
    {
      id: "front",
      label: "Pare-chocs et phares",
      detail: "Optiques avant, capot et pare-chocs relevés ensemble avant le départ.",
      x: 50,
      y: 16,
    },
    {
      id: "left",
      label: "Côté gauche",
      detail: "Ailes, portières, rétroviseur et jantes côté conducteur.",
      x: 27,
      y: 50,
    },
    {
      id: "roof",
      label: "Toit et vitres",
      detail: "Pare-brise, toit ouvrant ou capote et vitres latérales.",
      x: 50,
      y: 47,
    },
    {
      id: "right",
      label: "Côté droit",
      detail: "Flanc passager et jantes côté trottoir.",
      x: 73,
      y: 50,
    },
    {
      id: "rear",
      label: "Coffre et feux",
      detail: "Hayon, feux arrière, niveau de carburant et papiers du bord.",
      x: 50,
      y: 84,
    },
  ],

  pickupPoints: [
    {
      id: "garage",
      label: "Au garage",
      shortLabel: "Au garage",
      formText: "au garage à Cannes",
      fee: 0,
      feeText: "Inclus",
      address: "12 Chemin des Arbousiers, 06400 Cannes",
      description:
        "Vous voyez les trois voitures sur place, on fait le tour ensemble et vous repartez avec la vôtre.",
      cta: "Je la récupère au garage",
      mapPos: { x: 21, y: 43 },
    },
    {
      id: "croisette",
      label: "La Croisette",
      shortLabel: "La Croisette",
      formText: "sur la Croisette",
      fee: 0,
      feeText: "Offert",
      address: "Boulevard de la Croisette, Cannes",
      description:
        "Nous vous apportons les clés devant votre hôtel, résidence ou au Palais des Festivals à l'heure convenue.",
      cta: "Remise sur la Croisette",
      mapPos: { x: 27, y: 63 },
    },
    {
      id: "port-canto",
      label: "Port Canto",
      shortLabel: "Port Canto",
      formText: "à Port Canto",
      fee: 0,
      feeText: "Offert",
      address: "Port Pierre Canto & Vieux-Port, Cannes",
      description:
        "Remise directement au quai dès votre arrivée, avec prise en charge de vos bagages.",
      cta: "Remise à Port Canto",
      mapPos: { x: 40, y: 73 },
    },
    {
      id: "antibes",
      label: "Cap d'Antibes",
      shortLabel: "Cap d'Antibes",
      formText: "au Cap d'Antibes",
      fee: 60,
      feeText: "+ 60 €",
      address: "Cap d'Antibes & Port Vauban",
      description:
        "Livraison devant votre villa ou hôtel du Cap, et reprise au même endroit en fin de séjour.",
      cta: "Remise au Cap d'Antibes",
      mapPos: { x: 52, y: 59 },
    },
    {
      id: "aeroport-nice",
      label: "Aéroport de Nice",
      shortLabel: "Aéroport Nice",
      formText: "à l'Aéroport de Nice",
      fee: 90,
      feeText: "+ 90 €",
      address: "Terminaux 1, 2 & Aviation privée",
      description:
        "Nous suivons votre vol. Pas de navette, pas de comptoir : la voiture vous attend à la sortie.",
      cta: "Remise à l'Aéroport de Nice",
      mapPos: { x: 67, y: 45 },
    },
    {
      id: "monaco",
      label: "Monaco",
      shortLabel: "Monaco",
      formText: "à Monaco",
      fee: 140,
      feeText: "+ 140 €",
      address: "Monte-Carlo & Port Hercule",
      description:
        "Livraison et reprise en Principauté sur rendez-vous, 7j/7.",
      cta: "Remise à Monaco",
      mapPos: { x: 86, y: 30 },
    },
  ],

  routeScopes: [
    { id: "cote-azur", label: "rouler sur la Côte d'Azur" },
    { id: "monaco-italie", label: "aller à Monaco ou en Italie" },
    { id: "saint-tropez", label: "descendre vers Saint-Tropez" },
    { id: "alpes", label: "monter dans les Alpes" },
  ],

  faq: [
    {
      q: "Est-ce que je reçois vraiment la voiture que je vois ?",
      a: "Oui. Chaque voiture présentée ici est garée à notre adresse de Cannes. Le modèle exact, sa teinte et son prix figurent sur la confirmation avant votre départ.",
    },
    {
      q: "Quels papiers faut-il ?",
      a: "Un permis de conduire valide (international hors UE), une pièce d'identité et une carte bancaire à votre nom pour l'empreinte de caution. L'âge minimum est de 25 ans pour les Mercedes et 28 ans pour la Cayenne.",
    },
    {
      q: "Combien coûte la caution ?",
      a: "Il s'agit d'une pré-autorisation bancaire non débitée : 2 500 € pour la Classe E, 3 500 € pour la CLE Cabriolet et 5 000 € pour la Cayenne. Elle est levée dès l'état des lieux de retour.",
    },
    {
      q: "Je préfère ne pas conduire. C'est possible ?",
      a: "Oui. Cochez l'option chauffeur (+ 350 € par jour) dans les tarifs ou le formulaire. Un chauffeur vous accompagne pour vos transferts ou votre journée.",
    },
    {
      q: "Puis-je sortir de Cannes ou aller à l'étranger ?",
      a: "Chaque journée inclut 200 km. Vous pouvez rouler librement en France, à Monaco, en Italie du Nord et en Suisse en nous le précisant à la réservation.",
    },
    {
      q: "Et si je tombe en panne ?",
      a: "Vous appelez notre numéro direct (+33 6 86 15 72 33), disponible 7j/7. L'assistance intervient sur place et nous organisons la suite sans vous laisser attendre.",
    },
    {
      q: "Je peux garder la voiture plus longtemps ?",
      a: "Oui, prévenez-nous simplement sur WhatsApp la veille. Si la voiture est libre sur la suite du calendrier, le tarif s'ajuste sur votre durée totale.",
    },
  ],
};
