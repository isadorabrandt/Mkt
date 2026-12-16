/** traduz as mensagens de erro do login */
export function authMessage(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "E-mail ou senha incorretos.";
  if (m.includes("not confirmed")) return "Falta confirmar o e-mail: abra o link que enviamos para a sua caixa de entrada.";
  if (m.includes("already registered") || m.includes("already been registered")) return "Este e-mail já tem conta. Entre com a sua senha.";
  if (m.includes("password")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (m.includes("email rate limit")) return "O envio de e-mails de confirmação chegou ao limite por agora. Tente de novo daqui a uma hora ou avise a agência.";
  if (m.includes("email address") && m.includes("invalid")) return "Este e-mail não parece válido. Confira se está digitado certo.";
  if (m.includes("rate limit") || m.includes("security purposes")) return "Muitas tentativas seguidas. Espere um minuto e tente de novo.";
  if (m.includes("signups not allowed")) return "Novos cadastros estão desativados no Supabase.";
  return message;
}
