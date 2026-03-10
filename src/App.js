import { useState, useRef } from "react";

const USERS = [
  { id: 1, name: "You", avatar: "Y", color: "#FF6B6B" },
  { id: 2, name: "Alex", avatar: "A", color: "#4ECDC4" },
  { id: 3, name: "Sam", avatar: "S", color: "#FFE66D" },
  { id: 4, name: "Jordan", avatar: "J", color: "#A78BFA" },
];

const TAGS = ["Design", "Backend", "Frontend", "Testing", "Bug", "Docs"];
const PRIORITIES = {
  high: { label: "High", color: "#FF6B6B" },
  medium: { label: "Med", color: "#FFE66D" },
  low: { label: "Low", color: "#4ECDC4" },
};

function timeAgo(ts) {
  const d = (Date.now() - ts) / 1000;
  if (d < 60) return "just now";
  if (d < 3600) return `${Math.floor(d / 60)}m ago`;
  if (d < 86400) return `${Math.floor(d / 3600)}h ago`;
  return `${Math.floor(d / 86400)}d ago`;
}

function formatDate(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function isOverdue(dateStr) {
  if (!dateStr) return false;
  return new Date(dateStr) < new Date(new Date().toDateString());
}

function isDueToday(dateStr) {
  if (!dateStr) return false;
  return new Date(dateStr).toDateString() === new Date().toDateString();
}

const INITIAL_TODOS = [
  { id: 1, text: "Design the onboarding flow", done: true, assignee: 2, priority: "high", tag: "Design", createdAt: Date.now() - 86400000 * 2, dueDate: "", comments: [{ user: 1, text: "Figma file is in the shared drive", time: Date.now() - 3600000 * 3 }, { user: 2, text: "Looks great, approved!", time: Date.now() - 1800000 }] },
  { id: 2, text: "Set up GraphQL API endpoints", done: false, assignee: 3, priority: "high", tag: "Backend", createdAt: Date.now() - 86400000, dueDate: new Date(Date.now() - 86400000).toISOString().split("T")[0], comments: [{ user: 3, text: "Schema draft is ready for review", time: Date.now() - 7200000 }] },
  { id: 3, text: "Write unit tests for auth module", done: false, assignee: 1, priority: "medium", tag: "Testing", createdAt: Date.now() - 3600000 * 5, dueDate: new Date().toISOString().split("T")[0], comments: [] },
  { id: 4, text: "Fix mobile nav bug on iOS Safari", done: false, assignee: 4, priority: "low", tag: "Bug", createdAt: Date.now() - 3600000 * 2, dueDate: new Date(Date.now() + 86400000 * 3).toISOString().split("T")[0], comments: [{ user: 4, text: "Reproduced on iPhone 14, digging into it", time: Date.now() - 900000 }] },
  { id: 5, text: "Update README with setup instructions", done: true, assignee: 1, priority: "low", tag: "Docs", createdAt: Date.now() - 3600000, dueDate: "", comments: [] },
];

export default function App() {
  const [todos, setTodos] = useState(INITIAL_TODOS);
  const [input, setInput] = useState("");
  const [selectedTag, setSelectedTag] = useState("Design");
  const [selectedPriority, setSelectedPriority] = useState("medium");
  const [selectedAssignee, setSelectedAssignee] = useState(1);
  const [dueDate, setDueDate] = useState("");
  const [activeUser, setActiveUser] = useState(1);
  const [filter, setFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState("All");
  const [activity, setActivity] = useState([
    { user: 2, action: "completed", item: "Design the onboarding flow", time: Date.now() - 1800000 },
    { user: 3, action: "added", item: "Set up GraphQL API endpoints", time: Date.now() - 3600000 },
  ]);
  const [openComment, setOpenComment] = useState(null);
  const [commentInput, setCommentInput] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [showActivity, setShowActivity] = useState(false);
  const [dragId, setDragId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const inputRef = useRef();

  const onDragStart = (e, id) => { setDragId(id); e.dataTransfer.effectAllowed = "move"; };
  const onDragOver = (e, id) => { e.preventDefault(); if (id !== dragId) setDragOverId(id); };
  const onDrop = (e, targetId) => {
    e.preventDefault();
    if (!dragId || dragId === targetId) { setDragId(null); setDragOverId(null); return; }
    setTodos(prev => {
      const arr = [...prev];
      const fromIdx = arr.findIndex(t => t.id === dragId);
      const toIdx = arr.findIndex(t => t.id === targetId);
      const [moved] = arr.splice(fromIdx, 1);
      arr.splice(toIdx, 0, moved);
      return arr;
    });
    setDragId(null); setDragOverId(null);
  };
  const onDragEnd = () => { setDragId(null); setDragOverId(null); };

  const addTodo = () => {
    if (!input.trim()) return;
    const t = { id: Date.now(), text: input.trim(), done: false, assignee: selectedAssignee, priority: selectedPriority, tag: selectedTag, createdAt: Date.now(), dueDate, comments: [] };
    setTodos(prev => [t, ...prev]);
    setActivity(prev => [{ user: activeUser, action: "added", item: input.trim(), time: Date.now() }, ...prev]);
    setInput(""); setDueDate("");
    inputRef.current?.focus();
  };

  const toggleTodo = (id) => {
    const todo = todos.find(t => t.id === id);
    setTodos(prev => prev.map(t => t.id === id ? { ...t, done: !t.done } : t));
    setActivity(prev => [{ user: activeUser, action: todo.done ? "reopened" : "completed", item: todo.text, time: Date.now() }, ...prev]);
  };

  const deleteTodo = (id) => {
    const todo = todos.find(t => t.id === id);
    setDeletingId(id);
    setTimeout(() => {
      setTodos(prev => prev.filter(t => t.id !== id));
      setActivity(prev => [{ user: activeUser, action: "deleted", item: todo.text, time: Date.now() }, ...prev]);
      setDeletingId(null);
      if (openComment === id) setOpenComment(null);
    }, 280);
  };

  const addComment = (todoId) => {
    if (!commentInput.trim()) return;
    setTodos(prev => prev.map(t => t.id === todoId ? { ...t, comments: [...t.comments, { user: activeUser, text: commentInput.trim(), time: Date.now() }] } : t));
    setActivity(prev => [{ user: activeUser, action: "commented on", item: todos.find(t => t.id === todoId)?.text || "", time: Date.now() }, ...prev]);
    setCommentInput("");
  };

  const filtered = todos
    .filter(t => filter === "done" ? t.done : filter === "active" ? !t.done : true)
    .filter(t => tagFilter === "All" || t.tag === tagFilter);

  const doneCount = todos.filter(t => t.done).length;
  const progress = todos.length ? Math.round((doneCount / todos.length) * 100) : 0;
  const overdueCount = todos.filter(t => !t.done && isOverdue(t.dueDate)).length;

  return (
    <div style={{ minHeight: "100vh", background: "#0D0D0F", fontFamily: "'Segoe UI', sans-serif", color: "#E8E8E8", display: "flex", flexDirection: "column", alignItems: "center", padding: "0 20px 60px" }}>
      <style>{`
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: #333; border-radius: 4px; }
        .todo-row { transition: all 0.28s cubic-bezier(.4,0,.2,1); border: 1px solid #1e1e26; }
        .todo-row.drag-over { border-color: #FF6B6B88; background: #1a1118 !important; transform: scale(1.01); }
        .todo-row.dragging { opacity: 0.4; }
        .todo-row.deleting { opacity: 0; transform: translateX(30px); }
        .todo-row:hover .del-btn { opacity: 1; }
        .del-btn { opacity: 0; transition: opacity 0.2s; }
        .check-box { transition: all 0.2s; cursor: pointer; }
        .check-box:hover { transform: scale(1.15); }
        .add-btn { transition: all 0.2s; }
        .add-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(255,107,107,0.4); }
        .filter-tab { transition: all 0.15s; cursor: pointer; }
        .filter-tab:hover { color: #fff !important; }
        .progress-fill { transition: width 0.6s cubic-bezier(.4,0,.2,1); }
        .user-avatar { transition: all 0.15s; cursor: pointer; }
        .user-avatar:hover { transform: scale(1.12); }
        .comment-panel { animation: slideDown 0.2s ease; }
        @keyframes slideDown { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: translateY(0); } }
        input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(0.5); cursor: pointer; }
      `}</style>

      <div style={{ width: "100%", maxWidth: 600 }}>

        {/* Header */}
        <div style={{ paddingTop: 40, marginBottom: 10, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 42, fontWeight: 900, letterSpacing: "-1px", lineHeight: 1 }}>
              COLLAB<span style={{ color: "#FF6B6B" }}>TODO</span>
            </div>
            <div style={{ fontSize: 15, color: "#666", marginTop: 6 }}>
              {todos.length} tasks &nbsp;·&nbsp; {doneCount} done
              {overdueCount > 0 && <span style={{ color: "#FF6B6B", marginLeft: 10, fontWeight: 600 }}>⚠ {overdueCount} overdue</span>}
            </div>
          </div>
          <button onClick={() => setShowActivity(v => !v)} style={{ background: showActivity ? "#1e1e24" : "transparent", border: "1px solid #333", borderRadius: 10, color: "#aaa", padding: "10px 18px", fontSize: 14, cursor: "pointer", marginTop: 8 }}>
            {showActivity ? "Hide Log" : "Activity"}
          </button>
        </div>

        {/* Progress Bar */}
        <div style={{ background: "#1a1a1e", borderRadius: 6, height: 6, marginBottom: 24, overflow: "hidden" }}>
          <div className="progress-fill" style={{ height: "100%", width: `${progress}%`, background: "linear-gradient(90deg,#FF6B6B,#FF8E53)", borderRadius: 6 }} />
        </div>

        {/* Users */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 28 }}>
          <span style={{ fontSize: 13, color: "#555" }}>Viewing as</span>
          {USERS.map(u => (
            <div key={u.id} className="user-avatar" onClick={() => setActiveUser(u.id)} title={u.name}
              style={{ width: 38, height: 38, borderRadius: "50%", background: u.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 700, color: "#0D0D0F", border: activeUser === u.id ? `3px solid ${u.color}` : "3px solid transparent", boxShadow: activeUser === u.id ? `0 0 0 3px ${u.color}44` : "none" }}>
              {u.avatar}
            </div>
          ))}
          <span style={{ fontSize: 13, color: "#FF6B6B", marginLeft: 4, fontWeight: 600 }}>● Live</span>
        </div>

        {/* Activity Log */}
        {showActivity && (
          <div style={{ background: "#111115", border: "1px solid #1e1e26", borderRadius: 14, padding: 18, marginBottom: 22, maxHeight: 200, overflowY: "auto" }}>
            <div style={{ fontSize: 13, color: "#555", marginBottom: 12, fontWeight: 600, letterSpacing: "0.05em" }}>ACTIVITY LOG</div>
            {activity.map((a, i) => {
              const u = USERS.find(u => u.id === a.user);
              return (
                <div key={i} style={{ display: "flex", gap: 10, marginBottom: 10, alignItems: "flex-start" }}>
                  <div style={{ width: 26, height: 26, borderRadius: "50%", background: u.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "#0D0D0F", flexShrink: 0 }}>{u.avatar}</div>
                  <div style={{ flex: 1, fontSize: 14 }}>
                    <span style={{ color: u.color, fontWeight: 600 }}>{u.name}</span>
                    <span style={{ color: "#555" }}> {a.action} </span>
                    <span style={{ color: "#999" }}>"{a.item.length > 30 ? a.item.slice(0, 30) + "…" : a.item}"</span>
                  </div>
                  <span style={{ fontSize: 12, color: "#444", flexShrink: 0 }}>{timeAgo(a.time)}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Add Task */}
        <div style={{ background: "#111115", border: "1px solid #1e1e26", borderRadius: 16, padding: 18, marginBottom: 22 }}>
          <input ref={inputRef} value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && addTodo()} placeholder="Add a new task..." style={{ width: "100%", background: "transparent", border: "none", outline: "none", color: "#E8E8E8", fontSize: 17, marginBottom: 14, padding: 0 }} />

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 12 }}>
            <select value={selectedTag} onChange={e => setSelectedTag(e.target.value)} style={{ background: "#1a1a1e", border: "1px solid #2a2a32", color: "#ccc", borderRadius: 8, padding: "7px 12px", fontSize: 14, cursor: "pointer", outline: "none" }}>
              {TAGS.map(t => <option key={t}>{t}</option>)}
            </select>
            {Object.entries(PRIORITIES).map(([k, v]) => (
              <button key={k} onClick={() => setSelectedPriority(k)} style={{ background: selectedPriority === k ? v.color + "22" : "transparent", border: `1px solid ${selectedPriority === k ? v.color : "#2a2a32"}`, color: selectedPriority === k ? v.color : "#555", borderRadius: 8, padding: "7px 14px", fontSize: 14, cursor: "pointer" }}>
                {v.label}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 14, color: "#555" }}>Due</span>
              <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} style={{ background: "#1a1a1e", border: "1px solid #2a2a32", color: "#ccc", borderRadius: 8, padding: "7px 10px", fontSize: 14, outline: "none", cursor: "pointer" }} />
            </div>
            <div style={{ display: "flex", gap: 6, marginLeft: "auto" }}>
              {USERS.map(u => (
                <div key={u.id} className="user-avatar" onClick={() => setSelectedAssignee(u.id)} title={`Assign to ${u.name}`}
                  style={{ width: 32, height: 32, borderRadius: "50%", background: u.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#0D0D0F", opacity: selectedAssignee === u.id ? 1 : 0.3, border: selectedAssignee === u.id ? `2px solid ${u.color}` : "2px solid transparent" }}>
                  {u.avatar}
                </div>
              ))}
            </div>
            <button onClick={addTodo} className="add-btn" style={{ background: "linear-gradient(135deg,#FF6B6B,#FF8E53)", border: "none", borderRadius: 10, color: "#fff", padding: "9px 22px", fontSize: 15, fontWeight: 700, cursor: "pointer" }}>
              ADD +
            </button>
          </div>
        </div>

        {/* Filters */}
        <div style={{ display: "flex", gap: 6, marginBottom: 14, overflowX: "auto", paddingBottom: 4 }}>
          {["all", "active", "done"].map(f => (
            <button key={f} className="filter-tab" onClick={() => setFilter(f)} style={{ background: filter === f ? "#1e1e26" : "transparent", border: `1px solid ${filter === f ? "#3e3e4a" : "transparent"}`, color: filter === f ? "#fff" : "#555", borderRadius: 9, padding: "7px 16px", fontSize: 14, textTransform: "capitalize", whiteSpace: "nowrap" }}>
              {f}
            </button>
          ))}
          <div style={{ width: 1, background: "#222", margin: "0 4px" }} />
          {["All", ...TAGS].map(t => (
            <button key={t} className="filter-tab" onClick={() => setTagFilter(t)} style={{ background: tagFilter === t ? "#1e1e26" : "transparent", border: `1px solid ${tagFilter === t ? "#3e3e4a" : "transparent"}`, color: tagFilter === t ? "#FF6B6B" : "#444", borderRadius: 9, padding: "7px 14px", fontSize: 13, whiteSpace: "nowrap" }}>
              {t}
            </button>
          ))}
        </div>

        <div style={{ fontSize: 12, color: "#333", textAlign: "right", marginBottom: 10 }}>⠿ Drag to reorder</div>

        {/* Todo List */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {filtered.length === 0 && <div style={{ textAlign: "center", color: "#333", fontSize: 16, padding: "40px 0" }}>No tasks here yet</div>}

          {filtered.map(todo => {
            const assignee = USERS.find(u => u.id === todo.assignee);
            const pri = PRIORITIES[todo.priority];
            const overdue = isOverdue(todo.dueDate);
            const today = isDueToday(todo.dueDate);
            const isOpen = openComment === todo.id;

            return (
              <div key={todo.id}>
                <div
                  className={`todo-row${deletingId === todo.id ? " deleting" : ""}${dragOverId === todo.id ? " drag-over" : ""}${dragId === todo.id ? " dragging" : ""}`}
                  draggable onDragStart={e => onDragStart(e, todo.id)} onDragOver={e => onDragOver(e, todo.id)} onDrop={e => onDrop(e, todo.id)} onDragEnd={onDragEnd}
                  style={{ background: "#111115", borderRadius: 14, padding: "14px 16px", display: "flex", gap: 12, alignItems: "center", opacity: todo.done ? 0.6 : 1 }}
                >
                  {/* Drag Handle */}
                  <div style={{ fontSize: 18, color: "#444", flexShrink: 0, cursor: "grab" }}>⠿</div>

                  {/* Checkbox */}
                  <div className="check-box" onClick={() => toggleTodo(todo.id)}
                    style={{ width: 24, height: 24, borderRadius: 7, flexShrink: 0, border: `2px solid ${todo.done ? assignee.color : "#444"}`, background: todo.done ? assignee.color : "transparent", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {todo.done && <span style={{ color: "#0D0D0F", fontSize: 14, fontWeight: 700 }}>✓</span>}
                  </div>

                  {/* Content */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 16, color: todo.done ? "#555" : "#E8E8E8", textDecoration: todo.done ? "line-through" : "none", marginBottom: 6, lineHeight: 1.3 }}>
                      {todo.text}
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                      <span style={{ fontSize: 12, color: "#555", background: "#1a1a1e", padding: "3px 8px", borderRadius: 5 }}>{todo.tag}</span>
                      <span style={{ fontSize: 12, color: pri.color, fontWeight: 600 }}>◆ {pri.label}</span>
                      {todo.dueDate && (
                        <span style={{ fontSize: 12, fontWeight: 600, color: todo.done ? "#444" : overdue ? "#FF6B6B" : today ? "#FFE66D" : "#4ECDC4" }}>
                          {!todo.done && overdue ? "⚠ OVERDUE · " : !todo.done && today ? "◉ TODAY · " : ""}
                          {formatDate(todo.dueDate)}
                        </span>
                      )}
                      <span style={{ fontSize: 12, color: "#333" }}>{timeAgo(todo.createdAt)}</span>
                    </div>
                  </div>

                  {/* Comment Button */}
                  <button onClick={() => { setOpenComment(isOpen ? null : todo.id); setCommentInput(""); }}
                    style={{ background: "transparent", border: "none", color: isOpen ? "#FF6B6B" : "#444", fontSize: 18, cursor: "pointer", position: "relative", padding: "2px 6px" }}>
                    💬
                    {todo.comments.length > 0 && (
                      <span style={{ position: "absolute", top: -2, right: -2, background: "#FF6B6B", color: "#fff", borderRadius: "50%", fontSize: 10, width: 16, height: 16, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>
                        {todo.comments.length}
                      </span>
                    )}
                  </button>

                  {/* Assignee */}
                  <div title={assignee.name} style={{ width: 32, height: 32, borderRadius: "50%", background: assignee.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: "#0D0D0F", flexShrink: 0 }}>
                    {assignee.avatar}
                  </div>

                  {/* Delete */}
                  <button className="del-btn" onClick={() => deleteTodo(todo.id)} style={{ background: "transparent", border: "none", color: "#555", cursor: "pointer", fontSize: 22, padding: "0 4px", lineHeight: 1 }}>×</button>
                </div>

                {/* Comments Panel */}
                {isOpen && (
                  <div className="comment-panel" style={{ background: "#0e0e12", border: "1px solid #1e1e26", borderTop: "none", borderRadius: "0 0 14px 14px", padding: "14px 16px 16px", marginTop: -4 }}>
                    {todo.comments.length === 0 && <div style={{ fontSize: 14, color: "#333", marginBottom: 10 }}>No comments yet.</div>}
                    {todo.comments.map((c, i) => {
                      const cu = USERS.find(u => u.id === c.user);
                      return (
                        <div key={i} style={{ display: "flex", gap: 10, marginBottom: 12, alignItems: "flex-start" }}>
                          <div style={{ width: 28, height: 28, borderRadius: "50%", background: cu.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#0D0D0F", flexShrink: 0 }}>{cu.avatar}</div>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", gap: 8, marginBottom: 3 }}>
                              <span style={{ fontSize: 14, color: cu.color, fontWeight: 600 }}>{cu.name}</span>
                              <span style={{ fontSize: 12, color: "#333" }}>{timeAgo(c.time)}</span>
                            </div>
                            <div style={{ fontSize: 14, color: "#aaa", lineHeight: 1.5 }}>{c.text}</div>
                          </div>
                        </div>
                      );
                    })}
                    <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                      <div style={{ width: 28, height: 28, borderRadius: "50%", background: USERS.find(u => u.id === activeUser).color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#0D0D0F", flexShrink: 0 }}>
                        {USERS.find(u => u.id === activeUser).avatar}
                      </div>
                      <input value={commentInput} onChange={e => setCommentInput(e.target.value)} onKeyDown={e => e.key === "Enter" && addComment(todo.id)} placeholder="Write a comment..." style={{ flex: 1, background: "#1a1a1e", border: "1px solid #2a2a32", borderRadius: 9, color: "#E8E8E8", fontSize: 14, padding: "8px 12px", outline: "none" }} />
                      <button onClick={() => addComment(todo.id)} style={{ background: "#FF6B6B22", border: "1px solid #FF6B6B66", borderRadius: 9, color: "#FF6B6B", fontSize: 16, padding: "8px 14px", cursor: "pointer" }}>→</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {todos.length > 0 && (
          <div style={{ textAlign: "center", marginTop: 28, fontSize: 14, color: "#444" }}>
            {progress}% complete &nbsp;·&nbsp; {todos.length - doneCount} remaining
          </div>
        )}
      </div>
    </div>
  );
}