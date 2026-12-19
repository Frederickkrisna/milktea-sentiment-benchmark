/** The six analytic views of the benchmark workspace, in tab order. */
export const VIEWS = [
  { id: 'performance', label: 'Kinerja' },
  { id: 'sentiment', label: 'Peta sentimen' },
  { id: 'errors', label: 'Pola kesalahan' },
  { id: 'cost', label: 'Biaya komputasi' },
  { id: 'variants', label: 'Eksperimen M11' },
  { id: 'agreement', label: 'Anotasi' },
] as const

export type View = (typeof VIEWS)[number]['id']
