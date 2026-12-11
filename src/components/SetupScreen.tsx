import { useRef, useState, type FormEvent } from 'react';
import { Check, Play, User } from 'lucide-react';
import { MURPH_MODE_LIST } from '../data/workouts';
import { loadLastAthleteName } from '../lib/storage';
import type { MurphModeId } from '../types/murph';
import { EchoLogo } from './EchoLogo';

interface SetupScreenProps {
  onStart: (athleteName: string, mode: MurphModeId) => Promise<void>;
}

export function SetupScreen({ onStart }: SetupScreenProps) {
  const [name, setName] = useState<string>(() => loadLastAthleteName());
  const [selectedMode, setSelectedMode] = useState<MurphModeId>('murph_10_rounds');
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setValidationError('Informe seu nome para iniciar o cronômetro do Murph.');
      nameInputRef.current?.focus();
      return;
    }
    setValidationError(null);
    setSubmitting(true);
    try {
      await onStart(trimmed, selectedMode);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#09090B] text-[#FAFAFA]">
      <a
        href="#main-setup"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#F5C518] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#09090B]"
      >
        Pular para o conteúdo
      </a>

      {/* Athletic Identity Header */}
      <header className="scoreboard-grid border-b border-[#2A2A32] px-4 pt-5 pb-6">
        <div className="animate-plate-enter mx-auto flex w-full max-w-lg items-center gap-4">
          <EchoLogo size="lg" />
          <div className="min-w-0">
            <p
              translate="no"
              className="text-xs font-extrabold tracking-[0.18em] text-[#F5C518]"
            >
              ECHO BOX
            </p>
            <h1
              translate="no"
              className="font-display text-4xl leading-[0.95] font-extrabold tracking-tight text-white sm:text-5xl"
            >
              MURPH 2026
            </h1>
            <p className="mt-1.5 text-sm text-[#A1A1AA]">
              Informe seu nome, escolha a modalidade e dê o play.
            </p>
          </div>
        </div>
      </header>

      {/* Main Setup Form */}
      <main
        id="main-setup"
        className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pt-6 pb-32"
      >
        <form
          id="murph-setup-form"
          onSubmit={handleSubmit}
          noValidate
          className="space-y-6"
        >
          {/* Athlete Name Field */}
          <section aria-labelledby="athlete-name-label">
            <label
              id="athlete-name-label"
              htmlFor="athlete-name-input"
              className="mb-2 block text-sm font-bold text-white"
            >
              Nome do atleta
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-[#A1A1AA]"
                aria-hidden="true"
              />
              <input
                ref={nameInputRef}
                id="athlete-name-input"
                name="athleteName"
                type="text"
                autoComplete="name"
                maxLength={60}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="Ex: Isaias Silva…"
                aria-invalid={Boolean(validationError)}
                aria-describedby={validationError ? 'athlete-name-error' : undefined}
                className={`h-14 w-full rounded-2xl border-2 bg-[#141417] pr-4 pl-12 text-base font-semibold text-white placeholder-[#71717A] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] ${
                  validationError
                    ? 'border-[#F5C518]'
                    : 'border-[#2A2A32] focus-visible:border-[#F5C518]'
                }`}
              />
            </div>
            <div aria-live="polite" className="min-h-5 pt-1.5">
              {validationError ? (
                <p id="athlete-name-error" className="text-sm font-semibold text-[#F5C518]">
                  {validationError}
                </p>
              ) : null}
            </div>
          </section>

          {/* 4 Official Options from murph_2026.png */}
          <section aria-labelledby="mode-select-label">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h2
                id="mode-select-label"
                className="font-display text-2xl font-extrabold tracking-tight text-white"
              >
                Escolha sua opção
              </h2>
              <span className="text-xs font-semibold text-[#A1A1AA]">
                4 modalidades
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup">
              {MURPH_MODE_LIST.map((mode) => {
                const isSelected = selectedMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedMode(mode.id)}
                    className={`group relative flex flex-col justify-between rounded-2xl border-2 p-4 text-left transition-[border-color,background-color,transform] duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] ${
                      isSelected
                        ? 'border-[#F5C518] bg-[#1A180F]'
                        : 'border-[#2A2A32] bg-[#141417] hover:border-[#42424F] hover:bg-[#19191E]'
                    }`}
                  >
                    <div>
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          {mode.badge ? (
                            <span className="mb-1 inline-block rounded-md bg-[#F5C518] px-2 py-0.5 text-[11px] font-extrabold text-[#09090B]">
                              {mode.badge}
                            </span>
                          ) : null}
                          <h3 className="font-display text-2xl leading-tight font-extrabold text-white">
                            {mode.name}
                          </h3>
                        </div>

                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                            isSelected
                              ? 'border-[#F5C518] bg-[#F5C518] text-[#09090B]'
                              : 'border-[#3F3F4A] bg-transparent text-transparent'
                          }`}
                        >
                          <Check className="h-4 w-4 stroke-[3]" />
                        </span>
                      </div>

                      <ul
                        translate="no"
                        className="mt-2.5 space-y-1 text-sm text-[#D4D4D8]"
                      >
                        {mode.summaryLines.map((line, i) => (
                          <li key={i} className="flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                isSelected ? 'bg-[#F5C518]' : 'bg-[#52525B]'
                              }`}
                            />
                            <span className={i === 0 || i === 4 ? 'font-semibold text-white' : ''}>
                              {line}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between border-t border-[#2A2A32] pt-2.5 text-xs font-semibold text-[#A1A1AA] tabular-nums">
                      <span>{mode.totalReps} reps</span>
                      <span className={isSelected ? 'text-[#F5C518]' : ''}>
                        {mode.roundsCount ? `${mode.roundsCount} rounds` : 'Direto'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </form>
      </main>

      {/* Sticky Bottom Start Action */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-[#2A2A32] bg-[#09090B]/95 px-4 pt-3 backdrop-blur-md">
        <div className="mx-auto w-full max-w-lg">
          <button
            type="submit"
            form="murph-setup-form"
            disabled={submitting}
            className="flex h-15 w-full items-center justify-center gap-3 rounded-2xl bg-[#F5C518] px-6 font-display text-2xl font-extrabold tracking-wide text-[#09090B] transition-[background-color,transform] duration-150 hover:bg-[#FFE042] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE042] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] disabled:opacity-60"
          >
            <Play className="h-6 w-6 fill-current" aria-hidden="true" />
            <span>{submitting ? 'INICIANDO…' : 'DAR PLAY NO MURPH'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
