'use client'

export const dynamic = 'force-dynamic'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Logo } from '@/components/logo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Loader2 } from 'lucide-react'

function EsqueciSenhaForm() {
  const emailInicial = useSearchParams().get('email') ?? ''
  const [email, setEmail] = useState(emailInicial)
  const [loading, setLoading] = useState(false)
  const [enviado, setEnviado] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    })
    setLoading(false)
    // Não revelamos se o e-mail existe: a resposta é a mesma nos dois casos.
    if (error && error.status === 429) {
      setError('Muitas tentativas. Aguarde alguns minutos e tente de novo.')
      return
    }
    setEnviado(true)
  }

  return (
    <div className="w-full max-w-md">
      <div className="flex flex-col items-center mb-8 gap-3">
        <Logo size="lg" />
      </div>
      <Card className="shadow-xl border-0">
        <CardHeader className="space-y-1 pb-4">
          <CardTitle className="text-2xl text-center">Esqueceu a senha?</CardTitle>
          <CardDescription className="text-center">
            Informe o e-mail da sua conta e enviaremos um link para criar uma nova senha.
          </CardDescription>
        </CardHeader>

        {enviado ? (
          <CardContent className="space-y-4 text-center">
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-4 text-left space-y-2">
              <p className="text-emerald-800 font-semibold text-sm">📧 Verifique seu e-mail</p>
              <p className="text-emerald-700 text-sm">
                Se existir uma conta com <strong>{email}</strong>, enviamos um link para redefinir a senha.
              </p>
              <p className="text-emerald-700 text-xs">
                Não encontrou? Veja a pasta de <strong>Spam</strong>. O link vale por tempo limitado.
              </p>
            </div>
            <Button asChild className="w-full bg-emerald-600 hover:bg-emerald-700">
              <Link href="/login">Voltar para o login</Link>
            </Button>
          </CardContent>
        ) : (
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-3">
              <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? 'Enviando...' : 'Enviar link de redefinição'}
              </Button>
              <Link href="/login" className="text-sm text-emerald-600 font-medium hover:underline">
                Voltar para o login
              </Link>
            </CardFooter>
          </form>
        )}
      </Card>
    </div>
  )
}

export default function EsqueciSenhaPage() {
  return (
    <Suspense fallback={null}>
      <EsqueciSenhaForm />
    </Suspense>
  )
}
