/**
 * Fixed vocabulary of the benchmark: six aspects, five states and their
 * Indonesian display names. Codes come from site/svm.mjs so the in-browser
 * SVM and the dashboard can never disagree on label order.
 */
import { aspects as svmAspects, labels as svmLabels } from '../../../site/svm.mjs'

export const ASPECTS = svmAspects as readonly Aspect[]
export const LABELS = svmLabels as readonly Label[]

export type Aspect =
  | 'rasa_produk'
  | 'harga_nilai'
  | 'pelayanan'
  | 'tempat_suasana'
  | 'akses_fasilitas'
  | 'kemasan_pengiriman'

export type Label = 'TIDAK_DISEBUT' | 'POSITIF' | 'NEGATIF' | 'NETRAL' | 'CAMPURAN'

/** The four labels that mean an aspect was mentioned. */
export type Polarity = Exclude<Label, 'TIDAK_DISEBUT'>
export const POLARITY = LABELS.slice(1) as readonly Polarity[]

export const ASPECT_NAMES = ['Rasa produk', 'Harga & nilai', 'Pelayanan', 'Tempat & suasana', 'Akses & fasilitas', 'Kemasan & pengiriman']
export const ASPECT_SHORT = ['Rasa', 'Harga', 'Pelayanan', 'Tempat', 'Akses', 'Kemasan']
export const STATE_NAMES = ['Tidak disebut', 'Positif', 'Negatif', 'Netral', 'Campuran']

export const aspectName = (a: Aspect) => ASPECT_NAMES[ASPECTS.indexOf(a)]
export const aspectShort = (a: Aspect) => ASPECT_SHORT[ASPECTS.indexOf(a)]
export const stateName = (l: Label) => STATE_NAMES[LABELS.indexOf(l)]

/** First three characters of a model name, e.g. "M11". */
export const modelId = (model: string) => model.slice(0, 3)

/** Demo reviews cycled by "Contoh lain". The first one is the initial value. */
export const EXAMPLES = [
  'Teh susunya enak, bobanya kenyal. Sayang, pelayanannya lama banget.',
  'Kursinya nyaman dan banyak colokan, tapi tehnya kemanisan.',
  'Harga pas di kantong, sayang tutup gelasnya bocor saat sampai.',
  'Kasirnya ramah, pesanan cepat datang, dan rasa tehnya pas.',
  'Bobanya enak, tapi susunya terasa hambar.',
]

export const MAX_REVIEW_LENGTH = 3000
