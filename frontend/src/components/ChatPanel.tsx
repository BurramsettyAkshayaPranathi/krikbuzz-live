import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Send, ShieldAlert } from 'lucide-react';
import axios from 'axios';
import { chatApi, extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { ChatMessageDto } from '../types';
import { formatTime } from '../utils/format';

interface Props {
  matchId: string;
  messages: ChatMessageDto[];
  onSent: (msg: ChatMessageDto) => void;
}

export const ChatPanel: React.FC<Props> = ({ matchId, messages, onSent }) => {
  const { user } = useAuth();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'blocked' | 'rate' | 'error'; text: string } | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    setFeedback(null);
    setSending(true);
    try {
      const saved = await chatApi.send(matchId, trimmed);
      setText('');
      onSent(saved);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 422) {
        setFeedback({ kind: 'blocked', text: extractErrorMessage(err, 'Message blocked by AI moderation.') });
      } else if (axios.isAxiosError(err) && err.response?.status === 429) {
        setFeedback({ kind: 'rate', text: extractErrorMessage(err, 'Rate limit exceeded (5 msgs / 10s).') });
      } else {
        setFeedback({ kind: 'error', text: extractErrorMessage(err, 'Could not send message.') });
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="panel-surface flex flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-stadium-800 bg-stadium-850/70 px-4 py-3">
        <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold uppercase tracking-wide text-white">
          <MessageSquare className="h-4 w-4 text-teal-300" aria-hidden="true" />
          Fan Arena Chat
        </h2>
        <span className="font-mono text-[10px] text-slate-400">AI Mod · 5/10s</span>
      </div>

      <div className="h-72 space-y-2.5 overflow-y-auto p-4" role="log" aria-live="polite" aria-label="Fan chat messages">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-center text-xs text-slate-500">
            No messages yet. Kick off the match conversation!
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="rounded-xl border border-stadium-800 bg-stadium-950/80 px-3 py-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-teal-300">{m.username}</span>
                <span className="font-mono text-[10px] text-slate-500">{formatTime(m.createdAt)}</span>
              </div>
              <p className="mt-0.5 break-words text-xs leading-relaxed text-slate-200">{m.text}</p>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-stadium-800 bg-stadium-950/60 p-3">
        {feedback && (
          <div
            role="alert"
            className={`mb-2 flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
              feedback.kind === 'blocked'
                ? 'border-signal-wicket/50 bg-signal-wicket/10 text-rose-200'
                : 'border-signal-warn/50 bg-signal-warn/10 text-amber-200'
            }`}
          >
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{feedback.text}</span>
          </div>
        )}

        {user ? (
          <form onSubmit={handleSubmit} className="flex gap-2">
            <label htmlFor="chat-input" className="sr-only">Chat message</label>
            <input
              id="chat-input"
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="React to the match…"
              maxLength={400}
              className="input-field py-2 text-xs"
            />
            <button type="submit" disabled={sending || !text.trim()} className="btn-primary px-3 py-2" aria-label="Send message">
              <Send className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span>Sign in to join the moderated chat.</span>
            <Link to="/login" className="font-semibold text-volt-400 hover:text-volt-300">Log in →</Link>
          </div>
        )}
      </div>
    </div>
  );
};
