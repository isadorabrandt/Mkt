# Estúdio · planner de conteúdo

Sistema para social media/agência planejar o Instagram dos clientes, com os dados de exemplo da **Sutil Nail Studio**.

**Para a agência**
- **Tela inicial com todos os clientes**: cada card mostra uma prévia do feed, posts em aprovação, ajustes pedidos e o próximo post. Dali você abre um cliente ou cadastra um novo.
- **Importar PDF**: solte o PDF exportado do Canva e cada página vira uma arte. Junte páginas em carrossel com um toque, pule as que não quer e escolha se os posts vão para o calendário (data inicial, intervalo, horário, sem domingos) ou para o banco de ideias. Cria tudo de uma vez.
- **Visão geral**: próximo post com contagem regressiva, % de aprovação do mês, ritmo das próximas duas semanas (avisa quando há dias seguidos sem post), mix de pilares de conteúdo e o que precisa de atenção (ajustes pedidos, posts esperando o cliente, posts sem arte ou legenda).
- **Calendário** mensal e semanal com arrastar e soltar, filtro por pilar e **banco de ideias** ao lado (arraste uma ideia para um dia, ou um post de volta para as ideias).
- **Planejador do feed**: celular com o perfil do Instagram (claro/escuro). Arraste os posts para trocar a ordem: as datas ficam no lugar e os posts trocam entre si. Publicados ficam fixos. Inclui **mapa de cores** do grid, **testar ideias** no topo do perfil antes de agendar e **modo apresentação** para portfólio.
- **Aprovações** em quadro (estilo Trello) por etapa: rascunho → em aprovação → ajustes → aprovado → publicado. Envia todos os prontos para aprovação de uma vez e abre o **WhatsApp** com mensagem pronta e o link.
- **Editor de post** lateral: artes arrastáveis (ou soltas do computador), formato, data com horários rápidos, pilar, legenda com emojis e contador (2.200 caracteres / 30 hashtags), grupos de hashtags no primeiro comentário, anotações internas, conversa com o cliente e prévia ao vivo no feed e no perfil.
- **Kit de marca** por cliente: perfil, paleta (a cor principal tinge a interface), logos, fontes, tom de voz, pilares e grupos de hashtags.
- **Manual de marca em PDF** no cadastro do cliente: o sistema lê o PDF no navegador e já preenche o kit com as fontes usadas no manual, a paleta (pelos códigos HEX/RGB/CMYK escritos ou, sem eles, pelas amostras de cor), os logos embutidos e o tom de voz. Dá para revisar tudo antes de criar.
- Busca e comandos com **⌘K / Ctrl+K**, **N** para novo post e **1–6** para trocar de aba. Desfazer ao excluir.

**Acessos**
- **Equipe (administradora):** entra em `/login`. A primeira conta é criada com um **código de ativação de uso único** (gerado direto no banco, nunca salvo no GitHub). Não existe cadastro público de equipe.
- **Avisos** (`supabase/004_avisos.sql`): o sino mostra quando um cliente aprova ou pede ajuste, com o comentário. Quando o cliente não vê nenhum post (tudo em rascunho), aparece um aviso com o botão de enviar para aprovação.
- **Equipe compartilhada** (`supabase/003_equipe_compartilhada.sql`): todas as administradoras veem e editam todas as marcas e posts, e qualquer uma gera convites. Apagar a conta de uma pessoa da equipe não apaga as marcas nem os posts.
- **Cliente:** recebe um **convite** (`/convite/<código>`, vale 14 dias e para uma conta) gerado em “Acesso do cliente”. Cria a própria senha e vê só aquela marca, sem rascunhos nem anotações internas.
- **Link rápido sem login** (`/c/<token>`): opcional, pode ser desligado por cliente.
- As regras ficam no banco (`supabase/002_papeis.sql`, `supabase/003_equipe_compartilhada.sql`, `supabase/004_avisos.sql` e `supabase/005_indices.sql`): mesmo criando uma conta por fora, ninguém vira administradora nem vê dados de outra marca.

**Para o cliente** (área logada `/cliente` ou link rápido `/c/<token>`)
- Abre direto na **prévia do perfil do Instagram** (no celular, ocupa a tela como no app).
- Revisão **um post por vez**, em tela cheia no estilo dos stories, alternando entre o post e a posição dele no perfil: aprovar ou pedir ajuste com comentário.
- **Baixar em alta qualidade**: cada post (imagem ou .zip do carrossel com a legenda) ou todos os aprovados de uma vez.
- Calendário e lista. Rascunhos e anotações internas ficam escondidos.

Feito com Next.js, Tailwind, dnd-kit, Motion e Supabase (banco, login e imagens). Publica na Vercel.

---

## 1. Rodar no computador

```bash
npm install
npm run dev
```

Abra http://localhost:3000. O projeto já vem conectado ao banco Supabase **Mkt-Nath** (endereço e chave pública em `src/lib/store.ts`). Para testar sem banco, crie um `.env.local` com `NEXT_PUBLIC_DEMO=1` e o app roda em **modo demonstração**: os dados ficam salvos só no navegador e já vem a Sutil Nail Studio como exemplo. O botão “Restaurar exemplo” na faixa do topo recarrega os dados originais.

> No modo demonstração o **link do cliente só abre no mesmo navegador** em que os posts foram criados. Para mandar o link para clientes de verdade, conecte o Supabase (passo 2).

## 2. Conectar o Supabase (para usar de verdade)

No modo demonstração o link do cliente só abre no mesmo navegador. Para o cliente acessar de qualquer lugar:

1. Crie uma conta e um projeto grátis em https://supabase.com.
2. No projeto, vá em **SQL Editor → New query** (o botão “Copiar o SQL” no guia do app, em “Link do cliente”, já copia tudo), cole o conteúdo de [`supabase/schema.sql`](supabase/schema.sql) e clique em **Run**. (Se você já tinha rodado a versão anterior, apague as tabelas `posts` e `clients` antes.) Isso cria as tabelas, as regras de segurança e o espaço para as imagens.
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

1. **+** no trilho da esquerda cria um cliente. Complete a aba **Marca** (foto, bio, paleta, pilares, hashtags).
2. Guarde pautas em **Ideias** e arraste para o **Calendário** quando tiver data.
3. Abra o post, suba as artes e escreva a legenda. Confira a posição no grid na prévia “No perfil”.
4. Em **Aprovações**, envie os prontos e use **Avisar o cliente no WhatsApp**.
5. O cliente revisa pelo link. Os pedidos de ajuste aparecem na visão geral e na conversa de cada post.
6. Depois de postar, arraste o card para **Publicado**.

## Estrutura

```
src/
  app/
    page.tsx                 tela inicial com todos os clientes
    clientes/[id]/page.tsx   área da agência (todas as abas)
    c/[token]/page.tsx       página do cliente (revisão e aprovação)
    login/page.tsx           login da agência (só com Supabase)
  components/
    AppShell.tsx             trilho de clientes, cabeçalho, abas, busca ⌘K
    ImportPdf.tsx            importação de PDF com vários posts
    PostEditor.tsx           editor lateral com prévia ao vivo
    InstaPost.tsx            post do Instagram com carrossel arrastável
    PhoneProfile.tsx         celular, perfil e grid
    views/                   Overview, CalendarBoard, FeedPlanner, Board, Ideas, BrandKit
  lib/
    store.ts                 dados (modo demonstração no IndexedDB, ou Supabase)
    pdf.ts                   leitura de PDF no navegador (pdf.js)
    seed.ts                  dados de exemplo da Sutil
    workspace.tsx            estado da área do cliente
public/demo/sutil/           artes e logos de exemplo
supabase/schema.sql          banco de dados (tabelas)
supabase/002_papeis.sql      papéis: administradora, cliente, convites
supabase/003_equipe_compartilhada.sql   toda a equipe vê e edita todas as marcas
supabase/004_avisos.sql      avisos quando o cliente aprova ou pede ajuste
supabase/005_indices.sql     índices de desempenho
src/app/modo-de-uso/         guia da equipe (Modo de uso)
```

## Ideias para as próximas versões

- **Notificação por e-mail ou WhatsApp** quando o cliente aprovar ou pedir ajuste (hoje o aviso aparece no sino, dentro do sistema).
- **Visão geral da agência**: todos os clientes num calendário só, com filtro por status.
- **Stories e destaques** na prévia do perfil, e upload de vídeo para Reels.
- **Exportar o feed como imagem/PDF** com a marca da agência, pronto para o portfólio.
- **Modelos de legenda** reaproveitáveis por cliente.
- **Relatório do mês**: quantos posts planejados, aprovados e publicados.
- **Vários usuários na mesma agência** (equipe) e um link do cliente com senha ou validade.
- **Agendamento automático** no Instagram pela API oficial da Meta (exige conta comercial e aprovação do app).
