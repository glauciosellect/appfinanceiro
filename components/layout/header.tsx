'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Menu, LogOut, Sun, Moon, Bell } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useTheme } from '@/components/theme/theme-provider'

// Notificação real do app. Hoje o SyncroMoney ainda não tem um sistema de
// notificações: a lista nasce vazia e o sino só mostra "Nenhuma notificação".
// Quando existir uma fonte real, basta passar os itens em `notificacoes`.
export interface Notificacao {
  id: string
  titulo: string
  descricao?: string
  href?: string
  lida?: boolean
}

interface HeaderProps {
  onMenuClick: () => void
  userEmail?: string
  notificacoes?: Notificacao[]
}

// Nome exibido: nome cadastrado (se existir) ou a primeira parte do e-mail.
function nomeDeExibicao(nomeCadastrado: string | undefined, email: string | undefined): string {
  const base = (nomeCadastrado?.trim() || email?.split('@')[0] || '').trim()
  const primeiro = base.split(/[\s._-]+/).filter(Boolean)[0] ?? ''
  return primeiro
}

export function Header({ onMenuClick, userEmail, notificacoes = [] }: HeaderProps) {
  const router = useRouter()
  const { theme, toggleTheme } = useTheme()
  const [email, setEmail] = useState(userEmail ?? '')
  const [nomeCadastrado, setNomeCadastrado] = useState<string | undefined>()

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => {
      const u = data.user
      if (!u) return
      setEmail(u.email ?? '')
      const meta = u.user_metadata ?? {}
      setNomeCadastrado((meta.full_name as string) || (meta.name as string) || undefined)
    })
  }, [])

  const nome = nomeDeExibicao(nomeCadastrado, email || userEmail)
  const inicial = nome.charAt(0).toUpperCase() || '?'
  const naoLidas = notificacoes.filter((n) => !n.lida).length

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <header className="nc-fonte h-16 border-b border-gray-100 bg-white dark:bg-gray-900 dark:border-gray-800 flex items-center justify-between px-4 lg:px-6">
      <button
        onClick={onMenuClick}
        aria-label="Abrir menu"
        className="lg:hidden p-2 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="hidden lg:block" />

      <div className="flex items-center gap-1 sm:gap-2">
        {/* Tema claro/escuro */}
        <button
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
          title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
          className="inline-flex min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 items-center justify-center rounded-lg text-gray-500 hover:text-[var(--nc-primary)] hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nc-primary)]"
        >
          {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
        </button>

        {/* Notificações */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              aria-label={naoLidas > 0 ? `Notificações (${naoLidas} não lidas)` : 'Notificações'}
              className="relative inline-flex min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 items-center justify-center rounded-lg text-gray-500 hover:text-[var(--nc-primary)] hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nc-primary)]"
            >
              <Bell className="h-[18px] w-[18px]" />
              {naoLidas > 0 && (
                <span className="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center" style={{ background: 'var(--nc-primary)' }}>
                  {naoLidas}
                </span>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72">
            <DropdownMenuLabel>Notificações</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {notificacoes.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-gray-400">Nenhuma notificação</p>
            ) : (
              notificacoes.map((n) => (
                <DropdownMenuItem key={n.id} onClick={() => n.href && router.push(n.href)} className="flex flex-col items-start gap-0.5 cursor-pointer">
                  <span className="text-sm font-medium">{n.titulo}</span>
                  {n.descricao && <span className="text-xs text-gray-500">{n.descricao}</span>}
                </DropdownMenuItem>
              ))
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Usuário */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button aria-label={`Menu do usuário ${nome}`} className="flex min-h-11 sm:min-h-9 items-center gap-2 rounded-xl pl-1.5 pr-3 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nc-primary)]">
              <div className="h-8 w-8 rounded-lg flex items-center justify-center text-sm font-bold text-white" style={{ background: 'linear-gradient(135deg, var(--nc-primary), var(--nc-secondary))' }} aria-hidden>
                {inicial}
              </div>
              <span className="hidden sm:block text-sm font-semibold uppercase tracking-wide text-gray-700 dark:text-gray-300 max-w-[140px] truncate">
                {nome}
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="truncate">{email || 'Minha conta'}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSignOut} className="text-red-600 focus:text-red-600 focus:bg-red-50 gap-2">
              <LogOut className="h-4 w-4" />
              Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
