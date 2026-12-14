"use client";

import { useMemo } from "react";
import { motion } from "motion/react";
import { AlertCircle, ArrowUpRight, Clock, MessageSquareText } from "lucide-react";
import { useWorkspace, scheduled, ideas } from "@/lib/workspace";
import { STATUS_COLOR, STATUS_LABEL, STATUS_ORDER, FORMAT_LABEL, type Post } from "@/lib/types";
import { MONTHS, WEEKDAYS, addDays, diffDays, formatLong, relative, todayISO, fromISO } from "@/lib/dates";
import { AnimatedNumber, PillarTag, StatusChip, rise } from "../ui";

export default function Overview() {
  const { client, posts, openEditor, setView } = useWorkspace();
  const today = todayISO();
  const monthKey = today.slice(0, 7);
  const monthName = MONTHS[fromISO(today).getMonth()];

  const sched = scheduled(posts);
  const upcoming = sched.filter((p) => p.date! >= today && p.status !== "publicado");
  const next = upcoming[0];
  const month = sched.filter((p) => p.date!.startsWith(monthKey));

  const byStatus = STATUS_ORDER.map((s) => ({ s, n: month.filter((p) => p.status === s).length }));
  const approvedShare = month.length ? month.filter((p) => p.status === "aprovado" || p.status === "publicado").length / month.length : 0;

  const pillarMix = client.brand.pillars.map((pl) => ({ pl, n: month.filter((p) => p.pillar === pl.id).length }));
  const pillarTotal = pillarMix.reduce((a, b) => a + b.n, 0) || 1;

  // próximos 14 dias
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  const gaps = useMemo(() => {
    let run = 0, worst = 0, start = "";
    let worstStart = "";
    for (const d of days) {
      if (sched.some((p) => p.date === d)) run = 0;
      else {
        if (run === 0) start = d;
        run++;
        if (run > worst) { worst = run; worstStart = start; }
      }
    }
    return { worst, worstStart };
  }, [days, sched]);

  const adjustments = posts.filter((p) => p.status === "ajustes");
  const waiting = posts.filter((p) => p.status === "aprovacao");
  const incomplete = upcoming.filter((p) => !p.media.length || !p.caption.trim()).slice(0, 4);

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* próximo post */}
      <section style={rise(0)} className="rise panel overflow-hidden lg:col-span-7">
        {next ? (
          <button onClick={() => openEditor(next)} className="zoom-img group grid w-full text-left sm:grid-cols-[220px_1fr]">
            <div className="relative aspect-[4/3] overflow-hidden bg-hush sm:aspect-auto">
              {next.media[0] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={next.media[0]} alt="" className="absolute inset-0 h-full w-full object-cover object-top" />
              )}
            </div>
            <div className="flex flex-col p-6">
              <p className="text-sm text-muted">Próximo post</p>
              <p className="mt-1 font-display text-[56px] leading-none text-brand">
                {relative(next.date!)}
              </p>
              <p className="mt-2 text-sm text-ink/80">{formatLong(next.date!)}{next.time && `, às ${next.time}`}</p>
              <p className="mt-5 font-medium">{next.title || FORMAT_LABEL[next.format]}</p>
              <p className="mt-1 line-clamp-3 text-sm text-muted">{next.caption}</p>
              <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
                <StatusChip status={next.status} />
                <PillarTag pillar={client.brand.pillars.find((p) => p.id === next.pillar)} />
                <span className="ml-auto flex items-center gap-1 text-sm font-medium text-brand transition group-hover:translate-x-0.5">Abrir <ArrowUpRight size={15} className="transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span>
              </div>
            </div>
          </button>
        ) : (
          <div className="p-8">
            <p className="font-display text-2xl font-semibold">Nada agendado pela frente</p>
            <p className="mt-1 text-sm text-muted">Crie um post ou puxe algo do banco de ideias.</p>
            <button className="btn-brand mt-5" onClick={() => openEditor(null)}>Novo post</button>
          </div>
        )}
      </section>

      {/* aprovação do mês */}
      <section style={rise(1)} className="rise panel p-6 lg:col-span-5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-lg font-semibold">Aprovação de {monthName}</h2>
          <span className="tabular text-sm text-muted">{month.length} posts</span>
        </div>
        <div className="mt-5 flex items-end gap-3">
          <AnimatedNumber value={Math.round(approvedShare * 100)} suffix="%" className="font-display text-[68px] leading-none" />
          <span className="pb-1.5 text-sm text-muted">aprovado ou publicado</span>
        </div>
        <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-hush">
          {byStatus.map(({ s, n }) => n > 0 && (
            <motion.div key={s} initial={{ width: 0 }} animate={{ width: `${(n / Math.max(1, month.length)) * 100}%` }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.15 }} style={{ background: STATUS_COLOR[s] }} title={`${STATUS_LABEL[s]}: ${n}`} />
          ))}
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
          {byStatus.map(({ s, n }) => (
            <li key={s} className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[s] }} />
              <span className="text-ink/80">{STATUS_LABEL[s]}</span>
              <AnimatedNumber value={n} className="ml-auto font-medium" />
            </li>
          ))}
        </ul>
      </section>

      {/* ritmo */}
      <section style={rise(2)} className="rise panel p-6 lg:col-span-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-semibold">Próximas duas semanas</h2>
          {gaps.worst >= 3 ? (
            <span className="flex items-center gap-1.5 text-sm text-[#b26a00]"><AlertCircle size={15} /> {gaps.worst} dias seguidos sem post a partir de {fromISO(gaps.worstStart).getDate()}/{fromISO(gaps.worstStart).getMonth() + 1}</span>
          ) : (
            <span className="text-sm text-muted">Ritmo constante</span>
          )}
        </div>
        <div className="mt-5 grid grid-cols-7 gap-2">
          {days.map((iso) => {
            const ps = sched.filter((p) => p.date === iso);
            const d = fromISO(iso);
            return (
              <button
                key={iso}
                onClick={() => (ps[0] ? openEditor(ps[0]) : openEditor(null, { date: iso }))}
                className={`press zoom-img group flex flex-col items-center gap-1.5 rounded-2xl p-1.5 transition-colors hover:bg-white/80 ${iso === today ? "bg-brand-soft" : ""}`}
              >
                <span className="text-[11px] text-muted">{WEEKDAYS[d.getDay()]}</span>
                <span className="tabular text-sm font-semibold">{d.getDate()}</span>
                <span className="relative aspect-[4/5] w-full overflow-hidden rounded-lg bg-hush">
                  {ps[0]?.media[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={ps[0].media[0]} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full items-center justify-center text-lg text-ink/15 transition group-hover:text-brand">+</span>
                  )}
                  {ps[0] && <span className="absolute bottom-1 right-1 h-2 w-2 rounded-full ring-2 ring-white" style={{ background: STATUS_COLOR[ps[0].status] }} />}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* pilares */}
      <section style={rise(3)} className="rise panel p-6 lg:col-span-5">
        <h2 className="font-display text-lg font-semibold">Mix de pilares em {monthName}</h2>
        <p className="text-sm text-muted">Equilíbrio entre os tipos de conteúdo do mês.</p>
        <div className="mt-5 space-y-3">
          {pillarMix.map(({ pl, n }) => (
            <div key={pl.id} className="grid grid-cols-[110px_1fr_28px] items-center gap-3 text-sm">
              <span className="flex items-center gap-2 truncate"><span className="nail h-2.5 w-2.5 shrink-0" style={{ background: pl.color }} />{pl.name}</span>
              <span className="h-2.5 overflow-hidden rounded-full bg-hush">
                <motion.span className="block h-full rounded-full" initial={{ width: 0 }} animate={{ width: `${(n / pillarTotal) * 100}%` }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.2 }} style={{ background: pl.color }} />
              </span>
              <AnimatedNumber value={n} className="text-right font-medium" />
            </div>
          ))}
        </div>
      </section>

      {/* o que precisa de atenção */}
      <section style={rise(4)} className="rise panel p-6 lg:col-span-12">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-lg font-semibold">Precisa da sua atenção</h2>
          <button className="text-sm font-medium text-brand" onClick={() => setView("quadro")}>Ver aprovações</button>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <Column title="Ajustes pedidos" icon={<MessageSquareText size={15} />} empty="Nenhum ajuste pendente." posts={adjustments} onOpen={openEditor}
            detail={(p) => p.comments.filter((c) => c.author === "cliente").at(-1)?.text} />
          <Column title="Esperando o cliente" icon={<Clock size={15} />} empty="Nada aguardando aprovação." posts={waiting} onOpen={openEditor}
            detail={(p) => p.date ? `Sai ${relative(p.date)}${diffDays(p.date, today) <= 3 ? " — vale lembrar o cliente" : ""}` : undefined} />
          <Column title="Faltando arte ou legenda" icon={<AlertCircle size={15} />} empty="Tudo completo." posts={incomplete} onOpen={openEditor}
            detail={(p) => [!p.media.length && "sem arte", !p.caption.trim() && "sem legenda"].filter(Boolean).join(" e ")} />
        </div>
        <p className="mt-4 text-xs text-muted">{ideas(posts).length} ideias guardadas no banco de ideias.</p>
      </section>
    </div>
  );
}

function Column({
  title, icon, empty, posts, onOpen, detail,
}: {
  title: string;
  icon: React.ReactNode;
  empty: string;
  posts: Post[];
  onOpen: (p: Post) => void;
  detail: (p: Post) => string | undefined | false;
}) {
  return (
    <div className="rounded-[18px] bg-fill/60 p-3">
      <p className="mb-2 flex items-center gap-1.5 px-1 text-sm font-medium">{icon}{title}<span className="tabular ml-auto text-muted">{posts.length}</span></p>
      {posts.length === 0 ? (
        <p className="px-1 py-3 text-xs text-muted">{empty}</p>
      ) : (
        <ul className="space-y-1.5">
          {posts.map((p) => (
            <li key={p.id}>
              <button onClick={() => onOpen(p)} className="lift flex w-full items-center gap-3 rounded-[14px] bg-surface p-2 text-left shadow-[0_0_0_.5px_rgba(0,0,0,.05)]">
                <span className="h-12 w-10 shrink-0 overflow-hidden rounded-md bg-hush">
                  {p.media[0] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.media[0]} alt="" className="h-full w-full object-cover" />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{p.title || "Sem título"}</span>
                  {detail(p) && <span className="line-clamp-2 text-xs text-muted">{detail(p)}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
