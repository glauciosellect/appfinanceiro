// Validação do CSC da NFC-e (Código de Segurança do Contribuinte), cadastrado na SEFAZ do estado.
// O ID é numérico (1 a 6 dígitos na prática; a SEFAZ usa "000001"). O token tem 16 a 36 caracteres alfanuméricos.
export function validarCsc(id: unknown, token: unknown): string | null {
  const i = String(id ?? '').trim()
  const t = String(token ?? '').trim()
  if (!/^\d{1,6}$/.test(i)) return 'O ID do CSC deve ter só números (até 6 dígitos).'
  if (!/^[A-Za-z0-9]{16,36}$/.test(t)) return 'O CSC (token) deve ter de 16 a 36 letras e números, sem espaços.'
  return null
}
