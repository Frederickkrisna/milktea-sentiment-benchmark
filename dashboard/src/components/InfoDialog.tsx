import { forwardRef, useCallback, useImperativeHandle, useRef } from 'react'
import { Icon } from './Icon'
import './InfoDialog.css'

export interface InfoDialogHandle {
  /** Open the dialog, scaling out from the element that triggered it. */
  open: (trigger: HTMLElement | null) => void
}

const EXIT_MS = 150

/** "Cara membaca": the reading guide, same copy as the original page. */
export const InfoDialog = forwardRef<InfoDialogHandle>(function InfoDialog(_, ref) {
  const dialog = useRef<HTMLDialogElement>(null)

  useImperativeHandle(ref, () => ({
    open(trigger) {
      const node = dialog.current
      if (!node || node.open) return
      node.removeAttribute('data-closing')
      node.showModal()
      // Origin-aware: the panel grows from the button the user pressed.
      if (trigger) {
        const from = trigger.getBoundingClientRect()
        const box = node.getBoundingClientRect()
        node.style.transformOrigin = `${from.left + from.width / 2 - box.left}px ${from.top + from.height / 2 - box.top}px`
      }
    },
  }))

  const close = useCallback(() => {
    const node = dialog.current
    if (!node?.open || node.hasAttribute('data-closing')) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return node.close()
    node.setAttribute('data-closing', '')
    window.setTimeout(() => {
      node.close()
      node.removeAttribute('data-closing')
    }, EXIT_MS)
  }, [])

  return (
    <dialog
      ref={dialog}
      className="info-dialog"
      aria-labelledby="info-title"
      onCancel={event => {
        event.preventDefault()
        close()
      }}
      onClick={event => {
        // A click on the backdrop lands on the dialog element itself.
        if (event.target === event.currentTarget) close()
      }}
    >
      <div className="info-dialog__body">
        <header className="info-dialog__head">
          <h2 id="info-title">Cara membaca</h2>
          <button type="button" className="btn btn-ghost btn-icon" onClick={close} aria-label="Tutup panduan">
            <Icon name="close" />
          </button>
        </header>

        <section>
          <h3>Satu ulasan, enam aspek</h3>
          <p>
            Setiap aspek bisa positif, negatif, netral, campuran, atau tidak disebut. Campuran berarti pujian dan keluhan
            ditujukan pada aspek yang sama. Prediksi bisa keliru, terutama pada label yang jarang muncul.
          </p>
        </section>
        <section>
          <h3>Dua cara mengukur kinerja</h3>
          <p>
            F1 mikro menghitung seluruh pasangan aspek dan sentimen sekaligus. F1 makro memberi tiap pasangan dengan contoh
            acuan bobot yang sama. Lihat juga jumlah contoh ketika membaca skor tinggi atau rendah.
          </p>
        </section>
        <section>
          <h3>Membandingkan hasil</h3>
          <p>
            Pilih batang, titik, atau nama pada tabel. Pilihan akan memperbarui rincian di samping grafik. Unduhan CSV
            mengikuti tabel dan urutan yang sedang tampil.
          </p>
          <p>
            Model demo dilatih ulang pada seluruh data terpilih. Grafik kinerja memakai prediksi uji dari lima lipatan. M11
            di tabel utama memakai varian E. Varian C dapat digunakan untuk meninjau kelas langka.
          </p>
        </section>
        <section>
          <h3>Pengolahan ulasan</h3>
          <p>
            M02 memproses teks di peramban. Jika tersedia, opsi M11 daring mengirim teks melalui Vercel ke Hugging Face
            setelah Anda memberi persetujuan dan menekan tombol analisis. Hapus informasi pribadi sebelum mengirim. Aplikasi
            tidak menyimpan isi ulasan dalam basis data.
          </p>
        </section>
      </div>
    </dialog>
  )
})
