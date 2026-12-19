import {
  BatteryCharging,
  Bell,
  BellRing,
  Check,
  Copy,
  Fan,
  Lock,
  Moon,
  PlugZap,
  RotateCcw,
  Send,
  Smartphone,
  Sun,
  Unlock,
  Wrench,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import type {PushPermissionState} from '../hooks/useNotifications';
import type {BridgeMode} from '../hooks/useVehicleState';
import {
  BATTERY_VARIANTS,
  type BatteryVariant,
  type BatteryVariantId,
  type ThemeMode,
  type TirePressures,
  type VehicleState,
  type WidgetConfig,
  type WidgetSize,
  type WidgetTheme,
} from '../types';
import {PWAInstallButton} from './PWAInstallButton';

interface WidgetAndSettingsViewProps {
  state: VehicleState;
  variant: BatteryVariant;
  estimatedRangeKm: number;
  pushPermission: PushPermissionState;
  bridgeMode: BridgeMode;
  bridgeConnected: boolean;
  onRequestPush: () => Promise<PushPermissionState>;
  onSendTestPush: () => Promise<void>;
  onToggleAlertRule: (id: string) => void;
  onToggleAlertChannel: (id: string) => void;
  onClearAlertHistory: () => void;
  onUpdateWidget: (patch: Partial<WidgetConfig>) => void;
  onToggleLock: () => void;
  onToggleClimate: () => void;
  onToggleCharging: () => void;
  onUpdateProfile: (patch: {
    vehicleName?: string;
    plate?: string;
    variantId?: BatteryVariantId;
    tirePressures?: TirePressures;
    nextServiceDate?: string;
  }) => void;
  onUpdateLocation: (address: string, zone: string) => void;
  onSetTheme: (theme: ThemeMode) => void;
  onResetDemo: () => void;
}

type SubSection = 'widget' | 'notificaciones' | 'ajustes';

export function WidgetAndSettingsView({
  state,
  variant,
  estimatedRangeKm,
  pushPermission,
  bridgeMode,
  bridgeConnected,
  onRequestPush,
  onSendTestPush,
  onToggleAlertRule,
  onToggleAlertChannel,
  onClearAlertHistory,
  onUpdateWidget,
  onToggleLock,
  onToggleClimate,
  onToggleCharging,
  onUpdateProfile,
  onUpdateLocation,
  onSetTheme,
  onResetDemo,
}: WidgetAndSettingsViewProps) {
  const [section, setSection] = useState<SubSection>('widget');
  const [copiedScript, setCopiedScript] = useState(false);

  const [nameDraft, setNameDraft] = useState(state.vehicleName);
  const [plateDraft, setPlateDraft] = useState(state.plate);
  const [addressDraft, setAddressDraft] = useState(state.lastLocation.address);
  const [zoneDraft, setZoneDraft] = useState(state.lastLocation.zone);
  const [tiresDraft, setTiresDraft] = useState<TirePressures>(state.tirePressures);

  const wc = state.widgetConfig;

  const widgetSurfaceClass = useMemo(() => {
    if (wc.theme === 'orange') return 'bg-[#F97316] text-[#08090B] border-[#EA580C]';
    if (wc.theme === 'light') return 'bg-white text-zinc-900 border-zinc-200';
    return 'bg-[#12141A] text-white border-white/10';
  }, [wc.theme]);

  const widgetMutedClass = useMemo(() => {
    if (wc.theme === 'orange') return 'text-[#08090B]/75';
    if (wc.theme === 'light') return 'text-zinc-500';
    return 'text-zinc-400';
  }, [wc.theme]);

  const widgetBtnClass = useMemo(() => {
    if (wc.theme === 'orange') return 'bg-[#08090B]/12 hover:bg-[#08090B]/20 text-[#08090B]';
    if (wc.theme === 'light') return 'bg-zinc-100 hover:bg-zinc-200 text-zinc-900';
    return 'bg-white/[0.08] hover:bg-white/[0.14] text-white';
  }, [wc.theme]);

  const iosScriptableSnippet = useMemo(() => {
    const bgHex =
      wc.theme === 'light' ? '#FFFFFF' : wc.theme === 'orange' ? '#F97316' : '#12141A';
    const fgHex = wc.theme === 'obsidian' ? '#FFFFFF' : '#08090B';
    return `// Widget Scriptable — ${state.vehicleName} (${state.trim})
const data = {
  nombre: "${state.vehicleName}",
  bateria: ${state.batteryPercent},
  autonomia: ${estimatedRangeKm},
  clima: ${state.targetTempC},
  cerrado: ${state.isLocked},
  ubicacion: "${state.lastLocation.address}"
};
const w = new ListWidget();
w.backgroundColor = new Color("${bgHex}");
const fg = new Color("${fgHex}");
const t = w.addText(data.nombre);
t.font = Font.semiboldSystemFont(12);
t.textColor = fg;
w.addSpacer(6);
const p = w.addText(data.bateria + "% · " + data.autonomia + " km");
p.font = Font.boldSystemFont(22);
p.textColor = fg;
const s = w.addText((data.cerrado ? "Cerrado" : "Abierto") + " · " + data.clima + "°C");
s.font = Font.systemFont(11);
s.textColor = fg;
Script.setWidget(w);
Script.complete();`;
  }, [state, estimatedRangeKm, wc.theme]);

  const handleCopySnippet = () => {
    navigator.clipboard?.writeText(iosScriptableSnippet).catch(() => {});
    setCopiedScript(true);
    window.setTimeout(() => setCopiedScript(false), 2000);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      vehicleName: nameDraft.trim() || state.vehicleName,
      plate: plateDraft.trim().toUpperCase() || state.plate,
      tirePressures: tiresDraft,
    });
    if (
      addressDraft.trim() !== state.lastLocation.address ||
      zoneDraft.trim() !== state.lastLocation.zone
    ) {
      onUpdateLocation(addressDraft, zoneDraft);
    }
  };

  const permissionLabel =
    pushPermission === 'granted'
      ? 'Activas'
      : pushPermission === 'denied'
        ? 'Bloqueadas en el navegador'
        : pushPermission === 'unsupported'
          ? 'No disponibles en este navegador'
          : 'Sin activar';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            Widget y ajustes
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Acceso rápido en pantalla de inicio, alertas push y configuración GS.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-zinc-200/70 dark:bg-white/[0.06] rounded-xl self-start sm:self-auto">
          {(
            [
              {id: 'widget', label: 'Widget'},
              {id: 'notificaciones', label: 'Alertas'},
              {id: 'ajustes', label: 'Vehículo'},
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                section === item.id
                  ? 'bg-white dark:bg-[#1E222A] text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 1: LIVE WIDGET DESIGNER */}
      {section === 'widget' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start animate-panel-enter">
          <div className="lg:col-span-6 rounded-[28px] bg-white dark:bg-[#111317] border border-black/[0.06] dark:border-white/[0.07] p-6 sm:p-8 flex flex-col items-center">
            <div className="w-full max-w-[340px] rounded-[38px] bg-gradient-to-b from-[#171920] via-[#0F1116] to-[#08090B] p-5 border-[4px] border-zinc-800/90 shadow-2xl">
              <div className="flex items-center justify-between text-[11px] font-mono-num text-zinc-300 px-1 mb-5">
                <span>09:41</span>
                <span>5G</span>
              </div>

              <div
                className={`rounded-[24px] border p-4 shadow-lg transition-all duration-300 ${widgetSurfaceClass} ${
                  wc.size === 'small'
                    ? 'w-[154px] mx-auto aspect-square flex flex-col justify-between'
                    : 'w-full'
                }`}
              >
                {wc.size === 'small' && (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold truncate">Frontera GS</span>
                      {state.isLocked ? (
                        <Lock className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <Unlock className="h-3.5 w-3.5 text-[#DC2626] shrink-0" />
                      )}
                    </div>
                    <div>
                      <p className="font-mono-num text-3xl font-semibold leading-none">
                        {state.batteryPercent}%
                      </p>
                      {wc.showRange && (
                        <p className={`mt-1 text-xs font-mono-num ${widgetMutedClass}`}>
                          {estimatedRangeKm} km
                        </p>
                      )}
                    </div>
                    <p className={`text-[10px] truncate ${widgetMutedClass}`}>
                      {state.isCharging ? 'Cargando' : `${state.targetTempC}°C`}
                    </p>
                  </>
                )}

                {wc.size === 'medium' && (
                  <div className="space-y-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">Frontera GS</p>
                        <p className={`text-[11px] truncate ${widgetMutedClass}`}>
                          {state.isCharging
                            ? `Cargando · ${state.chargePowerKw.toFixed(1).replace('.', ',')} kW`
                            : state.isLocked
                              ? 'Cerrado'
                              : 'Abierto'}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono-num text-2xl font-semibold leading-none">
                          {state.batteryPercent}%
                        </p>
                        {wc.showRange && (
                          <p className={`mt-0.5 text-[11px] font-mono-num ${widgetMutedClass}`}>
                            {estimatedRangeKm} km
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-black/15 dark:bg-white/15 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          wc.theme === 'orange'
                            ? 'bg-[#08090B]'
                            : state.isCharging
                              ? 'bg-[#16A34A]'
                              : 'bg-[#F97316]'
                        }`}
                        style={{width: `${state.batteryPercent}%`}}
                      />
                    </div>

                    {wc.showQuickActions && (
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={onToggleLock}
                          className={`min-h-[38px] rounded-xl text-[11px] font-medium flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer ${widgetBtnClass}`}
                        >
                          {state.isLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                          {state.isLocked ? 'Abrir' : 'Cerrar'}
                        </button>
                        <button
                          type="button"
                          onClick={onToggleClimate}
                          className={`min-h-[38px] rounded-xl text-[11px] font-medium flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer ${widgetBtnClass}`}
                        >
                          <Fan className="h-3.5 w-3.5" />
                          {state.climateActive ? 'Parar' : `${state.targetTempC}°`}
                        </button>
                        <button
                          type="button"
                          onClick={onToggleCharging}
                          className={`min-h-[38px] rounded-xl text-[11px] font-medium flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer ${widgetBtnClass}`}
                        >
                          {state.isCharging ? (
                            <BatteryCharging className="h-3.5 w-3.5" />
                          ) : (
                            <PlugZap className="h-3.5 w-3.5" />
                          )}
                          Carga
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {wc.size === 'large' && (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-semibold">{state.vehicleName}</p>
                        <p className={`text-[11px] ${widgetMutedClass}`}>
                          {state.trim} · {variant.chemistry}
                        </p>
                      </div>
                      <span className="font-mono-num text-3xl font-semibold">
                        {state.batteryPercent}%
                      </span>
                    </div>

                    <div className="h-2 w-full rounded-full bg-black/15 dark:bg-white/15 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          wc.theme === 'orange'
                            ? 'bg-[#08090B]'
                            : state.isCharging
                              ? 'bg-[#16A34A]'
                              : 'bg-[#F97316]'
                        }`}
                        style={{width: `${state.batteryPercent}%`}}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      {wc.showRange && (
                        <div>
                          <p className={`text-[10px] ${widgetMutedClass}`}>Autonomía</p>
                          <p className="font-mono-num font-semibold text-sm">{estimatedRangeKm} km</p>
                        </div>
                      )}
                      {wc.showClimate && (
                        <div>
                          <p className={`text-[10px] ${widgetMutedClass}`}>Clima</p>
                          <p className="font-mono-num font-semibold text-sm">
                            {state.cabinTempC}° → {state.targetTempC}°C
                          </p>
                        </div>
                      )}
                    </div>

                    {wc.showLocation && (
                      <div className={`text-[11px] pt-2 border-t border-black/10 dark:border-white/10 ${widgetMutedClass}`}>
                        {state.lastLocation.address}
                      </div>
                    )}

                    {wc.showQuickActions && (
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={onToggleLock}
                          className={`min-h-[42px] rounded-xl text-[11px] font-medium flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform cursor-pointer ${widgetBtnClass}`}
                        >
                          {state.isLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                          <span>{state.isLocked ? 'Cerrado' : 'Abierto'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={onToggleClimate}
                          className={`min-h-[42px] rounded-xl text-[11px] font-medium flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform cursor-pointer ${widgetBtnClass}`}
                        >
                          <Fan className="h-3.5 w-3.5" />
                          <span>{state.climateActive ? 'ON' : 'Clima'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={onToggleCharging}
                          className={`min-h-[42px] rounded-xl text-[11px] font-medium flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform cursor-pointer ${widgetBtnClass}`}
                        >
                          <PlugZap className="h-3.5 w-3.5" />
                          <span>{state.isCharging ? 'Parar' : 'Carga'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-6 grid grid-cols-4 gap-4 px-1 opacity-40" aria-hidden="true">
                <div className="aspect-square rounded-2xl bg-zinc-700/70" />
                <div className="aspect-square rounded-2xl bg-zinc-700/70" />
                <div className="aspect-square rounded-2xl bg-zinc-700/70" />
                <div className="aspect-square rounded-2xl bg-[#F97316]/90" />
              </div>
              <div className="mt-6 mx-auto h-1 w-24 rounded-full bg-white/30" aria-hidden="true" />
            </div>
            <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400 text-center">
              Los botones dentro del widget funcionan en tiempo real.
            </p>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <div className="rounded-[28px] bg-white dark:bg-[#111317] border border-black/[0.06] dark:border-white/[0.07] p-6 space-y-5">
              <div>
                <p className="text-sm font-semibold text-zinc-900 dark:text-white mb-2.5">
                  Tamaño
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      {id: 'small', label: '2×2'},
                      {id: 'medium', label: '4×2'},
                      {id: 'large', label: '4×4'},
                    ] as {id: WidgetSize; label: string}[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateWidget({size: opt.id})}
                      className={`min-h-[42px] rounded-xl text-xs font-semibold border transition-all duration-150 whitespace-nowrap cursor-pointer ${
                        wc.size === opt.id
                          ? 'bg-[#F97316] border-[#F97316] text-[#08090B]'
                          : 'bg-zinc-50 dark:bg-white/[0.03] border-black/[0.05] dark:border-white/[0.06] text-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm font-semibold text-zinc-900 dark:text-white mb-2.5">
                  Acabado
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      {id: 'obsidian', label: 'Negro'},
                      {id: 'light', label: 'Blanco'},
                      {id: 'orange', label: 'Naranja GS'},
                    ] as {id: WidgetTheme; label: string}[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateWidget({theme: opt.id})}
                      className={`min-h-[42px] rounded-xl text-xs font-semibold border transition-all duration-150 whitespace-nowrap cursor-pointer ${
                        wc.theme === opt.id
                          ? 'bg-[#F97316] border-[#F97316] text-[#08090B]'
                          : 'bg-zinc-50 dark:bg-white/[0.03] border-black/[0.05] dark:border-white/[0.06] text-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-zinc-100 dark:divide-white/[0.06] pt-1">
                {[
                  {key: 'showRange', label: 'Autonomía restante'},
                  {key: 'showClimate', label: 'Temperatura interior'},
                  {key: 'showQuickActions', label: 'Acciones rápidas'},
                  {key: 'showLocation', label: 'Dirección aparcada'},
                ].map((toggle) => {
                  const val = wc[toggle.key as keyof WidgetConfig] as boolean;
                  return (
                    <div key={toggle.key} className="py-3 flex items-center justify-between gap-3">
                      <span className="text-sm text-zinc-700 dark:text-zinc-200">{toggle.label}</span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={val}
                        onClick={() => onUpdateWidget({[toggle.key]: !val})}
                        className={`relative h-6 w-11 rounded-full transition-colors duration-200 cursor-pointer shrink-0 ${
                          val ? 'bg-[#F97316]' : 'bg-zinc-300 dark:bg-zinc-700'
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                            val ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-[28px] bg-white dark:bg-[#111317] border border-black/[0.06] dark:border-white/[0.07] p-6 space-y-4">
              <div className="flex items-start gap-3">
                <Smartphone className="h-5 w-5 text-[#F97316] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
                    Llévalo a tu pantalla de inicio
                  </h2>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    Instala la app en Android/iOS con atajos directos o copia el código para Scriptable en iPhone.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <PWAInstallButton />
                <button
                  type="button"
                  onClick={handleCopySnippet}
                  className="min-h-[44px] px-4 rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-zinc-50 dark:bg-white/[0.04] text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.08] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
                >
                  {copiedScript ? <Check className="h-4 w-4 text-[#16A34A]" /> : <Copy className="h-4 w-4" />}
                  {copiedScript ? 'Copiado' : 'Copiar código iOS'}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 2: PUSH NOTIFICATIONS */}
      {section === 'notificaciones' && (
        <section className="space-y-5 animate-panel-enter">
          <div className="rounded-[28px] bg-white dark:bg-[#111317] border border-black/[0.06] dark:border-white/[0.07] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <BellRing className="h-5 w-5 text-[#F97316] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
                  Notificaciones push
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Estado: <strong className="text-zinc-800 dark:text-zinc-200">{permissionLabel}</strong>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {pushPermission !== 'granted' && pushPermission !== 'unsupported' && (
                <button
                  type="button"
                  onClick={() => void onRequestPush()}
                  className="min-h-[42px] px-4 rounded-xl bg-[#F97316] text-[#08090B] text-xs font-semibold hover:bg-[#FB923C] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Bell className="h-4 w-4" />
                  Activar
                </button>
              )}
              <button
                type="button"
                onClick={() => void onSendTestPush()}
                className="min-h-[42px] px-4 rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-zinc-50 dark:bg-white/[0.04] text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.08] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Send className="h-4 w-4" />
                Probar push
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-[28px] bg-white dark:bg-[#111317] border border-black/[0.06] dark:border-white/[0.07] p-6">
              <h3 className="text-base font-semibold text-zinc-900 dark:text-white pb-3 border-b border-zinc-100 dark:border-white/[0.06]">
                Reglas de aviso
              </h3>
              <div className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
                {state.alertRules.map((rule) => (
                  <div key={rule.id} className="py-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-900 dark:text-white">
                        {rule.title}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                        {rule.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleAlertChannel(rule.id)}
                        className="px-2.5 py-1.5 rounded-lg border border-black/[0.07] dark:border-white/[0.1] text-[11px] font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/[0.06] whitespace-nowrap cursor-pointer"
                      >
                        {rule.channel === 'push' ? 'Push' : 'Silencio'}
                      </button>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={rule.enabled}
                        aria-label={`Activar ${rule.title}`}
                        onClick={() => onToggleAlertRule(rule.id)}
                        className={`relative h-7 w-12 rounded-full transition-colors duration-200 cursor-pointer ${
                          rule.enabled ? 'bg-[#F97316]' : 'bg-zinc-300 dark:bg-zinc-700'
                        }`}
                      >
                        <span
                          className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                            rule.enabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-[28px] bg-white dark:bg-[#111317] border border-black/[0.06] dark:border-white/[0.07] p-6">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-white/[0.06]">
                <h3 className="text-base font-semibold text-zinc-900 dark:text-white">
                  Recientes
                </h3>
                {state.alertHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearAlertHistory}
                    className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                  >
                    Limpiar
                  </button>
                )}
              </div>

              {state.alertHistory.length === 0 ? (
                <p className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
                  Sin avisos recientes.
                </p>
              ) : (
                <div className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
                  {state.alertHistory.map((item) => (
                    <div key={item.id} className="py-3.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-sm font-medium text-zinc-900 dark:text-white">
                          {item.title}
                        </p>
                        <span className="text-xs font-mono-num text-zinc-400 shrink-0">
                          {item.timestamp}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{item.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 3: MINIMALIST VEHICLE SETTINGS */}
      {section === 'ajustes' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start animate-panel-enter">
          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-7 rounded-[28px] bg-white dark:bg-[#111317] border border-black/[0.06] dark:border-white/[0.07] p-6 space-y-5"
          >
            <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
              Tu Frontera GS
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                  Nombre
                </label>
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.04] px-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F97316]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                  Matrícula
                </label>
                <input
                  type="text"
                  value={plateDraft}
                  onChange={(e) => setPlateDraft(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.04] px-3 text-sm font-mono-num uppercase text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F97316]"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-2">
                Batería
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(Object.keys(BATTERY_VARIANTS) as BatteryVariantId[]).map((vid) => {
                  const v = BATTERY_VARIANTS[vid];
                  const active = state.variantId === vid;
                  return (
                    <button
                      key={vid}
                      type="button"
                      onClick={() => onUpdateProfile({variantId: vid})}
                      className={`min-h-[58px] rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-[#F97316] border-[#F97316] text-[#08090B]'
                          : 'bg-zinc-50 dark:bg-white/[0.03] border-black/[0.05] dark:border-white/[0.06] text-zinc-800 dark:text-zinc-200'
                      }`}
                    >
                      <span className="block text-sm font-semibold">{v.label}</span>
                      <span
                        className={`block text-xs font-mono-num mt-0.5 ${
                          active ? 'text-[#08090B]/75' : 'text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        {v.chemistry} · {v.wltpKm} km WLTP
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                  Ubicación habitual
                </label>
                <input
                  type="text"
                  value={addressDraft}
                  onChange={(e) => setAddressDraft(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.04] px-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F97316]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                  Zona / Ciudad
                </label>
                <input
                  type="text"
                  value={zoneDraft}
                  onChange={(e) => setZoneDraft(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.04] px-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F97316]"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-2">
                Presión de neumáticos (bar)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(
                  [
                    {k: 'frontLeft', label: 'Del. izq.'},
                    {k: 'frontRight', label: 'Del. der.'},
                    {k: 'rearLeft', label: 'Tras. izq.'},
                    {k: 'rearRight', label: 'Tras. der.'},
                  ] as const
                ).map((t) => (
                  <div key={t.k}>
                    <label className="block text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">
                      {t.label}
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="1.8"
                      max="3.2"
                      value={tiresDraft[t.k]}
                      onChange={(e) =>
                        setTiresDraft((prev) => ({...prev, [t.k]: Number(e.target.value)}))
                      }
                      className="w-full min-h-[40px] rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.04] px-3 text-sm font-mono-num text-zinc-900 dark:text-white"
                    />
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="min-h-[44px] px-6 rounded-xl bg-[#F97316] text-[#08090B] text-sm font-semibold hover:bg-[#FB923C] transition-colors cursor-pointer"
            >
              Guardar
            </button>
          </form>

          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-[28px] bg-white dark:bg-[#111317] border border-black/[0.06] dark:border-white/[0.07] p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-[#F97316]" />
                <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
                  Estado y revisión
                </h2>
              </div>
              <div className="divide-y divide-zinc-100 dark:divide-white/[0.06] text-sm">
                <div className="py-3 flex items-center justify-between">
                  <span className="text-zinc-500 dark:text-zinc-400">Próxima revisión</span>
                  <span className="font-mono-num font-medium text-zinc-900 dark:text-white">
                    {state.nextServiceDate}
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between">
                  <span className="text-zinc-500 dark:text-zinc-400">Salud de batería</span>
                  <span className="font-mono-num font-semibold text-[#16A34A]">
                    {state.batteryHealthPercent}%
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between">
                  <span className="text-zinc-500 dark:text-zinc-400">Última calibración LFP</span>
                  <span className="font-mono-num text-zinc-900 dark:text-white">
                    {state.lastLfpCalibration}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-[28px] bg-white dark:bg-[#111317] border border-black/[0.06] dark:border-white/[0.07] p-6 space-y-4">
              <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
                Tema
              </h2>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onSetTheme('dark')}
                  className={`min-h-[42px] rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    state.theme === 'dark'
                      ? 'bg-[#F97316] border-[#F97316] text-[#08090B]'
                      : 'bg-zinc-50 dark:bg-white/[0.03] border-black/[0.05] dark:border-white/[0.06] text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  <Moon className="h-4 w-4" />
                  Oscuro
                </button>
                <button
                  type="button"
                  onClick={() => onSetTheme('light')}
                  className={`min-h-[42px] rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    state.theme === 'light'
                      ? 'bg-[#F97316] border-[#F97316] text-[#08090B]'
                      : 'bg-zinc-50 dark:bg-white/[0.03] border-black/[0.05] dark:border-white/[0.06] text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  <Sun className="h-4 w-4" />
                  Claro
                </button>
              </div>

              <div className="pt-2 flex flex-wrap gap-2">
                <PWAInstallButton compact />
                <button
                  type="button"
                  onClick={onResetDemo}
                  className="min-h-[40px] px-4 rounded-xl border border-black/[0.08] dark:border-white/[0.1] text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/[0.06] inline-flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restaurar
                </button>
              </div>

              <p className="pt-3 border-t border-zinc-100 dark:border-white/[0.06] text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                <strong className="text-zinc-800 dark:text-zinc-200">
                  {bridgeConnected
                    ? bridgeMode === 'psa_controller'
                      ? 'Conectado vía PSA Car Controller.'
                      : 'Conectado vía API oficial Stellantis.'
                    : 'Modo local activo.'}
                </strong>{' '}
                {bridgeConnected
                  ? 'Las órdenes y lecturas se reenvían de forma segura a través del servidor.'
                  : 'Para enlazar tu cuenta real de Opel, define PSA_CONTROLLER_URL o las credenciales de Stellantis en el servidor (ver .env.example y README.md).'}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
