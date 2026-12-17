"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, BookOpen, CheckCircle2, Eye, FileText, HelpCircle, Images, Keyboard,
  Bell, LayoutDashboard, Layers, Link2, Palette, PenLine, Rocket, Users,
} from "lucide-react";
import { STATUS_COLOR, STATUS_LABEL, type PostStatus } from "@/lib/types";

type Section = { id: string; title: string; icon: typeof BookOpen; body: React.ReactNode };

const Step = ({ n, title, children }: { n: number; title: string; children: React.ReactNode }) => (
  <li className="flex gap-3">
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-[13px] font-semibold text-white">{n}</span>
    <div className="min-w-0 pt-0.5">
      <p className="font-medium">{title}</p>
      <div className="text-[14.5px] text-muted">{children}</div>
    </div>
  </li>
);

const Tip = ({ tone = "info", children }: { tone?: "info" | "alert"; children: React.ReactNode }) => (
  <div className={`mt-4 rounded-2xl px-4 py-3 text-[14px] ${tone === "alert" ? "bg-[#fff1e6] text-[#8a4b12]" : "bg-brand-soft text-brand"}`}>{children}</div>
);

const Items = ({ children }: { children: React.ReactNode }) => <ul className="mt-3 space-y-2 text-[14.5px] text-muted [&>li]:relative [&>li]:pl-4 [&>li]:before:absolute [&>li]:before:left-0 [&>li]:before:top-[9px] [&>li]:before:h-1.5 [&>li]:before:w-1.5 [&>li]:before:rounded-full [&>li]:before:bg-ink/25">{children}</ul>;

const B = ({ children }: { children: React.ReactNode }) => <strong className="font-medium text-ink">{children}</strong>;

const Key = ({ children }: { children: React.ReactNode }) => (
  <kbd className="rounded-md border border-line bg-white px-1.5 py-0.5 font-sans text-[12px] font-medium text-ink shadow-[0_1px_0_rgba(0,0,0,.08)]">{children}</kbd>
);

const STATUS_HELP: Record<PostStatus, string> = {
  rascunho: "Só a equipe vê. Use enquanto o post ainda está sendo feito.",
  aprovacao: "Aparece para o cliente, que pode aprovar ou pedir ajuste.",
  ajustes: "O cliente pediu mudanças. Leia a conversa no post, ajuste e mande de novo para aprovação.",
  aprovado: "O cliente aprovou. Já dá para baixar as artes e a legenda.",
  publicado: "Já está no Instagram. Continua visível para o cliente como histórico.",
};

const SECTIONS: Section[] = [
  {
    id: "comece",
    title: "Comece por aqui",
    icon: Rocket,
    body: (
      <>
        <p>O caminho de um post, do começo ao fim:</p>
        <ol className="mt-4 space-y-4">
          <Step n={1} title="Cadastre o cliente">Na tela inicial, em <B>Novo cliente</B>. Se tiver o manual de marca em PDF, envie junto: cores, fontes e logos são preenchidos sozinhos.</Step>
          <Step n={2} title="Confira a aba Marca">Foto do perfil, paleta, pilares de conteúdo e hashtags. Isso deixa todo o resto mais rápido.</Step>
          <Step n={3} title="Crie os posts">Um a um em <B>Novo post</B>, ou vários de uma vez em <B>Importar PDF</B> (cada página vira um post).</Step>
          <Step n={4} title="Mande para aprovação">Mude a etapa de <B>Rascunho</B> para <B>Em aprovação</B>. Na aba Aprovações dá para enviar todos os prontos com um clique.</Step>
          <Step n={5} title="Avise o cliente">Mande o link pelo botão de WhatsApp da aba Aprovações, ou crie uma conta para o cliente em <B>Acesso do cliente</B>.</Step>
          <Step n={6} title="Baixe e publique">Com o post aprovado, baixe as artes e a legenda, publique no Instagram e mude a etapa para <B>Publicado</B>.</Step>
        </ol>
        <Tip tone="alert"><B>Importante:</B> posts em <B>Rascunho</B> ficam escondidos do cliente. Posts sem data (banco de ideias) também não aparecem. Quando o cliente não vê nenhum post, o sistema mostra um aviso laranja no topo do cliente com o botão <B>Enviar para aprovação</B>.</Tip>
      </>
    ),
  },
  {
    id: "etapas",
    title: "Etapas de um post",
    icon: CheckCircle2,
    body: (
      <>
        <p>Cada post está sempre em uma etapa. A cor aparece no calendário, no feed e nos cards.</p>
        <div className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {(Object.keys(STATUS_HELP) as PostStatus[]).map((s) => (
            <div key={s} className="flex items-start gap-3 px-4 py-3">
              <span className="mt-0.5 shrink-0 rounded-full px-2.5 py-0.5 text-[12px] font-medium text-white" style={{ background: STATUS_COLOR[s] }}>{STATUS_LABEL[s]}</span>
              <p className="text-[14px] text-muted">{STATUS_HELP[s]}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[14.5px] text-muted">Quando o cliente aprova ou pede ajuste, a etapa muda sozinha e a mensagem dele aparece na conversa do post.</p>
      </>
    ),
  },
  {
    id: "inicio",
    title: "Tela inicial e clientes",
    icon: Users,
    body: (
      <>
        <p>A tela <B>Seus clientes</B> mostra um cartão por marca, com uma prévia do feed e quantos posts esperam aprovação ou ajuste.</p>
        <Items>
          <li><B>Novo cliente:</B> nome, @ do Instagram e cores. Em <B>Manual de marca (PDF)</B> o sistema lê o manual e sugere paleta, fontes, logos e tom de voz. Você revisa antes de criar.</li>
          <li>Clique no cartão para entrar no cliente. Lá dentro, a <B>barra lateral</B> troca de cliente sem voltar à tela inicial.</li>
          <li>Toda a equipe vê e edita todos os clientes.</li>
        </Items>
      </>
    ),
  },
  {
    id: "abas",
    title: "Dentro do cliente: as abas",
    icon: LayoutDashboard,
    body: (
      <>
        <Items>
          <li><B>Visão geral:</B> próximo post, próximas duas semanas, quanto do mês já foi aprovado, equilíbrio entre os pilares e o que precisa da sua atenção.</li>
          <li><B>Calendário:</B> o mês inteiro. Arraste um post para outro dia para mudar a data. Na lateral fica o <B>banco de ideias</B>: arraste uma ideia para um dia para agendá-la, ou solte um post ali para tirar a data.</li>
          <li><B>Feed:</B> como o perfil vai ficar no Instagram. Arraste para reordenar, alterne <B>Claro</B>/<B>Escuro</B>, use o <B>Modo apresentação</B> em reuniões, teste ideias no topo do feed e veja o <B>mapa de cores</B> para conferir se o feed está equilibrado.</li>
          <li><B>Aprovações:</B> um quadro com uma coluna por etapa. Arraste os cards para mudar a etapa, envie todos os prontos para aprovação, baixe os aprovados e avise o cliente pelo WhatsApp.</li>
          <li><B>Ideias:</B> pautas sem data. Escreva e toque em <B>Guardar ideia</B>. Quando fizer sentido, agende.</li>
          <li><B>Marca:</B> o kit da marca (veja abaixo).</li>
        </Items>
      </>
    ),
  },
  {
    id: "post",
    title: "Criar e editar um post",
    icon: PenLine,
    body: (
      <>
        <p>Toque em <B>Novo post</B> (ou aperte <Key>N</Key>). Para editar, clique no post em qualquer aba.</p>
        <Items>
          <li><B>Etapa:</B> em que ponto o post está (rascunho, em aprovação…).</li>
          <li><B>Artes:</B> envie imagens ou solte os arquivos no quadro. Com mais de uma imagem vira <B>carrossel</B>. Arraste as miniaturas para mudar a ordem. Escolha o formato: post, carrossel, reels ou stories.</li>
          <li><B>Quando:</B> data e horário, com atalhos de horário. <B>Tirar data</B> manda o post para o banco de ideias.</li>
          <li><B>Pilar de conteúdo:</B> organiza o calendário por cor.</li>
          <li><B>Legenda:</B> com contador de caracteres e de hashtags (limite do Instagram: 2.200 caracteres e 30 hashtags). Emojis e grupos de hashtags entram com um toque. Também há o <B>primeiro comentário</B>.</li>
          <li><B>Prévia:</B> à direita, o post como no Instagram e a posição dele no feed.</li>
          <li><B>Conversa:</B> as mensagens do cliente aparecem no post, e dá para responder.</li>
          <li>No topo: <B>Baixar</B>, <B>Duplicar</B> (a cópia vai para o banco de ideias) e <B>Excluir</B> (com opção de desfazer).</li>
        </Items>
        <Tip><Key>Ctrl</Key> + <Key>Enter</Key> (ou <Key>⌘</Key> + <Key>Enter</Key> no Mac) salva o post.</Tip>
      </>
    ),
  },
  {
    id: "carrossel",
    title: "Carrossel com posts já adicionados",
    icon: Layers,
    body: (
      <>
        <p>Se as artes já foram adicionadas como posts separados (por exemplo, ao importar o mês), não precisa enviar de novo.</p>
        <ol className="mt-4 space-y-4">
          <Step n={1} title="Abra o post do carrossel">Um post novo ou um que já existe.</Step>
          <Step n={2} title="Toque em “Usar posts já adicionados”">Fica ao lado do botão de enviar artes.</Step>
          <Step n={3} title="Escolha os posts na ordem do carrossel">O número em cada um mostra a posição. Dá para filtrar entre os que têm data e o banco de ideias.</Step>
          <Step n={4} title="Decida se os originais saem">Com <B>Tirar do planejamento os posts escolhidos</B> marcado, eles são removidos quando você salvar o carrossel, e dá para desfazer. Desmarque para mantê-los.</Step>
        </ol>
      </>
    ),
  },
  {
    id: "pdf",
    title: "Importar vários posts por PDF",
    icon: FileText,
    body: (
      <>
        <p>No topo do cliente, toque em <B>Importar PDF</B> (ou solte um PDF no editor de um post novo).</p>
        <Items>
          <li><B>Cada página do PDF vira uma arte.</B> Toque no ícone de corrente entre duas páginas para juntá-las num carrossel (ou use <B>Juntar de 2 em 2</B>, <B>3 em 3</B>…). A tesoura separa de novo.</li>
          <li>Escolha se os posts vão para o calendário, a partir de uma data, ou para o banco de ideias.</li>
          <li>Escolha a etapa inicial: <B>Rascunho</B> (só a equipe vê) ou <B>Em aprovação</B> (o cliente já vê).</li>
          <li>Esqueceu de juntar um carrossel na importação? Use <B>Usar posts já adicionados</B> no editor (veja acima).</li>
        </Items>
      </>
    ),
  },
  {
    id: "marca",
    title: "Aba Marca",
    icon: Palette,
    body: (
      <>
        <Items>
          <li><B>Importar manual (PDF):</B> preenche paleta, fontes, logos e tom de voz a partir do manual. Use quando o manual não foi enviado no cadastro.</li>
          <li><B>Foto do perfil:</B> aparece na prévia do feed e na tela do cliente. <B>Trocar foto</B> salva na hora. Também dá para usar um dos logos (<B>usar como foto</B>).</li>
          <li><B>Paleta:</B> clique num código para copiar. A cor <B>principal</B> tinge a interface do cliente e o link de aprovação.</li>
          <li><B>Logos, tom de voz e fontes:</B> material de consulta para quem cria os posts.</li>
          <li><B>Pilares de conteúdo</B> e <B>grupos de hashtags:</B> usados no editor e na visão geral.</li>
        </Items>
        <Tip tone="alert">As outras mudanças da Marca só valem depois de tocar em <B>Salvar marca</B>, na barra que aparece embaixo. Se sair sem salvar, o navegador avisa.</Tip>
      </>
    ),
  },
  {
    id: "acesso",
    title: "Acesso do cliente",
    icon: Link2,
    body: (
      <>
        <p>No topo do cliente, o botão <B>Acesso do cliente</B> mostra quem pode ver o planejamento. Há duas formas:</p>
        <Items>
          <li><B>Conta do cliente (convite):</B> toque em <B>Gerar convite</B> e envie o link. O cliente cria a própria senha e vê só a marca dele. Dá para remover o acesso a qualquer momento.</li>
          <li><B>Link rápido, sem login:</B> quem tiver o link vê e aprova os posts. Desligue se preferir exigir conta.</li>
          <li>O ícone de olho, ao lado, abre <B>a tela como o cliente vê</B>. Use para conferir antes de avisar.</li>
        </Items>
      </>
    ),
  },
  {
    id: "avisos",
    title: "Avisos de resposta do cliente",
    icon: Bell,
    body: (
      <>
        <p>O <B>sino</B>, no topo da tela inicial e de cada cliente, mostra quando um cliente <B>aprova</B> um post ou <B>pede ajuste</B>, com o comentário que ele escreveu.</p>
        <Items>
          <li>O número vermelho mostra quantas respostas chegaram desde a última vez que você abriu o sino.</li>
          <li>Toque num aviso para abrir o post direto no editor.</li>
          <li>Os avisos atualizam sozinhos a cada minuto e quando você volta para a aba.</li>
          <li>Mudanças de etapa feitas pela própria equipe não geram aviso.</li>
        </Items>
      </>
    ),
  },
  {
    id: "cliente",
    title: "O que o cliente vê",
    icon: Eye,
    body: (
      <>
        <p>Uma tela com as cores da marca e quatro abas: <B>Visão geral</B>, <B>Feed</B>, <B>Calendário</B> e <B>Lista</B>.</p>
        <Items>
          <li><B>Revisar posts:</B> mostra um post por vez, com a arte, a data e a legenda. O cliente toca em <B>Aprovar</B> ou <B>Pedir ajuste</B> (e escreve o que quer mudar). <B>No perfil</B> mostra onde o post entra no feed.</li>
          <li>Ele pode <B>baixar as artes</B> dos posts e acompanhar os próprios pedidos de ajuste.</li>
          <li>Ele <B>não vê</B> rascunhos nem as anotações internas da equipe.</li>
        </Items>
      </>
    ),
  },
  {
    id: "baixar",
    title: "Baixar artes e legendas",
    icon: Images,
    body: (
      <Items>
        <li>No editor do post, <B>Baixar</B> gera um arquivo com as artes no tamanho original e a legenda em texto.</li>
        <li>Na aba Aprovações, <B>Baixar aprovados</B> junta todos os posts aprovados num único arquivo.</li>
      </Items>
    ),
  },
  {
    id: "atalhos",
    title: "Atalhos de teclado",
    icon: Keyboard,
    body: (
      <div className="mt-1 grid gap-2 text-[14.5px] sm:grid-cols-2">
        {[
          [<><Key>Ctrl</Key> + <Key>K</Key></>, "Buscar posts e ações"],
          [<Key key="n">N</Key>, "Novo post"],
          [<><Key>1</Key> a <Key>6</Key></>, "Trocar de aba"],
          [<><Key>Ctrl</Key> + <Key>Enter</Key></>, "Salvar o post"],
          [<Key key="esc">Esc</Key>, "Fechar janelas"],
        ].map(([k, label], i) => (
          <div key={i} className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2 ring-1 ring-line">
            <span className="text-muted">{label}</span>
            <span className="shrink-0">{k}</span>
          </div>
        ))}
        <p className="text-xs text-muted sm:col-span-2">No Mac, use <Key>⌘</Key> no lugar de <Key>Ctrl</Key>.</p>
      </div>
    ),
  },
  {
    id: "duvidas",
    title: "Dúvidas frequentes",
    icon: HelpCircle,
    body: (
      <div className="mt-1 space-y-2">
        {[
          ["O cliente abre o link e a tela está vazia.", "Os posts ainda estão em Rascunho (ou estão sem data). Dentro do cliente aparece um aviso laranja: toque em Enviar para aprovação e escolha os posts."],
          ["Mudei algo na Marca e, ao recarregar, voltou ao que era.", "Faltou tocar em Salvar marca, na barra que aparece embaixo. A foto do perfil é a exceção: ela salva na hora."],
          ["Esqueci a senha.", "Na tela de entrada, toque em Esqueci minha senha e siga o e-mail."],
          ["Como incluir alguém novo na equipe?", "Fale com a administradora do sistema, que cria o acesso."],
          ["O cliente quer aprovar pelo celular.", "Funciona: o link e a revisão foram feitos para o celular."],
        ].map(([q, a]) => (
          <details key={q} className="group rounded-2xl bg-white px-4 py-3 ring-1 ring-line">
            <summary className="cursor-pointer list-none font-medium marker:hidden">
              <span className="flex items-center justify-between gap-3">{q}<span className="text-muted transition group-open:rotate-45">+</span></span>
            </summary>
            <p className="mt-2 text-[14.5px] text-muted">{a}</p>
          </details>
        ))}
      </div>
    ),
  },
];

export default function ModoDeUso() {
  const [active, setActive] = useState(SECTIONS[0].id);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (vis) setActive(vis.target.id);
      },
      { rootMargin: "-20% 0px -70% 0px" }
    );
    SECTIONS.forEach((s) => { const el = document.getElementById(s.id); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, []);

  return (
    <div className="aurora min-h-screen" style={{ ["--brand" as string]: "#3a2d4b", ["--brand-soft" as string]: "#e8dff2" }}>
      <header className="mx-auto flex max-w-6xl items-center gap-3 px-5 pt-8">
        <Link href="/" className="btn-line text-muted"><ArrowLeft size={15} /> Voltar</Link>
        <span className="ml-auto font-display text-[20px]">Estúdio</span>
      </header>

      <div className="mx-auto max-w-6xl px-5 pb-24 pt-10">
        <div className="max-w-2xl">
          <p className="flex items-center gap-2 text-[12px] font-medium uppercase tracking-wide text-muted"><BookOpen size={14} /> Modo de uso</p>
          <h1 className="mt-2 font-display text-[44px] leading-[1.02] md:text-[60px]">Como usar o Estúdio</h1>
          <p className="mt-4 text-[16px] text-muted">O guia da equipe de marketing: do cadastro do cliente até o post aprovado e publicado. Leia o primeiro bloco e consulte o resto quando precisar.</p>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[230px_minmax(0,1fr)]">
          <nav className="hidden lg:block">
            <ul className="sticky top-6 space-y-0.5">
              {SECTIONS.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[13.5px] transition ${active === s.id ? "bg-white font-medium text-ink shadow-sm" : "text-muted hover:text-ink"}`}
                  >
                    <s.icon size={15} className={active === s.id ? "text-brand" : ""} /> {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="min-w-0 space-y-5">
            {/* índice no celular */}
            <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:hidden">
              {SECTIONS.map((s) => (
                <a key={s.id} href={`#${s.id}`} className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[13px] text-muted shadow-sm">
                  <s.icon size={13} /> {s.title}
                </a>
              ))}
            </div>
            {SECTIONS.map((s) => (
              <section key={s.id} id={s.id} className="panel scroll-mt-6 p-6 md:p-8">
                <h2 className="flex items-center gap-3 font-display text-[24px] font-semibold leading-tight">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand"><s.icon size={19} /></span>
                  {s.title}
                </h2>
                <div className="mt-4 text-[15px] leading-relaxed text-ink/90">{s.body}</div>
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
