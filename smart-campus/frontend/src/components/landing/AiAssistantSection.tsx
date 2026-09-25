import React, { useState, useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { TiltCard } from '../ui/TiltCard';
import { Reveal } from '../ui/Reveal';

const AI_PROMPTS = [
  'Show my attendance for this week',
  'What is the minimum attendance criteria?',
  "What is the fee due date for Computer Science?",
  "What is the hostel gate closing time?",
];

function useTypingEffect(strings: string[], speed = 40, pause = 1500) {
  const [text, setText] = useState('');
  const [index, setIndex] = useState(0);

  useEffect(() => {
    let charIndex = 0;
    let timeout: ReturnType<typeof setTimeout>;
    const current = strings[index % strings.length];

    const type = () => {
      charIndex += 1;
      setText(current.slice(0, charIndex));
      if (charIndex < current.length) {
        timeout = setTimeout(type, speed);
      } else {
        timeout = setTimeout(() => {
          setIndex((i) => i + 1);
          setText('');
        }, pause);
      }
    };

    timeout = setTimeout(type, speed);
    return () => clearTimeout(timeout);
  }, [index, strings, speed, pause]);

  return text;
}

export const AiAssistantSection: React.FC = () => {
  const typed = useTypingEffect(AI_PROMPTS);
  const chips = ['Attendance Policy', 'Fee Deadlines', 'Hostel Rules', 'Exam Timetable', 'Admin Contact'];

  return (
    <section id="ai" className="cc-section" style={{ background: '#f8fafc' }}>
      <div className="cc-container">
        <Reveal>
          <span className="cc-eyebrow cc-eyebrow--center">AI Core RAG</span>
          <h2 className="cc-section-title">Ask the institution anything.</h2>
        </Reveal>

        <Reveal delay={100}>
          <TiltCard className="cc-glass cc-terminal">
            <div className="cc-terminal__bar">
              <span className="cc-terminal__dot cc-terminal__dot--red" />
              <span className="cc-terminal__dot cc-terminal__dot--gold" />
              <span className="cc-terminal__dot cc-terminal__dot--cyan" />
              <span className="cc-terminal__label">smart-ai — pgvector core engine</span>
            </div>
            <div className="cc-terminal__body">
              <span className="cc-terminal__prompt">&gt;</span>
              <span className="cc-terminal__text">{typed}</span>
              <span className="cc-terminal__cursor" />
            </div>
            <div className="cc-terminal__chips">
              {chips.map((c) => (
                <button
                  key={c}
                  className="cc-chip"
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    color: '#0f172a',
                    fontWeight: 600,
                  }}
                >
                  <Sparkles size={12} color="#2563eb" /> {c}
                </button>
              ))}
            </div>
          </TiltCard>
        </Reveal>
      </div>
    </section>
  );
};
