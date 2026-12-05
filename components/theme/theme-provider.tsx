'use client'

import { createContext, useContext, useEffect, useState } from 'react'

type Theme = 'light' | 'dark'

interface ThemeContextType {
  theme: Theme
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'light',
  toggleTheme: () => {},
})

export function useTheme() {
  return useContext(ThemeContext)
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('theme') as Theme | null
    // O recibo do fornecedor é um documento: sempre claro (fundo branco), qualquer que seja o modo do aparelho
    const documentoPublico = window.location.pathname.startsWith('/recibo/')
    const preferred: Theme = documentoPublico
      ? 'light'
      : saved ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    setTheme(preferred)
    document.documentElement.classList.toggle('dark', preferred === 'dark')
    setMounted(true)

    // Impressão e "Salvar como PDF" saem sempre em papel claro (fundo branco, texto escuro),
    // qualquer que seja o tema da tela. Tira o modo escuro só enquanto imprime.
    const aoImprimir = () => document.documentElement.classList.remove('dark')
    const depoisDeImprimir = () => {
      document.documentElement.classList.toggle('dark', (localStorage.getItem('theme') ?? preferred) === 'dark' && !documentoPublico)
    }
    window.addEventListener('beforeprint', aoImprimir)
    window.addEventListener('afterprint', depoisDeImprimir)
    return () => {
      window.removeEventListener('beforeprint', aoImprimir)
      window.removeEventListener('afterprint', depoisDeImprimir)
    }
  }, [])

  function toggleTheme() {
    const next: Theme = theme === 'light' ? 'dark' : 'light'
    setTheme(next)
    localStorage.setItem('theme', next)
    document.documentElement.classList.toggle('dark', next === 'dark')
  }

  if (!mounted) return <>{children}</>

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}
