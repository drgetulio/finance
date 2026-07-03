'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { SupabaseClient } from '@supabase/supabase-js';
import { cloudEnabled, getSupabase } from '@/lib/supabase';
import { Button, SegmentedControl } from '@/components/ui/Controls';

/* ===== Tipos e helpers ===== */

const PENDING_KEY = 'gastos.pendingHousehold';

type Tab = 'signin' | 'signup';
type HouseAction = 'create' | 'join';
type Step = 'form' | 'setup' | 'confirm';

interface PendingHousehold {
  action: HouseAction;
  householdName?: string;
  code?: string;
  userName: string;
}

function readPending(): PendingHousehold | null {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingHousehold>;
    if (parsed.action !== 'create' && parsed.action !== 'join') return null;
    return {
      action: parsed.action,
      householdName: typeof parsed.householdName === 'string' ? parsed.householdName : undefined,
      code: typeof parsed.code === 'string' ? parsed.code : undefined,
      userName: typeof parsed.userName === 'string' ? parsed.userName : '',
    };
  } catch {
    return null;
  }
}

function savePending(p: PendingHousehold): void {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(p));
  } catch {
    /* armazenamento indisponível — flow segue sem pendência */
  }
}

function clearPending(): void {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignora */
  }
}

function messageOf(e: unknown): string {
  if (e instanceof Error) return e.message;
  return typeof e === 'string' ? e : '';
}

/** Converte mensagens técnicas do Supabase em avisos amigáveis (pt-BR) */
function friendlyError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'E-mail ou senha incorretos';
  if (m.includes('email not confirmed')) return 'Confirme seu e-mail antes de entrar';
  if (m.includes('already registered') || m.includes('already been registered'))
    return 'Este e-mail já está cadastrado';
  if (m.includes('invalid_code')) return 'Código de convite inválido';
  if (m.includes('password should be at least'))
    return 'A senha deve ter pelo menos 6 caracteres';
  if (m.includes('valid email') || m.includes('invalid email')) return 'Digite um e-mail válido';
  if (m.includes('rate limit') || m.includes('too many'))
    return 'Muitas tentativas. Aguarde um instante e tente de novo';
  if (m.includes('network') || m.includes('failed to fetch') || m.includes('fetch failed'))
    return 'Sem conexão. Verifique sua internet e tente de novo';
  return 'Algo deu errado. Tente novamente';
}

/** Cria ou entra numa casa via RPC (lança Error com a mensagem original em caso de falha) */
async function runHouseholdRpc(supabase: SupabaseClient, p: PendingHousehold): Promise<void> {
  if (p.action === 'create') {
    const { error } = await supabase.rpc('create_household', {
      p_household_name: (p.householdName ?? '').trim() || 'Minha casa',
      p_user_name: p.userName.trim(),
    });
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.rpc('join_household', {
      p_code: (p.code ?? '').trim().toUpperCase(),
      p_user_name: p.userName.trim(),
    });
    if (error) throw new Error(error.message);
  }
}

/* ===== Blocos visuais ===== */

function Field({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`h-[46px] w-full bg-transparent px-4 text-[16px] text-label placeholder:text-label3 ${className ?? ''}`}
    />
  );
}

function InputCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="divide-y divide-sep overflow-hidden rounded-ios bg-card shadow-card">
      {children}
    </div>
  );
}

function ErrorCard({ children }: { children: React.ReactNode }) {
  return <div className="rounded-ios-sm bg-red-soft p-3 text-[15px] text-red">{children}</div>;
}

function AppHeader({ subtitle }: { subtitle: string }) {
  return (
    <div className="flex flex-col items-center text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-[22px] bg-tint text-[40px] shadow-lg">
        <span aria-hidden>💸</span>
      </div>
      <h1 className="mt-4 text-[28px] font-bold tracking-tight">Gastos</h1>
      <p className="mt-1 text-[15px] text-label2">{subtitle}</p>
    </div>
  );
}

/** Escolha entre criar casa nova (nome) ou entrar numa existente (código de convite) */
function HouseFields({
  action,
  onAction,
  householdName,
  onHouseholdName,
  code,
  onCode,
}: {
  action: HouseAction;
  onAction: (a: HouseAction) => void;
  householdName: string;
  onHouseholdName: (v: string) => void;
  code: string;
  onCode: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <SegmentedControl<HouseAction>
        options={[
          { value: 'create', label: 'Criar nova casa' },
          { value: 'join', label: 'Entrar numa casa' },
        ]}
        value={action}
        onChange={onAction}
      />
      <InputCard>
        {action === 'create' ? (
          <Field
            placeholder="Família Silva"
            value={householdName}
            onChange={(e) => onHouseholdName(e.target.value)}
            autoComplete="off"
            aria-label="Nome da casa"
          />
        ) : (
          <Field
            placeholder="Código de convite"
            value={code}
            onChange={(e) => onCode(e.target.value.toUpperCase().replace(/\s/g, '').slice(0, 10))}
            maxLength={10}
            autoCapitalize="characters"
            autoComplete="off"
            aria-label="Código de convite (10 caracteres)"
            className="tracking-[0.25em]"
          />
        )}
      </InputCard>
    </div>
  );
}

/* ===== Página ===== */

export default function LoginPage() {
  const router = useRouter();

  const [tab, setTab] = useState<Tab>('signin');
  const [step, setStep] = useState<Step>('form');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [houseAction, setHouseAction] = useState<HouseAction>('create');
  const [householdName, setHouseholdName] = useState('');
  const [code, setCode] = useState('');

  // Modo local não tem login
  useEffect(() => {
    if (!cloudEnabled) router.replace('/');
  }, [router]);
  if (!cloudEnabled) return null;

  /** ENTRAR: autentica e garante que o usuário tem profile/casa antes de navegar */
  async function handleSignIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    if (!email.trim() || !password) {
      setError('Preencha e-mail e senha');
      return;
    }
    setLoading(true);
    const supabase = getSupabase()!;
    const { data, error: err } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (err || !data.user) {
      setError(friendlyError(err?.message ?? ''));
      setLoading(false);
      return;
    }

    // Existe profile? (cadastro completo)
    const { data: profile, error: profErr } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', data.user.id)
      .maybeSingle();
    if (profErr) {
      setError(friendlyError(profErr.message));
      setLoading(false);
      return;
    }
    if (profile) {
      router.replace('/');
      return;
    }

    // Sem profile: tenta concluir a pendência salva no cadastro (confirmação de e-mail)
    const pending = readPending();
    if (pending && pending.userName.trim()) {
      try {
        await runHouseholdRpc(supabase, pending);
        clearPending();
        router.replace('/');
        return;
      } catch (e2) {
        // Deixa o usuário corrigir na etapa extra (ex.: código inválido)
        setName(pending.userName);
        setHouseAction(pending.action);
        setHouseholdName(pending.householdName ?? '');
        setCode(pending.code ?? '');
        setError(friendlyError(messageOf(e2)));
        setStep('setup');
        setLoading(false);
        return;
      }
    }

    // Sem pendência: pede nome + casa na própria página
    const metaName: unknown = data.user.user_metadata?.name;
    setName(typeof metaName === 'string' ? metaName : '');
    setStep('setup');
    setLoading(false);
  }

  /** CRIAR CONTA: signUp e, conforme haja sessão ou não, conclui a casa ou pede confirmação de e-mail */
  async function handleSignUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    if (!name.trim()) {
      setError('Digite seu nome');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Digite um e-mail válido');
      return;
    }
    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres');
      return;
    }
    if (houseAction === 'create' && !householdName.trim()) {
      setError('Digite o nome da sua casa');
      return;
    }
    if (houseAction === 'join' && code.trim().length !== 10) {
      setError('O código de convite tem 10 caracteres');
      return;
    }
    setLoading(true);
    const supabase = getSupabase()!;
    const { data, error: err } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { name: name.trim() } },
    });
    if (err) {
      setError(friendlyError(err.message));
      setLoading(false);
      return;
    }
    // Com confirmação de e-mail ativa, e-mail repetido volta como usuário "fantasma" sem identities
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      setError('Este e-mail já está cadastrado');
      setLoading(false);
      return;
    }

    const setup: PendingHousehold = {
      action: houseAction,
      householdName: houseAction === 'create' ? householdName.trim() : undefined,
      code: houseAction === 'join' ? code.trim().toUpperCase() : undefined,
      userName: name.trim(),
    };

    if (data.session) {
      // Projeto sem confirmação de e-mail: já dá para criar/entrar na casa
      try {
        await runHouseholdRpc(supabase, setup);
        clearPending();
        router.replace('/');
        return;
      } catch (e2) {
        setError(friendlyError(messageOf(e2)));
        setStep('setup');
        setLoading(false);
        return;
      }
    }

    // Projeto exige confirmação de e-mail: guarda a pendência e avisa
    savePending(setup);
    setStep('confirm');
    setLoading(false);
  }

  /** Etapa extra pós-login: nome + criar/entrar casa */
  async function handleSetup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    if (!name.trim()) {
      setError('Digite seu nome');
      return;
    }
    if (houseAction === 'create' && !householdName.trim()) {
      setError('Digite o nome da sua casa');
      return;
    }
    if (houseAction === 'join' && code.trim().length !== 10) {
      setError('O código de convite tem 10 caracteres');
      return;
    }
    setLoading(true);
    const supabase = getSupabase()!;
    try {
      await runHouseholdRpc(supabase, {
        action: houseAction,
        householdName,
        code,
        userName: name,
      });
      clearPending();
      router.replace('/');
    } catch (e2) {
      setError(friendlyError(messageOf(e2)));
      setLoading(false);
    }
  }

  /* ===== Telas ===== */

  if (step === 'confirm') {
    return (
      <main className="flex min-h-dvh flex-col justify-center px-4 py-10">
        <div className="mx-auto w-full max-w-md">
          <div className="flex flex-col items-center gap-3 rounded-ios bg-card p-8 text-center shadow-card">
            <span className="text-[56px]" aria-hidden>
              ✉️
            </span>
            <h1 className="text-[22px] font-bold tracking-tight">Confirme seu e-mail</h1>
            <p className="text-[15px] leading-relaxed text-label2">
              Enviamos um link de confirmação para{' '}
              <span className="font-semibold text-label">{email.trim()}</span>. Depois de
              confirmar, volte aqui e faça login — sua casa será{' '}
              {houseAction === 'create' ? 'criada' : 'conectada'} automaticamente.
            </p>
            <Button
              variant="plain"
              onClick={() => {
                setStep('form');
                setTab('signin');
                setError(null);
                setPassword('');
              }}
            >
              Voltar para o login
            </Button>
          </div>
        </div>
      </main>
    );
  }

  if (step === 'setup') {
    return (
      <main className="flex min-h-dvh flex-col justify-center px-4 py-10">
        <div className="mx-auto w-full max-w-md">
          <AppHeader subtitle="Falta pouco: diga seu nome e escolha sua casa" />
          <form onSubmit={handleSetup} className="mt-8 flex flex-col gap-4">
            {error && <ErrorCard>{error}</ErrorCard>}
            <InputCard>
              <Field
                placeholder="Seu nome"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                aria-label="Seu nome"
              />
            </InputCard>
            <HouseFields
              action={houseAction}
              onAction={(a) => {
                setHouseAction(a);
                setError(null);
              }}
              householdName={householdName}
              onHouseholdName={setHouseholdName}
              code={code}
              onCode={setCode}
            />
            <Button type="submit" loading={loading}>
              Concluir
            </Button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <AppHeader subtitle="Controle os gastos da sua casa" />
        <form
          onSubmit={tab === 'signin' ? handleSignIn : handleSignUp}
          className="mt-8 flex flex-col gap-4"
        >
          <SegmentedControl<Tab>
            options={[
              { value: 'signin', label: 'Entrar' },
              { value: 'signup', label: 'Criar conta' },
            ]}
            value={tab}
            onChange={(t) => {
              setTab(t);
              setError(null);
            }}
          />
          {error && <ErrorCard>{error}</ErrorCard>}

          {tab === 'signin' ? (
            <InputCard>
              <Field
                type="email"
                inputMode="email"
                autoCapitalize="none"
                autoComplete="email"
                placeholder="E-mail"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-label="E-mail"
              />
              <Field
                type="password"
                autoComplete="current-password"
                placeholder="Senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-label="Senha"
              />
            </InputCard>
          ) : (
            <>
              <InputCard>
                <Field
                  placeholder="Seu nome"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-label="Seu nome"
                />
                <Field
                  type="email"
                  inputMode="email"
                  autoCapitalize="none"
                  autoComplete="email"
                  placeholder="E-mail"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-label="E-mail"
                />
                <Field
                  type="password"
                  autoComplete="new-password"
                  placeholder="Senha (mín. 6 caracteres)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-label="Senha"
                />
              </InputCard>
              <HouseFields
                action={houseAction}
                onAction={(a) => {
                  setHouseAction(a);
                  setError(null);
                }}
                householdName={householdName}
                onHouseholdName={setHouseholdName}
                code={code}
                onCode={setCode}
              />
            </>
          )}

          <Button type="submit" loading={loading}>
            {tab === 'signin' ? 'Entrar' : 'Criar conta'}
          </Button>
        </form>
      </div>
    </main>
  );
}
