import {BatteryCharging, PlugZap, Plus, Trash2, Zap} from 'lucide-react';
import {useState} from 'react';
import {DAY_LABELS} from '../data/seedData';
import {estimateMinutesToLimit, formatDuration} from '../hooks/useVehicleState';
import {
  VEHICLE_IMAGES,
  type BatteryVariant,
  type ChargeSchedule,
  type VehicleState,
} from '../types';

interface ChargingViewProps {
  state: VehicleState;
  variant: BatteryVariant;
  estimatedRangeKm: number;
  onToggleCharging: () => void;
  onTogglePluggedIn: () => void;
  onSetChargeLimit: (pct: number) => void;
  onSetChargePower: (kw: number) => void;
  onToggleSchedule: (id: string) => void;
  onAddSchedule: (schedule: Omit<ChargeSchedule, 'id'>) => void;
  onDeleteSchedule: (id: string) => void;
}

const POWER_PRESETS = [
  {kw: 2.3, label: '2,3 kW'},
  {kw: 7.4, label: '7,4 kW'},
  {kw: 11, label: '11 kW'},
  {kw: 100, label: '100 kW DC'},
];

export function ChargingView({
  state,
  variant,
  estimatedRangeKm,
  onToggleCharging,
  onTogglePluggedIn,
  onSetChargeLimit,
  onSetChargePower,
  onToggleSchedule,
  onAddSchedule,
  onDeleteSchedule,
}: ChargingViewProps) {
  const [imgError, setImgError] = useState(false);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newStart, setNewStart] = useState('00:30');
  const [newEnd, setNewEnd] = useState('07:00');
  const [newTarget, setNewTarget] = useState(80);
  const [newDays, setNewDays] = useState<number[]>([0, 1, 2, 3, 4]);

  const minutesRemaining = estimateMinutesToLimit(
    state.batteryPercent,
    state.chargeLimitPercent,
    variant.capacityKwh,
    state.chargePowerKw,
  );

  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const pctOffset = circumference * (1 - state.batteryPercent / 100);

  const toggleDay = (dayIdx: number) => {
    setNewDays((prev) =>
      prev.includes(dayIdx) ? prev.filter((d) => d !== dayIdx) : [...prev, dayIdx].sort(),
    );
  };

  const handleCreateSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || newDays.length === 0) return;
    onAddSchedule({
      name: newName.trim(),
      startTime: newStart,
      endTime: newEnd,
      targetPercent: newTarget,
      days: newDays,
      enabled: true,
    });
    setNewName('');
    setShowNewForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            Carga
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {variant.label} · {variant.chemistry}
          </p>
        </div>
        <button
          type="button"
          onClick={onTogglePluggedIn}
          className="self-start sm:self-auto min-h-[40px] px-4 rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#111317] text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {state.isPluggedIn ? 'Simular desconexión' : 'Simular conexión'}
        </button>
      </div>

      {/* Main split: Circular Gauge + Limit/Power Controls */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 rounded-[28px] bg-white dark:bg-[#111317] border border-black/[0.06] dark:border-white/[0.07] p-7 flex flex-col items-center justify-between gap-7">
          <div className="relative h-52 w-52 flex items-center justify-center">
            {state.isCharging && (
              <div
                className="absolute inset-4 rounded-full bg-[#16A34A]/15 blur-2xl animate-charge-glow pointer-events-none"
                aria-hidden="true"
              />
            )}
            <svg className="relative h-full w-full -rotate-90" viewBox="0 0 184 184" aria-hidden="true">
              <circle
                cx="92"
                cy="92"
                r={radius}
                fill="none"
                strokeWidth="10"
                className="stroke-zinc-100 dark:stroke-white/[0.06]"
              />
              <circle
                cx="92"
                cy="92"
                r={radius}
                fill="none"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={pctOffset}
                className={`transition-all duration-700 ease-out ${
                  state.isCharging
                    ? 'stroke-[#16A34A]'
                    : state.batteryPercent <= 20
                      ? 'stroke-[#DC2626]'
                      : 'stroke-[#F97316]'
                }`}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono-num text-5xl font-semibold text-zinc-900 dark:text-white leading-none">
                {state.batteryPercent}%
              </span>
              <span className="mt-2 text-xs text-zinc-500 dark:text-zinc-400 font-mono-num">
                {estimatedRangeKm} km
              </span>
              <span className="mt-1 text-xs font-medium text-zinc-700 dark:text-zinc-200">
                {state.isCharging
                  ? `${state.chargePowerKw.toFixed(1).replace('.', ',')} kW`
                  : state.isPluggedIn
                    ? 'En espera'
                    : 'Sin cable'}
              </span>
            </div>
          </div>

          <div className="w-full text-center space-y-1">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Tiempo estimado hasta el {state.chargeLimitPercent}%
            </p>
            <p className="font-mono-num text-xl font-semibold text-zinc-900 dark:text-white">
              {minutesRemaining > 0 ? formatDuration(minutesRemaining) : 'Objetivo alcanzado'}
            </p>
          </div>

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
                <BatteryCharging className="h-4 w-4" />
                Detener carga
              </>
            ) : (
              <>
                <PlugZap className="h-4 w-4" />
                Iniciar carga
              </>
            )}
          </button>
        </div>

        <div className="lg:col-span-7 flex flex-col gap-5">
          <div className="rounded-[28px] bg-white dark:bg-[#111317] border border-black/[0.06] dark:border-white/[0.07] p-6 space-y-6">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="charge-limit-slider"
                  className="text-base font-semibold text-zinc-900 dark:text-white"
                >
                  Límite diario
                </label>
                <span className="font-mono-num text-2xl font-semibold text-zinc-900 dark:text-white">
                  {state.chargeLimitPercent}%
                </span>
              </div>
              <input
                id="charge-limit-slider"
                type="range"
                min={50}
                max={100}
                step={5}
                value={state.chargeLimitPercent}
                onChange={(e) => onSetChargeLimit(Number(e.target.value))}
                className="ev-slider mt-4 w-full bg-zinc-200 dark:bg-white/10"
              />
              <div className="mt-2.5 flex items-center justify-between text-xs font-mono-num text-zinc-500 dark:text-zinc-400">
                <span>50%</span>
                <span>80%</span>
                <span>100%</span>
              </div>
              <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                {variant.chemistry === 'LFP'
                  ? `Recomendación LFP: carga al 100% una vez por semana para calibrar la batería (última: ${state.lastLfpCalibration}).`
                  : 'Recomendación NMC: 80% para el día a día y 100% antes de salir de ruta.'}
              </p>
            </div>

            <div className="pt-5 border-t border-zinc-100 dark:border-white/[0.06]">
              <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                Potencia del cargador
              </p>
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {POWER_PRESETS.map((preset) => {
                  const active = Math.abs(state.chargePowerKw - preset.kw) < 0.2;
                  const eta = estimateMinutesToLimit(
                    state.batteryPercent,
                    state.chargeLimitPercent,
                    variant.capacityKwh,
                    preset.kw,
                  );
                  return (
                    <button
                      key={preset.kw}
                      type="button"
                      onClick={() => onSetChargePower(preset.kw)}
                      className={`min-h-[60px] rounded-2xl px-3.5 py-2.5 text-left transition-all duration-200 active:scale-[0.97] border cursor-pointer ${
                        active
                          ? 'bg-[#F97316] border-[#F97316] text-[#08090B]'
                          : 'bg-zinc-50 dark:bg-white/[0.03] border-black/[0.05] dark:border-white/[0.06] text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <span className="block text-xs font-semibold whitespace-nowrap">
                        {preset.label}
                      </span>
                      <span
                        className={`block mt-0.5 text-xs font-mono-num ${
                          active ? 'text-[#08090B]/75' : 'text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        {eta > 0 ? formatDuration(eta) : 'Listo'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Minimalist dusk orange GS wallbox visual */}
          <div className="relative rounded-[28px] overflow-hidden min-h-[190px] flex-1 border border-black/[0.06] dark:border-white/[0.07] bg-[#0B0C10] group">
            {!imgError ? (
              <img
                src={VEHICLE_IMAGES.charging}
                alt="Opel Frontera GS naranja con techo negro cargando en pared"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-[#1C1410] to-[#08090B] flex items-center justify-center">
                <Zap className="h-10 w-10 text-[#F97316]/40" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
            <div className="relative z-10 h-full p-6 flex items-end justify-between text-xs text-zinc-200">
              <span className="font-medium text-white">
                {state.isPluggedIn ? 'Conectado al punto de carga' : 'Desconectado'}
              </span>
              <span className="font-mono-num">
                Máx. {variant.maxDcKw} kW DC
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Charge Schedules */}
      <section className="rounded-[28px] bg-white dark:bg-[#111317] border border-black/[0.06] dark:border-white/[0.07] p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-white/[0.06]">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
            Horarios programados
          </h2>
          <button
            type="button"
            onClick={() => setShowNewForm((prev) => !prev)}
            className="min-h-[38px] px-3.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-[#08090B] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Añadir
          </button>
        </div>

        {showNewForm && (
          <form
            onSubmit={handleCreateSchedule}
            className="py-5 border-b border-zinc-100 dark:border-white/[0.06] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-panel-enter"
          >
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                Nombre
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ej. Noche"
                className="w-full min-h-[42px] rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.04] px-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F97316]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                  Inicio
                </label>
                <input
                  type="time"
                  value={newStart}
                  onChange={(e) => setNewStart(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.04] px-2.5 text-sm font-mono-num text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F97316]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                  Fin
                </label>
                <input
                  type="time"
                  value={newEnd}
                  onChange={(e) => setNewEnd(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.04] px-2.5 text-sm font-mono-num text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F97316]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                Límite ({newTarget}%)
              </label>
              <input
                type="range"
                min={50}
                max={100}
                step={5}
                value={newTarget}
                onChange={(e) => setNewTarget(Number(e.target.value))}
                className="ev-slider mt-3 w-full bg-zinc-200 dark:bg-white/10"
              />
            </div>
            <div className="flex flex-col justify-between gap-2">
              <div className="flex items-center gap-1">
                {DAY_LABELS.map((label, idx) => (
                  <button
                    key={label + idx}
                    type="button"
                    onClick={() => toggleDay(idx)}
                    className={`h-8 w-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      newDays.includes(idx)
                        ? 'bg-[#F97316] text-[#08090B]'
                        : 'bg-zinc-100 dark:bg-white/[0.06] text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                className="min-h-[40px] rounded-xl bg-[#F97316] text-[#08090B] text-xs font-semibold hover:bg-[#FB923C] transition-colors cursor-pointer"
              >
                Guardar
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
          {state.chargeSchedules.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
              No hay horarios programados.
            </p>
          ) : (
            state.chargeSchedules.map((schedule) => (
              <div key={schedule.id} className="py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-900 dark:text-white truncate">
                    {schedule.name}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 font-mono-num">
                    {schedule.startTime} – {schedule.endTime} · {schedule.targetPercent}% ·{' '}
                    {schedule.days.map((d) => DAY_LABELS[d]).join(' ')}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={schedule.enabled}
                    aria-label={`Activar ${schedule.name}`}
                    onClick={() => onToggleSchedule(schedule.id)}
                    className={`relative h-7 w-12 rounded-full transition-colors duration-200 cursor-pointer ${
                      schedule.enabled ? 'bg-[#F97316]' : 'bg-zinc-300 dark:bg-zinc-700'
                    }`}
                  >
                    <span
                      className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                        schedule.enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSchedule(schedule.id)}
                    aria-label={`Eliminar ${schedule.name}`}
                    className="h-9 w-9 flex items-center justify-center rounded-xl text-zinc-400 hover:text-[#DC2626] hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
