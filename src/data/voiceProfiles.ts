import { CharacterId, EmotionTag, VoiceId, VoiceProfile } from '../types/story';

export const CHARACTER_VOICE_IDS: Record<CharacterId, VoiceId> = {
  narrador: 'VOICE_NARRATOR',
  shrek: 'VOICE_SHREK',
  burro: 'VOICE_DONKEY',
  fiona: 'VOICE_FIONA',
  gato: 'VOICE_PUSS',
  farquaad: 'VOICE_FARQUAAD',
  hada: 'VOICE_FAIRY_GODMOTHER',
  principe: 'VOICE_CHARMING',
  jengibre: 'VOICE_GINGY',
  pinocho: 'VOICE_PINOCCHIO',
  dragona: 'VOICE_DRAGON',
  lobo: 'VOICE_WOLF',
  cerditos: 'VOICE_THREE_PIGS',
};

export const EMOTION_TAG_LABELS: Record<EmotionTag, string> = {
  alegría: 'Alegría',
  sorpresa: 'Sorpresa',
  ironía: 'Ironía',
  curiosidad: 'Curiosidad',
  preocupación: 'Preocupación',
  enfado: 'Enfado',
  tristeza: 'Tristeza',
  duda: 'Duda',
  seguridad: 'Seguridad',
  reflexión: 'Reflexión',
  entusiasmo: 'Entusiasmo',
};

export interface CharacterCardMeta {
  id: CharacterId;
  name: string;
  role: string;
  initials: string;
  badgeColor: string;
  portraitKey: string;
}

export const TRANSMEDIA_CAST_IDS: CharacterId[] = [
  'shrek',
  'fiona',
  'burro',
  'gato',
  'farquaad',
  'dragona',
  'pinocho',
  'principe',
  'hada',
  'lobo',
  'cerditos',
  'jengibre',
];

export const ALL_CHARACTER_METADATA: Record<CharacterId, CharacterCardMeta> = {
  narrador: {
    id: 'narrador',
    name: 'Narrador',
    role: 'Voz del cuento',
    initials: 'NA',
    badgeColor: '#92400e',
    portraitKey: 'introScene',
  },
  shrek: {
    id: 'shrek',
    name: 'Shrek',
    role: 'Ogro del pantano',
    initials: 'SH',
    badgeColor: '#4d7c0f',
    portraitKey: 'shrekMain',
  },
  fiona: {
    id: 'fiona',
    name: 'Fiona',
    role: 'Princesa valiente',
    initials: 'FI',
    badgeColor: '#15803d',
    portraitKey: 'fiona',
  },
  burro: {
    id: 'burro',
    name: 'Burro',
    role: 'Amigo entusiasta',
    initials: 'BU',
    badgeColor: '#78716c',
    portraitKey: 'burro',
  },
  gato: {
    id: 'gato',
    name: 'Gato con Botas',
    role: 'Espadachín galante',
    initials: 'GA',
    badgeColor: '#c2410c',
    portraitKey: 'gato',
  },
  farquaad: {
    id: 'farquaad',
    name: 'Lord Farquaad',
    role: 'Gobernante de Duloc',
    initials: 'LF',
    badgeColor: '#991b1b',
    portraitKey: 'principe',
  },
  dragona: {
    id: 'dragona',
    name: 'Dragona',
    role: 'Guardiana incomprendida',
    initials: 'DR',
    badgeColor: '#be185d',
    portraitKey: 'introScene',
  },
  pinocho: {
    id: 'pinocho',
    name: 'Pinocho',
    role: 'Marioneta sincera',
    initials: 'PI',
    badgeColor: '#0369a1',
    portraitKey: 'jengiAlt',
  },
  principe: {
    id: 'principe',
    name: 'Príncipe Encantador',
    role: 'Galán vanidoso',
    initials: 'PE',
    badgeColor: '#b45309',
    portraitKey: 'principe',
  },
  hada: {
    id: 'hada',
    name: 'Hada Madrina',
    role: 'Dama calculadora',
    initials: 'HM',
    badgeColor: '#7e22ce',
    portraitKey: 'hada',
  },
  lobo: {
    id: 'lobo',
    name: 'Lobo Feroz',
    role: 'Criatura tranquila',
    initials: 'LO',
    badgeColor: '#334155',
    portraitKey: 'shrek2',
  },
  cerditos: {
    id: 'cerditos',
    name: 'Tres Cerditos',
    role: 'Trío solidario',
    initials: '3C',
    badgeColor: '#db2777',
    portraitKey: 'bebes',
  },
  jengibre: {
    id: 'jengibre',
    name: 'Jengibre (Jengi)',
    role: 'Galleta valiente',
    initials: 'JE',
    badgeColor: '#a16207',
    portraitKey: 'jengi',
  },
};

export const VOICE_PROFILES_REGISTRY: Record<CharacterId, VoiceProfile> = {
  narrador: {
    characterId: 'narrador',
    voiceId: 'VOICE_NARRATOR',
    displayName: 'Narrador del Cuento',
    gender: 'masculino',
    register: 'grave',
    warmth: 'Cálida, clara y constante',
    personalityLabel: 'Voz única cinematográfica de ritmo natural y fluido',
    archetypeName: 'VOICE_NARRATOR · Narrador del cuento',
    voicePrompt:
      'Voz masculina adulta de registro grave, cálida, clara y perfectamente articulada en español latinoamericano natural y neutral. Mantiene exactamente el mismo timbre e identidad en todo momento; ritmo oral fluido y natural de narrador cinematográfico de cuento, sin lentitud artificial.',
    defaultActingInstruction:
      'Narración de cuento fluida, natural y expresiva con ritmo constante.',
    geminiVoiceName: 'Charon',
    pitch: 0.80,
    rate: 1.00,
    volume: 0.96,
    expressivity: 0.72,
    customAudioUrl: '',
    generatedAudioDataUrl: '',
  },
  shrek: {
    characterId: 'shrek',
    voiceId: 'VOICE_SHREK',
    displayName: 'Shrek',
    gender: 'masculino',
    register: 'grave',
    warmth: 'Cálida, expresiva, ágil y con chispa divertida',
    personalityLabel: 'Masculina grave ligera, expresiva, divertida y ágil',
    archetypeName: 'VOICE_SHREK · Ogro del pantano',
    voicePrompt:
      'Voz masculina adulta de registro grave moderado, cálida y ágil (nunca pesada, cavernosa ni demasiado gruesa) en español latinoamericano natural. Muy expresiva, simpática y divertida, con humor irónico juguetón, ritmo conversacional vivo y ternura espontánea.',
    defaultActingInstruction:
      'Habla con tono expresivo, divertido y ritmo ágil; combina humor pícaro de ogro simpático con calidez natural.',
    geminiVoiceName: 'Fenrir',
    pitch: 0.76,
    rate: 1.06,
    volume: 1.0,
    expressivity: 0.92,
    customAudioUrl: '',
    generatedAudioDataUrl: '',
  },
  burro: {
    characterId: 'burro',
    voiceId: 'VOICE_DONKEY',
    displayName: 'Burro',
    gender: 'masculino',
    register: 'agudo',
    warmth: 'Aguda, brillante, nasal y explosiva',
    personalityLabel: 'Masculina aguda, muy rápida, entusiasta y teatral',
    archetypeName: 'VOICE_DONKEY · Compañero entusiasta',
    voicePrompt:
      'Voz masculina de registro AGUDO, brillante, muy expresiva y ligeramente nasal en español latinoamericano natural. Ritmo muy rápido, entusiasmo desbordante, espontaneidad, sorpresa, humor e inflexiones altas y cambiantes incluso en frases cortas.',
    defaultActingInstruction:
      'Voz aguda con ritmo muy ágil, energía alta, entonación ascendente de entusiasmo y humor espontáneo.',
    geminiVoiceName: 'Puck',
    pitch: 1.78,
    rate: 1.24,
    volume: 1.0,
    expressivity: 0.95,
    customAudioUrl: '',
    generatedAudioDataUrl: '',
  },
  fiona: {
    characterId: 'fiona',
    voiceId: 'VOICE_FIONA',
    displayName: 'Fiona',
    gender: 'femenino',
    register: 'medio-alto',
    warmth: 'Claramente femenina, dulce, brillante y firme',
    personalityLabel: 'Femenina adulta joven, luminosa, segura y valiente',
    archetypeName: 'VOICE_FIONA · Princesa decidida',
    voicePrompt:
      'Voz claramente FEMENINA de mujer adulta joven, registro medio-alto luminoso, cálida, melodiosa, firme y muy expresiva en español latinoamericano natural. Suena inequívocamente como una mujer segura, inteligente, cercana y valiente.',
    defaultActingInstruction:
      'Tono femenino claro, cercano y decidido; alterna dulzura luminosa y determinación valiente.',
    geminiVoiceName: 'Aoede',
    pitch: 1.56,
    rate: 1.02,
    volume: 0.98,
    expressivity: 0.84,
    customAudioUrl: '',
    generatedAudioDataUrl: '',
  },
  gato: {
    characterId: 'gato',
    voiceId: 'VOICE_PUSS',
    displayName: 'Gato con Botas',
    gender: 'masculino',
    register: 'medio',
    warmth: 'Aterciopelada, teatral y galante',
    personalityLabel: 'Masculina media, galante, persuasiva y segura',
    archetypeName: 'VOICE_PUSS · Espadachín galante',
    voicePrompt:
      'Voz masculina de registro medio, aterciopelada, teatral, elegante y con dicción precisa en español latinoamericano natural y neutral. Interpretación dramática en su justa medida, persuasiva, aventurera, pícara y segura.',
    defaultActingInstruction:
      'Interpretación teatral, elegante y segura; usa entonación persuasiva con un toque pícaro.',
    geminiVoiceName: 'Orus',
    pitch: 0.94,
    rate: 0.94,
    volume: 0.98,
    expressivity: 0.86,
    customAudioUrl: '',
    generatedAudioDataUrl: '',
  },
  farquaad: {
    characterId: 'farquaad',
    voiceId: 'VOICE_FARQUAAD',
    displayName: 'Lord Farquaad',
    gender: 'masculino',
    register: 'medio-alto',
    warmth: 'Tensa, nasal-aguda y autoritaria',
    personalityLabel: 'Masculina medio-aguda, apretada, mandona y formal',
    archetypeName: 'VOICE_FARQUAAD · Gobernante rígido',
    voicePrompt:
      'Voz masculina de registro medio-agudo, algo apretada, nasal y con pronunciación rígida en español latinoamericano natural. Tono autoritario, presumido, mandón y exageradamente formal, contrastando con su baja estatura.',
    defaultActingInstruction:
      'Dicción tensa y exacta; tono autoritario, rígido y exageradamente formal, exigiendo obediencia absoluta.',
    geminiVoiceName: 'Puck',
    pitch: 1.24,
    rate: 1.08,
    volume: 0.98,
    expressivity: 0.84,
    customAudioUrl: '',
    generatedAudioDataUrl: '',
  },
  hada: {
    characterId: 'hada',
    voiceId: 'VOICE_FAIRY_GODMOTHER',
    displayName: 'Hada Madrina',
    gender: 'femenino',
    register: 'medio-alto',
    warmth: 'Femenina madura, melosa, glamorosa y aguda',
    personalityLabel: 'Femenina madura, elegante, persuasiva e irónica',
    archetypeName: 'VOICE_FAIRY_GODMOTHER · Dama calculadora',
    voicePrompt:
      'Voz inequívocamente FEMENINA madura, soprano-mezzo brillante, glamorosa, melosa y envolvente en español latinoamericano natural. Proyecta dulzura teatral por fuera y firmeza calculadora e ironía por debajo.',
    defaultActingInstruction:
      'Voz femenina melosa, glamorosa y controlada en la superficie, con ironía fina y firmeza persuasiva debajo.',
    geminiVoiceName: 'Kore',
    pitch: 1.44,
    rate: 0.96,
    volume: 0.96,
    expressivity: 0.88,
    customAudioUrl: '',
    generatedAudioDataUrl: '',
  },
  principe: {
    characterId: 'principe',
    voiceId: 'VOICE_CHARMING',
    displayName: 'Príncipe Encantador',
    gender: 'masculino',
    register: 'medio-alto',
    warmth: 'Brillante, pulida y afectada',
    personalityLabel: 'Masculina limpia, brillante, vanidosa y teatral',
    archetypeName: 'VOICE_CHARMING · Galán vanidoso',
    voicePrompt:
      'Voz masculina limpia, brillante y afectada en español latinoamericano natural. Transmite vanidad, presunción, exceso de confianza y entonación exageradamente elegante como quien siempre posa para lucirse.',
    defaultActingInstruction:
      'Entonación brillante, confiada y exageradamente elegante; posa con dramatismo vanidoso y sonrisa ensayada.',
    geminiVoiceName: 'Achird',
    pitch: 1.08,
    rate: 0.96,
    volume: 0.96,
    expressivity: 0.88,
    customAudioUrl: '',
    generatedAudioDataUrl: '',
  },
  jengibre: {
    characterId: 'jengibre',
    voiceId: 'VOICE_GINGY',
    displayName: 'Jengibre',
    gender: 'masculino',
    register: 'muy-agudo',
    warmth: 'Bien aguda, finísima, rápida y chispeante',
    personalityLabel: 'Voz bien aguda de galleta diminuta, veloz y valiente',
    archetypeName: 'VOICE_GINGY · Galleta valiente',
    voicePrompt:
      'Voz BIEN AGUDA, finísima, chillona, veloz y chispeante de personaje diminuto en español latinoamericano natural. Combina tono muy alto, rapidez nerviosa, valentía frente al peligro y humor desbordante.',
    defaultActingInstruction:
      'Tono bien agudo y rápido; mezcla tensión nerviosa con valentía desafiante y chispa cómica.',
    geminiVoiceName: 'Leda',
    pitch: 2.08,
    rate: 1.28,
    volume: 0.98,
    expressivity: 0.96,
    customAudioUrl: '',
    generatedAudioDataUrl: '',
  },
  pinocho: {
    characterId: 'pinocho',
    voiceId: 'VOICE_PINOCCHIO',
    displayName: 'Pinocho',
    gender: 'masculino',
    register: 'agudo',
    warmth: 'Juvenil, inquieta, nerviosa y algo insegura',
    personalityLabel: 'Masculina juvenil, inquieta, ingenua y espontánea',
    archetypeName: 'VOICE_PINOCCHIO · Marioneta sincera',
    voicePrompt:
      'Voz masculina juvenil de marioneta en español latinoamericano natural, inquieta, nerviosa, ingenua y espontánea, con timbre ligero y agudo variable que refleja duda o emoción sincera cuando intenta decir la verdad.',
    defaultActingInstruction:
      'Ritmo inquieto y espontáneo, con ligeras vacilaciones nerviosas e inflexión juvenil.',
    geminiVoiceName: 'Zephyr',
    pitch: 1.66,
    rate: 1.12,
    volume: 0.98,
    expressivity: 0.92,
    customAudioUrl: '',
    generatedAudioDataUrl: '',
  },
  dragona: {
    characterId: 'dragona',
    voiceId: 'VOICE_DRAGON',
    displayName: 'Dragona',
    gender: 'femenino',
    register: 'grave',
    warmth: 'Femenina poderosa, protectora, cálida y majestuosa',
    personalityLabel: 'Femenina grave y majestuosa, protectora y emotiva',
    archetypeName: 'VOICE_DRAGON · Guardiana leal',
    voicePrompt:
      'Voz FEMENINA poderosa y resonante, de registro contralto grave pero claramente femenino en español latinoamericano natural. Proyecta fuerza majestuosa, ternura protectora hacia su familia y nobleza frente a quienes la juzgan como monstruo.',
    defaultActingInstruction:
      'Tono femenino grave, imponente y cálido, con fuerza protectora y dignidad serena.',
    geminiVoiceName: 'Despina',
    pitch: 0.86,
    rate: 0.94,
    volume: 0.98,
    expressivity: 0.84,
    customAudioUrl: '',
    generatedAudioDataUrl: '',
  },
  lobo: {
    characterId: 'lobo',
    voiceId: 'VOICE_WOLF',
    displayName: 'Lobo Feroz',
    gender: 'masculino',
    register: 'medio',
    warmth: 'Relajada, irónica, tranquila y cómplice',
    personalityLabel: 'Masculina media relajada, irónica y despreocupada',
    archetypeName: 'VOICE_WOLF · Lobo sin prejuicios',
    voicePrompt:
      'Voz masculina de registro medio-bajo, relajada, tranquila y levemente irónica en español latinoamericano natural. Suena cómodo, sensato y lejos de los clichés del lobo malvado.',
    defaultActingInstruction:
      'Ritmo relajado, entonación tranquila y humor sutil, rompiendo el cliché de feroz.',
    geminiVoiceName: 'Algenib',
    pitch: 0.96,
    rate: 1.00,
    volume: 0.98,
    expressivity: 0.74,
    customAudioUrl: '',
    generatedAudioDataUrl: '',
  },
  cerditos: {
    characterId: 'cerditos',
    voiceId: 'VOICE_THREE_PIGS',
    displayName: 'Tres Cerditos',
    gender: 'masculino',
    register: 'agudo',
    warmth: 'Expresiva, solidaria, ligera y humorística',
    personalityLabel: 'Juvenil aguda, vivaz, ingeniosa y cooperativa',
    archetypeName: 'VOICE_THREE_PIGS · Trío solidario',
    voicePrompt:
      'Voz masculina juvenil de registro medio-agudo, vivaz, solidaria y expresiva en español latinoamericano natural, con ritmo ágil y entusiasmo colectivo de tres hermanos que se apoyan entre sí.',
    defaultActingInstruction:
      'Tono agudo amigable, ritmo vivaz y complicidad solidaria.',
    geminiVoiceName: 'Achird',
    pitch: 1.54,
    rate: 1.14,
    volume: 0.98,
    expressivity: 0.90,
    customAudioUrl: '',
    generatedAudioDataUrl: '',
  },
};

export interface ComparisonLine {
  characterId: CharacterId;
  voiceId: VoiceId;
  speakerName: string;
  text: string;
  actingInstruction: string;
}

export const ALL_VOICES_COMPARISON_LINES: ComparisonLine[] = [
  {
    characterId: 'narrador',
    voiceId: 'VOICE_NARRATOR',
    speakerName: 'Narrador',
    text: 'En el corazón del pantano, todos los habitantes del reino se reunieron para probar su voz.',
    actingInstruction:
      'Narración fluida, natural y expresiva, manteniendo un ritmo constante de cuento.',
  },
  {
    characterId: 'shrek',
    voiceId: 'VOICE_SHREK',
    speakerName: 'Shrek',
    text: '¿Una reunión en mi pantano? Genial... justo lo que necesitaba antes de desayunar.',
    actingInstruction:
      'Ritmo ágil, tono grave ligero, muy expresivo y con humor divertido.',
  },
  {
    characterId: 'burro',
    voiceId: 'VOICE_DONKEY',
    speakerName: 'Burro',
    text: '¡Ay, Shrek, no seas amargado! ¡Si esto va a sonar increíble, hasta podemos cantar después!',
    actingInstruction:
      'Velocidad alta, entusiasmo desbordante, tono agudo y chispa bromista.',
  },
  {
    characterId: 'fiona',
    voiceId: 'VOICE_FIONA',
    speakerName: 'Fiona',
    text: 'Ordenémonos un momento. Si cada quien habla claro y con firmeza, esta historia va a cobrar vida.',
    actingInstruction:
      'Tono femenino medio, claro, firme y cercano, mediando con seguridad.',
  },
  {
    characterId: 'gato',
    voiceId: 'VOICE_PUSS',
    speakerName: 'Gato con Botas',
    text: 'Por supuesto, mi señora... Aunque admito que una pizca de misterio y elegancia siempre eleva la escena.',
    actingInstruction:
      'Cálido, teatral y seguro de sí mismo, con elegancia pícara.',
  },
  {
    characterId: 'farquaad',
    voiceId: 'VOICE_FARQUAAD',
    speakerName: 'Lord Farquaad',
    text: '¡Silencio! Exijo precisión absoluta. En mis dominios nadie improvisa sin mi autorización.',
    actingInstruction:
      'Registro medio-agudo, tenso, autoritario y exageradamente formal.',
  },
  {
    characterId: 'hada',
    voiceId: 'VOICE_FAIRY_GODMOTHER',
    speakerName: 'Hada Madrina',
    text: 'Querido, no te alteres... Con un poco de encanto y las palabras justas, todos terminan haciendo lo que conviene.',
    actingInstruction:
      'Dulzura superficial elegante y melosa, con ironía firme y calculadora por debajo.',
  },
  {
    characterId: 'principe',
    voiceId: 'VOICE_CHARMING',
    speakerName: 'Príncipe Encantador',
    text: 'Francamente, es obvio quién tiene la voz más deslumbrante y refinada de todo Muy Muy Lejano.',
    actingInstruction:
      'Pulida, confiada y exageradamente elegante, posando con vanidad.',
  },
  {
    characterId: 'jengibre',
    voiceId: 'VOICE_GINGY',
    speakerName: 'Jengibre',
    text: '¡Oye, no me subestimen por ser pequeño! ¡Soy rápido, valiente y tengo más carácter que medio castillo!',
    actingInstruction:
      'Aguda, rápida, vivaz y valiente con chispas de humor nervioso.',
  },
  {
    characterId: 'pinocho',
    voiceId: 'VOICE_PINOCCHIO',
    speakerName: 'Pinocho',
    text: '¿Yo? Eh... ¡bueno, no es que esté nervioso ni nada parecido! Es solo que si digo una mentira... mejor digo la verdad.',
    actingInstruction:
      'Voz juvenil inquieta, espontánea y ligeramente insegura al dudar.',
  },
  {
    characterId: 'dragona',
    voiceId: 'VOICE_DRAGON',
    speakerName: 'Dragona',
    text: 'Dicen que solo soy fuego y escamas, pero también sé cuidar a quienes amo sin pedir permiso.',
    actingInstruction:
      'Femenina grave, majestuosa y protectora con nobleza.',
  },
  {
    characterId: 'lobo',
    voiceId: 'VOICE_WOLF',
    speakerName: 'Lobo Feroz',
    text: 'A ver, que lleve bata de flores no me hace menos sensato que cualquier caballero con armadura.',
    actingInstruction:
      'Tranquila, relajada y con ironía serena.',
  },
  {
    characterId: 'cerditos',
    voiceId: 'VOICE_THREE_PIGS',
    speakerName: 'Tres Cerditos',
    text: '¡Cuando trabajamos en equipo nadie derriba nuestra historia ni nos encierra en un cuento viejo!',
    actingInstruction:
      'Ágil, solidaria y entusiasta.',
  },
];

export const VOICE_STUDY_SAMPLE_TEXTS: Record<CharacterId, string> = {
  narrador:
    'Cuando cayó la neblina sobre el pantano, un silencio antiguo anunció que algo extraordinario estaba por comenzar.',
  shrek:
    '¿No puedes darme un solo minuto de tranquilidad? Mira... solo asegúrate de no pisar el lodo limpio.',
  burro:
    '¡Shrek! ¡Amigo! ¡Tenemos que hablar! ¡Tengo tantas ideas para esta aventura que no sé ni por dónde empezar!',
  fiona:
    'No nos detendremos aquí. Si avanzamos juntos y con la cabeza fría, llegaremos antes del anochecer.',
  gato:
    'Tranquilo, compañero... Todo gran héroe necesita aliados leales y un poco de estilo cuando la situación se complica.',
  farquaad:
    '¡Atención! Bienvenidos a Duloc, donde el orden es impecable y cada regla se cumple al pie de la letra.',
  hada:
    'Querido, todo es cuestión de presentación... y de entender quién mueve realmente los hilos en este reino.',
  principe:
    'Míralo bien: el porte, la sonrisa perfecta, la entonación justa... el encanto real no se improvisa.',
  jengibre:
    '¡No toques mis botones de gomita! ¡Podré ser de galleta, pero nadie frena este recorrido!',
  pinocho:
    '¡Oigan, yo sí soy un niño de verdad! Bueno... casi, pero prometo que no me crecerá la nariz en esta historia.',
  dragona:
    'No temas acercarte a mi torre; quienes aprenden a mirar más allá de las llamas descubren una aliada leal.',
  lobo:
    '¿Lobo feroz? Solo quiero tomar un té tranquilo y dejar atrás esos chismes de la abuelita.',
  cerditos:
    '¡Construimos ladrillo a ladrillo una historia más justa donde ninguna criatura se quede sin hogar!',
};
