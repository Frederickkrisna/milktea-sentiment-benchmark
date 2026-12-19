import './TesterSection.css'

/** "Uji ulasan": type or pick a review and read the six predicted aspects. */
export function TesterSection() {
  return (
    <section id="uji" className="tester page" aria-labelledby="tester-title">
      <div className="tester__intro">
        <p className="eyebrow">Uji ulasan</p>
        <h1 id="tester-title">Baca rasa di balik ulasan.</h1>
        <p className="tester__lede">Dari rasa teh sampai pelayanan, kenali sentimen pelanggan dalam satu ulasan.</p>
      </div>
      <div className="tester__grid">
        <div className="tester__form panel" aria-busy="true" />
        <div className="tester__visual panel" aria-hidden="true" />
      </div>
    </section>
  )
}
