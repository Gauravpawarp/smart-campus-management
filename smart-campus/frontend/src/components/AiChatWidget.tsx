import { useEffect, useRef, useState } from 'react';
import { MessageSquare, X, Send } from 'lucide-react';
import { apiClient, errorMessage } from '../api/client';
interface Message {
  who: 'You' | 'Assistant';
  text: string;
  sources?: { title: string; chunk: number }[];
}
export function AiChatWidget() {
  const [open, setOpen] = useState(false),
    [input, setInput] = useState(''),
    [messages, setMessages] = useState<Message[]>([]),
    [busy, setBusy] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null),
    box = useRef<HTMLInputElement>(null),
    log = useRef<HTMLDivElement>(null);
  function close() {
    setOpen(false);
    setTimeout(() => trigger.current?.focus(), 0);
  }
  useEffect(() => {
    if (open) box.current?.focus();
  }, [open]);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages, open, busy]);
  return (
    <aside className="chat-dock">
      {open ? (
        <section
          role="dialog"
          aria-label="Campus assistant"
          className="chat-panel"
          onKeyDown={(e) => {
            if (e.key === 'Escape') close();
          }}
        >
          <header>
            <h2>Campus assistant</h2>
            <button onClick={close} aria-label="Close assistant">
              <X size={18} />
            </button>
          </header>
          <div ref={log} className="chat-log" role="log">
            {!messages.length && <p>Ask a question about your institution’s indexed documents.</p>}
            {messages.map((m, i) => (
              <article key={i} className={m.who === 'You' ? 'from-user' : ''}>
                <strong>{m.who}</strong>
                <p>{m.text}</p>
                {m.sources?.length ? (
                  <ul>
                    {m.sources.map((s, j) => (
                      <li key={j}>
                        {s.title} · passage {s.chunk}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            ))}
            {busy && <p role="status">Searching campus documents…</p>}
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const question = input.trim();
              if (!question || busy) return;
              setMessages((m) => [...m, { who: 'You', text: question }]);
              setInput('');
              setBusy(true);
              try {
                const r = await apiClient.post('/ai/chat', { message: question });
                setMessages((m) => [
                  ...m,
                  { who: 'Assistant', text: r.data.answer, sources: r.data.groundedIn },
                ]);
              } catch (e) {
                setMessages((m) => [...m, { who: 'Assistant', text: errorMessage(e) }]);
              } finally {
                setBusy(false);
              }
            }}
          >
            <label className="field">
              <span>Your question</span>
              <input
                ref={box}
                value={input}
                maxLength={2000}
                onChange={(e) => setInput(e.target.value)}
                required
              />
            </label>
            <button className="work-primary" aria-label="Send question" disabled={busy || !input.trim()}>
              <Send size={18} />
            </button>
          </form>
        </section>
      ) : (
        <button className="work-primary" ref={trigger} onClick={() => setOpen(true)}>
          <MessageSquare size={18} /> Campus assistant
        </button>
      )}
    </aside>
  );
}
