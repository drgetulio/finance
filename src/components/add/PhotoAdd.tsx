'use client';

import React, { useRef, useState } from 'react';
import type { NewTxInput } from '@/lib/types';
import { aiReceipt } from '@/lib/ai';
import { useData } from '@/lib/state/data';
import { useUI } from '@/lib/state/ui';
import { todayISO } from '@/lib/format';
import { Icon } from '@/components/ui/Icon';
import { Button, Spinner } from '@/components/ui/Controls';
import { QuickForm } from './QuickForm';
import { AiUnavailableCard, draftToInput } from './helpers';

type Step = 'pick' | 'busy' | 'review' | 'error';

const MAX_SIDE = 1400;

/** Redimensiona a imagem (máx. 1400px) e devolve JPEG base64 sem o prefixo data: */
async function fileToJpeg(file: File): Promise<{ base64: string; dataUrl: string }> {
  const sourceUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('read'));
    reader.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error('image'));
    i.src = sourceUrl;
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.drawImage(img, 0, 0, w, h);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
  const base64 = dataUrl.split(',')[1] ?? '';
  if (!base64) throw new Error('encode');
  return { base64, dataUrl };
}

/** Fluxo: foto/galeria → IA lê o comprovante → revisão no formulário */
export function PhotoAdd() {
  const { categories, cards } = useData();
  const { openAdd } = useUI();

  const [step, setStep] = useState<Step>('pick');
  const [preview, setPreview] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<NewTxInput> | null>(null);
  const [errKind, setErrKind] = useState<'no_key' | 'other'>('other');

  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const lastFileRef = useRef<File | null>(null);

  async function handleFile(file: File) {
    lastFileRef.current = file;
    try {
      const { base64, dataUrl } = await fileToJpeg(file);
      setPreview(dataUrl);
      setStep('busy');
      const res = await aiReceipt({
        imageBase64: base64,
        mediaType: 'image/jpeg',
        categories: categories.map((c) => ({ id: c.id, name: c.name, type: c.type })),
        cards: cards.map((c) => ({ id: c.id, name: c.name })),
        today: todayISO(),
      });
      if (res.ok && res.tx) {
        setDraft(draftToInput(res.tx, 'photo'));
        setStep('review');
      } else {
        setErrKind(res.error === 'no_key' ? 'no_key' : 'other');
        setStep('error');
      }
    } catch {
      setErrKind('other');
      setStep('error');
    }
  }

  function onInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) void handleFile(file);
  }

  function retry() {
    const file = lastFileRef.current;
    if (file) void handleFile(file);
    else setStep('pick');
  }

  return (
    <div className="pb-2 pt-1">
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={onInput}
      />
      <input ref={galleryRef} type="file" accept="image/*" className="hidden" onChange={onInput} />

      {step === 'pick' && (
        <div className="space-y-3">
          <p className="px-1 text-[14px] leading-snug text-label2">
            Fotografe a notinha, o cupom fiscal ou o comprovante do Pix. A IA extrai valor, data,
            estabelecimento e categoria para você revisar.
          </p>
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            className="press flex w-full items-center gap-4 rounded-ios bg-card p-4 text-left shadow-card"
          >
            <div className="bg-tint-soft flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-tint">
              <Icon name="camera" size={24} />
            </div>
            <div>
              <div className="text-[16px] font-semibold">Tirar foto</div>
              <div className="mt-0.5 text-[13px] text-label2">Abre a câmera do aparelho</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => galleryRef.current?.click()}
            className="press flex w-full items-center gap-4 rounded-ios bg-card p-4 text-left shadow-card"
          >
            <div className="bg-tint-soft flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-tint">
              <Icon name="doc" size={24} />
            </div>
            <div>
              <div className="text-[16px] font-semibold">Escolher da galeria</div>
              <div className="mt-0.5 text-[13px] text-label2">Use uma imagem já salva</div>
            </div>
          </button>
        </div>
      )}

      {step === 'busy' && (
        <div className="flex flex-col items-center gap-4 py-10">
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt="Comprovante"
              className="max-h-56 w-auto max-w-[70%] rounded-ios object-cover shadow-card"
            />
          )}
          <div className="flex items-center gap-2.5 text-label2">
            <Spinner className="text-tint" />
            <span className="text-[15px]">Lendo o comprovante…</span>
          </div>
        </div>
      )}

      {step === 'review' && draft && (
        <div className="space-y-4">
          <div className="bg-tint-soft flex items-center gap-2.5 rounded-ios-sm px-4 py-3 text-tint">
            <Icon name="sparkles" size={20} />
            <span className="text-[14px] font-medium">
              Confira os dados extraídos antes de salvar.
            </span>
          </div>
          <QuickForm initial={draft} />
        </div>
      )}

      {step === 'error' && errKind === 'no_key' && <AiUnavailableCard />}

      {step === 'error' && errKind === 'other' && (
        <div className="rounded-ios bg-card p-5 text-center shadow-card">
          <div className="text-[40px]" aria-hidden>
            📷
          </div>
          <h3 className="mt-2 text-[17px] font-semibold">Não consegui ler o comprovante</h3>
          <p className="mt-1 text-[14px] leading-snug text-label2">
            A imagem pode estar tremida ou escura, ou houve uma falha de conexão. Tente de novo com
            a nota bem iluminada.
          </p>
          <div className="mt-4 space-y-2">
            <Button variant="tinted" onClick={retry}>
              Tentar de novo
            </Button>
            <Button variant="gray" onClick={() => openAdd('form')}>
              Preencher manualmente
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
