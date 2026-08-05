import React, { useState } from 'react';
import { apiClient } from '../api/client';
import { Bot, X, Send, Sparkles, ShieldAlert, BookOpen, HelpCircle } from 'lucide-react';

export const AiChatWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [input, setInput] = useState<string>('');
  const [messages, setMessages] = useState<
    { role: 'user' | 'bot'; text: string; confidence?: number; groundedIn?: any[]; fallback?: boolean }[]
  >([
    {
      role: 'bot',
      text: 'Hello! I am your Smart Campus AI Assistant. Ask me about class timetables, fee due dates, or attendance policies!',
      confidence: 1.0,
    },
  ]);
  const [loading, setLoading] = useState<boolean>(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);

    try {
      const res = await apiClient.post('/ai/chat', { message: userMsg, contextModule: 'all' });
      const { answer, confidence, groundedIn, fallbackTriggered } = res.data;

      setMessages((prev) => [
        ...prev,
        {
          role: 'bot',
          text: answer,
          confidence,
          groundedIn,
          fallback: fallbackTriggered,
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'bot',
          text: 'Unable to connect to campus AI service. Please check your backend connection.',
          confidence: 0,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 9999 }}>
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          className="btn-primary"
          style={{
            borderRadius: '50px',
            padding: '14px 24px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            boxShadow: '0 10px 30px rgba(99, 102, 241, 0.45)',
          }}
        >
          <Bot size={22} color="#ffffff" />
          <span style={{ fontFamily: 'var(--font-heading)', fontWeight: '700' }}>Ask Campus AI</span>
        </button>
      ) : (
        <div
          className="glass-panel animate-fade-in"
          style={{
            width: '400px',
            height: '540px',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 25px rgba(99, 102, 241, 0.3)',
            borderColor: 'rgba(99, 102, 241, 0.3)',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '18px 20px',
              background: 'linear-gradient(135deg, #4f46e5 0%, #06b6d4 100%)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(255, 255, 255, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Bot size={22} color="#ffffff" />
              </div>
              <div>
                <h4 style={{ color: '#ffffff', fontSize: '15px', fontWeight: '800', margin: 0 }}>Campus AI Assistant</h4>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#34d399' }} />
                  <span style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.95)' }}>pgvector Grounded RAG</span>
                </div>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              style={{ background: 'rgba(255, 255, 255, 0.15)', border: 'none', color: '#ffffff', borderRadius: '50%', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
            >
              <X size={16} />
            </button>
          </div>

          {/* Messages Container */}
          <div
            style={{
              flex: 1,
              padding: '18px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              background: 'rgba(15, 22, 41, 0.4)',
            }}
          >
            {messages.map((m, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%',
                  background: m.role === 'user' ? 'linear-gradient(135deg, #6366f1, #4f46e5)' : m.fallback ? 'rgba(244, 63, 94, 0.12)' : 'rgba(30, 41, 67, 0.85)',
                  border: m.fallback ? '1px solid rgba(244, 63, 94, 0.3)' : '1px solid var(--border)',
                  color: '#ffffff',
                  padding: '12px 16px',
                  borderRadius: m.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                  fontSize: '13px',
                  lineHeight: '1.5',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                }}
              >
                <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{m.text}</p>
                
                {m.fallback && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '8px', paddingTop: '6px', borderTop: '1px solid rgba(244, 63, 94, 0.2)', fontSize: '11px', color: '#fb7185', fontWeight: '600' }}>
                    <ShieldAlert size={13} />
                    <span>Low Confidence Fallback Triggered</span>
                  </div>
                )}
                
                {m.groundedIn && m.groundedIn.length > 0 && (
                  <div style={{ marginTop: '8px', paddingTop: '6px', borderTop: '1px solid rgba(255, 255, 255, 0.08)', fontSize: '10px', color: 'var(--accent-cyan)' }}>
                    <span>📍 Grounded Source: {m.groundedIn[0].title}</span>
                  </div>
                )}
              </div>
            ))}
            
            {loading && (
              <div style={{ alignSelf: 'flex-start', color: 'var(--text-secondary)', fontSize: '12px', background: 'rgba(30, 41, 67, 0.6)', padding: '10px 14px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                🔍 Querying pgvector knowledge base...
              </div>
            )}
          </div>

          {/* Quick Prompts */}
          <div style={{ padding: '10px 16px', background: 'rgba(9, 13, 22, 0.8)', borderTop: '1px solid var(--border)', display: 'flex', gap: '6px', overflowX: 'auto' }}>
            <button
              onClick={() => setInput('What is the attendance criteria policy?')}
              className="btn-secondary"
              style={{ fontSize: '11px', padding: '5px 10px', borderRadius: '16px', whiteSpace: 'nowrap' }}
            >
              Attendance Policy
            </button>
            <button
              onClick={() => setInput('When is the fee due date?')}
              className="btn-secondary"
              style={{ fontSize: '11px', padding: '5px 10px', borderRadius: '16px', whiteSpace: 'nowrap' }}
            >
              Fee Due Date
            </button>
            <button
              onClick={() => setInput('What is the hostel gate closing time?')}
              className="btn-secondary"
              style={{ fontSize: '11px', padding: '5px 10px', borderRadius: '16px', whiteSpace: 'nowrap' }}
            >
              Hostel Rules
            </button>
          </div>

          {/* Input Form */}
          <form onSubmit={handleSend} style={{ padding: '12px 16px', background: 'rgba(15, 22, 41, 0.95)', borderTop: '1px solid var(--border)', display: 'flex', gap: '8px' }}>
            <input
              type="text"
              className="input-field"
              placeholder="Ask institution question..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="btn-primary" style={{ padding: '10px 16px', borderRadius: '10px' }}>
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
