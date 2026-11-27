import type { CharacterId } from '../types/story.ts';

export interface CharacterRegistryEntry {
  id: CharacterId;
  internalName: string;
  displayName: string;
  role: string;
  imageUrl: string;
  altText: string;
  description: string;
  initials: string;
  badgeColor: string;
}

export const CHARACTER_REGISTRY: Record<CharacterId, CharacterRegistryEntry> = {
  narrador: {
    id: 'narrador',
    internalName: 'narrador_cuento',
    displayName: 'Narrador',
    role: 'Voz del cuento',
    imageUrl: '/src/assets/images/char_narrador_1795802168407.jpg',
    altText: 'Ilustración de libro medieval iluminado y pluma dorada del Narrador del cuento',
    description:
      'Relator de la historia que enlaza cada comarca y promueve la mirada crítica en Muy Muy Lejano.',
    initials: 'NA',
    badgeColor: '#92400e',
  },
  shrek: {
    id: 'shrek',
    internalName: 'shrek_ogro',
    displayName: 'Shrek',
    role: 'Ogro del pantano',
    imageUrl: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/shreck.webp',
    altText: 'Retrato de Shrek, ogro verde de Muy Muy Lejano',
    description:
      'Ogro noble, irónico y directo que demuestra que el valor de alguien no se mide por las apariencias ni por su origen.',
    initials: 'SH',
    badgeColor: '#4d7c0f',
  },
  fiona: {
    id: 'fiona',
    internalName: 'princesa_fiona',
    displayName: 'Fiona',
    role: 'Princesa valiente',
    imageUrl: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/fiona.jpg',
    altText: 'Retrato de la Princesa Fiona',
    description:
      'Princesa valiente e independiente que rompe el molde tradicional de la damisela indefensa y elige su propia identidad.',
    initials: 'FI',
    badgeColor: '#15803d',
  },
  burro: {
    id: 'burro',
    internalName: 'burro_companero',
    displayName: 'Burro',
    role: 'Amigo entusiasta',
    imageUrl: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/burro.jpg',
    altText: 'Retrato de Burro, compañero alegre de Shrek',
    description:
      'Compañero leal, entusiasta y espontáneo que defiende la amistad por encima de cualquier etiqueta.',
    initials: 'BU',
    badgeColor: '#78716c',
  },
  gato: {
    id: 'gato',
    internalName: 'gato_con_botas',
    displayName: 'Gato con Botas',
    role: 'Espadachín galante',
    imageUrl: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/Gato.jpg',
    altText: 'Retrato de Gato con Botas con sombrero y mirada galante',
    description:
      'Espadachín audaz y teatral que prueba que la grandeza no depende del tamaño ni de los prejuicios.',
    initials: 'GA',
    badgeColor: '#c2410c',
  },
  farquaad: {
    id: 'farquaad',
    internalName: 'lord_farquaad',
    displayName: 'Lord Farquaad',
    role: 'Gobernante de Duloc',
    imageUrl: '/src/assets/images/medieval_lord_1795802192372.jpg',
    altText: 'Retrato de Lord Farquaad, gobernante de Duloc con traje real carmesí',
    description:
      'Gobernante obsesionado con las normas rígidas de perfección y apariencia en el reino de Duloc.',
    initials: 'LF',
    badgeColor: '#991b1b',
  },
  dragona: {
    id: 'dragona',
    internalName: 'dragona_guardiana',
    displayName: 'Dragona',
    role: 'Guardiana incomprendida',
    imageUrl: '/src/assets/images/char_dragona_1795802152018.jpg',
    altText: 'Retrato de Dragona, dragona carmesí de mirada cálida y cuernos dorados',
    description:
      'Criatura majestuosa y protectora juzgada por su aspecto feroz, pero sensible, leal y valiente.',
    initials: 'DR',
    badgeColor: '#be185d',
  },
  pinocho: {
    id: 'pinocho',
    internalName: 'pinocho_marioneta',
    displayName: 'Pinocho',
    role: 'Marioneta sincera',
    imageUrl: '/src/assets/images/char_pinocho_1795802150897.jpg',
    altText: 'Retrato de Pinocho, marioneta de madera con sombrero tirolés amarillo y pluma roja',
    description:
      'Muñeco de madera que busca ser aceptado tal como es sin fingir para encajar en los moldes de otros.',
    initials: 'PI',
    badgeColor: '#0369a1',
  },
  principe: {
    id: 'principe',
    internalName: 'principe_encantador',
    displayName: 'Príncipe Encantador',
    role: 'Galán vanidoso',
    imageUrl: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/principe.jpg',
    altText: 'Retrato del Príncipe Encantador de Muy Muy Lejano',
    description:
      'Representa el estereotipo del galán superficial que confunde apariencia real y privilegio con mérito.',
    initials: 'PE',
    badgeColor: '#b45309',
  },
  hada: {
    id: 'hada',
    internalName: 'hada_madrina',
    displayName: 'Hada Madrina',
    role: 'Dama calculadora',
    imageUrl: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/ada.jpg',
    altText: 'Retrato de la Hada Madrina de Muy Muy Lejano',
    description:
      'Figura que fabrica ideales artificiales de belleza y estatus para controlar cómo se ven los habitantes del reino.',
    initials: 'HM',
    badgeColor: '#7e22ce',
  },
  lobo: {
    id: 'lobo',
    internalName: 'lobo_feroz',
    displayName: 'Lobo Feroz',
    role: 'Criatura tranquila',
    imageUrl: '/src/assets/images/char_lobo_1795802152835.jpg',
    altText: 'Retrato del Lobo Feroz con su característica bata floral y gorro de encaje',
    description:
      'Lobo sereno y amigable que rompe el estereotipo del villano amenazante y vive en paz con su estilo propio.',
    initials: 'LO',
    badgeColor: '#334155',
  },
  cerditos: {
    id: 'cerditos',
    internalName: 'tres_cerditos',
    displayName: 'Tres Cerditos',
    role: 'Trío solidario',
    imageUrl: '/src/assets/images/char_cerditos_1795802152627.jpg',
    altText: 'Retrato de los Tres Cerditos sonrientes juntos en trajes bávaros',
    description:
      'Hermanos solidarios y entusiastas que defienden el trabajo en equipo frente a quienes subestiman a las criaturas del bosque.',
    initials: '3C',
    badgeColor: '#db2777',
  },
  jengibre: {
    id: 'jengibre',
    internalName: 'jengibre_jengi',
    displayName: 'Jengibre (Jengi)',
    role: 'Galleta valiente',
    imageUrl: 'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/jengi.png',
    altText: 'Retrato de Jengibre (Jengi), la valiente galleta de jengibre',
    description:
      'Galleta pequeña pero valiente y decidida que demuestra que la dignidad no depende de la fuerza física ni del tamaño.',
    initials: 'JE',
    badgeColor: '#a16207',
  },
};

export const TRANSMEDIA_CHARACTER_IDS: CharacterId[] = [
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

export function getCharacterById(id: string): CharacterRegistryEntry {
  if (id in CHARACTER_REGISTRY) {
    return CHARACTER_REGISTRY[id as CharacterId];
  }
  return CHARACTER_REGISTRY.narrador;
}

export function getCharacterImageUrl(id: CharacterId): string {
  return CHARACTER_REGISTRY[id].imageUrl;
}
