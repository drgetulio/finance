'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { AiTxDraft } from '@/lib/types';
import { aiParse } from '@/lib/ai';
import { useData } from '@/lib/state/data';
import { useUI } from '@/lib/state/ui';
import { formatCents, shortDate, todayISO, uid } from '@/lib/format';
import { Icon } from '@/components/ui/Icon';
import { Button } from '@/components/ui/Controls';
import { CategoryBadge } from '@/components/ui/Bits';
import { AI_UNAVAILABLE_TEXT, draftToInput } from './helpers';

interface Msg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  /** Rascunhos aguardando confirmação (card dentro da bolha) */
  txs?: AiTxDraft[];
}

const HELLO: Msg = {
  id: 'hello',
  role: 'assistant',
  text: 'Me diga o que você gastou ou recebeu — pode mandar vários de uma vez. Ex.: "almoço 54 no Fogo de Chão ontem, crédito Nubank em 2x".',
};

/** Chat com voz: descreva o lançamento e confirme os rascunhos sugeridos pela IA */
export function ChatAdd() {
  const { categories, cards, addMany } = useData();
  const { closeAdd, toast } = useUI();

  const [messages, setMessages] = useState<Msg[]>([HELLO]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [adding, setAdding] = useState(false);
  const [recording, setRecording] = useState(false);
  const [micAvailable, setMicAvailable] = useState(false);

  const recRef = useRef<{ stop(): void } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const SR =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    setMicAvailable(Boolean(SR));
    return () => recRef.current?.stop();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, typing]);

  function toggleMic() {
    if (recording) {
      recRef.current?.stop();
      return;
    }
    const SR =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.lang = 'pt-BR';
    rec.interimResults = false;
    rec.onresult = (e: any) => {
      let transcript = '';
      for (let i = 0; i < e.results.length; i++) {
        transcript += `${e.results[i][0]?.transcript ?? ''} `;
      }
      transcript = transcript.trim();
      if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onend = () => setRecording(false);
    rec.onerror = () => setRecording(false);
    recRef.current = rec;
    setRecording(true);
    try {
      rec.start();
    } catch {
      setRecording(false);
    }
  }

  async function send() {
    const text = input.trim();
    if (!text || typing) return;
    const history = messages
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'user' : 'assistant'}: ${m.text}`);
    setMessages((prev) => [...prev, { id: uid(), role: 'user', text }]);
    setInput('');
    setTyping(true);
    try {
      const res = await aiParse({
        text,
        history,
        categories: categories.map((c) => ({ id: c.id, name: c.name, type: c.type })),
        cards: cards.map((c) => ({ id: c.id, name: c.name })),
        today: todayISO(),
      });
      if (res.ok && res.txs && res.txs.length > 0) {
        const n = res.txs.length;
        setMessages((prev) => [
          ...prev,
          {
            id: uid(),
            role: 'assistant',
            text:
              res.reply ||
              (n === 1
                ? 'Encontrei este lançamento. Posso adicionar?'
                : `Encontrei ${n} lançamentos. Posso adicionar?`),
            txs: res.txs,
          },
        ]);
      } else if (res.ok && res.reply) {
        setMessages((prev) => [...prev, { id: uid(), role: 'assistant', text: res.reply! }]);
      } else if (res.error === 'no_key') {
        setMessages((prev) => [
          ...prev,
          { id: uid(), role: 'assistant', text: AI_UNAVAILABLE_TEXT },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: uid(),
            role: 'assistant',
            text: 'Não consegui entender agora. Pode escrever de outro jeito? Ex.: "mercado 230 hoje no débito".',
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: uid(),
          role: 'assistant',
          text: 'Algo deu errado ao falar com a IA. Tente de novo em instantes.',
        },
      ]);
    } finally {
      setTyping(false);
    }
  }

  async function confirmTxs(msg: Msg) {
    if (!msg.txs || adding) return;
    setAdding(true);
    try {
      const inputs = msg.txs.map((d) => draftToInput(d, 'chat'));
      await addMany(inputs);
      toast(`${inputs.length} lançamento(s) adicionados`);
      closeAdd();
    } catch {
      toast('Não foi possível adicionar');
      setAdding(false);
    }
  }

  function discard(id: string) {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, txs: undefined } : m)));
  }

  return (
    <div className="flex h-[calc(94dvh-120px)] flex-col">
      <div className="no-scrollbar flex-1 space-y-3 overflow-y-auto pb-3 pt-1">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[15px] leading-snug ${
                m.role === 'user'
                  ? 'rounded-br-md bg-tint text-white'
                  : 'rounded-bl-md bg-card shadow-card'
              }`}
            >
              <div>{m.text}</div>
              {m.txs && (
                <div className="mt-3 space-y-2.5 border-t border-sep pt-3">
                  {m.txs.map((d, i) => {
                    const cat = categories.find((c) => c.id === d.categoryId) ?? null;
                    return (
                      <div key={i} className="flex items-center gap-2.5">
                        <CategoryBadge category={cat} size={32} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[14px] font-medium">{d.description}</div>
                          <div className="text-[12px] text-label2">
                            {shortDate(d.date)}
                            {d.installments > 1 ? ` · ${d.installments}x` : ''}
                          </div>
                        </div>
                        <div
                          className={`tnum shrink-0 text-[14px] font-semibold ${
                            d.type === 'income' ? 'text-green' : ''
                          }`}
                        >
                          {d.type === 'income' ? '+' : '−'}
                          {formatCents(d.amount)}
                        </div>
                      </div>
                    );
                  })}
                  <div className="flex gap-2 pt-1">
                    <Button
                      onClick={() => confirmTxs(m)}
                      loading={adding}
                      className="!h-[42px] !text-[15px]"
                    >
                      Adicionar tudo
                    </Button>
                    <Button
                      variant="gray"
                      onClick={() => discard(m.id)}
                      disabled={adding}
                      className="!h-[42px] !text-[15px]"
                    >
                      Descartar
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
        {typing && (
          <div className="flex justify-start">
            <div className="animate-pulse rounded-2xl rounded-bl-md bg-card px-3.5 py-2.5 text-[15px] text-label2 shadow-card">
              digitando…
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="flex shrink-0 items-center gap-2 border-t border-sep pb-1 pt-3">
        {micAvailable && (
          <button
            type="button"
            onClick={toggleMic}
            aria-label={recording ? 'Parar gravação' : 'Falar'}
            className={`press flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
              recording ? 'bg-red-soft animate-pulse text-red' : 'bg-fill text-label2'
            }`}
          >
            <Icon name="mic" size={20} />
          </button>
        )}
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) void send();
          }}
          placeholder={recording ? 'Ouvindo…' : 'Descreva o lançamento…'}
          aria-label="Mensagem"
          className="h-10 min-w-0 flex-1 rounded-full bg-fill px-4 text-[16px] placeholder:text-label3"
        />
        <button
          type="button"
          onClick={() => void send()}
          disabled={!input.trim() || typing}
          aria-label="Enviar"
          className="press flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-tint text-white disabled:opacity-40"
        >
          <Icon name="upload" size={18} strokeWidth={2.2} />
        </button>
      </div>
    </div>
  );
}
