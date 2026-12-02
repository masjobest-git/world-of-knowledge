const missions = [
  {
    wrong: {
      0: [
        'litter',
        'Smeće na zemlji može oštetiti biljke i povrijediti životinje.',
      ],
      2: ['water', 'Otpad u rijeci zagađuje vodu i ugrožava vodene životinje.'],
    },
    question: 'Kako ćemo ukloniti otpad?',
    options: [
      ['Zakopati ga', 'bury'],
      ['Sakupiti i razvrstati ga', 'bin'],
      ['Ostaviti ga', 'meadow-trash'],
    ],
    correct: 1,
    actions: [
      ['Sakupi papir', 'meadow-trash'],
      ['Sakupi praznu flašu', 'bottle'],
      ['Odloži otpad u kantu', 'bin'],
    ],
    restored:
      'Livada i rijeka ponovo su čiste. Otpad odlažemo na predviđena mjesta.',
  },
  {
    wrong: {
      1: [
        'smog',
        'Dim zagađuje vazduh. Njega ne možemo ponovo koristiti kao torbu.',
      ],
      2: [
        'water',
        'Otpadna voda nije bezbjedna za piće bez odgovarajućeg prečišćavanja.',
      ],
    },
    question: 'Šta nosimo kada idemo u kupovinu?',
    options: [
      ['Platnenu torbu', 'bag'],
      ['Otpadnu vodu', 'dirty-water'],
      ['Dim', 'smoke'],
    ],
    correct: 0,
    actions: [
      ['Izaberi platnenu torbu', 'bag'],
      ['Odloži praznu ambalažu', 'bin'],
    ],
    restored: 'Torbu koristimo mnogo puta i tako stvaramo manje otpada.',
  },
  {
    wrong: {
      0: [
        'litter',
        'Staklo se ne razgrađuje kao biljni ostaci. U kompostu nije na pravom mjestu.',
      ],
      1: [
        'battery',
        'Baterije mogu ispustiti štetne materije u zemlju. Ne stavljamo ih u kompost.',
      ],
    },
    question: 'Šta pripada kompostu?',
    options: [
      ['Baterije', 'battery'],
      ['Staklo', 'bottle'],
      ['Biljni ostaci', 'banana'],
    ],
    correct: 2,
    actions: [
      ['Odvoji biljne ostatke', 'banana'],
      ['Neka odrasli odvoje ostali otpad', 'bin'],
      ['Napravi kompost', 'compost'],
    ],
    restored:
      'Biljni ostaci postepeno postaju kompost koji može obogatiti zemljište.',
  },
  {
    wrong: {
      0: ['water', 'Otvorena slavina nepotrebno troši vodu.'],
      2: [
        'energy',
        'Nepotrebno upaljena svjetla troše energiju. Proizvodnja energije može zagađivati prirodu.',
      ],
    },
    question: 'Kako možemo štedjeti resurse u kući?',
    options: [
      ['Upaliti sve sijalice', 'light-on'],
      ['Zatvoriti slavinu i ugasiti svjetlo', 'light-off'],
      ['Ostaviti vodu da teče', 'tap'],
    ],
    correct: 1,
    actions: [
      ['Zatvori slavinu', 'tap'],
      ['Ugasi nepotrebno svjetlo', 'light-off'],
    ],
    restored: 'Sačuvali smo vodu i energiju. Male navike čine razliku.',
  },
  {
    wrong: {
      1: [
        'wilt',
        'Kada iščupamo biljku, ona može uvenuti. Insekti gube hranu.',
      ],
      2: ['wilt', 'Gaženje oštećuje cvijeće i mala staništa u travi.'],
    },
    question: 'Kako ćemo pomoći biljkama da rastu?',
    options: [
      ['Ostaviti ih na miru i njegovati posađene biljke', 'flower'],
      ['Gaziti ih', 'trample'],
      ['Čupati korijenje', 'uproot'],
    ],
    correct: 0,
    actions: [
      ['Zaštiti cvijeće', 'flower'],
      ['Njeguj posađene biljke', 'care'],
      ['Sačuvaj livadu', 'clean-meadow'],
    ],
    restored: 'Biljke rastu kada ih čuvamo i kada imaju odgovarajuće uslove.',
  },
  {
    wrong: {
      0: [
        'smog',
        'Paljenje otpada stvara štetan dim. Djeca ne prilaze vatri; treba pozvati odrasle.',
      ],
      1: [
        'smog',
        'Motor koji radi bez potrebe stvara izduvne gasove i troši gorivo.',
      ],
    },
    question: 'Šta možemo učiniti za čistiji vazduh?',
    options: [
      ['Ostaviti auto upaljen', 'car'],
      ['Paliti smeće', 'burn'],
      ['Hodati kada je bezbjedno', 'walk'],
    ],
    correct: 2,
    actions: [
      ['Obavijesti odraslu osobu o dimu', 'smoke'],
      ['Izaberi bezbjednu šetnju', 'walk'],
    ],
    restored: 'Manje nepotrebnog sagorijevanja znači manje zagađenja vazduha.',
  },
  {
    wrong: {
      0: ['battery', 'Stare baterije nijesu kompost. Mogu zagaditi zemljište.'],
      2: [
        'battery',
        'Baterije mogu zagaditi vodu. Oštećene baterije ne diramo.',
      ],
    },
    question: 'Kome se obraćamo kada nađemo staru bateriju?',
    options: [
      ['Ostavljamo je u rijeci', 'river-trash'],
      ['Odrasloj osobi, za posebno prikupljanje', 'battery-bin'],
      ['Stavljamo je u kompost', 'compost'],
    ],
    correct: 1,
    actions: [
      ['Pozovi odraslu osobu', 'battery'],
      ['Prikaži posebno mjesto za baterije', 'battery-bin'],
    ],
    restored:
      'Odrasli su bezbjedno odvojili bateriju. Zemlja i voda su zaštićene.',
  },
  {
    wrong: {
      1: [
        'litter',
        'Zakopan otpad može ostati dugo u zemljištu i zagaditi ga.',
      ],
      2: ['litter', 'Životinje mogu progutati otpad ili se u njemu zaplesti.'],
    },
    question: 'Kako ostavljamo mjesto poslije izleta?',
    options: [
      ['Sakupimo otpad i odnesemo ga do kante', 'bin'],
      ['Zakopamo otpad', 'bury'],
      ['Ostavimo otpad životinjama', 'meadow-trash'],
    ],
    correct: 0,
    actions: [
      ['Sakupi papir', 'meadow-trash'],
      ['Sakupi praznu flašu', 'bottle'],
      ['Odnesi otpad do kante', 'bin'],
    ],
    restored:
      'Čista livada je bezbjedniji dom za životinje i lijepo mjesto za izlet.',
  },
  {
    wrong: {
      0: ['litter', 'Otpad u šumi može ugroziti životinje i biljke.'],
      1: [
        'wilt',
        'Drveću je potrebna voda. Kada nema dovoljno vode, može se osušiti.',
      ],
    },
    question: 'Kako čuvamo šumski dom životinja?',
    options: [
      ['Bacamo otpad', 'meadow-trash'],
      ['Oštećujemo drveće', 'dry-tree'],
      ['Čuvamo drveće i ne zagađujemo šumu', 'forest'],
    ],
    correct: 2,
    actions: [
      ['Zaštiti šumsko zemljište', 'bin'],
      ['Njeguj mlado drvo uz odrasle', 'care'],
      ['Sačuvaj stanište', 'forest'],
    ],
    restored: 'Zdrava šuma pruža hranu i sklonište mnogim živim bićima.',
  },
  {
    wrong: {
      0: [
        'wilt',
        'Lomljenje biljaka oštećuje prirodu i mjesta gdje žive životinje.',
      ],
      2: ['litter', 'Otpad može zagaditi zemlju, vodu i staništa.'],
    },
    question: 'Koji plan pomaže cijeloj Bašti?',
    options: [
      ['Lomimo biljke', 'broken'],
      ['Čuvamo biljke, vodu i životinje', 'care'],
      ['Bacamo smeće', 'meadow-trash'],
    ],
    correct: 1,
    actions: [
      ['Očisti livadu', 'bin'],
      ['Čuvaj vodu', 'clean-river'],
      ['Zaštiti biljke i životinje', 'forest'],
    ],
    restored: 'Zajedno smo obnovili Baštu! Prirodi pomažemo svakoga dana.',
  },
]

export function getEcologyRescue(quest, answer) {
  if (
    quest?.topic !== 'ecology' ||
    !Number.isInteger(quest.position) ||
    !Number.isInteger(answer) ||
    answer < 0 ||
    answer > 2 ||
    answer === quest.activity?.correctIndex
  )
    return null
  const mission = missions[quest.position - 1]
  const wrong = mission?.wrong[answer]
  if (!wrong) return null
  return { ...mission, effect: wrong[0], consequence: wrong[1] }
}

export function startEcologyRescue(quest, answer) {
  const mission = getEcologyRescue(quest, answer)
  return mission
    ? { mission, phase: 'question', selected: null, wrong: false, done: [] }
    : null
}

export function ecologyRescueTransition(state, action) {
  if (!state) return state
  if (
    state.phase === 'question' &&
    action.type === 'select' &&
    Number.isInteger(action.index) &&
    action.index >= 0 &&
    action.index < 3
  )
    return { ...state, selected: action.index, wrong: false }
  if (
    state.phase === 'question' &&
    action.type === 'verify' &&
    state.selected !== null
  ) {
    return state.selected === state.mission.correct
      ? { ...state, phase: 'repair', wrong: false }
      : { ...state, wrong: true }
  }
  if (
    state.phase === 'repair' &&
    action.type === 'repair' &&
    Number.isInteger(action.index) &&
    action.index >= 0 &&
    action.index < state.mission.actions.length &&
    !state.done.includes(action.index) &&
    (action.index !== state.mission.actions.length - 1 ||
      state.done.length === action.index)
  ) {
    const done = [...state.done, action.index]
    return {
      ...state,
      done,
      phase:
        done.length === state.mission.actions.length ? 'restored' : 'repair',
    }
  }
  if (state.phase === 'restored' && action.type === 'return') return null
  return state
}

export function ecologyNatureHealth(state) {
  if (!state || state.phase === 'restored') return 100
  return (
    60 + Math.round((40 * state.done.length) / state.mission.actions.length)
  )
}
