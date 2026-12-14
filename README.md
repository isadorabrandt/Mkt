# Planner de Conteúdo

Sistema para social media/agência planejar posts do Instagram dos clientes:

- **Calendário de postagens** por cliente (arraste um post para outro dia para remarcar).
- **Editor de post**: artes (uma imagem ou carrossel), data, horário, formato, status, legenda com contador de caracteres e hashtags, e anotações internas.
- **Prévia do feed** simulando o perfil do Instagram (grid 3:4, ícones de carrossel/reels, bio e números do perfil).
- **Modo apresentação**: tela limpa com o feed pronto, para print e portfólio.
- **Link do cliente** (`/c/<token>`), sem login: o cliente vê o calendário e o feed, e **aprova ou pede ajustes** em cada post. Rascunhos e anotações internas não aparecem para ele.

Feito com Next.js + Tailwind e Supabase (banco, login e imagens). Publica na Vercel.

---

## 1. Rodar no computador

```bash
npm install
npm run dev
```

Abra http://localhost:3000. Sem configurar nada, o app roda em **modo demonstração**: os dados ficam salvos só no navegador e já vem um cliente de exemplo (Café Aurora).

## 2. Conectar o Supabase (para usar de verdade)

No modo demonstração o link do cliente só abre no mesmo navegador. Para o cliente acessar de qualquer lugar:

1. Crie uma conta e um projeto grátis em https://supabase.com.
2. No projeto, vá em **SQL Editor → New query**, cole o conteúdo de [`supabase/schema.sql`](supabase/schema.sql) e clique em **Run**. Isso cria as tabelas, as regras de segurança e o espaço para as imagens.
3. Vá em **Project Settings → API** e copie a **Project URL** e a chave **anon public**.
4. Crie um arquivo `.env.local` na raiz do projeto (use o `.env.example` como modelo):

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```

5. Rode `npm run dev` de novo, abra `/login` e crie a conta da agência.
   (Se não quiser confirmar e-mail, desligue em **Authentication → Sign In / Providers → Email → Confirm email**.)

## 3. Publicar na Vercel

1. Em https://vercel.com, clique em **Add New → Project** e importe este repositório do GitHub.
2. Em **Environment Variables**, adicione `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` (os mesmos valores do passo 2).
3. Clique em **Deploy**. Cada `git push` na branch `main` publica uma nova versão.
4. No Supabase, em **Authentication → URL Configuration**, coloque o endereço da Vercel em **Site URL**.

Sem as variáveis, o site publicado também funciona, mas em modo demonstração.

---

## Como usar no dia a dia

1. **Novo cliente** → nome, @, bio, foto e números do perfil (aparecem na prévia).
2. No **Calendário**, clique no `+` de um dia (ou em **Novo post**) e suba as artes e a legenda.
3. Deixe como **Rascunho** enquanto produz. Quando estiver pronto, mude para **Aguardando aprovação**.
4. Clique em **Link do cliente** e mande o link. O cliente aprova ou pede ajuste em cada post. O comentário aparece no topo do post quando você abre para editar.
5. Depois de postar no Instagram, marque como **Publicado**.
6. Na aba **Prévia do feed**, use **Modo apresentação** para tirar print para o portfólio.

## Estrutura

```
src/
  app/
    page.tsx               lista de clientes
    clientes/[id]/page.tsx calendário + prévia do feed de um cliente
    c/[token]/page.tsx     página pública do cliente (aprovação)
    login/page.tsx         login da agência (só com Supabase)
  components/
    CalendarView.tsx       calendário mensal + agenda
    FeedPreview.tsx        simulação do perfil do Instagram
    PostView.tsx           post aberto, como no Instagram
    PostEditor.tsx         criar/editar post
    ClientForm.tsx         criar/editar cliente
  lib/
    store.ts               dados (modo demonstração ou Supabase)
    types.ts               tipos e rótulos de status/formato
supabase/schema.sql        banco de dados
```

## Ideias para as próximas versões

- **Arrastar para reordenar o grid** e testar combinações de feed antes de fechar as datas.
- **Comentários por post** (conversa entre agência e cliente), no lugar de um único campo.
- **Notificação** por e-mail ou WhatsApp quando o cliente aprovar ou pedir ajuste.
- **Visão geral da agência**: todos os clientes num calendário só, com filtro por status.
- **Stories e destaques** na prévia do perfil, e upload de vídeo para Reels.
- **Exportar o feed como imagem/PDF** com a marca da agência, pronto para o portfólio.
- **Linha editorial**: pilares de conteúdo por cliente (ex.: educativo, produto, bastidores) com cor no calendário e contagem no mês.
- **Banco de legendas e hashtags** reaproveitáveis por cliente.
- **Relatório do mês**: quantos posts planejados, aprovados e publicados.
- **Vários usuários na mesma agência** (equipe) e um link do cliente com senha ou validade.
- **Agendamento automático** no Instagram pela API oficial da Meta (exige conta comercial e aprovação do app).
