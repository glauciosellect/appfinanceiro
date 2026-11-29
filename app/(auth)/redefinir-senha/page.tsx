'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Logo } from '@/components/logo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Eye, EyeOff, Loader2 } from 'lucide-react'

type Etapa = 'verificando' | 'pronto' | 'invalido' | 'concluido'

export default function RedefinirSenhaPage() {
  const router = useRouter()
  const [etapa, setEtapa] = useState<Etapa>('verificando')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // O link do e-mail chega com ?code= (fluxo PKCE) ou ?token_hash=&type=recovery.
  // Trocamos isso por uma sessão de recuperação; sem ela não dá para definir a senha.
  useEffect(() => {
    async function validar() {
      const supabase = createClient()
      const params = new URLSearchParams(window.location.search)
      const code = params.get('code')
      const tokenHash = params.get('token_hash')

      let ok = false
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        ok = !error
      } else if (tokenHash && params.get('type') === 'recovery') {
        const { error } = await supabase.auth.verifyOtp({ type: 'recovery', token_hash: tokenHash })
        ok = !error
      } else {
        const { data } = await supabase.auth.getSession()
        ok = Boolean(data.session)
      }
      if (ok) window.history.replaceState(null, '', '/redefinir-senha')
      setEtapa(ok ? 'pronto' : 'invalido')
    }
    validar()
  }, [])

  async function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault()
    setError('')
    if (password.length < 6) { setError('A senha deve ter pelo menos 6 caracteres.'); return }
    if (password !== confirm) { setError('As senhas não coincidem.'); return }

    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
      setError(`Não foi possível salvar a nova senha: ${error.message}`)
      setLoading(false)
      return
    }
    // Encerra a sessão de recuperação: o usuário entra de novo com a senha nova.
    await supabase.auth.signOut()
    setEtapa('concluido')
    setLoading(false)
    setTimeout(() => router.replace('/login'), 2500)
  }

  return (
    <div className="w-full max-w-md">
      <div className="flex flex-col items-center mb-8 gap-3">
        <Logo size="lg" />
      </div>
      <Card className="shadow-xl border-0">
        {etapa === 'verificando' && (
          <CardContent className="py-10 flex justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
          </CardContent>
        )}

        {etapa === 'invalido' && (
          <CardContent className="pt-6 text-center space-y-4">
            <h2 className="text-xl font-semibold text-gray-900">Link inválido ou expirado</h2>
            <p className="text-sm text-gray-600">Peça um novo link para redefinir sua senha.</p>
            <Button asChild className="w-full bg-emerald-600 hover:bg-emerald-700">
              <Link href="/esqueci-senha">Pedir novo link</Link>
            </Button>
          </CardContent>
        )}

        {etapa === 'concluido' && (
          <CardContent className="pt-6 text-center space-y-4">
            <div className="text-5xl">✅</div>
            <h2 className="text-xl font-semibold text-gray-900">Senha alterada!</h2>
            <p className="text-sm text-gray-600">Agora é só entrar com a nova senha.</p>
            <Button asChild className="w-full bg-emerald-600 hover:bg-emerald-700">
              <Link href="/login">Ir para o login</Link>
            </Button>
          </CardContent>
        )}

        {etapa === 'pronto' && (
          <>
            <CardHeader className="space-y-1 pb-4">
              <CardTitle className="text-2xl text-center">Criar nova senha</CardTitle>
              <CardDescription className="text-center">Escolha uma senha que você consiga lembrar.</CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-4">
                {error && (
                  <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="password">Nova senha</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={show ? 'text' : 'password'}
                      placeholder="Mínimo 6 caracteres"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShow(!show)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm">Confirmar nova senha</Label>
                  <Input
                    id="confirm"
                    type={show ? 'text' : 'password'}
                    placeholder="Repita a senha"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                    autoComplete="new-password"
                  />
                </div>
              </CardContent>
              <CardFooter>
                <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700" disabled={loading}>
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loading ? 'Salvando...' : 'Salvar nova senha'}
                </Button>
              </CardFooter>
            </form>
          </>
        )}
      </Card>
    </div>
  )
}
