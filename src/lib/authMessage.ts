/** traduz as mensagens de erro do login */
export function authMessage(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "E-mail ou senha incorretos.";
  if (m.includes("not confirmed")) return "Falta confirmar o e-mail: abra o link que enviamos para a sua caixa de entrada.";
  if (m.includes("already registered") || m.includes("already been registered")) return "Este e-mail já tem conta. Entre com a sua senha.";
  if (m.includes("password")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (m.includes("rate limit") || m.includes("security purposes")) return "Muitas tentativas seguidas. Espere um minuto e tente de novo.";
  if (m.includes("signups not allowed")) return "Novos cadastros estão desativados no Supabase.";
  return message;
}
