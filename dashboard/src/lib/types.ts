/**
 * Shape of the aggregate snapshot served by /api/results (Vercel or dashboard.py)
 * and the static fallback /aggregate.json. Column names follow results/*.csv.
 */
import type { Aspect, Label, Polarity } from './domain'

/** Metrics shared by summary, subsets, folds and ablation rows. */
export interface ScoreRow {
  n: number
  cells: number
  tp: number
  fp: number
  fn: number
  p_micro: number
  r_micro: number
  f1_micro: number
  f1_macro: number
  n_pairs: number
  f1_aspect: number
  n_exact: number
  exact: number
  hamming: number
  accuracy: number
}

export interface CostRow {
  fit_s: number
  infer_ms: number
  ram_mib: number
  gpu_mib: number
}

export interface SummaryRow extends ScoreRow, CostRow {
  model: string
  cbi_50: number
  cbi: number
  cbi_90: number
}

export interface SubsetRow extends ScoreRow {
  model: string
  scope: 'product_confirmed' | 'shop_context_only' | 'all_six_valid' | 'multi'
}

export interface FoldRow extends ScoreRow, CostRow {
  model: string
  fold: number
  n_train: number
  n_test: number
}

export interface BootstrapRow {
  model: string
  low: number
  high: number
  delta_M11: number
  delta_low: number
  delta_high: number
}

export interface AspectRow {
  model: string
  aspect: Aspect
  support: number
  f1_aspect: number
  f1_pair: number
  missed: number
  spurious: number
  wrong_polarity: number
}

export interface ClassRow {
  model: string
  aspect: Aspect
  label: Label
  support: number
  predicted: number
  tp: number
  f1: number
}

export type AblationStage =
  | 'learned_queries'
  | 'semantic_queries'
  | 'semantic_queries_adjusted'
  | 'balanced'
  | 'balanced_adjusted'

export interface AblationRow extends ScoreRow {
  stage: AblationStage
  control: AblationStage
  step_low: number
  step_high: number
  recall_POSITIF: number
  recall_NEGATIF: number
  recall_NETRAL: number
  recall_CAMPURAN: number
}

export interface PolarityRow {
  stage: 'M10' | 'A' | 'B' | 'C' | 'D' | 'E'
  label: Polarity
  support: number
  predicted: number
  tp: number
  fp: number
  fn: number
  precision: number
  recall: number
  f1: number
}

export interface AgreementRow {
  phase: 'UTAMA' | 'PILOT'
  aspect: Aspect | 'scope'
  task: 'nominal' | 'state' | 'presence'
  n: number
  n_three: number
  unanimous: number
  alpha: number
  low: number
  high: number
}

export interface SensitivityRow {
  metric: 'micro' | 'macro24'
  left: string
  right: string
  lower: number
  upper: number
}

export type DataSource = 'local' | 'bundled' | 'supabase'

/** Local-only predictors that dashboard.py can expose when checkpoints exist. */
export type LocalSetting = 'winner' | 'semantic' | 'calibrated' | 'weighted' | 'adjusted' | 'augmented'

export interface Results {
  source: DataSource
  summary: SummaryRow[]
  aspects: AspectRow[]
  ablation: AblationRow[]
  polarity: PolarityRow[]
  agreement: AgreementRow[]
  bootstrap: BootstrapRow[]
  classes: ClassRow[]
  folds: FoldRow[]
  sensitivity: SensitivityRow[]
  subsets: SubsetRow[]
  /** Present only when served by dashboard.py. */
  local?: boolean
  winner?: number
  settings?: LocalSetting[]
}

/** One row of site/extensions.json (exploratory variants F–L with C and E). */
export interface ExtensionRow {
  stage: string
  f1_micro: number
  f1_macro: number
  f1_aspect: number
  rare_macro: number
  mixed_tp: number
  mixed_fp: number
  d_macro_C: number
  low_C: number
  high_C: number
}

/** Response of the in-browser SVM, /api/infer and /predict. */
export interface Prediction {
  model: string
  predictions: Record<Aspect, Label>
}
