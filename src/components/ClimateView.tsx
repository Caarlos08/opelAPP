import {Fan, Flame, Minus, Plus, Snowflake, Trash2, Wind} from 'lucide-react';
import {useState} from 'react';
import {DAY_LABELS} from '../data/seedData';
import {VEHICLE_IMAGES, type ClimateSchedule, type VehicleState} from '../types';

interface ClimateViewProps {
  state: VehicleState;
  onToggleClimate: () => void;
  onSetTargetTemp: (temp: number) => void;
  onToggleDefrost: () => void;
  onToggleHeatedSeats: () => void;
  onToggleHeatedWheel: () => void;
  onToggleSchedule: (id: string) => void;
  onAddSchedule: (schedule: Omit<ClimateSchedule, 'id'>) => void;
  onDeleteSchedule: (id: string) => void;
}

export function ClimateView({
  state,
  onToggleClimate,
  onSetTargetTemp,
  onToggleDefrost,
  onToggleHeatedSeats,
  onToggleHeatedWheel,
  onToggleSchedule,
  onAddSchedule,
  onDeleteSchedule,
}: ClimateViewProps) {
  const [imgError, setImgError] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [time, setTime] = useState('08:00');
  const [temp, setTemp] = useState(21);
  const [defrost, setDefrost] = useState(true);
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4]);

  const isHeating = state.targetTempC > state.cabinTempC;

  const toggleDay = (d: number) => {
    setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || days.length === 0) return;
    onAddSchedule({name: name.trim(), time, targetTemp: temp, defrost, days, enabled: true});
    setName('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-white">
          Clima
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Interior {state.cabinTempC}°C · Exterior {state.outsideTempC}°C
        </p>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6 relative rounded-[28px] overflow-hidden min-h-[260px] lg:min-h-[400px] border border-black/[0.06] dark:border-white/[0.07] bg-[#0B0C10] flex flex-col justify-between group">
          {!imgError ? (
            <img
              src={VEHICLE_IMAGES.cabin}
              alt="Interior Opel Frontera GS"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#1C1410] to-[#08090B] flex items-center justify-center">
              <Fan className="h-14 w-14 text-[#F97316]/40" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/20" />

          <div className="relative z-10 p-6 flex items-center justify-between text-xs text-zinc-200">
            <span className="font-medium text-white">
              {state.climateActive
                ? isHeating
                  ? 'Calentando'
                  : 'Enfriando'
                : 'En espera'}
            </span>
            <span className="font-mono-num">
              {state.isPluggedIn ? 'Energía de red' : 'Batería'}
            </span>
          </div>

          <div className="relative z-10 p-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs text-zinc-300">Interior</p>
              <p className="font-mono-num text-4xl font-semibold text-white">
                {state.cabinTempC}°C
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-zinc-300">Objetivo</p>
              <p className="font-mono-num text-4xl font-semibold text-[#F97316]">
                {state.targetTempC}°C
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-[28px] bg-white dark:bg-[#111317] border border-black/[0.06] dark:border-white/[0.07] p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div>
            <p className="text-sm font-semibold text-zinc-900 dark:text-white">
              Temperatura
            </p>
            <div className="mt-5 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => onSetTargetTemp(state.targetTempC - 1)}
                aria-label="Bajar temperatura"
                className="h-14 w-14 rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-zinc-50 dark:bg-white/[0.03] flex items-center justify-center text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.07] active:scale-95 transition-all cursor-pointer"
              >
                <Minus className="h-5 w-5" />
              </button>

              <div className="text-center">
                <span className="font-mono-num text-6xl font-semibold tracking-tight text-zinc-900 dark:text-white leading-none">
                  {state.targetTempC}°
                </span>
              </div>

              <button
                type="button"
                onClick={() => onSetTargetTemp(state.targetTempC + 1)}
                aria-label="Subir temperatura"
                className="h-14 w-14 rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-zinc-50 dark:bg-white/[0.03] flex items-center justify-center text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.07] active:scale-95 transition-all cursor-pointer"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>

            <input
              type="range"
              min={16}
              max={28}
              step={1}
              value={state.targetTempC}
              onChange={(e) => onSetTargetTemp(Number(e.target.value))}
              aria-label="Selector deslizante de temperatura"
              className="ev-slider mt-6 w-full bg-zinc-200 dark:bg-white/10"
            />
            <div className="mt-2.5 flex items-center justify-between text-xs font-mono-num text-zinc-500 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1">
                <Snowflake className="h-3.5 w-3.5" /> 16°C
              </span>
              <span>22°C</span>
              <span className="inline-flex items-center gap-1">
                28°C <Flame className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={onToggleDefrost}
              className={`min-h-[60px] rounded-2xl px-3 py-2.5 text-left border transition-all duration-200 active:scale-[0.96] cursor-pointer ${
                state.defrostActive
                  ? 'bg-[#F97316] border-[#F97316] text-[#08090B]'
                  : 'bg-zinc-50 dark:bg-white/[0.03] border-black/[0.05] dark:border-white/[0.06] text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06]'
              }`}
            >
              <Wind className="h-4 w-4 mb-1.5" />
              <span className="block text-xs font-medium whitespace-nowrap">Desempañar</span>
            </button>

            <button
              type="button"
              onClick={onToggleHeatedSeats}
              className={`min-h-[60px] rounded-2xl px-3 py-2.5 text-left border transition-all duration-200 active:scale-[0.96] cursor-pointer ${
                state.heatedSeatsActive
                  ? 'bg-[#F97316] border-[#F97316] text-[#08090B]'
                  : 'bg-zinc-50 dark:bg-white/[0.03] border-black/[0.05] dark:border-white/[0.06] text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06]'
              }`}
            >
              <Flame className="h-4 w-4 mb-1.5" />
              <span className="block text-xs font-medium whitespace-nowrap">Asientos</span>
            </button>

            <button
              type="button"
              onClick={onToggleHeatedWheel}
              className={`min-h-[60px] rounded-2xl px-3 py-2.5 text-left border transition-all duration-200 active:scale-[0.96] cursor-pointer ${
                state.heatedWheelActive
                  ? 'bg-[#F97316] border-[#F97316] text-[#08090B]'
                  : 'bg-zinc-50 dark:bg-white/[0.03] border-black/[0.05] dark:border-white/[0.06] text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06]'
              }`}
            >
              <Fan className="h-4 w-4 mb-1.5" />
              <span className="block text-xs font-medium whitespace-nowrap">Volante</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleClimate}
            className={`w-full min-h-[50px] rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.97] whitespace-nowrap cursor-pointer ${
              state.climateActive
                ? 'bg-zinc-900 dark:bg-white text-white dark:text-[#08090B] hover:opacity-90'
                : 'bg-[#F97316] text-[#08090B] hover:bg-[#FB923C]'
            }`}
          >
            <Fan className={`h-4 w-4 ${state.climateActive ? 'rotate-90 transition-transform duration-500' : ''}`} />
            {state.climateActive ? 'Detener clima' : `Preclimatizar a ${state.targetTempC}°C`}
          </button>
        </div>
      </section>

      <section className="rounded-[28px] bg-white dark:bg-[#111317] border border-black/[0.06] dark:border-white/[0.07] p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-white/[0.06]">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
            Salidas programadas
          </h2>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="min-h-[38px] px-3.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-[#08090B] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Añadir
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleAdd}
            className="py-5 border-b border-zinc-100 dark:border-white/[0.06] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end animate-panel-enter"
          >
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                Nombre
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Mañanas"
                className="w-full min-h-[42px] rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.04] px-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F97316]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                  Hora
                </label>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.04] px-2.5 text-sm font-mono-num text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F97316]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                  Grados
                </label>
                <input
                  type="number"
                  min={16}
                  max={28}
                  value={temp}
                  onChange={(e) => setTemp(Number(e.target.value))}
                  className="w-full min-h-[42px] rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.04] px-2.5 text-sm font-mono-num text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F97316]"
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-1">
                {DAY_LABELS.map((l, idx) => (
                  <button
                    key={l + idx}
                    type="button"
                    onClick={() => toggleDay(idx)}
                    className={`h-8 w-8 rounded-lg text-xs font-semibold cursor-pointer ${
                      days.includes(idx)
                        ? 'bg-[#F97316] text-[#08090B]'
                        : 'bg-zinc-100 dark:bg-white/[0.06] text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={defrost}
                  onChange={(e) => setDefrost(e.target.checked)}
                  className="accent-[#F97316] h-4 w-4"
                />
                Desempañar parabrisas
              </label>
            </div>
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-[#F97316] text-[#08090B] text-xs font-semibold hover:bg-[#FB923C] transition-colors cursor-pointer"
            >
              Guardar
            </button>
          </form>
        )}

        <div className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
          {state.climateSchedules.map((sch) => (
            <div key={sch.id} className="py-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-medium text-zinc-900 dark:text-white truncate">
                  {sch.name}
                </p>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 font-mono-num">
                  {sch.time} · {sch.targetTemp}°C{sch.defrost ? ' · Desempañar' : ''} ·{' '}
                  {sch.days.map((d) => DAY_LABELS[d]).join(' ')}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  role="switch"
                  aria-checked={sch.enabled}
                  aria-label={`Activar ${sch.name}`}
                  onClick={() => onToggleSchedule(sch.id)}
                  className={`relative h-7 w-12 rounded-full transition-colors duration-200 cursor-pointer ${
                    sch.enabled ? 'bg-[#F97316]' : 'bg-zinc-300 dark:bg-zinc-700'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                      sch.enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteSchedule(sch.id)}
                  aria-label={`Eliminar ${sch.name}`}
                  className="h-9 w-9 flex items-center justify-center rounded-xl text-zinc-400 hover:text-[#DC2626] hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
