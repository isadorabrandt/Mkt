import type { Client, Post, PostFormat, PostStatus } from "./types";

/**
 * Dados de exemplo: Sutil Nail Studio (Thayna Sutil, nail designer).
 * As datas são relativas ao dia de hoje, para o calendário sempre ter conteúdo.
 */

const img = (n: number | string) => `/demo/sutil/${typeof n === "number" ? String(n).padStart(2, "0") : n}.jpg`;

export function sutilSeed(uid: () => string, token: () => string): { client: Client; posts: Post[] } {
  const now = new Date();
  const iso = (offset: number) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  const client: Client = {
    id: uid(),
    name: "Sutil Nail Studio",
    handle: "thaynasutil.nails",
    avatar_url: img("logo-46"),
    bio: "Thayna Sutil · nail designer\nEsmaltação em gel, alongamento e manutenção\nAtendimento com hora marcada 💜",
    link: "linktr.ee/thaynasutil",
    followers: 3870,
    following: 412,
    share_token: token(),
    created_at: now.toISOString(),
    brand: {
      primary: "#3A2D4B",
      soft: "#E8DFF2",
      palette: [
        { name: "Ameixa", hex: "#3A2D4B" },
        { name: "Lilás", hex: "#BDA8DF" },
        { name: "Lavanda", hex: "#E8DFF2" },
        { name: "Off-white", hex: "#F7F4EF" },
        { name: "Nude", hex: "#D8C8B9" },
        { name: "Grafite", hex: "#343039" },
      ],
      fonts: [
        { role: "Títulos", name: "Neue Haas Display / Instrument Sans" },
        { role: "Assinatura", name: "Script manuscrita (Monsieur La Doulaise)" },
        { role: "Texto", name: "Helvetica Neue" },
      ],
      voice:
        "Próxima e honesta, como uma amiga que entende do assunto. Fala de cuidado antes de estética, explica o porquê das coisas e não tem medo de dizer o que não faz sentido para a cliente.",
      logos: ["logo-46", "logo-47", "logo-45", "logo-50", "logo-48", "logo-52"].map(img),
      pillars: [
        { id: "educativo", name: "Educativo", color: "#8E7CC3" },
        { id: "servicos", name: "Serviços", color: "#C9A27E" },
        { id: "conexao", name: "Conexão", color: "#D9789A" },
        { id: "bastidores", name: "Bastidores", color: "#5E9C8F" },
        { id: "institucional", name: "Institucional", color: "#3A2D4B" },
      ],
      hashtags: [
        { id: uid(), name: "Studio", tags: "#sutilnailstudio #thaynasutil #naildesigner" },
        { id: uid(), name: "Técnica", tags: "#unhasemgel #esmaltacaoemgel #alongamentodeunhas #manutencaodeunhas" },
        { id: uid(), name: "Inspiração", tags: "#unhasdecoradas #nailart #unhasdelicadas #unhasnaturais" },
      ],
    },
  };

  type S = {
    d: number | null;
    t?: string;
    f: PostFormat;
    m: (number | string)[];
    title: string;
    cap: string;
    p: string;
    st?: PostStatus;
    notes?: string;
    fc?: string;
    ask?: string;
  };

  const plan: S[] = [
    // já publicados
    { d: -13, t: "11:30", f: "carrossel", m: [3, 2, 4], p: "conexao", title: "Quem é a Thayna",
      cap: "Eu me chamo Thayna, e hoje vou te contar como eu cheguei até aqui 💜\n\nParte do meu trabalho é saber fazer. A outra parte é saber cuidar. E é por isso que, às vezes, eu vou te dizer que aquilo que você pediu não combina com as suas mãos. A indicação também é responsabilidade minha.\n\nArrasta pro lado ✨" },
    { d: -11, t: "18:00", f: "feed", m: [10], p: "educativo", title: "Sinais de manutenção",
      cap: "Está na hora de fazer a manutenção? Observe se você percebe algum destes sinais 👀\n\nEsmalte descolando nas pontas, unhas levantando, cutícula ressecada, crescimento desalinhado… Até aquilo que parece pequeno merece ser cuidado.\n\nSalva pra lembrar na próxima!" },
    { d: -9, t: "12:00", f: "feed", m: [27], p: "institucional", title: "Conheça o espaço",
      cap: "Conheça o espaço 🤍 Cada detalhe do studio foi pensado para você chegar, respirar e sair se sentindo cuidada.\n\nInvestir em você também é escolher onde você é atendida." },
    { d: -7, t: "19:00", f: "feed", m: [21], p: "conexao", title: "Meme lasquinha",
      cap: "Um dia, suas unhas estão ótimas. No outro, uma lasquinha tira toda a sua paciência 😩\n\nMarca aquela amiga que vive isso." },
    { d: -5, t: "18:00", f: "carrossel", m: [12, 13, 14], p: "servicos", title: "Qual serviço é ideal",
      cap: "Hoje vou te mostrar qual dos meus serviços é o ideal pra você 💅\n\nEsmaltação em gel: dura em média 30 dias, com brilho e sem lascar. Perfeita pra quem quer praticidade sem abrir mão da unha natural.\n\nFicou com dúvida? Me chama no direct!" },
    { d: -3, t: "12:00", f: "reels", m: [6], p: "bastidores", title: "Tempo de cada unha",
      cap: "As unhas que eu fiz e o tempo que levei em cada uma delas ⏱️\n\nQual você chutou que demorou mais?" },
    { d: -1, t: "10:00", f: "feed", m: [18], p: "conexao", title: "Unhas legais",
      cap: "unhas legais para garotas legais ⭐️" },

    // próximos
    { d: 1, t: "18:00", f: "feed", m: [20], p: "educativo", title: "Gel estraga a unha?", st: "aprovado",
      cap: "Unha em gel estraga a unha natural? Não, se for feita do jeito certo.\n\nO gel bem aplicado não agride a unha. O que machuca é a remoção errada e o hábito de arrancar. Se sua unha ficou fraca depois de uma troca, vale investigar a técnica, e não simplesmente aceitar.",
      fc: "#unhasemgel #esmaltacaoemgel #sutilnailstudio" },
    { d: 3, t: "12:00", f: "reels", m: [7], p: "conexao", title: "Tipos de clientes", st: "aprovado",
      cap: "Tipos de clientes que eu atendo [e eu amo todas] 💜\n\nVocê é qual delas? Me conta nos comentários!", notes: "Áudio: trend 'tipos de amigas'. Gravar takes na bancada." },
    { d: 5, t: "18:00", f: "carrossel", m: [22, 26], p: "educativo", title: "Unha não é ferramenta", st: "aprovacao",
      cap: "Não use as unhas como ferramenta 🚫\n\nAbrir lacre, apertar descarga, digitar com a ponta da unha: você sabe que ela não foi feita pra nada disso. Use a ponta dos dedos e poupe o seu alongamento." },
    { d: 7, t: "11:00", f: "feed", m: [36], p: "servicos", title: "Escolher a cor na hora", st: "aprovacao",
      cap: "Escolher a cor na hora? Não tem problema nenhum 💅\n\nDurante a preparação da unha você tem tempo de olhar com calma todas as opções e escolher a cor que mais te agrada." },
    { d: 9, t: "18:00", f: "carrossel", m: [25, 23, 24], p: "servicos", title: "Vem fazer comigo", st: "aprovacao",
      cap: "Vem fazer as unhas comigo? ✨\n\nFiquei 20 dias com essa francesinha delicadíssima e eu amo. Agenda de janeiro aberta: link na bio!" },
    { d: 12, t: "12:00", f: "feed", m: [8], p: "educativo", title: "Unhas pedindo pausa", st: "ajustes",
      cap: "Suas unhas estão pedindo uma pausa? Talvez seja a hora de observar:\n\nSeu esmalte lasca em poucos dias? Sua cutícula vive ressecada? Suas unhas estão fracas ou finas?\n\nCuidar das unhas também é cuidar de você.",
      ask: "Amei! Só queria trocar a última frase por algo mais leve, tipo um convite pra agendar 💜" },
    { d: 14, t: "18:00", f: "feed", m: [31], p: "servicos", title: "Renda + magnético", st: "rascunho",
      cap: "Renda + magnético clássica 🤍", notes: "Confirmar com a Thayna o nome da cor do magnético." },
    { d: 16, t: "12:00", f: "carrossel", m: [40], p: "conexao", title: "Dezembro em fotos", st: "rascunho",
      cap: "Dezembro em fotos #dump 📸", notes: "Aguardando as fotos do mês. Capa já pronta." },
    { d: 19, t: "18:00", f: "feed", m: [11], p: "servicos", title: "Unhas de janeiro", st: "rascunho",
      cap: "Unhas de 2026: janeiro 🗓️ Qual dia você vai garantir o seu horário?" },
    { d: 22, t: "11:00", f: "feed", m: [28], p: "conexao", title: "Não espere estar perfeita", st: "rascunho",
      cap: "Não espere estar perfeita para começar. A prática é o que traz a evolução, e você só vai melhorar fazendo." },

    // banco de ideias (sem data)
    { d: null, f: "feed", m: [9], p: "conexao", title: "Também sou cliente",
      cap: "Sou nail designer, mas antes de tudo, também sou cliente. E quando estou do outro lado da cadeira, entendo ainda mais a ansiedade de querer a unha perfeita." },
    { d: null, f: "feed", m: [19], p: "educativo", title: "Uma pergunta importante",
      cap: "Uma pergunta importante: você está cuidando de você como gostaria, ou está sempre esperando sobrar um tempinho?" },
    { d: null, f: "carrossel", m: [37, 38], p: "educativo", title: "Dúvidas frequentes",
      cap: "Dúvidas frequentes das clientes 💬 Respondi as que mais aparecem no direct.", notes: "Completar com mais 3 slides." },
    { d: null, f: "feed", m: [39], p: "educativo", title: "Unha que descola",
      cap: "Unha que descola do nada não é normal. Na maioria das vezes é erro de preparação ou falta de cuidado em casa." },
    { d: null, f: "carrossel", m: [17, 1], p: "conexao", title: "Autocuidado no inverno",
      cap: "Dormir bem é um dos meus melhores tratamentos 😴 + dica bônus pra pele no inverno." },
    { d: null, f: "feed", m: [5], p: "bastidores", title: "Café com sua designer",
      cap: "Café com sua designer ☕ Roube as minhas fontes favoritas para usar nos seus designs." },
  ];

  const posts: Post[] = plan.map((s) => {
    const past = s.d !== null && s.d < 0;
    const status: PostStatus = s.st ?? (past ? "publicado" : "rascunho");
    return {
      id: uid(),
      client_id: client.id,
      date: s.d === null ? null : iso(s.d),
      time: s.t ?? null,
      format: s.f,
      media: s.m.map(img),
      title: s.title,
      caption: s.cap,
      first_comment: s.fc ?? "",
      pillar: s.p,
      status,
      notes: s.notes ?? "",
      comments: s.ask
        ? [{ id: uid(), author: "cliente", text: s.ask, at: new Date(now.getTime() - 3600e3 * 5).toISOString() }]
        : [],
      created_at: now.toISOString(),
    };
  });

  return { client, posts };
}
