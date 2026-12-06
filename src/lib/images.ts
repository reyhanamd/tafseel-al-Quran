import heroMasjidCourtyard from '@/assets/images/hero_masjid_courtyard_1796548605253.jpg';
import kaabaSacredMosque from '@/assets/images/kaaba_sacred_mosque_1796548606361.jpg';
import madinahNabawiUmbrellas from '@/assets/images/madinah_nabawi_umbrellas_1796548607646.jpg';
import andalusianMosqueArches from '@/assets/images/andalusian_mosque_arches_1796548607015.jpg';
import illuminatedQuranManuscript from '@/assets/images/illuminated_quran_manuscript_1796548607130.jpg';
import islamicGeometricMedallion from '@/assets/images/islamic_geometric_medallion_1796548607167.jpg';

export const APP_IMAGES = {
  hero: heroMasjidCourtyard,
  kaaba: kaabaSacredMosque,
  madinah: madinahNabawiUmbrellas,
  arches: andalusianMosqueArches,
  manuscript: illuminatedQuranManuscript,
  medallion: islamicGeometricMedallion,
};

export const SURAH_BACKGROUNDS = [
  kaabaSacredMosque,
  madinahNabawiUmbrellas,
  heroMasjidCourtyard,
  andalusianMosqueArches,
  illuminatedQuranManuscript,
  islamicGeometricMedallion,
];

export const getSurahBackground = (surahNumber: number): string => {
  return SURAH_BACKGROUNDS[(surahNumber - 1) % SURAH_BACKGROUNDS.length];
};
