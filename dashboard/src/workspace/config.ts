/**
 * Labels and control options of the analytic workspace. Values and defaults are
 * the ones the original dashboard used, so every view starts in the same state.
 */
import { ASPECT_NAMES, ASPECTS, type Aspect } from '../lib/domain'
import type { View } from '../lib/views'

export type Options = Record<string, string>

export const FIELDS: Options = {
  f1_micro: 'F1 mikro',
  f1_macro: 'F1 makro',
  f1_aspect: 'F1 aspek',
  p_micro: 'Presisi',
  r_micro: 'Sensitivitas',
  exact: 'Cocok penuh',
}

export const SCOPE: Options = {
  all: 'Semua ulasan',
  product_confirmed: 'Produk terkonfirmasi',
  shop_context_only: 'Konteks gerai',
  multi: 'Dua aspek atau lebih',
  all_six_valid: 'Enam label sah',
}

export const COSTS: Options = {
  infer_ms: 'Inferensi (ms)',
  fit_s: 'Pelatihan (s)',
  ram_mib: 'RAM (MiB)',
  gpu_mib: 'GPU (MiB)',
}

export const UNITS: Options = { infer_ms: 'ms', fit_s: 's', ram_mib: 'MiB', gpu_mib: 'MiB' }

export const DIMENSIONS: Options = Object.fromEntries(ASPECTS.map((a, i) => [a, ASPECT_NAMES[i]]))

export const MEASURES: Options = {
  f1: 'F1 pasangan',
  support: 'Jumlah acuan',
  predicted: 'Jumlah prediksi',
  tp: 'Prediksi benar',
}

/** Ablation variants A–E. Option keys are their indexes "0".."4". */
export const VARIANTS = ['A · Kueri bebas', 'B · Nama aspek', 'C · B + koreksi', 'D · B + bobot', 'E · D + koreksi']

export const STAGE_ORDER = [
  'learned_queries',
  'semantic_queries',
  'semantic_queries_adjusted',
  'balanced',
  'balanced_adjusted',
] as const

/** Exploratory variants F–L, with C (reference) and E (main M11) for comparison. */
export const EXTRA_NAMES: Options = {
  C: 'Acuan',
  E: 'M11 utama',
  F: 'Kontrastif',
  G: 'Asimetris',
  H: 'Prototipe',
  I: 'Ambang',
  J: 'Augmentasi',
  K: 'Gabungan',
  L: 'Sementara',
}

export const EXTRA_FIELDS: Options = {
  f1_macro: 'F1 makro',
  rare_macro: 'F1 makro label langka',
  f1_aspect: 'F1 aspek',
  f1_micro: 'F1 mikro',
}

export const SERIES_CHOICES: Options = { base: 'A–E · Ablasi', extra: 'F–L · Eksplorasi' }

interface ViewSetup {
  metrics: Options
  metric: string
  filterName: string
  filters: Options
  /** Default filter, or null to keep the aspect chosen in the previous aspect view. */
  filter: string | null
}

const VARIANT_OPTIONS: Options = Object.fromEntries(VARIANTS.map((v, i) => [String(i), v]))

export const SETUP: Record<View, ViewSetup> = {
  performance: { metrics: FIELDS, metric: 'f1_micro', filterName: 'Cakupan ulasan', filters: SCOPE, filter: 'all' },
  sentiment: { metrics: MEASURES, metric: 'f1', filterName: 'Aspek', filters: DIMENSIONS, filter: null },
  errors: {
    metrics: { f1_pair: 'F1 pasangan', f1_aspect: 'F1 aspek' },
    metric: 'f1_pair',
    filterName: 'Aspek',
    filters: DIMENSIONS,
    filter: null,
  },
  cost: {
    metrics: COSTS,
    metric: 'infer_ms',
    filterName: 'Bobot F1 mikro',
    filters: { cbi_50: '50%', cbi: '70%', cbi_90: '90%' },
    filter: 'cbi',
  },
  variants: {
    metrics: {
      f1_macro: 'F1 makro',
      recall_CAMPURAN: 'Sensitivitas campuran',
      recall_NEGATIF: 'Sensitivitas negatif',
      f1_aspect: 'F1 aspek',
    },
    metric: 'f1_macro',
    filterName: 'Varian',
    filters: VARIANT_OPTIONS,
    filter: '4',
  },
  agreement: {
    metrics: { UTAMA: 'Fase utama', PILOT: 'Percontohan' },
    metric: 'UTAMA',
    filterName: 'Aspek',
    filters: DIMENSIONS,
    filter: null,
  },
}

/** Views whose filter is an aspect; switching between them keeps the aspect. */
export const ASPECT_VIEWS: View[] = ['sentiment', 'errors', 'agreement']

export const FIRST_ASPECT: Aspect = ASPECTS[0]
