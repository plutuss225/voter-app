'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, Loader2, ScanLine, Upload, X } from 'lucide-react'
import { useLanguage } from '@/components/LanguageProvider'
import { extractVoterIdFromText } from '@/lib/voter-card-ocr'

export function VoterCardScanner() {
  const { t } = useLanguage()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cameraReady, setCameraReady] = useState(false)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop()
      }
      streamRef.current = null
    }
    setCameraReady(false)
  }, [])

  useEffect(() => {
    if (!open) {
      stopCamera()
      setError(null)
      setScanning(false)
      return
    }

    let cancelled = false

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError(t('Camera is not supported on this device. Please upload a photo.'))
        return
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
        if (cancelled) {
          for (const track of stream.getTracks()) track.stop()
          return
        }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
          setCameraReady(true)
        }
      } catch {
        setError(t('Unable to access camera. You can upload a voter card photo instead.'))
      }
    }

    void startCamera()

    return () => {
      cancelled = true
      stopCamera()
    }
  }, [open, stopCamera, t])

  const runOcrOnSource = useCallback(
    async (source: HTMLCanvasElement | File) => {
      setScanning(true)
      setError(null)

      try {
        const { createWorker } = await import('tesseract.js')
        const worker = await createWorker('eng')
        try {
          const {
            data: { text },
          } = await worker.recognize(source)
          const voterId = extractVoterIdFromText(text)
          if (!voterId) {
            setError(t('Could not detect a valid Voter ID (e.g. ABC1234567). Try again clearly.'))
            return
          }

          setOpen(false)
          router.push(`/search?q=${encodeURIComponent(voterId)}`)
        } finally {
          await worker.terminate()
        }
      } catch {
        setError(t('Failed to scan voter card. Please try again.'))
      } finally {
        setScanning(false)
      }
    },
    [router, t],
  )

  const handleCapture = useCallback(() => {
    const video = videoRef.current
    if (!video || !video.videoWidth || !video.videoHeight) return

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    void runOcrOnSource(canvas)
  }, [runOcrOnSource])

  const handleFileChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (!file) return
      void runOcrOnSource(file)
    },
    [runOcrOnSource],
  )

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t('Scan Voter Card')}
        title={t('Scan Voter Card')}
        className="print:hidden fixed bottom-20 right-4 z-[60] flex h-12 w-12 items-center justify-center rounded-full bg-[#d95424] text-white shadow-lg transition hover:bg-[#c34719] active:scale-95 md:bottom-4 md:right-4"
      >
        <ScanLine size={22} />
      </button>

      {open ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#ebe7e1] px-4 py-3">
              <div className="flex items-center gap-2">
                <Camera size={18} className="text-[#d95424]" />
                <h2 className="text-sm font-bold text-[#282521]">{t('Scan Voter Card')}</h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-[#7f786f] transition hover:bg-[#faf8f5] hover:text-[#282521]"
                aria-label={t('Close')}
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#181614]">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />
                {!cameraReady && !error ? (
                  <div className="absolute inset-0 flex items-center justify-center text-xs text-white/80">
                    {t('Starting camera...')}
                  </div>
                ) : null}
                <div className="pointer-events-none absolute inset-4 rounded-xl border-2 border-dashed border-[#d95424]/80" />
              </div>

              {error ? (
                <p className="mt-3 rounded-xl border border-[#f2c8bc] bg-[#fff5f2] px-3 py-2 text-xs text-[#b93815]">
                  {error}
                </p>
              ) : (
                <p className="mt-3 text-center text-xs text-[#7f786f]">
                  {t('Align the Voter ID card inside the frame and tap Capture.')}
                </p>
              )}

              <div className="mt-4 flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={!cameraReady || scanning}
                  onClick={handleCapture}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#d95424] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#c34719] disabled:opacity-50"
                >
                  {scanning ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>{t('Scanning...')}</span>
                    </>
                  ) : (
                    <>
                      <Camera size={16} />
                      <span>{t('Capture & Scan')}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#ebe7e1] bg-[#faf8f5] px-3.5 py-2.5 text-sm font-semibold text-[#5a534c] transition hover:border-[#d95424]/40 hover:text-[#d95424] disabled:opacity-50"
                >
                  <Upload size={16} />
                  <span>{t('Upload')}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
