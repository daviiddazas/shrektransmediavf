import { BookWorld2D, GalleryResource, StoryConfig } from '../types/story';
import { getCharacterImageUrl } from './characterRegistry';
import { VOICE_PROFILES_REGISTRY } from './voiceProfiles';

export const PROVIDED_SHREK_IMAGES = {
  world1: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/mundo%201.png',
  world2: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/Mundo%202.png',
  world3: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/Mundo%203.png',
  world4: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/Mundo%204.png',
  station1: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/Estaci%C3%B3n%201.png',
  station2: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/Estaci%C3%B3n%202.png',
  station3: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/Estaci%C3%B3n%203.png',
  station4: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/Estaci%C3%B3n%204.png',
  station5: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/Estacion%205.png',
  introScene: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/1.jpg',
  shrekPoseA:
    'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/59f877cd3cec115efb362383.png',
  shrekPoseB:
    'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/59f8782b3cec115efb362386.png',
  gato: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/Gato.jpg',
  hada: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/ada.jpg',
  bebes: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/bebes.jpg',
  burro: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/burro.jpg',
  fionaCombate:
    'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/fiona%20combate.png',
  fiona: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/fiona.jpg',
  jengiAlt: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/jegi%202.png',
  jengi: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/jengi.png',
  principe:
    'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/principe.jpg',
  shrek2:
    'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/shreck%202.jpg',
  shrekMain:
    'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/shreck.webp',
} as const;

export const TEACHER_IMAGE_GALLERY: GalleryResource[] = [
  { id: 'img-world-1', label: 'Mundo 1 · Pantano', url: PROVIDED_SHREK_IMAGES.world1 },
  { id: 'img-world-2', label: 'Mundo 2 · Bosque', url: PROVIDED_SHREK_IMAGES.world2 },
  { id: 'img-world-3', label: 'Mundo 3 · Reino 3D', url: PROVIDED_SHREK_IMAGES.world3 },
  { id: 'img-world-4', label: 'Mundo 4 · Plaza del Destino', url: PROVIDED_SHREK_IMAGES.world4 },
  { id: 'img-st-1', label: 'Estación 1 · Introducción', url: PROVIDED_SHREK_IMAGES.station1 },
  { id: 'img-st-2', label: 'Estación 2 · Historia', url: PROVIDED_SHREK_IMAGES.station2 },
  { id: 'img-st-3', label: 'Estación 3 · Aprendizajes', url: PROVIDED_SHREK_IMAGES.station3 },
  { id: 'img-st-4', label: 'Estación 4 · Actividad Transmedia', url: PROVIDED_SHREK_IMAGES.station4 },
  { id: 'img-st-5', label: 'Estación 5 · Reflexión Final', url: PROVIDED_SHREK_IMAGES.station5 },
  { id: 'img-1', label: 'Escena de cuento', url: PROVIDED_SHREK_IMAGES.introScene },
  { id: 'img-shrek-main', label: 'Shrek en el pantano', url: PROVIDED_SHREK_IMAGES.shrekMain },
  { id: 'img-shrek-2', label: 'Shrek retrato', url: PROVIDED_SHREK_IMAGES.shrek2 },
  { id: 'img-shrek-a', label: 'Shrek aventura', url: PROVIDED_SHREK_IMAGES.shrekPoseA },
  { id: 'img-shrek-b', label: 'Shrek guardia', url: PROVIDED_SHREK_IMAGES.shrekPoseB },
  { id: 'img-burro', label: 'Burro', url: PROVIDED_SHREK_IMAGES.burro },
  { id: 'img-fiona', label: 'Princesa Fiona', url: PROVIDED_SHREK_IMAGES.fiona },
  { id: 'img-fiona-combate', label: 'Fiona en combate', url: PROVIDED_SHREK_IMAGES.fionaCombate },
  { id: 'img-gato', label: 'Gato con Botas', url: PROVIDED_SHREK_IMAGES.gato },
  { id: 'img-hada', label: 'Hada Madrina', url: PROVIDED_SHREK_IMAGES.hada },
  { id: 'img-principe', label: 'Príncipe Encantador', url: PROVIDED_SHREK_IMAGES.principe },
  { id: 'img-jengi', label: 'Jengibre (Jengi)', url: PROVIDED_SHREK_IMAGES.jengi },
  { id: 'img-jengi-2', label: 'Jengibre expresión', url: PROVIDED_SHREK_IMAGES.jengiAlt },
  { id: 'img-bebes', label: 'Bebés ogro y familia', url: PROVIDED_SHREK_IMAGES.bebes },
];

export const DEFAULT_SCENE_STYLE_INSTRUCTIONS = `Actúa como director y elenco de doblaje dando vida a una historia interactiva de Shrek en español latinoamericano natural y neutral.
[Instrucciones de estilo]
Cada personaje debe conservar su identidad vocal única (género, registro, ritmo, calidez y personalidad), evitando entonaciones idénticas o robóticas.
El Narrador mantiene siempre una misma voz cálida y ritmo oral fluido y natural.
No leas los nombres de los personajes ni las acotaciones entre paréntesis; úsalas solo para modular la interpretación.`;

export const DEFAULT_SCENE_SCRIPT = `Narrador: (Narración fluida, cálida y cinematográfica) Cuando Shrek llegó al pantano, encontró a un visitante que parecía tener muchas cosas que contar.
Burro: (Rápido, emocionado y con mucha energía) ¡Shrek! ¡Amigo! ¡Tenemos que hablar! ¡Y tengo muchísimas cosas que contarte!
Shrek: (Expresivo, divertido y con ritmo ágil) ¿No puedes tener un solo minuto de tranquilidad?
Burro: (Espontáneo y bromista, cambiando de tono al instante) ¡Claro que sí! Bueno... ¡quizás después!`;

export const FULL_CAST_SCENE_SCRIPT = `Narrador: (Narración fluida y cinematográfica) En el corazón del pantano, todos los habitantes del reino se reunieron para probar su voz.
Shrek: (Grave ligero, expresivo, pícaro y ágil) ¿Una reunión en mi pantano? Genial... justo lo que necesitaba antes de desayunar.
Burro: (Agudo, rápido y entusiasta) ¡Ay, Shrek, no seas amargado! ¡Si esto va a sonar increíble, hasta podemos cantar después!
Fiona: (Femenina media-alta, clara y firme) Ordenémonos un momento. Si cada quien habla claro y con firmeza, esta historia va a cobrar vida.
Gato con Botas: (Medio, cálido y teatral) Por supuesto, mi señora... Aunque admito que una pizca de misterio y elegancia siempre eleva la escena.
Lord Farquaad: (Medio-agudo, tenso y autoritario) ¡Silencio! Exijo precisión absoluta. En mis dominios nadie improvisa sin mi autorización.
Hada Madrina: (Femenina suave, melosa y calculadora) Querido, no te alteres... Con un poco de encanto y las palabras justas, todos terminan haciendo lo que conviene.
Príncipe Encantador: (Medio-agudo, pulido y vanidoso) Francamente, es obvio quién tiene la voz más deslumbrante y refinada de todo Muy Muy Lejano.
Jengibre: (Bien agudo, rápido, nervioso y valiente) ¡Oye, no me subestimen por ser pequeño! ¡Soy rápido, valiente y tengo más carácter que medio castillo!
Pinocho: (Juvenil, inquieto y espontáneo) ¡Oigan, yo también vine a contar la verdad! Aunque bueno... espero que no se note que estoy algo nervioso.
Dragona: (Femenina grave, majestuosa y protectora) Tal vez me teman por mis escamas, pero mi voz defiende a quienes son juzgados sin razón.
Lobo Feroz: (Tranquilo, relajado e irónico) Qué alivio estar aquí sin que nadie grite al ver mi bata de flores.
Tres Cerditos: (Agudos, ágiles y solidarios) ¡Juntos construimos una historia nueva donde ningún prejuicio nos cierre las puertas!`;

export const DEFAULT_BOOK_WORLDS: BookWorld2D[] = [
  {
    id: 1,
    number: 1,
    title: 'MUNDO 1: EL PANTANO Y EL PROPÓSITO',
    subtitle: 'Propósito y Audiencia del Relato',
    shortDescription:
      'El hogar de Shrek revela cómo el rechazo social convierte un pantano tranquilo en refugio frente a quienes juzgan sin conocer.',
    educationalInfo:
      'Desde este primer territorio se establece el propósito central de la narrativa transmedia y la audiencia a la que interpela: comprender por qué las apariencias generan aislamiento y cómo la empatía abre nuevas lecturas del cuento.',
    highlights: [
      'Propósito: Cuestionar las etiquetas que separan a las personas por su aspecto.',
      'Audiencia: Estudiantes y jóvenes lectores capaces de leer entre líneas más allá del cuento clásico.',
    ],
    imageUrl: PROVIDED_SHREK_IMAGES.world1,
    interactionLabel: 'Explorar propósito del mundo',
    isPortalTo3D: false,
    pageSide: 'left',
    position: { x: 22, y: 31 },
    characterId: 'shrek',
    characterDialogue:
      'Los ogros somos como las cebollas... tenemos capas. Antes de colgar un letrero de peligro, vale la pena mirar lo que hay debajo.',
  },
  {
    id: 2,
    number: 2,
    title: 'MUNDO 2: EL BOSQUE DE LAS VOCES',
    subtitle: 'Mensajes Clave, Personajes y Estilo',
    shortDescription:
      'En el Bosque Encantado conviven criaturas expulsadas que demuestran que el valor, el humor y la identidad no caben en un molde único.',
    educationalInfo:
      'Aquí habitan los mensajes clave, los personajes aliados y el estilo irónico que caracteriza a Shrek: Burro, Gato con Botas, Pinocho, Dragona, Lobo y Jengibre muestran distintas maneras de resistir los prejuicios.',
    highlights: [
      'Mensajes Clave: La diversidad enriquece la historia; la amistad rompe el prejuicio.',
      'Personajes y Estilo: Sátira de cuento de hadas, humor crítico y voces diferenciadas.',
    ],
    imageUrl: PROVIDED_SHREK_IMAGES.world2,
    interactionLabel: 'Escuchar a las criaturas',
    isPortalTo3D: false,
    pageSide: 'left',
    position: { x: 30, y: 71 },
    characterId: 'gato',
    characterDialogue:
      'No juzgues el tamaño de la espada ni las orejas del compañero, amigo. En este bosque cada criatura guarda una historia valiente.',
  },
  {
    id: 3,
    number: 3,
    title: 'MUNDO 3: EL REINO DE LOS ESTEREOTIPOS',
    subtitle: 'Experiencia Inmersiva en 3D · 5 Estaciones',
    shortDescription:
      'El corazón interactivo de Muy Muy Lejano donde podrás caminar en 3D, investigar los prejuicios y crear piezas transmedia.',
    educationalInfo:
      'Has llegado a un reino donde las apariencias, los prejuicios y las etiquetas determinan cómo se trata a los demás. Tu misión será descubrir, cuestionar y transformar los estereotipos que habitan este lugar.',
    highlights: [
      '5 estaciones educativas interactivas en 3D: Introducción, Historia, Aprendizajes, Actividad Transmedia y Reflexión Final.',
      'Diálogos dinámicos con Shrek, Burro, Fiona, Gato con Botas, Lord Farquaad, Hada Madrina y Pinocho.',
    ],
    imageUrl: PROVIDED_SHREK_IMAGES.world3,
    interactionLabel: 'ENTRAR AL MUNDO 3D',
    isPortalTo3D: true,
    pageSide: 'right',
    position: { x: 71, y: 31 },
    characterId: 'fiona',
    characterDialogue:
      'Detrás de las murallas brillantes de este reino se esconden muchas etiquetas injustas. Entra conmigo al mundo 3D y ayúdanos a transformarlas.',
  },
  {
    id: 4,
    number: 4,
    title: 'MUNDO 4: LA PLAZA DEL DESTINO',
    subtitle: 'Campaña, Resultados e Indicadores',
    shortDescription:
      'El mirador final donde las historias compartidas se convierten en acciones reales, mensajes críticos y aprendizajes duraderos.',
    educationalInfo:
      'Reúne la campaña transmedia, el llamado a la acción, los resultados esperados y los indicadores de transformación para evaluar cómo cambiamos nuestra mirada frente a los estereotipos.',
    highlights: [
      'Campaña y Llamado a la Acción: Crear mensajes propios que cuestionen la discriminación.',
      'Resultados e Indicadores: Argumentar con criterio propio y detectar prejuicios en relatos cotidianos.',
    ],
    imageUrl: PROVIDED_SHREK_IMAGES.world4,
    interactionLabel: 'Revisar impacto del viaje',
    isPortalTo3D: false,
    pageSide: 'right',
    position: { x: 76, y: 72 },
    characterId: 'burro',
    characterDialogue:
      '¡Mira todo lo que construimos cuando dejamos de juzgar por fuera! Este viaje apenas empieza cuando tú cuentas una historia diferente.',
  },
];

export const DEFAULT_STORY_CONFIG: StoryConfig = {
  version: 11,
  bookTitle: 'SHREK',
  bookSubtitle: 'LOS CUATRO MUNDOS DE MUY MUY LEJANO',
  coverTagline: 'Cada mundo es una historia. Cada historia puede cambiar nuestra manera de ver el mundo.',
  openingNarration:
    'Érase una vez un libro vivo con cuatro mundos por descubrir. Camina junto a Shrek por sus páginas abiertas hasta cruzar el portal de Muy Muy Lejano.',
  bookWorlds: structuredClone(DEFAULT_BOOK_WORLDS),
  characterVoices: structuredClone(VOICE_PROFILES_REGISTRY),
  audioSettings: {
    masterVolume: 0.82,
    musicEnabled: true,
    sfxEnabled: true,
    voiceEnabled: true,
    autoNarrate: true,
    geminiBoardEnabled: true,
    customAmbientMusicUrl: '',
    customDiscoverySfxUrl: '',
  },
  stations: [
    {
      id: 1,
      canvasOrder: 1,
      stationKind: 'introduccion',
      canvasTitle: '1. INTRODUCCIÓN',
      realmId: 'pantano',
      realmName: 'Estación 1 · Introducción',
      worldPosition: { x: -16.5, z: 7.5 },
      narratorIntro:
        'Has cruzado el umbral de Muy Muy Lejano. Aquí, antes de que alguien pronuncie una sola palabra, las apariencias ya dictaron un veredicto.',
      narratorActingInstruction:
        'Narración fluida, natural y cercana, despertando curiosidad sobre el reino de los estereotipos.',
      modalTitle: 'CONOCE EL REINO DE LOS ESTEREOTIPOS',
      modalSummary:
        'Había una vez un reino de tinta y pantallas donde los jóvenes aprendices de décimo y undécimo fueron convocados a cruzar el universo de Shrek, un espejo encantado que parodia y reinventa los cuentos tradicionales.',
      imageUrl: PROVIDED_SHREK_IMAGES.station1,
      videoUrl: '',
      learningObjective:
        'Dividida en cuatro comarcas —arquetipos, intertextualidad, estereotipos y finales posibles—, esta travesía transmedia desplegó distintos lenguajes y medios. En el Mundo de los Estereotipos, los viajeros cuestionaron los moldes heredados de belleza, clase y alteridad, convirtiéndose en creadores de una campaña para despertar al reino. Así, misión tras misión, descubrieron que la verdadera magia consiste en reflexionar sobre la convivencia y reescribir sus propias historias.',
      welcomeMessage: '',
      intervention: {
        characterId: 'burro',
        characterName: 'Burro',
        dialogue:
          '¡Shrek, mira todo este lugar! Aquí todo el mundo juzga antes de preguntar tu nombre... ¡pero juntos vamos a cambiar ese cuento!',
        actingInstruction:
          'Velocidad rápida, entusiasmo alto y tono cercano de compañero inseparable.',
        portraitUrl: PROVIDED_SHREK_IMAGES.burro,
        customAudioUrl: '',
      },
      dialogueTurns: [
        {
          characterId: 'burro',
          characterName: 'Burro',
          dialogue:
            '¡Shrek, mira todo este lugar! Aquí todo el mundo juzga antes de preguntar tu nombre... ¡pero juntos vamos a cambiar ese cuento!',
          actingInstruction:
            'Habla rápido, con entusiasmo desbordante y espontaneidad.',
          portraitUrl: PROVIDED_SHREK_IMAGES.burro,
        },
        {
          characterId: 'shrek',
          characterName: 'Shrek',
          dialogue:
            'Sí, bueno... cuando eres verde y mides dos metros, descubres muy rápido lo poco que la gente mira más allá de la portada.',
          actingInstruction:
            'Ritmo ágil, tono grave ligero, expresivo y con humor divertido.',
          portraitUrl: PROVIDED_SHREK_IMAGES.shrekPoseA,
        },
      ],
    },
    {
      id: 2,
      canvasOrder: 2,
      stationKind: 'historia',
      canvasTitle: '2. HISTORIA',
      realmId: 'bosque_encantado',
      realmName: 'Estación 2 · Historia',
      worldPosition: { x: -7.5, z: -6.5 },
      narratorIntro:
        'En la encrucijada del Bosque Encantado, los cuentos de siempre revelan la trampa escondida detrás de sus finales felices prefabricados.',
      narratorActingInstruction:
        'Narración fluida e intrigante al presentar el conflicto del bosque.',
      modalTitle: 'TRAVESÍA TRANSMEDIA POR MUY MUY LEJANO',
      modalSummary:
        'En las tierras de *Muy Muy Lejano* ha comenzado una gesta para demostrar que los viejos cuentos pueden contarse distinto. Durante siglos, sus pergaminos dictaron leyes rígidas sobre héroes, princesas y villanos, hasta que la llegada de *Shrek* rompió el hechizo entre apariencia, privilegio y final feliz.',
      imageUrl: PROVIDED_SHREK_IMAGES.station2,
      videoUrl: '',
      storyNarration:
        'Convocados como viajeros y narradores, los estudiantes recorren cuatro comarcas —*Arquetipos, Parodia e Intertextualidad, Estereotipos* y *Finales Posibles*— guiados por una pregunta: *¿quién decide cómo debe ser una historia?* En el *Mundo de los Estereotipos*, examinan la belleza, el poder y la alteridad (Maia, 2019; Pimentel y Velázquez, 2009) para crear nuevas crónicas que reescriban el reino.',
      characterParticipation: '',
      stereotypeConflict: '',
      reflectionQuestions: [],
      intervention: {
        characterId: 'pinocho',
        characterName: 'Pinocho',
        dialogue:
          'A veces todos esperan que repita lo que queda bonito... ¡pero si me callo lo que pienso para encajar, siento que traiciono quién soy!',
        actingInstruction:
          'Voz juvenil inquieta, espontánea y con sincera vulnerabilidad.',
        portraitUrl: getCharacterImageUrl('pinocho'),
        customAudioUrl: '',
      },
      dialogueTurns: [
        {
          characterId: 'pinocho',
          characterName: 'Pinocho',
          dialogue:
            'A veces todos esperan que repita lo que queda bonito... ¡pero si me callo lo que pienso para encajar, siento que traiciono quién soy!',
          actingInstruction:
            'Inquieto, nervioso y sincero, buscando aprobación sin perder autenticidad.',
          portraitUrl: getCharacterImageUrl('pinocho'),
        },
        {
          characterId: 'gato',
          characterName: 'Gato con Botas',
          dialogue:
            'Escúchame bien, amigo de madera: la dignidad no se mide en centímetros ni en títulos reales. Se demuestra cuando cuestionas un cuento injusto.',
          actingInstruction:
            'Aterciopelada, teatral y galante.',
          portraitUrl: PROVIDED_SHREK_IMAGES.gato,
        },
      ],
    },
    {
      id: 3,
      canvasOrder: 3,
      stationKind: 'aprendizajes',
      canvasTitle: '3. APRENDIZAJES',
      realmId: 'duloc',
      realmName: 'Estación 3 · Aprendizajes',
      worldPosition: { x: 0.5, z: 5.5 },
      narratorIntro:
        'En la plaza de Duloc y los espejos del reino, las reglas deciden quién encaja en el molde perfecto y quién queda fuera.',
      narratorActingInstruction:
        'Narración fluida, clara e incisiva, subrayando la crítica a los prejuicios sociales.',
      modalTitle: 'DESCUBRE Y CUESTIONA LOS ESTEREOTIPOS',
      modalSummary:
        'En los dominios del *Mundo de los Estereotipos*, la misión de los aprendices consiste en desentrañar uno de los encantamientos más antiguos del reino: aquellas etiquetas invisibles que la sociedad y la cultura tejen sobre las personas, atribuyéndoles rasgos fijos que dictan cómo deben ser vistas, valoradas y aceptadas.',
      imageUrl: PROVIDED_SHREK_IMAGES.station3,
      videoUrl: '',
      keyConcepts: [],
      stereotypeAxes: [],
      shrekExamples: [],
      guidingQuestion:
        'Al observar con lupa los senderos, palacios y pantanos de la saga de *Shrek*, los viajeros aprenden a reconocer los rostros ocultos de estos hechizos —la *belleza* impuesta, la *clase social* que divide y la *racialización* que margina—, descubriendo cómo tales relatos alimentan la exclusión y la desigualdad dentro del reino. Pero el propósito final de la travesía no es solo contemplar el conjuro, sino romperlo: al cuestionar estas miradas heredadas, los estudiantes forjan nuevos relatos y discursos capaces de transformar la historia, sembrar el respeto, defender la equidad y celebrar la riqueza de lo diverso.',
      intervention: {
        characterId: 'farquaad',
        characterName: 'Lord Farquaad',
        dialogue:
          '¡En Duloc solo aceptamos lo pulcro, simétrico y aprobado por la corona! ¿Criaturas raras del bosque? ¡Todas fuera de mi reino perfecto!',
        actingInstruction:
          'Registro medio-agudo y tenso, tono autoritario, presumido y exageradamente formal.',
        portraitUrl: getCharacterImageUrl('farquaad'),
        customAudioUrl: '',
      },
      dialogueTurns: [
        {
          characterId: 'farquaad',
          characterName: 'Lord Farquaad',
          dialogue:
            '¡En Duloc solo aceptamos lo pulcro, simétrico y aprobado por la corona! ¿Criaturas raras del bosque? ¡Todas fuera de mi reino perfecto!',
          actingInstruction:
            'Tenso, autoritario y presumido, defendiendo reglas rígidas.',
          portraitUrl: getCharacterImageUrl('farquaad'),
        },
        {
          characterId: 'fiona',
          characterName: 'Fiona',
          dialogue:
            'Llamar “perfección” a excluir a los demás por su apariencia o su origen es justamente el prejuicio que debemos cuestionar.',
          actingInstruction:
            'Femenina media-alta, clara, firme y decidida.',
          portraitUrl: PROVIDED_SHREK_IMAGES.fiona,
        },
      ],
    },
    {
      id: 4,
      canvasOrder: 4,
      stationKind: 'transmedia',
      canvasTitle: '4. ACTIVIDAD TRANSMEDIA',
      realmId: 'muy_muy_lejano',
      realmName: 'Estación 4 · Actividad Transmedia',
      worldPosition: { x: 9.5, z: -5.5 },
      narratorIntro:
        'Has llegado al taller creativo de Muy Muy Lejano. Es hora de usar tu voz y tu imaginación para crear mensajes que rompan los estereotipos.',
      narratorActingInstruction:
        'Narración fluida, luminosa e inspiradora, invitando a la creación activa.',
      modalTitle: 'CONVOCATORIA REAL DE MUY MUY LEJANO',
      modalSummary:
        'El reino de Muy Muy Lejano se ha visto afectado por los imaginarios de estereotipos que se han creado desde los cuentos tradicionales. El puesto de chimichangas del Ogro Cocinillas ha bajado sus ventas; las clases de los jueves de Shrek tiene pocos estudiantes; y ya no hay visitas al Castillo de Duloc.\n\nPor ello, los reyes contrataron a la banda de Monsieur Robin Hood y al espejo mágico para crear una cuña radial y una pieza publicitaria tipo banner, respectivamente, con el fin de cambiar los imaginarios de racialización y alteridad, clase y género que los visitantes tienen sobre los personajes que habitan en el reino. No obstante, sus propuestas no lograron los resultados esperados.\n\nDebido a que las primeras propuestas no funcionaron, los reyes han decidido realizar una nueva convocatoria y necesitan la ayuda de los estudiantes.',
      imageUrl: PROVIDED_SHREK_IMAGES.station4,
      videoUrl: '',
      radioIntro:
        '¡El reino necesita una nueva voz! Diseña una cuña radial que invite a los visitantes a conocer Muy Muy Lejano y que cuestione los estereotipos que afectan a sus habitantes.',
      posterIntro:
        '¡Es hora de cambiar la imagen del reino! Diseña una pieza publicitaria tipo banner que promocione Muy Muy Lejano y transforme las ideas preconcebidas sobre sus personajes.',
      intervention: {
        characterId: 'hada',
        characterName: 'Hada Madrina',
        dialogue:
          'Querido, los medios siempre venden ilusiones empaquetadas... Veamos si realmente te atreves a usar la radio y los carteles para contar otra verdad.',
        actingInstruction:
          'Voz femenina melosa y glamorosa con ironía desafiante.',
        portraitUrl: PROVIDED_SHREK_IMAGES.hada,
        customAudioUrl: '',
      },
      dialogueTurns: [
        {
          characterId: 'hada',
          characterName: 'Hada Madrina',
          dialogue:
            'Querido, los medios siempre venden ilusiones empaquetadas... Veamos si realmente te atreves a usar la radio y los carteles para contar otra verdad.',
          actingInstruction:
            'Melosa, elegante y calculadora, retando al estudiante.',
          portraitUrl: PROVIDED_SHREK_IMAGES.hada,
        },
        {
          characterId: 'burro',
          characterName: 'Burro',
          dialogue:
            '¡Claro que nos atrevemos! ¡Enciende ese micrófono y prepara los colores que vamos a darle la vuelta a todo el reino!',
          actingInstruction:
            'Rápido, vibrante y muy entusiasta.',
          portraitUrl: PROVIDED_SHREK_IMAGES.burro,
        },
      ],
    },
    {
      id: 5,
      canvasOrder: 5,
      stationKind: 'reflexion',
      canvasTitle: '5. REFLEXIÓN FINAL',
      realmId: 'destino_final',
      realmName: 'Estación 5 · Reflexión Final',
      worldPosition: { x: 16.5, z: 6.5 },
      narratorIntro:
        'Bajo el arco dorado del mirador final, el viaje concluye con una pregunta abierta: ¿qué cambiará en tu mirada al salir de este libro?',
      narratorActingInstruction:
        'Narración fluida, emotiva y firme de cierre de historia.',
      modalTitle: 'El último hechizo: reescribir la mirada',
      modalSummary:
        'Después de recorrer el Mundo de los Estereotipos, descubrir los prejuicios que habitan en los cuentos tradicionales y crear nuevas formas de promocionar el Reino de Muy Muy Lejano, los viajeros han demostrado que las historias pueden transformar nuestra manera de comprender a los demás.',
      imageUrl: PROVIDED_SHREK_IMAGES.station5,
      videoUrl: '',
      finalMessage:
        'La belleza, la clase social, la racialización y el género no deberían convertirse en etiquetas que limiten el valor, las capacidades o las oportunidades de las personas.\n\nAhora la misión continúa fuera del reino: cada viajero tiene la posibilidad de cuestionar los prejuicios que encuentra en su entorno y contribuir a construir una sociedad en la que la diversidad sea reconocida y respetada.',
      threeStereotypesSummary: [],
      criticalQuestion:
        'Después de recorrer este reino, ¿qué prejuicio has aprendido a cuestionar y qué puedes hacer para evitar que los estereotipos determinen la manera en que ves a los demás?',
      intervention: {
        characterId: 'shrek',
        characterName: 'Shrek',
        dialogue:
          'Al principio pensé que lo mejor era encerrarme en mi pantano para que nadie me juzgara. Hoy sé que cambiar la historia empieza cuando nos atrevemos a mirar sin etiquetas.',
        actingInstruction:
          'Tono expresivo, cálido y ágil, transmitiendo aprendizaje genuino con una sonrisa.',
        portraitUrl: getCharacterImageUrl('shrek'),
        customAudioUrl: '',
      },
      dialogueTurns: [
        {
          characterId: 'shrek',
          characterName: 'Shrek',
          dialogue:
            'Al principio pensé que lo mejor era encerrarme en mi pantano para que nadie me juzgara. Hoy sé que cambiar la historia empieza cuando nos atrevemos a mirar sin etiquetas.',
          actingInstruction:
            'Expresivo, ágil y sincero, con calidez y toque divertido al cierre.',
          portraitUrl: getCharacterImageUrl('shrek'),
        },
        {
          characterId: 'fiona',
          characterName: 'Fiona',
          dialogue:
            'Ahora es tu turno: escribe tu reflexión y llévate esta mirada crítica fuera del cuento.',
          actingInstruction:
            'Femenina cálida, clara y esperanzadora.',
          portraitUrl: PROVIDED_SHREK_IMAGES.fiona,
        },
      ],
    },
  ],
};
