import mark from '../assets/mark.svg'

export function Brand() {
  return (
    <a className="brand" href="#uji">
      <img src={mark} alt="" width="24" height="24" />
      <span>Milktea Sentiment Benchmark</span>
    </a>
  )
}
