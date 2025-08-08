import { useEffect, useMemo, useState } from "react";
import { ThemeProvider, useTheme } from "./components/theme-provider";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Checkbox } from "./components/ui/checkbox";
import { Badge } from "./components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "./components/ui/card";
import { Dialog, DialogFooter, DialogHeader, DialogTitle } from "./components/ui/dialog";
import { Plus, Sun, Moon, Trash2, Edit3, Filter, SortAsc, SortDesc, Search } from "lucide-react";
import "./App.css";

type Task = {
  id: string;
  title: string;
  notes?: string;
  createdAt: number;
  dueDate?: string;
  completed: boolean;
  priority: "low" | "medium" | "high";
  tags: string[];
};

const STORAGE_KEY = "aurum_tasks_v1";

function useLocalStorageTasks() {
  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Task[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);

  return { tasks, setTasks } as const;
}

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <Button variant="ghost" size="icon" aria-label="Alternar tema" onClick={toggle}>
      {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
    </Button>
  );
}

function PriorityBadge({ p }: { p: Task["priority"] }) {
  const map = {
    low: "border-border bg-muted text-muted-foreground",
    medium: "bg-primary/15 text-[hsl(var(--primary))] border border-[hsl(var(--primary))]/30",
    high: "bg-[hsl(var(--destructive))]/15 text-[hsl(var(--destructive))] border border-[hsl(var(--destructive))]/30",
  } as const;
  const text = { low: "Baixa", medium: "Média", high: "Alta" }[p];
  return <Badge className={map[p]}>{text}</Badge>;
}

function TaskForm({ onSubmit }: { onSubmit: (t: Omit<Task, "id" | "createdAt">) => void }) {
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<Task["priority"]>("medium");
  const [tags, setTags] = useState<string>("");

  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        onSubmit({
          title: title.trim(),
          notes: notes.trim() || undefined,
          dueDate: dueDate || undefined,
          completed: false,
          priority,
          tags: tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        });
        setTitle("");
        setNotes("");
        setDueDate("");
        setPriority("medium");
        setTags("");
      }}
    >
      <div className="flex gap-2">
        <div className="flex-1">
          <Input placeholder="Título da tarefa" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <Button type="submit" className="shrink-0">
          <Plus size={18} /> Adicionar
        </Button>
      </div>
      <div className="grid gap-2 md:grid-cols-3">
        <Input placeholder="Notas (opcional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        <div className="flex items-center gap-2">
          <select
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
            value={priority}
            onChange={(e) => setPriority(e.target.value as Task["priority"])}
          >
            <option value="low">Prioridade baixa</option>
            <option value="medium">Prioridade média</option>
            <option value="high">Prioridade alta</option>
          </select>
        </div>
      </div>
      <Input placeholder="Tags separadas por vírgula" value={tags} onChange={(e) => setTags(e.target.value)} />
    </form>
  );
}

function AppInner() {
  const { tasks, setTasks } = useLocalStorageTasks();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "open" | "done">("all");
  const [sort, setSort] = useState<"created" | "due" | "priority">("created");
  const [asc, setAsc] = useState(true);
  const [editing, setEditing] = useState<Task | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Task | null>(null);

  function addTask(t: Omit<Task, "id" | "createdAt">) {
    setTasks((prev) => [
      { id: crypto.randomUUID(), createdAt: Date.now(), ...t },
      ...prev,
    ]);
  }
  function updateTask(id: string, patch: Partial<Task>) {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }
  function removeTask(id: string) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  const filtered = useMemo(() => {
    let list = tasks.slice();
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.notes?.toLowerCase().includes(q) ?? false) ||
          t.tags.some((x) => x.toLowerCase().includes(q)),
      );
    }
    if (filter !== "all") list = list.filter((t) => (filter === "done" ? t.completed : !t.completed));
    list.sort((a, b) => {
      const s = asc ? 1 : -1;
      if (sort === "created") return (a.createdAt - b.createdAt) * s;
      if (sort === "due") return (new Date(a.dueDate ?? 8640000000000000).getTime() - new Date(b.dueDate ?? 8640000000000000).getTime()) * s;
      // priority order high > medium > low
      const w = { high: 3, medium: 2, low: 1 } as const;
      return (w[a.priority] - w[b.priority]) * s;
    });
    return list;
  }, [tasks, query, filter, sort, asc]);

  return (
    <div className="mx-auto max-w-5xl p-4 md:p-6">
      <header className="mb-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-[hsl(var(--primary))]" />
          <h1 className="text-2xl font-bold tracking-tight">Aurum Tasks</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setTasks([])}>
            Limpar tudo
          </Button>
          <ThemeToggle />
        </div>
      </header>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Nova tarefa</CardTitle>
        </CardHeader>
        <CardContent>
          <TaskForm
            onSubmit={(t) => {
              addTask(t);
            }}
          />
        </CardContent>
      </Card>

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex w-full items-center gap-2 md:max-w-sm">
          <div className="relative w-full">
            <Input placeholder="Buscar por título, nota ou tag" value={query} onChange={(e) => setQuery(e.target.value)} />
            <Search size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 opacity-60" />
          </div>
          {query && (
            <Button variant="ghost" onClick={() => setQuery("")}>Limpar</Button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant={filter === "all" ? "default" : "outline"} onClick={() => setFilter("all")}>Todas</Button>
          <Button variant={filter === "open" ? "default" : "outline"} onClick={() => setFilter("open")}>Abertas</Button>
          <Button variant={filter === "done" ? "default" : "outline"} onClick={() => setFilter("done")}>Concluídas</Button>

          <div className="mx-2 h-6 w-px bg-border" />

          <Button variant="outline" onClick={() => setAsc(!asc)}>
            {asc ? <SortAsc size={16} /> : <SortDesc size={16} />} Ordem
          </Button>
          <select
            className="h-10 rounded-lg border border-border bg-background px-3 text-sm"
            value={sort}
            onChange={(e) => setSort(e.target.value as any)}
          >
            <option value="created">Criação</option>
            <option value="due">Prazo</option>
            <option value="priority">Prioridade</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="grid place-items-center rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          <Filter className="mb-2" />
          Nenhuma tarefa encontrada. Crie uma nova ou ajuste os filtros.
        </div>
      ) : (
        <ul className="grid gap-3">
          {filtered.map((t) => (
            <li key={t.id} className="rounded-xl border border-border bg-card p-3">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="flex items-start gap-3">
                  <Checkbox
                    checked={t.completed}
                    onChange={(e) => updateTask(t.id, { completed: e.currentTarget.checked })}
                    aria-label="Concluir tarefa"
                    className="mt-1"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={"text-base font-medium " + (t.completed ? "line-through opacity-60" : "")}>{t.title}</span>
                      <PriorityBadge p={t.priority} />
                      {t.dueDate && (
                        <Badge>
                          Prazo: {new Date(t.dueDate).toLocaleDateString()}
                        </Badge>
                      )}
                      {t.tags.map((tag) => (
                        <Badge key={tag} className="bg-transparent border-[hsl(var(--primary))]/30 text-[hsl(var(--primary))]">
                          #{tag}
                        </Badge>
                      ))}
                    </div>
                    {t.notes && <p className="mt-1 text-sm text-muted-foreground">{t.notes}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => setEditing(t)}>
                    <Edit3 size={16} /> Editar
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => setConfirmDelete(t)}>
                    <Trash2 size={16} /> Excluir
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={() => setEditing(null)}>
        {editing && (
          <div>
            <DialogHeader>
              <DialogTitle>Editar tarefa</DialogTitle>
            </DialogHeader>
            <EditTask task={editing} onCancel={() => setEditing(null)} onSave={(patch) => {
              updateTask(editing.id, patch);
              setEditing(null);
            }} />
          </div>
        )}
      </Dialog>

      {/* Delete confirmation */}
      <Dialog open={!!confirmDelete} onOpenChange={() => setConfirmDelete(null)}>
        {confirmDelete && (
          <div>
            <DialogHeader>
              <DialogTitle>Excluir tarefa</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">Tem certeza que deseja excluir "{confirmDelete.title}"? Esta ação não pode ser desfeita.</p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmDelete(null)}>Cancelar</Button>
              <Button variant="destructive" onClick={() => { removeTask(confirmDelete.id); setConfirmDelete(null); }}>Excluir</Button>
            </DialogFooter>
          </div>
        )}
      </Dialog>
    </div>
  );
}

function EditTask({ task, onCancel, onSave }: { task: Task; onCancel: () => void; onSave: (patch: Partial<Task>) => void }) {
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes ?? "");
  const [dueDate, setDueDate] = useState(task.dueDate ?? "");
  const [priority, setPriority] = useState<Task["priority"]>(task.priority);
  const [tags, setTags] = useState(task.tags.join(", "));

  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          title: title.trim(),
          notes: notes.trim() || undefined,
          dueDate: dueDate || undefined,
          priority,
          tags: tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        });
      }}
    >
      <Input value={title} onChange={(e) => setTitle(e.target.value)} />
      <Input placeholder="Notas" value={notes} onChange={(e) => setNotes(e.target.value)} />
      <div className="grid gap-2 md:grid-cols-3">
        <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        <select className="h-10 rounded-lg border border-border bg-background px-3 text-sm" value={priority} onChange={(e) => setPriority(e.target.value as any)}>
          <option value="low">Baixa</option>
          <option value="medium">Média</option>
          <option value="high">Alta</option>
        </select>
        <Input placeholder="tags" value={tags} onChange={(e) => setTags(e.target.value)} />
      </div>
      <DialogFooter>
        <Button variant="outline" type="button" onClick={onCancel}>Cancelar</Button>
        <Button type="submit">Salvar</Button>
      </DialogFooter>
    </form>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppInner />
    </ThemeProvider>
  );
}

