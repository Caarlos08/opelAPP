import {useCallback, useEffect, useMemo, useState} from 'react';
import {INITIAL_VEHICLE_STATE} from '../data/seedData';
import {
  BATTERY_VARIANTS,
  type AlertLogItem,
  type BatteryVariantId,
  type ChargeSchedule,
  type ClimateSchedule,
  type ThemeMode,
  type TirePressures,
  type VehicleState,
  type WidgetConfig,
} from '../types';

const STORAGE_KEY = 'frontera_ev_gs_v2';

export type BridgeMode = 'local' | 'psa_controller' | 'stellantis_api';

interface LiveTelemetryPayload {
  batteryPercent?: number;
  rangeKm?: number;
  isCharging?: boolean;
  isPluggedIn?: boolean;
  isLocked?: boolean;
  climateActive?: boolean;
  outsideTempC?: number;
  updatedAt?: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'neutral' | 'success' | 'warning';
}

function loadInitialState(): VehicleState {
  if (typeof window === 'undefined') return INITIAL_VEHICLE_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_VEHICLE_STATE;
    const parsed = JSON.parse(raw) as Partial<VehicleState>;
    return {
      ...INITIAL_VEHICLE_STATE,
      ...parsed,
      lastLocation: {
        ...INITIAL_VEHICLE_STATE.lastLocation,
        ...(parsed.lastLocation ?? {}),
      },
      tirePressures: {
        ...INITIAL_VEHICLE_STATE.tirePressures,
        ...(parsed.tirePressures ?? {}),
      },
      widgetConfig: {
        ...INITIAL_VEHICLE_STATE.widgetConfig,
        ...(parsed.widgetConfig ?? {}),
      },
    };
  } catch {
    return INITIAL_VEHICLE_STATE;
  }
}

export function estimateRangeKm(state: VehicleState): number {
  const variant = BATTERY_VARIANTS[state.variantId];
  const baseRange = (state.batteryPercent / 100) * variant.wltpKm;
  const tempFactor =
    state.outsideTempC < 5 ? 0.84 : state.outsideTempC < 12 ? 0.92 : state.outsideTempC > 30 ? 0.94 : 0.98;
  const climatePenaltyKm = state.climateActive ? (state.defrostActive ? 14 : 9) : 0;
  return Math.max(0, Math.round(baseRange * tempFactor - climatePenaltyKm));
}

export function estimateMinutesToLimit(
  currentPct: number,
  targetPct: number,
  capacityKwh: number,
  powerKw: number,
): number {
  if (currentPct >= targetPct || powerKw <= 0) return 0;
  const kwhNeeded = ((targetPct - currentPct) / 100) * capacityKwh;
  const effectivePower =
    powerKw >= 50 ? powerKw * (targetPct > 80 ? 0.68 : 0.84) : powerKw * 0.9;
  return Math.max(1, Math.round((kwhNeeded / effectivePower) * 60));
}

export function formatDuration(minutes: number): string {
  if (minutes <= 0) return '0 min';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

export function formatTimeAgo(isoString: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoString).getTime()) / 1000));
  if (diffSec < 45) return 'Ahora mismo';
  if (diffSec < 3600) return `Hace ${Math.floor(diffSec / 60)} min`;
  return `Hace ${Math.floor(diffSec / 3600)} h`;
}

export function useVehicleState(
  onNotify?: (title: string, body: string, ruleId?: string) => void,
) {
  const [state, setState] = useState<VehicleState>(loadInitialState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [bridgeMode, setBridgeMode] = useState<BridgeMode>('local');
  const [bridgeConnected, setBridgeConnected] = useState(false);
  const [liveRangeKm, setLiveRangeKm] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/vehicle/bridge')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: {mode?: BridgeMode; connected?: boolean} | null) => {
        if (!active || !data) return;
        setBridgeMode(data.mode ?? 'local');
        setBridgeConnected(Boolean(data.connected));
      })
      .catch(() => {
        // Offline or static hosting — stay cleanly in local mode
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', state.theme === 'dark' ? '#08090B' : '#F7F7F8');
    }
  }, [state.theme]);

  const pushToast = useCallback(
    (title: string, description?: string, tone: ToastMessage['tone'] = 'neutral') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), {id, title, description, tone}]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3000);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const appendAlert = useCallback(
    (title: string, body: string, type: AlertLogItem['type'], ruleId?: string) => {
      const timeStr = new Date().toLocaleTimeString('es-ES', {hour: '2-digit', minute: '2-digit'});
      const entry: AlertLogItem = {
        id: `al-${Date.now()}`,
        title,
        body,
        timestamp: `Hoy, ${timeStr}`,
        type,
        read: false,
      };
      setState((prev) => ({
        ...prev,
        alertHistory: [entry, ...prev.alertHistory].slice(0, 15),
      }));
      if (onNotify) onNotify(title, body, ruleId);
    },
    [onNotify],
  );

  useEffect(() => {
    if (!state.isCharging) return;
    const interval = window.setInterval(() => {
      setState((prev) => {
        if (!prev.isCharging) return prev;
        if (prev.batteryPercent >= prev.chargeLimitPercent) {
          return {...prev, isCharging: false};
        }
        const nextPct = Math.min(prev.chargeLimitPercent, Math.round(prev.batteryPercent + 1));
        const reached = nextPct >= prev.chargeLimitPercent;
        return {
          ...prev,
          batteryPercent: nextPct,
          isCharging: !reached,
          lastSyncedAt: new Date().toISOString(),
        };
      });
    }, 3200);
    return () => window.clearInterval(interval);
  }, [state.isCharging]);

  useEffect(() => {
    if (!state.climateActive) return;
    const timer = window.setInterval(() => {
      setState((prev) => {
        if (!prev.climateActive || prev.cabinTempC === prev.targetTempC) return prev;
        const delta = prev.targetTempC > prev.cabinTempC ? 1 : -1;
        return {...prev, cabinTempC: prev.cabinTempC + delta};
      });
    }, 2600);
    return () => window.clearInterval(timer);
  }, [state.climateActive]);

  const variant = useMemo(() => BATTERY_VARIANTS[state.variantId], [state.variantId]);
  const estimatedRangeKm = useMemo(
    () => (bridgeConnected && liveRangeKm !== null ? Math.round(liveRangeKm) : estimateRangeKm(state)),
    [bridgeConnected, liveRangeKm, state],
  );
  const minutesToLimit = useMemo(
    () =>
      estimateMinutesToLimit(
        state.batteryPercent,
        state.chargeLimitPercent,
        variant.capacityKwh,
        state.chargePowerKw,
      ),
    [state.batteryPercent, state.chargeLimitPercent, variant.capacityKwh, state.chargePowerKw],
  );

  const sendBridgeCommand = useCallback(
    async (action: string, value?: number): Promise<boolean> => {
      if (!bridgeConnected) return true;
      try {
        const res = await fetch('/api/vehicle/command', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(value !== undefined ? {action, value} : {action}),
        });
        if (!res.ok) {
          const err = (await res.json().catch(() => ({}))) as {error?: string};
          pushToast('Aviso del vehículo', err.error ?? 'No se pudo enviar la orden', 'warning');
          return false;
        }
        return true;
      } catch {
        pushToast('Sin respuesta del puente', 'Verifica la conexión con tu servidor Opel', 'warning');
        return false;
      }
    },
    [bridgeConnected, pushToast],
  );

  const syncNow = useCallback(() => {
    setIsSyncing(true);
    void (async () => {
      try {
        const res = await fetch('/api/vehicle/status');
        if (res.ok) {
          const payload = (await res.json()) as {
            connected?: boolean;
            mode?: BridgeMode;
            data?: LiveTelemetryPayload;
          };
          setBridgeMode(payload.mode ?? 'local');
          setBridgeConnected(Boolean(payload.connected));
          if (payload.connected && payload.data) {
            const d = payload.data;
            if (typeof d.rangeKm === 'number') setLiveRangeKm(d.rangeKm);
            setState((prev) => ({
              ...prev,
              batteryPercent: d.batteryPercent ?? prev.batteryPercent,
              isCharging: d.isCharging ?? prev.isCharging,
              isPluggedIn: d.isPluggedIn ?? prev.isPluggedIn,
              isLocked: d.isLocked ?? prev.isLocked,
              climateActive: d.climateActive ?? prev.climateActive,
              outsideTempC: d.outsideTempC ?? prev.outsideTempC,
              lastSyncedAt: d.updatedAt ?? new Date().toISOString(),
              lastLocation: {...prev.lastLocation, updatedAt: 'Ahora mismo'},
            }));
            setIsSyncing(false);
            pushToast('Coche sincronizado', 'Datos en vivo recibidos desde tu Opel', 'success');
            return;
          }
        }
      } catch {
        // Fallback smoothly to local mode when offline
      }
      setState((prev) => ({
        ...prev,
        lastSyncedAt: new Date().toISOString(),
        lastLocation: {...prev.lastLocation, updatedAt: 'Ahora mismo'},
      }));
      setIsSyncing(false);
      pushToast('Sincronizado (modo local)', 'Configura el puente en servidor para datos reales', 'success');
    })();
  }, [pushToast]);

  const toggleLock = useCallback(() => {
    const next = !state.isLocked;
    void (async () => {
      const ok = await sendBridgeCommand(next ? 'lock' : 'unlock');
      if (!ok) return;
      setState((prev) => ({...prev, isLocked: next, lastSyncedAt: new Date().toISOString()}));
      pushToast(
        next ? 'Puertas bloqueadas' : 'Puertas desbloqueadas',
        next ? 'Vehículo protegido' : 'Recuerda cerrar al marcharte',
        next ? 'success' : 'warning',
      );
      if (!next) {
        const rule = state.alertRules.find((r) => r.id === 'ar-unlocked');
        if (rule?.enabled && onNotify) {
          onNotify('Vehículo desbloqueado', 'Las puertas se han abierto de forma remota.', 'ar-unlocked');
        }
      }
    })();
  }, [state.isLocked, state.alertRules, sendBridgeCommand, pushToast, onNotify]);

  const toggleClimate = useCallback(() => {
    const next = !state.climateActive;
    void (async () => {
      const ok = await sendBridgeCommand(next ? 'climate_on' : 'climate_off', next ? state.targetTempC : undefined);
      if (!ok) return;
      setState((prev) => ({
        ...prev,
        climateActive: next,
        defrostActive: next ? prev.defrostActive : false,
        lastSyncedAt: new Date().toISOString(),
      }));
      pushToast(
        next ? `Preclimatizando a ${state.targetTempC}°C` : 'Climatización detenida',
        next ? 'Habitáculo en marcha' : undefined,
        next ? 'success' : 'neutral',
      );
    })();
  }, [state.climateActive, state.targetTempC, sendBridgeCommand, pushToast]);

  const toggleCharging = useCallback(() => {
    if (!state.isPluggedIn && !state.isCharging) {
      pushToast('Cable no conectado', 'Conecta el cargador para empezar', 'warning');
      return;
    }
    if (!state.isCharging && state.batteryPercent >= state.chargeLimitPercent) {
      pushToast(
        `Objetivo alcanzado (${state.batteryPercent}%)`,
        'Sube el límite para seguir cargando',
        'warning',
      );
      return;
    }
    const next = !state.isCharging;
    void (async () => {
      const ok = await sendBridgeCommand(next ? 'charge_start' : 'charge_stop');
      if (!ok) return;
      setState((prev) => ({...prev, isCharging: next, lastSyncedAt: new Date().toISOString()}));
      pushToast(
        next ? 'Carga iniciada' : 'Carga en pausa',
        next
          ? `${state.chargePowerKw.toFixed(1).replace('.', ',')} kW hacia el ${state.chargeLimitPercent}%`
          : `Batería al ${state.batteryPercent}%`,
        next ? 'success' : 'neutral',
      );
    })();
  }, [state.isPluggedIn, state.isCharging, state.batteryPercent, state.chargeLimitPercent, state.chargePowerKw, sendBridgeCommand, pushToast]);

  const togglePluggedIn = useCallback(() => {
    setState((prev) => {
      const next = !prev.isPluggedIn;
      pushToast(next ? 'Cable conectado' : 'Cable desconectado', undefined, 'neutral');
      return {
        ...prev,
        isPluggedIn: next,
        isCharging: next ? prev.isCharging : false,
      };
    });
  }, [pushToast]);

  const triggerLights = useCallback(() => {
    void (async () => {
      const ok = await sendBridgeCommand('lights');
      if (!ok) return;
      pushToast('Luces activadas', 'Destello LED durante 15 segundos', 'neutral');
    })();
  }, [sendBridgeCommand, pushToast]);

  const triggerHorn = useCallback(() => {
    void (async () => {
      const ok = await sendBridgeCommand('horn');
      if (!ok) return;
      pushToast('Claxon activado', 'Aviso sonoro breve para localizar el coche', 'neutral');
    })();
  }, [sendBridgeCommand, pushToast]);

  const setChargeLimit = useCallback((pct: number) => {
    setState((prev) => ({
      ...prev,
      chargeLimitPercent: Math.min(100, Math.max(50, pct)),
      isCharging: pct <= prev.batteryPercent ? false : prev.isCharging,
    }));
  }, []);

  const setChargePower = useCallback((powerKw: number) => {
    setState((prev) => ({...prev, chargePowerKw: powerKw}));
  }, []);

  const setTargetTemp = useCallback((temp: number) => {
    setState((prev) => ({...prev, targetTempC: Math.min(28, Math.max(16, temp))}));
  }, []);

  const toggleDefrost = useCallback(() => {
    setState((prev) => {
      const next = !prev.defrostActive;
      pushToast(next ? 'Desempañado activado' : 'Desempañado desactivado', undefined, next ? 'success' : 'neutral');
      return {...prev, defrostActive: next, climateActive: next ? true : prev.climateActive};
    });
  }, [pushToast]);

  const toggleHeatedSeats = useCallback(() => {
    setState((prev) => ({...prev, heatedSeatsActive: !prev.heatedSeatsActive}));
  }, []);

  const toggleHeatedWheel = useCallback(() => {
    setState((prev) => ({...prev, heatedWheelActive: !prev.heatedWheelActive}));
  }, []);

  const toggleChargeSchedule = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      chargeSchedules: prev.chargeSchedules.map((s) =>
        s.id === id ? {...s, enabled: !s.enabled} : s,
      ),
    }));
  }, []);

  const addChargeSchedule = useCallback(
    (schedule: Omit<ChargeSchedule, 'id'>) => {
      setState((prev) => ({
        ...prev,
        chargeSchedules: [...prev.chargeSchedules, {...schedule, id: `cs-${Date.now()}`}],
      }));
      pushToast('Horario guardado', `${schedule.startTime} – ${schedule.endTime}`, 'success');
    },
    [pushToast],
  );

  const deleteChargeSchedule = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      chargeSchedules: prev.chargeSchedules.filter((s) => s.id !== id),
    }));
  }, []);

  const toggleClimateSchedule = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      climateSchedules: prev.climateSchedules.map((s) =>
        s.id === id ? {...s, enabled: !s.enabled} : s,
      ),
    }));
  }, []);

  const addClimateSchedule = useCallback(
    (schedule: Omit<ClimateSchedule, 'id'>) => {
      setState((prev) => ({
        ...prev,
        climateSchedules: [...prev.climateSchedules, {...schedule, id: `cl-${Date.now()}`}],
      }));
      pushToast('Salida programada', `${schedule.time} · ${schedule.targetTemp}°C`, 'success');
    },
    [pushToast],
  );

  const deleteClimateSchedule = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      climateSchedules: prev.climateSchedules.filter((s) => s.id !== id),
    }));
  }, []);

  const updateLocationNote = useCallback(
    (address: string, zone: string) => {
      setState((prev) => ({
        ...prev,
        lastLocation: {
          ...prev.lastLocation,
          address: address.trim() || prev.lastLocation.address,
          zone: zone.trim() || prev.lastLocation.zone,
          updatedAt: 'Ahora mismo',
        },
      }));
      pushToast('Ubicación actualizada', address, 'success');
    },
    [pushToast],
  );

  const toggleAlertRule = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      alertRules: prev.alertRules.map((r) => (r.id === id ? {...r, enabled: !r.enabled} : r)),
    }));
  }, []);

  const toggleAlertChannel = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      alertRules: prev.alertRules.map((r) =>
        r.id === id ? {...r, channel: r.channel === 'push' ? 'silent' : 'push'} : r,
      ),
    }));
  }, []);

  const clearAlertHistory = useCallback(() => {
    setState((prev) => ({...prev, alertHistory: []}));
    pushToast('Registro limpiado', undefined, 'neutral');
  }, [pushToast]);

  const updateWidgetConfig = useCallback((patch: Partial<WidgetConfig>) => {
    setState((prev) => ({
      ...prev,
      widgetConfig: {...prev.widgetConfig, ...patch},
    }));
  }, []);

  const updateVehicleProfile = useCallback(
    (patch: {
      vehicleName?: string;
      plate?: string;
      variantId?: BatteryVariantId;
      tirePressures?: TirePressures;
      nextServiceDate?: string;
    }) => {
      setState((prev) => ({...prev, ...patch}));
      pushToast('Ajustes guardados', undefined, 'success');
    },
    [pushToast],
  );

  const setTheme = useCallback((theme: ThemeMode) => {
    setState((prev) => ({...prev, theme}));
  }, []);

  const resetDemoData = useCallback(() => {
    setState(INITIAL_VEHICLE_STATE);
    pushToast('Datos restaurados', undefined, 'neutral');
  }, [pushToast]);

  return {
    state,
    variant,
    estimatedRangeKm,
    minutesToLimit,
    isSyncing,
    bridgeMode,
    bridgeConnected,
    toasts,
    dismissToast,
    pushToast,
    appendAlert,
    syncNow,
    toggleLock,
    toggleClimate,
    toggleCharging,
    togglePluggedIn,
    triggerLights,
    triggerHorn,
    setChargeLimit,
    setChargePower,
    setTargetTemp,
    toggleDefrost,
    toggleHeatedSeats,
    toggleHeatedWheel,
    toggleChargeSchedule,
    addChargeSchedule,
    deleteChargeSchedule,
    toggleClimateSchedule,
    addClimateSchedule,
    deleteClimateSchedule,
    updateLocationNote,
    toggleAlertRule,
    toggleAlertChannel,
    clearAlertHistory,
    updateWidgetConfig,
    updateVehicleProfile,
    setTheme,
    resetDemoData,
  };
}
