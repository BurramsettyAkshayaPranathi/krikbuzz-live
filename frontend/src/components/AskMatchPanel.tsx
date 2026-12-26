import React, { useState } from 'react';
import { Sparkles, Mic, MicOff, Send, ShieldCheck, AlertTriangle } from 'lucide-react';
import { askApi, extractErrorMessage } from '../services/api';
import type { AskResponse } from '../types';

const SUGGESTIONS = [
  'Who is the top scorer?',
  'What is the current run rate?',
  'Tell me about the last over',
  'Who is the top bowler?',
  'How many sixes and fours?',
];

interface Entry {
  question: string;
  response: AskResponse;
}

export const AskMatchPanel: React.FC<{ matchId: string }> = ({ matchId }) => {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<Entry[]>([]);
  const [listening, setListening] = useState(false);

  const submitQuestion = async (qText: string) => {
    const trimmed = qText.trim();
    if (!trimmed) return;
    setError(null);
    setLoading(true);
    try {
      const response = await askApi.ask(matchId, trimmed);
      setHistory((prev) => [{ question: trimmed, response }, ...prev.slice(0, 7)]);
      setQuestion('');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to query match analyst.'));
    } finally {
      setLoading(false);
    }
  };

  const handleVoice = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: { 0: { 0: { transcript: string } } } }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: { 0: { 0: { transcript: string } } } }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Voice input is not supported in this browser.');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setQuestion(transcript);
      void submitQuestion(transcript);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  return (
    <div className="panel-surface overflow-hidden">
      <div className="flex items-center justify-between border-b border-stadium-800 bg-stadium-850/70 px-5 py-3">
        <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold uppercase tracking-wide text-white">
          <Sparkles className="h-4 w-4 text-volt-400" aria-hidden="true" />
          Ask the Match AI
        </h2>
        <span className="inline-flex items-center gap-1 rounded-md bg-teal-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-teal-300">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Verified Facts Only
        </span>
      </div>

      <div className="space-y-3 p-4">
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => submitQuestion(s)}
              disabled={loading}
              className="rounded-lg border border-stadium-700 bg-stadium-950 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-volt-400/50 hover:text-volt-300"
            >
              {s}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitQuestion(question);
          }}
          className="flex gap-2"
        >
          <label htmlFor="ask-input" className="sr-only">Ask a question about the match</label>
          <input
            id="ask-input"
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about scores, top scorer, run rate, wickets…"
            className="input-field py-2 text-xs"
          />
          <button
            type="button"
            onClick={handleVoice}
            className={`btn-secondary px-3 py-2 ${listening ? 'border-signal-wicket text-rose-300' : ''}`}
            aria-label="Ask using voice"
            title="Voice input"
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
          <button type="submit" disabled={loading || !question.trim()} className="btn-primary px-3.5 py-2" aria-label="Submit question">
            <Send className="h-4 w-4" />
          </button>
        </form>

        {error && (
          <div role="alert" className="rounded-xl border border-signal-wicket/40 bg-signal-wicket/10 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div className="max-h-72 space-y-2.5 overflow-y-auto">
          {history.map((item, idx) => (
            <div key={idx} className="rounded-xl border border-stadium-800 bg-stadium-950/85 p-3.5 text-xs">
              <div className="font-semibold text-white">Q: {item.question}</div>
              <div
                className={`mt-2 flex items-start gap-2 ${
                  item.response.refused ? 'text-amber-200' : 'text-teal-100'
                }`}
              >
                {item.response.refused ? (
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                ) : (
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-volt-400" />
                )}
                <div className="space-y-1">
                  <p className="leading-relaxed">{item.response.answer}</p>
                  <div className="flex flex-wrap gap-1.5 font-mono text-[10px] text-slate-500">
                    <span>source: {item.response.source}</span>
                    {item.response.factsUsed.length > 0 && (
                      <span>· facts: {item.response.factsUsed.join(', ')}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
