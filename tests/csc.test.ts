import { describe, it, expect } from 'vitest'
import { validarCsc } from '@/lib/fiscal/csc'

describe('validarCsc', () => {
  it('aceita id numérico e token alfanumérico de 16+ caracteres', () => {
    expect(validarCsc('1', 'ABCDEF1234567890')).toBeNull()
    expect(validarCsc(' 000001 ', 'a'.repeat(36))).toBeNull()
  })
  it('recusa id não numérico', () => expect(validarCsc('A1', 'ABCDEF1234567890')).toContain('ID'))
  it('recusa token curto, longo ou com símbolo', () => {
    expect(validarCsc('1', 'curto')).toContain('CSC')
    expect(validarCsc('1', 'a'.repeat(37))).toContain('CSC')
    expect(validarCsc('1', 'ABCDEF12345678-0')).toContain('CSC')
  })
})
