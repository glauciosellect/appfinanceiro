'use client'

import { useEffect, useRef, useState } from 'react'

// Quadro de assinatura com o dedo (ou mouse). Devolve um PNG pequeno em data URL, ou null se vazio.
export function AssinaturaPad({ aoMudar }: { aoMudar: (png: string | null) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const desenhando = useRef(false)
  const [vazio, setVazio] = useState(true)

  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    ctx.strokeStyle = '#111827'
  }, [])

  function ponto(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = ref.current!
    const r = c.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height }
  }

  function inicio(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId)
    desenhando.current = true
    const ctx = ref.current!.getContext('2d')!
    const p = ponto(e)
    ctx.beginPath()
    ctx.moveTo(p.x, p.y)
  }

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!desenhando.current) return
    const ctx = ref.current!.getContext('2d')!
    const p = ponto(e)
    ctx.lineTo(p.x, p.y)
    ctx.stroke()
    if (vazio) setVazio(false)
  }

  function fim() {
    if (!desenhando.current) return
    desenhando.current = false
    aoMudar(ref.current!.toDataURL('image/png'))
  }

  function limpar() {
    const c = ref.current!
    c.getContext('2d')!.clearRect(0, 0, c.width, c.height)
    setVazio(true)
    aoMudar(null)
  }

  return (
    <div className="space-y-1">
      <canvas
        ref={ref}
        width={600}
        height={200}
        onPointerDown={inicio}
        onPointerMove={move}
        onPointerUp={fim}
        onPointerCancel={fim}
        className="w-full h-32 rounded-xl border border-dashed border-gray-300 bg-white touch-none"
        aria-label="Assine aqui com o dedo"
      />
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span>{vazio ? 'Assine aqui com o dedo (opcional)' : 'Assinatura registrada'}</span>
        {!vazio && <button type="button" onClick={limpar} className="font-semibold text-gray-600 underline">Limpar</button>}
      </div>
    </div>
  )
}
