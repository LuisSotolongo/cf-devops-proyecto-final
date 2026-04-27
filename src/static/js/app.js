/* ===== Utilities ===== */
function getGreeting() {
    const h = new Date().getHours();
    if (h < 6) return '🌙 Buenas noches';
    if (h < 12) return '☀️ Buenos días';
    if (h < 18) return '🌤️ Buenas tardes';
    return '🌙 Buenas noches';
}

function getFormattedDate() {
    const d = new Date();
    const days = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
    const months = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    return days[d.getDay()] + ', ' + d.getDate() + ' de ' + months[d.getMonth()] + ' ' + d.getFullYear();
}

function getInitialTheme() {
    const saved = localStorage.getItem('todo-theme');
    if (saved) return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function timeAgo(dateStr) {
    if (!dateStr) return '';
    const now = Date.now();
    const then = new Date(dateStr).getTime();
    const diff = Math.floor((now - then) / 1000);
    if (diff < 60) return 'ahora';
    if (diff < 3600) return Math.floor(diff / 60) + ' min';
    if (diff < 86400) return Math.floor(diff / 3600) + ' h';
    if (diff < 604800) return Math.floor(diff / 86400) + ' d';
    return new Date(dateStr).toLocaleDateString('es');
}

/* ===== Confetti ===== */
function launchConfetti() {
    const canvas = document.createElement('canvas');
    canvas.className = 'confetti-canvas';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#6366f1','#8b5cf6','#a855f7','#ec4899','#f59e0b','#10b981','#3b82f6','#ef4444'];
    const shapes = ['rect','circle'];
    const pieces = [];
    for (let i = 0; i < 100; i++) {
        pieces.push({
            x: canvas.width * 0.5 + (Math.random() - 0.5) * 300,
            y: canvas.height * 0.45,
            vx: (Math.random() - 0.5) * 18,
            vy: -Math.random() * 20 - 6,
            size: Math.random() * 8 + 4,
            color: colors[Math.floor(Math.random() * colors.length)],
            shape: shapes[Math.floor(Math.random() * shapes.length)],
            rotation: Math.random() * 360,
            rotSpeed: (Math.random() - 0.5) * 14,
            gravity: 0.35 + Math.random() * 0.15,
            opacity: 1,
        });
    }

    let frame = 0;
    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        let alive = false;
        pieces.forEach(p => {
            p.vy += p.gravity;
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.99;
            p.rotation += p.rotSpeed;
            if (frame > 50) p.opacity -= 0.012;
            if (p.opacity <= 0) return;
            alive = true;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate((p.rotation * Math.PI) / 180);
            ctx.globalAlpha = Math.max(0, p.opacity);
            ctx.fillStyle = p.color;
            if (p.shape === 'circle') {
                ctx.beginPath();
                ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
            }
            ctx.restore();
        });
        frame++;
        if (alive) requestAnimationFrame(draw);
        else canvas.remove();
    }
    requestAnimationFrame(draw);
}

/* ===== Toast Hook ===== */
function useToast() {
    const [toast, setToast] = React.useState(null);
    const timerRef = React.useRef(null);

    const show = React.useCallback((icon, message) => {
        if (timerRef.current) clearTimeout(timerRef.current);
        setToast({ icon, message, key: Date.now() });
        timerRef.current = setTimeout(() => setToast(null), 2800);
    }, []);

    return [toast, show];
}

/* ===== Animated Number ===== */
function AnimatedNumber({ value }) {
    const [display, setDisplay] = React.useState(value);
    const prevRef = React.useRef(value);

    React.useEffect(() => {
        const from = prevRef.current;
        const to = value;
        if (from === to) return;
        prevRef.current = to;
        const duration = 400;
        const start = performance.now();
        function tick(now) {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setDisplay(Math.round(from + (to - from) * eased));
            if (progress < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    }, [value]);

    return React.createElement('span', null, display);
}

/* ===== Background Orbs ===== */
function BgOrbs() {
    return (
        <div className="bg-orbs" aria-hidden="true">
            <div className="orb orb-1" />
            <div className="orb orb-2" />
            <div className="orb orb-3" />
        </div>
    );
}

/* ===== Theme Toggle ===== */
function ThemeToggle({ theme, onToggle }) {
    return (
        <button
            className="theme-toggle"
            onClick={onToggle}
            aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
        >
            <span className={'theme-icon' + (theme === 'dark' ? ' rotated' : '')}>
                {theme === 'dark' ? '☀️' : '🌙'}
            </span>
        </button>
    );
}

/* ===== Toast ===== */
function Toast({ data }) {
    return (
        <div className={'toast' + (data ? ' visible' : '')} role="status" aria-live="polite">
            {data && <React.Fragment><span className="toast-icon">{data.icon}</span> {data.message}</React.Fragment>}
        </div>
    );
}

/* ===== Keyboard Shortcut Hint ===== */
function KbdHint({ keys, label }) {
    return (
        <span className="kbd-hint" title={label}>
            {keys.map((k, i) => <kbd key={i}>{k}</kbd>)}
        </span>
    );
}

/* ===== Stats Bar ===== */
function StatsBar({ items }) {
    const total = items.length;
    const completed = items.filter(i => i.completed).length;
    const pending = total - completed;

    return (
        <div className="stats-bar">
            <div className="stat-chip">
                <span className="stat-number"><AnimatedNumber value={total} /></span>
                <span className="stat-label">Total</span>
            </div>
            <div className="stat-chip completed">
                <span className="stat-number"><AnimatedNumber value={completed} /></span>
                <span className="stat-label">Hechas</span>
            </div>
            <div className="stat-chip pending">
                <span className="stat-number"><AnimatedNumber value={pending} /></span>
                <span className="stat-label">Pendientes</span>
            </div>
        </div>
    );
}

/* ===== Progress Bar ===== */
function ProgressBar({ items }) {
    const total = items.length;
    const completed = items.filter(i => i.completed).length;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

    const getMessage = () => {
        if (total === 0) return '';
        if (percent === 100) return '🏆 ¡Perfecto!';
        if (percent >= 75) return '🔥 ¡Casi listo!';
        if (percent >= 50) return '💪 ¡Buen ritmo!';
        if (percent >= 25) return '🚀 ¡Sigue así!';
        return '📋 Empecemos';
    };

    return (
        <div className="progress-wrapper">
            <div className="progress-info">
                <span className="progress-label">{getMessage()}</span>
                <span className="progress-percent">{percent}%</span>
            </div>
            <div className="progress-track">
                <div
                    className={'progress-fill' + (percent === 100 ? ' complete' : '')}
                    style={{ width: percent + '%' }}
                />
            </div>
        </div>
    );
}

/* ===== Search Bar ===== */
function SearchBar({ query, onQueryChange, visible }) {
    const inputRef = React.useRef(null);

    React.useEffect(() => {
        if (visible && inputRef.current) {
            inputRef.current.focus();
        }
    }, [visible]);

    if (!visible) return null;

    return (
        <div className="search-bar">
            <i className="fas fa-search search-icon" />
            <input
                ref={inputRef}
                className="search-input"
                type="text"
                value={query}
                onChange={e => onQueryChange(e.target.value)}
                placeholder="Buscar tareas..."
                aria-label="Buscar tareas"
            />
            {query && (
                <button className="search-clear" onClick={() => onQueryChange('')} aria-label="Limpiar búsqueda">
                    <i className="fas fa-times" />
                </button>
            )}
        </div>
    );
}

/* ===== Filter Tabs ===== */
function FilterTabs({ filter, onFilterChange, counts }) {
    const filters = [
        { key: 'all', label: 'Todas', icon: '📋' },
        { key: 'pending', label: 'Pendientes', icon: '⏳' },
        { key: 'completed', label: 'Hechas', icon: '✅' },
    ];

    return (
        <div className="filter-tabs" role="tablist" aria-label="Filtrar tareas">
            {filters.map(f => (
                <button
                    key={f.key}
                    className={'filter-tab' + (filter === f.key ? ' active' : '')}
                    onClick={() => onFilterChange(f.key)}
                    role="tab"
                    aria-selected={filter === f.key}
                >
                    <span className="filter-icon">{f.icon}</span>
                    <span className="filter-label">{f.label}</span>
                    <span className="filter-count">{counts[f.key]}</span>
                </button>
            ))}
        </div>
    );
}

/* ===== Add Item Form ===== */
function AddItemForm({ onNewItem }) {
    const [value, setValue] = React.useState('');
    const [submitting, setSubmitting] = React.useState(false);
    const inputRef = React.useRef(null);

    const placeholders = [
        '¿Qué necesitas hacer hoy?',
        'Escribe una nueva tarea...',
        'Agrega algo a tu lista...',
        '¿Qué tienes pendiente?',
        'Planifica tu siguiente paso...',
    ];
    const placeholder = React.useMemo(
        () => placeholders[Math.floor(Math.random() * placeholders.length)],
        [],
    );

    const submit = (e) => {
        e.preventDefault();
        const trimmed = value.trim();
        if (!trimmed || submitting) return;

        setSubmitting(true);
        fetch('/items', {
            method: 'POST',
            body: JSON.stringify({ name: trimmed }),
            headers: { 'Content-Type': 'application/json' },
        })
            .then(r => r.json())
            .then(item => {
                onNewItem(item);
                setValue('');
                if (inputRef.current) inputRef.current.focus();
            })
            .catch(() => {})
            .finally(() => setSubmitting(false));
    };

    return (
        <div className="add-form-wrapper">
            <form className="add-form" onSubmit={submit}>
                <div className="input-wrapper">
                    <i className="fas fa-plus-circle input-icon" />
                    <input
                        ref={inputRef}
                        className="form-input"
                        value={value}
                        onChange={e => setValue(e.target.value)}
                        type="text"
                        placeholder={placeholder}
                        aria-label="Nueva tarea"
                        disabled={submitting}
                        maxLength={255}
                        autoFocus
                    />
                </div>
                <button
                    type="submit"
                    className="btn-add"
                    disabled={!value.trim() || submitting}
                >
                    {submitting ? (
                        <React.Fragment>
                            <i className="fas fa-circle-notch fa-spin" />
                            <span className="btn-text">Agregando</span>
                        </React.Fragment>
                    ) : (
                        <React.Fragment>
                            <i className="fas fa-paper-plane" />
                            <span className="btn-text">Agregar</span>
                        </React.Fragment>
                    )}
                </button>
            </form>
        </div>
    );
}

/* ===== Todo Item ===== */
function TodoItem({ item, onItemUpdate, onItemRemoval, onEdit }) {
    const [removing, setRemoving] = React.useState(false);
    const [editing, setEditing] = React.useState(false);
    const [editValue, setEditValue] = React.useState(item.name);
    const ref = React.useRef(null);
    const editRef = React.useRef(null);

    React.useEffect(() => {
        if (editing && editRef.current) {
            editRef.current.focus();
            editRef.current.select();
        }
    }, [editing]);

    const toggleCompletion = () => {
        fetch('/items/' + item.id, {
            method: 'PUT',
            body: JSON.stringify({ name: item.name, completed: !item.completed }),
            headers: { 'Content-Type': 'application/json' },
        })
            .then(r => r.json())
            .then(onItemUpdate);
    };

    const removeItem = () => {
        setRemoving(true);
        if (ref.current) ref.current.classList.add('removing');
        setTimeout(() => {
            fetch('/items/' + item.id, { method: 'DELETE' })
                .then(() => onItemRemoval(item))
                .catch(() => {
                    setRemoving(false);
                    if (ref.current) ref.current.classList.remove('removing');
                });
        }, 280);
    };

    const startEdit = () => {
        if (item.completed) return;
        setEditValue(item.name);
        setEditing(true);
    };

    const saveEdit = () => {
        const trimmed = editValue.trim();
        if (!trimmed || trimmed === item.name) {
            setEditing(false);
            return;
        }
        fetch('/items/' + item.id, {
            method: 'PUT',
            body: JSON.stringify({ name: trimmed, completed: item.completed }),
            headers: { 'Content-Type': 'application/json' },
        })
            .then(r => r.json())
            .then(updated => {
                onItemUpdate(updated);
                setEditing(false);
            });
    };

    const handleEditKey = (e) => {
        if (e.key === 'Enter') saveEdit();
        if (e.key === 'Escape') setEditing(false);
    };

    return (
        <div
            ref={ref}
            className={'todo-item entering' + (item.completed ? ' completed' : '') + (editing ? ' editing' : '')}
        >
            <button
                className="todo-checkbox"
                onClick={toggleCompletion}
                aria-label={item.completed ? 'Marcar como pendiente' : 'Marcar como completada'}
            >
                <span className="check-icon">
                    {item.completed && <i className="fas fa-check" />}
                </span>
            </button>

            <div className="todo-content" onDoubleClick={startEdit}>
                {editing ? (
                    <input
                        ref={editRef}
                        className="todo-edit-input"
                        value={editValue}
                        onChange={e => setEditValue(e.target.value)}
                        onBlur={saveEdit}
                        onKeyDown={handleEditKey}
                        maxLength={255}
                    />
                ) : (
                    <React.Fragment>
                        <span className="todo-name">{item.name}</span>
                        <span className="todo-meta">
                            {item.completed ? '✓ Completada' : 'Doble click para editar'}
                        </span>
                    </React.Fragment>
                )}
            </div>

            <div className="todo-actions">
                {!editing && !item.completed && (
                    <button
                        className="todo-edit-btn"
                        onClick={startEdit}
                        aria-label={'Editar: ' + item.name}
                        title="Editar"
                    >
                        <i className="fas fa-pen" />
                    </button>
                )}
                <button
                    className="todo-delete"
                    onClick={removeItem}
                    disabled={removing}
                    aria-label={'Eliminar: ' + item.name}
                    title="Eliminar"
                >
                    <i className="fas fa-trash-alt" />
                </button>
            </div>
        </div>
    );
}

/* ===== Empty State ===== */
function EmptyState({ filter }) {
    const messages = {
        all: { icon: '📝', title: 'Tu lista está vacía', text: 'Escribe tu primera tarea arriba y comienza a organizar tu día' },
        pending: { icon: '🎉', title: '¡Todo listo!', text: 'No tienes tareas pendientes. ¡Buen trabajo!' },
        completed: { icon: '🚀', title: 'Nada completado aún', text: 'Marca una tarea como hecha para verla aquí' },
        search: { icon: '🔍', title: 'Sin resultados', text: 'No se encontraron tareas con ese texto' },
    };
    const msg = messages[filter] || messages.all;

    return (
        <div className="empty-state">
            <div className="empty-illustration">{msg.icon}</div>
            <h3>{msg.title}</h3>
            <p>{msg.text}</p>
        </div>
    );
}

/* ===== Loading State ===== */
function LoadingState() {
    return (
        <div className="loading-wrapper">
            <div className="spinner-ring" />
            <span className="loading-text">Cargando tareas...</span>
        </div>
    );
}

/* ===== Toolbar ===== */
function Toolbar({ searchVisible, onToggleSearch, itemCount }) {
    return (
        <div className="toolbar">
            <span className="toolbar-count">{itemCount} tarea{itemCount !== 1 ? 's' : ''}</span>
            <div className="toolbar-actions">
                <button
                    className={'toolbar-btn' + (searchVisible ? ' active' : '')}
                    onClick={onToggleSearch}
                    aria-label="Buscar"
                    title="Buscar (Ctrl+K)"
                >
                    <i className="fas fa-search" />
                </button>
            </div>
        </div>
    );
}

/* ===== Main App ===== */
function App() {
    const [items, setItems] = React.useState(null);
    const [filter, setFilter] = React.useState('all');
    const [theme, setTheme] = React.useState(getInitialTheme);
    const [toast, showToast] = useToast();
    const [searchVisible, setSearchVisible] = React.useState(false);
    const [searchQuery, setSearchQuery] = React.useState('');
    const prevAllDoneRef = React.useRef(false);

    // Theme
    React.useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('todo-theme', theme);
    }, [theme]);

    // Fetch
    React.useEffect(() => {
        fetch('/items')
            .then(r => r.json())
            .then(data => {
                setItems(data);
                if (data.length > 0 && data.every(i => i.completed)) {
                    prevAllDoneRef.current = true;
                }
            })
            .catch(() => setItems([]));
    }, []);

    // Keyboard shortcuts
    React.useEffect(() => {
        const handler = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                setSearchVisible(prev => !prev);
            }
            if (e.key === 'Escape') {
                setSearchVisible(false);
                setSearchQuery('');
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, []);

    // Confetti when all done
    React.useEffect(() => {
        if (!items || items.length === 0) return;
        const allDone = items.every(i => i.completed);
        if (allDone && !prevAllDoneRef.current) {
            launchConfetti();
            showToast('🎉', '¡Felicidades! Completaste todas las tareas');
        }
        prevAllDoneRef.current = allDone;
    }, [items]);

    const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');

    const onNewItem = React.useCallback((newItem) => {
        setItems(prev => [...prev, newItem]);
        showToast('✅', 'Tarea agregada');
    }, [showToast]);

    const onItemUpdate = React.useCallback((updated) => {
        setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
        if (updated.completed) {
            showToast('👏', '¡Tarea completada!');
        }
    }, [showToast]);

    const onItemRemoval = React.useCallback((removed) => {
        setItems(prev => prev.filter(i => i.id !== removed.id));
        showToast('🗑️', 'Tarea eliminada');
    }, [showToast]);

    const clearCompleted = () => {
        const done = items.filter(i => i.completed);
        if (done.length === 0) return;
        Promise.all(done.map(item => fetch('/items/' + item.id, { method: 'DELETE' })))
            .then(() => {
                setItems(prev => prev.filter(i => !i.completed));
                showToast('🧹', done.length + ' tarea' + (done.length > 1 ? 's' : '') + ' limpiada' + (done.length > 1 ? 's' : ''));
            });
    };

    // Filter + search
    const filteredItems = React.useMemo(() => {
        if (!items) return [];
        let result = items;
        if (filter === 'pending') result = result.filter(i => !i.completed);
        if (filter === 'completed') result = result.filter(i => i.completed);
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase().trim();
            result = result.filter(i => i.name.toLowerCase().includes(q));
        }
        return result;
    }, [items, filter, searchQuery]);

    const counts = React.useMemo(() => {
        if (!items) return { all: 0, pending: 0, completed: 0 };
        return {
            all: items.length,
            pending: items.filter(i => !i.completed).length,
            completed: items.filter(i => i.completed).length,
        };
    }, [items]);

    const hasCompleted = counts.completed > 0;

    const emptyReason = React.useMemo(() => {
        if (!items) return 'all';
        if (items.length === 0) return 'all';
        if (searchQuery.trim()) return 'search';
        return filter;
    }, [items, filter, searchQuery]);

    // Loading
    if (items === null) {
        return (
            <React.Fragment>
                <BgOrbs />
                <div className="app-wrapper">
                    <ThemeToggle theme={theme} onToggle={toggleTheme} />
                    <div className="app-container">
                        <div className="app-header">
                            <p className="header-greeting">{getGreeting()}</p>
                            <p className="header-date">{getFormattedDate()}</p>
                            <h1>Todo App</h1>
                        </div>
                        <LoadingState />
                    </div>
                </div>
            </React.Fragment>
        );
    }

    return (
        <React.Fragment>
            <BgOrbs />
            <div className="app-wrapper">
                <ThemeToggle theme={theme} onToggle={toggleTheme} />

                <div className="app-container">
                    {/* Header */}
                    <div className="app-header">
                        <p className="header-greeting">{getGreeting()}</p>
                        <p className="header-date">{getFormattedDate()}</p>
                        <h1>Todo App</h1>
                        <p className="subtitle">Organiza tu día, una tarea a la vez</p>
                    </div>

                    {/* Stats */}
                    {items.length > 0 && <StatsBar items={items} />}

                    {/* Progress */}
                    {items.length > 0 && <ProgressBar items={items} />}

                    {/* Add Form */}
                    <AddItemForm onNewItem={onNewItem} />

                    {/* Toolbar */}
                    {items.length > 0 && (
                        <Toolbar
                            searchVisible={searchVisible}
                            onToggleSearch={() => setSearchVisible(prev => !prev)}
                            itemCount={items.length}
                        />
                    )}

                    {/* Search */}
                    <SearchBar
                        query={searchQuery}
                        onQueryChange={setSearchQuery}
                        visible={searchVisible}
                    />

                    {/* Filters */}
                    {items.length > 0 && (
                        <FilterTabs filter={filter} onFilterChange={setFilter} counts={counts} />
                    )}

                    {/* Todo List */}
                    <div className="todo-list">
                        {filteredItems.length === 0 ? (
                            <EmptyState filter={emptyReason} />
                        ) : (
                            filteredItems.map(item => (
                                <TodoItem
                                    key={item.id}
                                    item={item}
                                    onItemUpdate={onItemUpdate}
                                    onItemRemoval={onItemRemoval}
                                />
                            ))
                        )}
                    </div>

                    {/* Clear Completed */}
                    {hasCompleted && (
                        <button className="clear-completed-btn" onClick={clearCompleted}>
                            <i className="fas fa-broom" />
                            <span>Limpiar completadas ({counts.completed})</span>
                        </button>
                    )}

                    {/* Footer */}
                    <footer className="app-footer">
                        <p>Hecho con <span className="heart">❤</span> usando Node.js + Express + React</p>
                        <p className="footer-hint">
                            <kbd>Ctrl</kbd>+<kbd>K</kbd> buscar &middot; doble click para editar
                        </p>
                    </footer>
                </div>
            </div>
            <Toast data={toast} />
        </React.Fragment>
    );
}

ReactDOM.render(<App />, document.getElementById('root'));
