"use client";

import { useWorkspace } from "@/lib/workspace";
import CalendarBoard from "./CalendarBoard";

export default function CalendarView() {
  const { client, posts, openEditor, updatePost, toast } = useWorkspace();
  return (
    <CalendarBoard
      posts={posts}
      pillars={client.brand.pillars}
      editable
      showIdeas
      onOpen={(p) => openEditor(p)}
      onCreate={(date) => openEditor(null, { date })}
      onMove={(p, date) => {
        updatePost(p, { date, time: date ? p.time ?? "18:00" : null });
        toast(date ? `“${p.title || "Post"}” movido para ${date.split("-").reverse().slice(0, 2).join("/")}` : `“${p.title || "Post"}” voltou para o banco de ideias`);
      }}
    />
  );
}
