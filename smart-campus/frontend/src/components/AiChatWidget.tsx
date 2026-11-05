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
            boxShadow: '0 4px 14px rgba(37, 99, 235, 0.25)',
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
            background: '#ffffff',
            boxShadow: '0 12px 30px rgba(0, 0, 0, 0.12)',
            borderColor: '#e2e8f0',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '18px 20px',
              background: 'linear-gradient(135deg, #1e40af 0%, #2563eb 100%)',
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
              background: '#f8fafc',
            }}
          >
            {messages.map((m, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%',
                  background: m.role === 'user' ? 'linear-gradient(135deg, #2563eb, #1d4ed8)' : m.fallback ? '#fef2f2' : '#ffffff',
                  border: m.fallback ? '1px solid #fecdd3' : '1px solid #e2e8f0',
                  color: m.role === 'user' ? '#ffffff' : m.fallback ? '#9f1239' : '#0f172a',
                  padding: '12px 16px',
                  borderRadius: m.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                  fontSize: '13px',
                  lineHeight: '1.5',
                  boxShadow: '0 2px 4px rgba(0, 0, 0, 0.04)',
                }}
              >
                <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{m.text}</p>
                
                {m.fallback && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '8px', paddingTop: '6px', borderTop: '1px solid #fecdd3', fontSize: '11px', color: '#9f1239', fontWeight: '600' }}>
                    <ShieldAlert size={13} />
                    <span>Low Confidence Fallback Triggered</span>
                  </div>
                )}
                
                {m.groundedIn && m.groundedIn.length > 0 && (
                  <div style={{ marginTop: '8px', paddingTop: '6px', borderTop: '1px solid #e2e8f0', fontSize: '10px', color: '#0284c7' }}>
                    <span>📍 Grounded Source: {m.groundedIn[0].title}</span>
                  </div>
                )}
              </div>
            ))}
            
            {loading && (
              <div style={{ alignSelf: 'flex-start', color: '#475569', fontSize: '12px', background: '#ffffff', padding: '10px 14px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                🔍 Querying pgvector knowledge base...
              </div>
            )}
          </div>

          {/* Quick Prompts */}
          <div style={{ padding: '10px 16px', background: '#ffffff', borderTop: '1px solid #e2e8f0', display: 'flex', gap: '6px', overflowX: 'auto' }}>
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
          <form onSubmit={handleSend} style={{ padding: '12px 16px', background: '#ffffff', borderTop: '1px solid #e2e8f0', display: 'flex', gap: '8px' }}>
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
