(function () {
  window.Leoparle = window.Leoparle || {};

  const SERIES_COUNTS = [10, 20, 30, 50, 100];

  // Icônes vectorielles épurées pour les 5 animaux-repères (style gravure / édition jeunesse)
  const ANIMAL_SVGS = {
    tortue: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M6 23c0-7 5.4-12 12-12s12 5 12 12H6z"/>
      <path d="M12 14.5l3 3.5h6l3-3.5M18 11v7M15 18l-2 5M21 18l2 5"/>
      <path d="M30 21h2.5a2 2 0 0 0 0-4H30"/>
      <path d="M9 23l-1 4M14 23l-.5 4M22 23l.5 4M27 23l1 4"/>
    </svg>`,
    lapin: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M14 15c-1.5-5.5-1-9.5 1-9.5s3 4 2.5 9"/>
      <path d="M22 15c1.5-5.5 1-9.5-1-9.5s-3 4-2.5 9"/>
      <circle cx="18" cy="22" r="7.5"/>
      <circle cx="15.5" cy="20.5" r="1" fill="currentColor" stroke="none"/>
      <circle cx="20.5" cy="20.5" r="1" fill="currentColor" stroke="none"/>
      <path d="M16.5 24.5q1.5 1.2 3 0"/>
    </svg>`,
    renard: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M8 9l4 9-2 4 8 6 8-6-2-4 4-9-7 5h-6L8 9z"/>
      <path d="M10 22l8-3 8 3"/>
      <circle cx="14.5" cy="18.5" r="1" fill="currentColor" stroke="none"/>
      <circle cx="21.5" cy="18.5" r="1" fill="currentColor" stroke="none"/>
      <circle cx="18" cy="25" r="1.2" fill="currentColor" stroke="none"/>
    </svg>`,
    leopard: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="11.5" cy="11.5" r="3"/>
      <circle cx="24.5" cy="11.5" r="3"/>
      <path d="M9.5 19.5c0-5 3.8-8.5 8.5-8.5s8.5 3.5 8.5 8.5c0 5-3.8 8.5-8.5 8.5s-8.5-3.5-8.5-8.5z"/>
      <circle cx="14.5" cy="18.5" r="1.1" fill="currentColor" stroke="none"/>
      <circle cx="21.5" cy="18.5" r="1.1" fill="currentColor" stroke="none"/>
      <path d="M16.5 22.5h3l-1.5 1.8z" fill="currentColor" stroke="none"/>
      <circle cx="18" cy="14" r=".9" fill="currentColor" stroke="none"/>
      <circle cx="12.5" cy="21" r=".8" fill="currentColor" stroke="none"/>
      <circle cx="23.5" cy="21" r=".8" fill="currentColor" stroke="none"/>
    </svg>`,
    guepard: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M6 21c4-4.5 9-6 15-6h5l4-3-1 5 2 2-3 2h-3l2 6"/>
      <path d="M12 20l-4 7M16 21l-1 6M22 20l1 7"/>
      <path d="M6 15h6M4 18h4" opacity="0.55"/>
    </svg>`
  };

  const BADGE_SVGS = {
    paw: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8.5" r="1.6"/><circle cx="12" cy="6.5" r="1.6"/><circle cx="16" cy="8.5" r="1.6"/><path d="M7.5 16.5c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5c0 1.3-1 2-2.2 2-.9 0-1.5-.4-2.3-.4s-1.4.4-2.3.4c-1.2 0-2.2-.7-2.2-2z"/></svg>`,
    calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18M9 15l2 2 4-4"/></svg>`,
    award: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="5.5"/><path d="M9 14l-1.5 7 4.5-2.5L16.5 21 15 14"/></svg>`,
    compass: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="15.5,8.5 13.5,13.5 8.5,15.5 10.5,10.5"/></svg>`,
    trending: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 17 9 11 13 15 21 7"/><polyline points="15 7 21 7 21 13"/></svg>`,
    book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 1 4 17.5v-12z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v17h5.5a2.5 2.5 0 0 0 2.5-2.5v-12z"/></svg>`,
    bolt: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2"/></svg>`
  };

  const LEVELS = [
    {
      id: 'mots',
      number: 1,
      code: '01',
      title: 'Mots usuels',
      shortTitle: 'Niveau 1 · Mots usuels',
      subtitle: 'Les mots les plus courants du français à reconnaître instantanément.',
      defaultCount: 20,
      thresholds: [
        { tierId: 'tortue', minWpm: 0 },
        { tierId: 'lapin', minWpm: 30 },
        { tierId: 'renard', minWpm: 50 },
        { tierId: 'leopard', minWpm: 70 },
        { tierId: 'guepard', minWpm: 90 }
      ],
      items: [
        'un', 'une', 'le', 'la', 'les', 'des', 'du', 'de',
        'et', 'ou', 'est', 'sont', 'avec', 'dans', 'pour', 'sur',
        'sous', 'par', 'pas', 'plus', 'mais', 'car', 'donc', 'que',
        'qui', 'quoi', 'il', 'elle', 'ils', 'elles', 'je', 'tu',
        'nous', 'vous', 'on', 'mon', 'ton', 'son', 'ma', 'ta',
        'sa', 'mes', 'tes', 'ses', 'ce', 'cette', 'ces', 'tout',
        'tous', 'toute', 'très', 'bien', 'mal', 'peu', 'trop', 'aussi',
        'encore', 'toujours', 'jamais', 'souvent', 'alors', 'puis', 'après', 'avant',
        'pendant', 'depuis', 'vers', 'chez', 'sans', 'comme', 'quand', 'où',
        'ici', 'là', 'loin', 'près', 'haut', 'bas', 'grand', 'petit',
        'beau', 'bon', 'gros', 'vieux', 'jeune', 'nouveau', 'autre', 'même',
        'seul', 'chaque', 'rien', 'ensuite', 'soudain', 'comment', 'pourquoi', 'beaucoup',
        'être', 'avoir', 'faire', 'dire', 'aller', 'voir', 'savoir', 'pouvoir',
        'vouloir', 'venir', 'prendre', 'mettre', 'donner', 'parler', 'aimer', 'jouer',
        'lire', 'écrire', 'jour', 'nuit', 'matin', 'soir', 'temps', 'fois',
        'main', 'maison', 'école', 'ami', 'maman', 'papa', 'enfant', 'chat',
        'chien', 'eau', 'pain', 'soleil', 'lune', 'arbre', 'fleur', 'livre',
        'porte', 'table', 'rue', 'monde', 'vie', 'cœur', 'tête', 'pied',
        'deux', 'trois', 'quatre', 'cinq', 'dix', 'maintenant', 'demain', 'hier',
        'bientôt', 'parfois', 'devant', 'derrière', 'entre', 'contre', 'autour', 'ensemble'
      ]
    },
    {
      id: 'groupes',
      number: 2,
      code: '02',
      title: 'Groupes nominaux',
      shortTitle: 'Niveau 2 · Groupes nominaux',
      subtitle: 'Enchaîner plusieurs mots ensemble d\'un seul regard.',
      defaultCount: 20,
      thresholds: [
        { tierId: 'tortue', minWpm: 0 },
        { tierId: 'lapin', minWpm: 38 },
        { tierId: 'renard', minWpm: 58 },
        { tierId: 'leopard', minWpm: 80 },
        { tierId: 'guepard', minWpm: 102 }
      ],
      items: [
        'le petit chat',
        'une grande maison',
        'des pommes rouges',
        'mon gros chien',
        'la belle fleur',
        'un oiseau bleu',
        'les enfants joyeux',
        'une petite souris',
        'le soleil jaune',
        'des nuages blancs',
        'un grand arbre',
        'la porte ouverte',
        'un livre épais',
        'des chaussures neuves',
        'le gâteau chaud',
        'une jolie robe',
        'mon meilleur ami',
        'des bonbons sucrés',
        'la lune brillante',
        'un cheval rapide',
        'une rivière calme',
        'le petit garçon',
        'la jeune fille',
        'un sac lourd',
        'des étoiles brillantes',
        'un vieux château',
        'la voiture verte',
        'des crayons colorés',
        'un lapin doux',
        'une forêt sombre',
        'le pain frais',
        'des fraises mûres',
        'un long chemin',
        'une chanson douce',
        'le vent frais',
        'des feuilles mortes',
        'un train rapide',
        'une table ronde',
        'mon nouveau vélo',
        'des poissons gris',
        'le lion courageux',
        'une girafe haute',
        'un petit léopard',
        'le guépard agile',
        'une tortue tranquille',
        'un renard rusé',
        'la mer bleue',
        'un ballon rouge',
        'des bottes jaunes',
        'une pluie fine',
        'le ciel clair',
        'un bon repas',
        'des fleurs parfumées',
        'une grande école',
        'le tableau noir',
        'un cahier propre',
        'des ciseaux pointus',
        'une histoire drôle',
        'le petit déjeuner',
        'une glace froide',
        'des mains propres',
        'un pull chaud',
        'la neige blanche',
        'un bonhomme souriant',
        'une bougie allumée',
        'le jardin fleuri',
        'des tomates mûres',
        'un papillon léger',
        'une abeille jaune',
        'le nid caché',
        'un pont solide',
        'des pierres plates',
        'une clé dorée',
        'le coffre secret',
        'un dragon gentil',
        'une princesse maligne',
        'le pirate barbu',
        'un nuage gris',
        'une fenêtre ouverte',
        'des lunettes rondes',
        'un chapeau pointu',
        'la cloche dorée',
        'un matin calme',
        'une soirée douce',
        'des vacances joyeuses',
        'un verre propre',
        'la tasse chaude',
        'des bottes sales',
        'un manteau épais',
        'une écharpe douce',
        'le banc vert',
        'un panier plein',
        'des cerises rouges',
        'une montagne haute',
        'le village voisin',
        'un sentier étroit',
        'des cailloux blancs',
        'une source fraîche',
        'le pont ancien',
        'un bateau blanc',
        'des vagues calmes',
        'une plage dorée',
        'le sable fin',
        'un coquillage rose',
        'des oiseaux blancs',
        'une branche basse',
        'le tronc épais',
        'un écureuil vif',
        'des noisettes rondes',
        'une étoile filante'
      ]
    },
    {
      id: 'phrases',
      number: 3,
      code: '03',
      title: 'Petites phrases',
      shortTitle: 'Niveau 3 · Petites phrases',
      subtitle: 'Lire une phrase entière avec fluidité et naturel à voix haute.',
      defaultCount: 20,
      thresholds: [
        { tierId: 'tortue', minWpm: 0 },
        { tierId: 'lapin', minWpm: 42 },
        { tierId: 'renard', minWpm: 62 },
        { tierId: 'leopard', minWpm: 84 },
        { tierId: 'guepard', minWpm: 108 }
      ],
      items: [
        'Le petit chat dort sur le tapis.',
        'Maman prépare un gâteau au chocolat.',
        'Les enfants jouent dans la cour.',
        'Le soleil brille dans le ciel bleu.',
        'Mon chien court après la balle rouge.',
        'Un oiseau chante sur la branche.',
        'Papa lit une histoire avant de dormir.',
        'La tortue avance doucement sur le chemin.',
        'Le léopard saute de rocher en rocher.',
        'Nous allons à la piscine demain matin.',
        'Elle dessine une grande fleur jaune.',
        'Il met son manteau avant de sortir.',
        'Les grenouilles sautent dans la mare.',
        'Tu manges une pomme bien croquante.',
        'Le train arrive bientôt à la gare.',
        'Une petite souris cherche du fromage.',
        'Le vent fait danser les feuilles vertes.',
        'J\'aime lire des livres dans mon lit.',
        'Le boulanger vend du pain tout chaud.',
        'Les étoiles brillent pendant la nuit.',
        'Mon vélo roule vite sur le sentier.',
        'La pluie tombe doucement sur les vitres.',
        'Léo le léopard adore lire à voix haute.',
        'Le lapin blanc grignote une carotte.',
        'Ma sœur arrose les plantes du jardin.',
        'Le facteur apporte une lettre bleue.',
        'Des poissons nagent dans l\'eau claire.',
        'Nous construisons un grand château de sable.',
        'L\'écureuil cache ses noisettes dans l\'arbre.',
        'Le renard observe la forêt en silence.',
        'Je range mes crayons dans ma trousse.',
        'La maîtresse écrit la date au tableau.',
        'Un papillon bleu se pose sur ma main.',
        'Le bébé sourit en voyant son doudou.',
        'Ils préparent un pique-nique pour midi.',
        'Le cheval galope dans le grand pré.',
        'La cloche sonne la fin de la récréation.',
        'Tu bois un verre d\'eau bien fraîche.',
        'Le hérisson se promène sous les feuilles.',
        'Mon ami vient goûter à la maison.',
        'La neige recouvre les toits du village.',
        'Un nuage blanc ressemble à un mouton.',
        'Le chaton joue avec une pelote de laine.',
        'Je mets mes bottes pour sauter dans les flaques.',
        'Les abeilles fabriquent du bon miel doré.',
        'Grand-mère tricote une écharpe très douce.',
        'Le lion se repose à l\'ombre d\'un arbre.',
        'Nous chantons tous ensemble en musique.',
        'La fusée décolle vers les étoiles.',
        'Un dauphin saute au-dessus des vagues.',
        'Le jardinier plante des graines au printemps.',
        'Tu attaches tes lacets tout seul.',
        'Le hibou ouvre ses grands yeux la nuit.',
        'Le guépard court plus vite que le vent.',
        'Elle offre un joli dessin à son papa.',
        'Les canards glissent calmement sur le lac.',
        'J\'écoute le bruit des vagues sur la plage.',
        'Le feu crépite dans la cheminée.',
        'Un arc-en-ciel apparaît après l\'orage.',
        'Mes amis rigolent en lisant une blague.',
        'Le petit garçon ouvre la fenêtre du salon.',
        'Ma tante cueille des fraises dans le potager.',
        'Le bus jaune s\'arrête devant l\'école.',
        'Nous regardons les nuages passer dans le ciel.',
        'Un escargot grimpe lentement sur le mur.',
        'Le cuisinier coupe des légumes frais.',
        'Elle choisit un livre à la bibliothèque.',
        'Mon frère joue de la guitare dans sa chambre.',
        'Les oiseaux construisent un nid bien chaud.',
        'Tu poses ton cartable près de la porte.',
        'Le cerf-volant monte haut dans le vent.',
        'La mer est très calme ce matin.',
        'Il ramasse des coquillages sur la plage.',
        'Une coccinelle marche sur une feuille verte.',
        'Nous partageons une tarte aux pommes.',
        'Le chien remue la queue quand je rentre.',
        'Les feuilles d\'automne tombent sur le trottoir.',
        'Je ferme mon cahier après mes devoirs.',
        'Le pêcheur attend patiemment près de la rivière.',
        'Un petit nuage cache le soleil quelques secondes.',
        'La lampe éclaire doucement mon bureau.',
        'Mes cousins arrivent en train samedi matin.',
        'Le boulanger prépare des croissants tout chauds.',
        'Elle attache ses cheveux avec un ruban.',
        'Tu prêtes ton crayon rouge à ton voisin.',
        'Les moutons broutent l\'herbe sur la colline.',
        'Un petit bateau traverse le port tranquille.',
        'Le chat grimpe facilement sur le muret.',
        'Nous préparons une soupe chaude pour le dîner.',
        'La lune éclaire le jardin pendant la nuit.',
        'Il ouvre son parapluie dès les premières gouttes.',
        'Une biche traverse le chemin de la forêt.',
        'Je lave mes mains avant de passer à table.',
        'Le musicien accorde son violon avec soin.',
        'Les enfants applaudissent à la fin du spectacle.',
        'Un gros bourdon vole autour des lavandes.',
        'Ma voisine promène son petit chien blanc.',
        'Tu découpes une étoile dans du papier jaune.',
        'Le soleil se couche derrière les montagnes.',
        'Nous marchons sur un petit sentier de terre.',
        'La boulangère sourit à tous les clients.',
        'Un petit oiseau boit dans la flaque d\'eau.',
        'Elle range ses livres sur l\'étagère en bois.',
        'Le printemps réveille toutes les fleurs du parc.',
        'Je suis fier de lire de mieux en mieux.'
      ]
    }
  ];

  const ANIMAL_TIERS = [
    {
      id: 'tortue',
      name: 'Tortue Tranquille',
      shortName: 'Tortue',
      svg: ANIMAL_SVGS.tortue,
      gradeShort: 'Début CP',
      gradeLabel: 'Repère début CP',
      gradeInfo: 'Tu prends le temps de bien déchiffrer chaque mot : c\'est ainsi que se construisent des bases solides.',
      encouragement: 'Avec un peu d\'entraînement régulier, la lecture devient naturellement plus rapide.'
    },
    {
      id: 'lapin',
      name: 'Lapin Curieux',
      shortName: 'Lapin',
      svg: ANIMAL_SVGS.lapin,
      gradeShort: 'Fin CP',
      gradeLabel: 'Repère fin CP (~50 mots/min)',
      gradeInfo: 'Tu atteins déjà le rythme attendu en fin de CP. Tes yeux reconnaissent de plus en plus de mots d\'un coup.',
      encouragement: 'Encore quelques séries et tu rejoindras bientôt le rythme du Renard Agile.'
    },
    {
      id: 'renard',
      name: 'Renard Agile',
      shortName: 'Renard',
      svg: ANIMAL_SVGS.renard,
      gradeShort: 'CE1',
      gradeLabel: 'Repère CE1 (~70 mots/min)',
      gradeInfo: 'Ta lecture est fluide et régulière, dans le rythme habituel d\'un lecteur de CE1.',
      encouragement: 'Tu es sur la bonne voie pour atteindre le rythme du Léopard Rapide.'
    },
    {
      id: 'leopard',
      name: 'Léopard Rapide',
      shortName: 'Léopard',
      svg: ANIMAL_SVGS.leopard,
      gradeShort: 'CE2',
      gradeLabel: 'Repère CE2 (~90 mots/min)',
      gradeInfo: 'Tu atteins le rythme attendu en CE2 : ta lecture à voix haute est assurée et naturelle.',
      encouragement: 'Tu peux aussi t\'amuser à mettre le ton ou passer au niveau suivant.'
    },
    {
      id: 'guepard',
      name: 'Guépard Éclair',
      shortName: 'Guépard',
      svg: ANIMAL_SVGS.guepard,
      gradeShort: 'CM1–CM2',
      gradeLabel: 'Repère CM1 / CM2+ (110+ mots/min)',
      gradeInfo: 'Excellente aisance : ta lecture atteint le rythme des lecteurs de CM1 et CM2.',
      encouragement: 'Pense toujours à bien articuler et à comprendre ce que tu lis, c\'est l\'essentiel.'
    }
  ];

  const BADGES = [
    {
      id: 'first_session',
      svg: BADGE_SVGS.paw,
      title: 'Premiers pas',
      description: 'Terminer une première série de lecture.'
    },
    {
      id: 'five_sessions',
      svg: BADGE_SVGS.calendar,
      title: 'Lecteur régulier',
      description: 'Terminer 5 séries d\'entraînement.'
    },
    {
      id: 'ten_sessions',
      svg: BADGE_SVGS.award,
      title: 'Habitude ancrée',
      description: 'Terminer 10 séries d\'entraînement.'
    },
    {
      id: 'all_levels',
      svg: BADGE_SVGS.compass,
      title: 'Explorateur',
      description: 'Essayer les 3 niveaux : mots, groupes nominaux et phrases.'
    },
    {
      id: 'personal_best',
      svg: BADGE_SVGS.trending,
      title: 'En progrès',
      description: 'Améliorer son propre record sur un niveau.'
    },
    {
      id: 'tier_renard',
      svg: ANIMAL_SVGS.renard,
      title: 'Agilité du Renard',
      description: 'Atteindre au moins le palier Renard Agile.'
    },
    {
      id: 'tier_leopard',
      svg: ANIMAL_SVGS.leopard,
      title: 'Vitesse du Léopard',
      description: 'Atteindre le palier Léopard Rapide.'
    },
    {
      id: 'tier_guepard',
      svg: BADGE_SVGS.bolt,
      title: 'Éclair du Guépard',
      description: 'Atteindre le palier Guépard Éclair.'
    },
    {
      id: 'hundred_items',
      svg: BADGE_SVGS.book,
      title: '100 cartes lues',
      description: 'Lire au moins 100 cartes au total.'
    }
  ];

  function countWords(text) {
    if (!text) return 0;
    const cleaned = text
      .replace(/[.,!?;:«»"()]/g, ' ')
      .replace(/['’]/g, ' ')
      .trim();
    if (!cleaned) return 0;
    return cleaned.split(/\s+/).filter(Boolean).length;
  }

  function getLevelById(id) {
    return LEVELS.find((lvl) => lvl.id === id) || LEVELS[0];
  }

  function getTierForScore(levelId, wpm) {
    const level = getLevelById(levelId);
    let matchedId = 'tortue';
    for (const threshold of level.thresholds) {
      if (wpm >= threshold.minWpm) {
        matchedId = threshold.tierId;
      }
    }
    return ANIMAL_TIERS.find((t) => t.id === matchedId) || ANIMAL_TIERS[0];
  }

  function getNextTierInfo(levelId, currentTierId) {
    const level = getLevelById(levelId);
    const idx = level.thresholds.findIndex((t) => t.tierId === currentTierId);
    if (idx === -1 || idx >= level.thresholds.length - 1) return null;
    const nextThreshold = level.thresholds[idx + 1];
    const nextTier = ANIMAL_TIERS.find((t) => t.id === nextThreshold.tierId);
    return {
      tier: nextTier,
      minWpm: nextThreshold.minWpm
    };
  }

  function pickSeries(levelId, count) {
    const level = getLevelById(levelId);
    const target = Math.max(1, count || level.defaultCount);
    const result = [];

    while (result.length < target) {
      const pool = level.items.slice();
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      for (const item of pool) {
        if (result.length >= target) break;
        result.push(item);
      }
    }
    return result;
  }

  window.Leoparle.data = {
    SERIES_COUNTS,
    LEVELS,
    ANIMAL_TIERS,
    BADGES,
    countWords,
    getLevelById,
    getTierForScore,
    getNextTierInfo,
    pickSeries
  };
})();
