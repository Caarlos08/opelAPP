import {
  BatteryCharging,
  Check,
  ChevronRight,
  Copy,
  Fan,
  Lightbulb,
  Lock,
  MapPin,
  PlugZap,
  Unlock,
  Volume2,
  Zap,
} from 'lucide-react';
import {useState} from 'react';
import {DAY_LABELS} from '../data/seedData';
import {formatDuration, formatTimeAgo} from '../hooks/useVehicleState';
import {VEHICLE_IMAGES, type BatteryVariant, type TabId, type VehicleState} from '../types';

interface OverviewViewProps {
  state: VehicleState;
  variant: BatteryVariant;
  estimatedRangeKm: number;
  minutesToLimit: number;
  onNavigate: (tab: TabId) => void;
  onToggleLock: () => void;
  onToggleClimate: () => void;
  onToggleCharging: () => void;
  onLights: () => void;
  onHorn: () => void;
  onToggleChargeSchedule: (id: string) => void;
  onToggleClimateSchedule: (id: string) => void;
}

export function OverviewView({
  state,
  variant,
  estimatedRangeKm,
  minutesToLimit,
  onNavigate,
  onToggleLock,
  onToggleClimate,
  onToggleCharging,
  onLights,
  onHorn,
  onToggleChargeSchedule,
  onToggleClimateSchedule,
}: OverviewViewProps) {
  const [heroError, setHeroError] = useState(false);
  const [copiedCoords, setCopiedCoords] = useState(false);

  const nextCharge = state.chargeSchedules.find((s) => s.enabled) ?? state.chargeSchedules[0];
  const nextClimate = state.climateSchedules.find((s) => s.enabled) ?? state.climateSchedules[0];

  const statusText = state.isCharging
    ? `Cargando · ${state.chargePowerKw.toFixed(1).replace('.', ',')} kW`
    : state.isPluggedIn
      ? 'En pausa · Cable conectado'
      : 'Listo para salir';

  const handleCopyLocation = () => {
    const coords = `${state.lastLocation.lat.toFixed(4)}, ${state.lastLocation.lng.toFixed(4)}`;
    navigator.clipboard?.writeText(coords).catch(() => {});
    setCopiedCoords(true);
    window.setTimeout(() => setCopiedCoords(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Minimalist Hero Showcase + Instant Controls */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Studio Orange GS Hero */}
        <div className="lg:col-span-8 relative rounded-[28px] overflow-hidden bg-[#0A0B0E] min-h-[320px] sm:min-h-[390px] lg:min-h-[450px] flex flex-col justify-between border border-black/[0.06] dark:border-white/[0.07] group">
          {!heroError ? (
            <img
              src={VEHICLE_IMAGES.hero}
              alt={`${state.vehicleName} ${state.trim}`}
              referrerPolicy="no-referrer"
              onError={() => setHeroError(true)}
              className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.02]"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#1C1410] via-[#0E0F13] to-[#08090B] flex items-center justify-center">
              <Zap className="h-16 w-16 text-[#F97316]/40" />
            </div>
          )}

          {/* Subtle measured scrims */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/20 to-black/30 pointer-events-none" />

          {/* Quiet top vehicle line */}
          <div className="relative z-10 p-6 sm:p-8 flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                {state.vehicleName}
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-zinc-300 flex flex-wrap items-center gap-x-2">
                <span>{state.trim}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{state.plate}</span>
                <span aria-hidden="true">·</span>
                <span>{formatTimeAgo(state.lastSyncedAt)}</span>
              </p>
            </div>
            <span className="text-xs font-medium text-zinc-200 whitespace-nowrap shrink-0">
              {state.isLocked ? 'Cerrado' : 'Abierto'}
            </span>
          </div>

          {/* Dominant minimalist telemetry */}
          <div className="relative z-10 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
            <div className="flex items-baseline gap-6">
              <div>
                <p className="text-xs text-zinc-300 mb-0.5">Batería</p>
                <p className="font-mono-num text-5xl sm:text-6xl font-semibold tracking-tight text-white leading-none">
                  {state.batteryPercent}
                  <span className="text-2xl sm:text-3xl text-[#F97316] ml-0.5">%</span>
                </p>
              </div>
              <div className="h-10 w-px bg-white/20 self-center" aria-hidden="true" />
              <div>
                <p className="text-xs text-zinc-300 mb-0.5">Autonomía</p>
                <p className="font-mono-num text-3xl sm:text-4xl font-medium tracking-tight text-white leading-none">
                  {estimatedRangeKm}
                  <span className="text-base font-normal text-zinc-300 ml-1">km</span>
                </p>
              </div>
            </div>

            <div className="text-xs sm:text-sm sm:text-right">
              <p className="font-medium text-white">{statusText}</p>
              <p className="mt-0.5 text-zinc-300 font-mono-num">
                {state.isCharging
                  ? `${formatDuration(minutesToLimit)} para el ${state.chargeLimitPercent}%`
                  : `Límite ${state.chargeLimitPercent}% · ${variant.chemistry}`}
              </p>
            </div>
          </div>
        </div>

        {/* Minimalist Control Surface */}
        <div className="lg:col-span-4 rounded-[28px] bg-white dark:bg-[#111317] border border-black/[0.06] dark:border-white/[0.07] p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
                Control rápido
              </h2>
              <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-num">
                {state.cabinTempC}°C ext. {state.outsideTempC}°
              </span>
            </div>

            {/* Ultra-sleek battery bar */}
            <div className="relative h-2 w-full rounded-full bg-zinc-100 dark:bg-white/[0.07] overflow-hidden">
              <div
                className={`h-full rounded-full transition-transform duration-500 ease-out origin-left ${
                  state.isCharging
                    ? 'bg-[#16A34A]'
                    : state.batteryPercent <= 20
                      ? 'bg-[#DC2626]'
                      : 'bg-[#F97316]'
                }`}
                style={{transform: `scaleX(${state.batteryPercent / 100})`}}
              />
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-zinc-900/70 dark:bg-white/70"
                style={{left: `${state.chargeLimitPercent}%`}}
                aria-hidden="true"
              />
            </div>
          </div>

          {/* 2x2 Tactile Controls */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onToggleLock}
              className={`min-h-[78px] rounded-2xl p-4 text-left transition-all duration-200 active:scale-[0.96] flex flex-col justify-between cursor-pointer border ${
                state.isLocked
                  ? 'bg-zinc-50 dark:bg-white/[0.03] border-black/[0.05] dark:border-white/[0.06] text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06]'
                  : 'bg-[#DC2626]/10 border-[#DC2626]/35 text-[#B91C1C] dark:text-[#FCA5A5]'
              }`}
            >
              {state.isLocked ? (
                <Lock className="h-5 w-5 text-[#16A34A]" />
              ) : (
                <Unlock className="h-5 w-5 text-[#DC2626]" />
              )}
              <span className="text-sm font-medium whitespace-nowrap">
                {state.isLocked ? 'Cerrado' : 'Abierto'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleClimate}
              className={`min-h-[78px] rounded-2xl p-4 text-left transition-all duration-200 active:scale-[0.96] flex flex-col justify-between cursor-pointer border ${
                state.climateActive
                  ? 'bg-[#F97316] border-[#F97316] text-[#08090B]'
                  : 'bg-zinc-50 dark:bg-white/[0.03] border-black/[0.05] dark:border-white/[0.06] text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06]'
              }`}
            >
              <Fan
                className={`h-5 w-5 transition-transform duration-500 ${
                  state.climateActive ? 'text-[#08090B] rotate-90' : 'text-[#C2410C] dark:text-[#F97316]'
                }`}
              />
              <span className="text-sm font-medium whitespace-nowrap">
                {state.climateActive ? `${state.targetTempC}°C activo` : 'Climatizar'}
              </span>
            </button>

            <button
              type="button"
              onClick={onLights}
              className="min-h-[74px] rounded-2xl p-4 text-left transition-all duration-200 active:scale-[0.96] flex flex-col justify-between cursor-pointer bg-zinc-50 dark:bg-white/[0.03] border border-black/[0.05] dark:border-white/[0.06] text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
            >
              <Lightbulb className="h-5 w-5 text-zinc-500 dark:text-zinc-300" />
              <span className="text-sm font-medium whitespace-nowrap">Luces</span>
            </button>

            <button
              type="button"
              onClick={onHorn}
              className="min-h-[74px] rounded-2xl p-4 text-left transition-all duration-200 active:scale-[0.96] flex flex-col justify-between cursor-pointer bg-zinc-50 dark:bg-white/[0.03] border border-black/[0.05] dark:border-white/[0.06] text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
            >
              <Volume2 className="h-5 w-5 text-zinc-500 dark:text-zinc-300" />
              <span className="text-sm font-medium whitespace-nowrap">Claxon</span>
            </button>
          </div>

          {/* Primary Charge CTA */}
          <button
            type="button"
            onClick={onToggleCharging}
            className={`w-full min-h-[50px] rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.97] whitespace-nowrap cursor-pointer ${
              state.isCharging
                ? 'bg-zinc-900 dark:bg-white text-white dark:text-[#08090B] hover:opacity-90'
                : 'bg-[#F97316] text-[#08090B] hover:bg-[#FB923C]'
            }`}
          >
            {state.isCharging ? (
              <>
                <BatteryCharging className="h-4 w-4 shrink-0" />
                Detener carga
              </>
            ) : (
              <>
                <PlugZap className="h-4 w-4 shrink-0" />
                Iniciar carga
              </>
            )}
          </button>
        </div>
      </section>

      {/* Quiet 3-column essentials strip (no odometer km, no cost €) */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('carga')}
          className="rounded-2xl bg-white dark:bg-[#111317] border border-black/[0.06] dark:border-white/[0.07] p-5 text-left transition-all duration-200 hover:border-[#F97316]/40 cursor-pointer flex items-center justify-between gap-4"
        >
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Límite de carga</p>
            <p className="mt-1 font-mono-num text-2xl font-semibold text-zinc-900 dark:text-white">
              {state.chargeLimitPercent}%
            </p>
          </div>
          <ChevronRight className="h-4 w-4 text-zinc-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('clima')}
          className="rounded-2xl bg-white dark:bg-[#111317] border border-black/[0.06] dark:border-white/[0.07] p-5 text-left transition-all duration-200 hover:border-[#F97316]/40 cursor-pointer flex items-center justify-between gap-4"
        >
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Climatización</p>
            <p className="mt-1 font-mono-num text-2xl font-semibold text-zinc-900 dark:text-white">
              {state.targetTempC}°C
            </p>
          </div>
          <ChevronRight className="h-4 w-4 text-zinc-400 shrink-0" />
        </button>

        <div className="rounded-2xl bg-white dark:bg-[#111317] border border-black/[0.06] dark:border-white/[0.07] p-5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#C2410C] dark:text-[#F97316] shrink-0" />
              Aparcado
            </p>
            <p className="mt-1 text-sm font-semibold text-zinc-900 dark:text-white truncate">
              {state.lastLocation.address}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyLocation}
            aria-label="Copiar coordenadas"
            className="h-10 w-10 rounded-xl bg-zinc-100 dark:bg-white/[0.05] text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-white/[0.1] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            {copiedCoords ? (
              <Check className="h-4 w-4 text-[#16A34A]" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </button>
        </div>
      </section>

      {/* Clean Minimalist Routines Row */}
      <section className="rounded-[28px] bg-white dark:bg-[#111317] border border-black/[0.06] dark:border-white/[0.07] p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-white/[0.06]">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
            Rutinas activas
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('carga')}
            className="text-xs font-medium text-[#C2410C] dark:text-[#F97316] hover:opacity-80 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            Gestionar
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-zinc-100 dark:divide-white/[0.06]">
          {nextCharge && (
            <div className="py-4 md:py-4 md:pr-6 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-medium text-zinc-900 dark:text-white truncate">
                  {nextCharge.name}
                </p>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 font-mono-num">
                  {nextCharge.startTime}–{nextCharge.endTime} · {nextCharge.targetPercent}% ·{' '}
                  {nextCharge.days.map((d) => DAY_LABELS[d]).join(' ')}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={nextCharge.enabled}
                aria-label={`Activar ${nextCharge.name}`}
                onClick={() => onToggleChargeSchedule(nextCharge.id)}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 cursor-pointer ${
                  nextCharge.enabled ? 'bg-[#F97316]' : 'bg-zinc-300 dark:bg-zinc-700'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    nextCharge.enabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          )}

          {nextClimate && (
            <div className="py-4 md:py-4 md:pl-6 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-medium text-zinc-900 dark:text-white truncate">
                  {nextClimate.name}
                </p>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 font-mono-num">
                  {nextClimate.time} · {nextClimate.targetTemp}°C ·{' '}
                  {nextClimate.days.map((d) => DAY_LABELS[d]).join(' ')}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={nextClimate.enabled}
                aria-label={`Activar ${nextClimate.name}`}
                onClick={() => onToggleClimateSchedule(nextClimate.id)}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 cursor-pointer ${
                  nextClimate.enabled ? 'bg-[#F97316]' : 'bg-zinc-300 dark:bg-zinc-700'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    nextClimate.enabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
