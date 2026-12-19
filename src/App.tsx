/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  BatteryCharging,
  Fan,
  Gauge,
  LayoutGrid,
  RefreshCw,
  WifiOff,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useState} from 'react';
import {ChargingView} from './components/ChargingView';
import {ClimateView} from './components/ClimateView';
import {OverviewView} from './components/OverviewView';
import {WidgetAndSettingsView} from './components/WidgetAndSettingsView';
import {useNotifications} from './hooks/useNotifications';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {useVehicleState} from './hooks/useVehicleState';
import type {TabId} from './types';

const NAV_ITEMS: {id: TabId; label: string; icon: typeof Gauge}[] = [
  {id: 'resumen', label: 'Resumen', icon: Gauge},
  {id: 'carga', label: 'Carga', icon: BatteryCharging},
  {id: 'clima', label: 'Clima', icon: Fan},
  {id: 'widget', label: 'Widget', icon: LayoutGrid},
];

function getInitialTab(): TabId {
  if (typeof window === 'undefined') return 'resumen';
  const param = new URLSearchParams(window.location.search).get('tab');
  if (param === 'carga' || param === 'clima' || param === 'widget') {
    return param;
  }
  return 'resumen';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>(getInitialTab);
  const isOnline = useOnlineStatus();
  const {permission, requestPermission, sendPush} = useNotifications();

  const handleDispatchPush = useCallback(
    (title: string, body: string) => {
      void sendPush(title, body, 'frontera-ev-alert');
    },
    [sendPush],
  );

  const vehicle = useVehicleState(handleDispatchPush);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (activeTab === 'resumen') {
      url.searchParams.delete('tab');
    } else {
      url.searchParams.set('tab', activeTab);
    }
    window.history.replaceState({}, '', url.toString());
  }, [activeTab]);

  const handleSendTestPush = useCallback(async () => {
    let currentPerm = permission;
    if (currentPerm === 'default') {
      currentPerm = await requestPermission();
    }
    const title = `${vehicle.state.vehicleName} · ${vehicle.state.batteryPercent}%`;
    const body = `${vehicle.estimatedRangeKm} km · ${
      vehicle.state.isCharging ? 'Cargando ahora' : 'Listo para salir'
    }`;
    const delivered = currentPerm === 'granted' ? await sendPush(title, body, 'frontera-test') : false;
    vehicle.appendAlert(title, body, 'charge');
    if (delivered) {
      vehicle.pushToast('Notificación enviada', 'Revisa el centro de notificaciones', 'success');
    } else {
      vehicle.pushToast(
        'Alerta registrada',
        currentPerm === 'denied'
          ? 'Permite las notificaciones en el navegador'
          : 'Mostrada aquí por restricción del navegador',
        'warning',
      );
    }
  }, [permission, requestPermission, sendPush, vehicle]);

  return (
    <div className="min-h-screen bg-[#F7F7F8] text-[#111318] dark:bg-[#08090B] dark:text-[#F4F5F7] transition-colors duration-300 flex flex-col">
      {/* Top Bar Contract: 3 clean minimalist zones */}
      <header className="sticky top-0 z-30 h-[52px] md:h-16 bg-[#F7F7F8]/85 dark:bg-[#08090B]/80 backdrop-blur-xl border-b border-black/[0.06] dark:border-white/[0.06] pt-safe">
        <div className="mx-auto max-w-7xl h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('resumen')}
            className="font-display text-lg font-bold tracking-tight text-zinc-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Frontera EV
          </button>

          {/* Zone 2: 4 clean single-line nav links (desktop) */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium"
            aria-label="Navegación principal"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-2 transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-zinc-900 dark:text-white'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute left-0 right-0 -bottom-[1px] h-[2px] rounded-full bg-[#F97316] transition-transform duration-200 origin-center ${
                      active ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={vehicle.syncNow}
            disabled={vehicle.isSyncing}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] text-[#08090B] px-3.5 md:px-4 py-2 min-h-[38px] md:min-h-[40px] text-xs font-semibold hover:bg-[#FB923C] active:scale-[0.96] transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-75"
          >
            <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${vehicle.isSyncing ? 'animate-spin' : ''}`} />
            {vehicle.isSyncing ? 'Actualizando' : 'Sincronizar'}
          </button>
        </div>
      </header>

      {/* Main Content with smooth keyed fade-rise transition */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-12">
        <div key={activeTab} className="animate-panel-enter">
          {activeTab === 'resumen' && (
            <OverviewView
              state={vehicle.state}
              variant={vehicle.variant}
              estimatedRangeKm={vehicle.estimatedRangeKm}
              minutesToLimit={vehicle.minutesToLimit}
              onNavigate={setActiveTab}
              onToggleLock={vehicle.toggleLock}
              onToggleClimate={vehicle.toggleClimate}
              onToggleCharging={vehicle.toggleCharging}
              onLights={vehicle.triggerLights}
              onHorn={vehicle.triggerHorn}
              onToggleChargeSchedule={vehicle.toggleChargeSchedule}
              onToggleClimateSchedule={vehicle.toggleClimateSchedule}
            />
          )}

          {activeTab === 'carga' && (
            <ChargingView
              state={vehicle.state}
              variant={vehicle.variant}
              estimatedRangeKm={vehicle.estimatedRangeKm}
              onToggleCharging={vehicle.toggleCharging}
              onTogglePluggedIn={vehicle.togglePluggedIn}
              onSetChargeLimit={vehicle.setChargeLimit}
              onSetChargePower={vehicle.setChargePower}
              onToggleSchedule={vehicle.toggleChargeSchedule}
              onAddSchedule={vehicle.addChargeSchedule}
              onDeleteSchedule={vehicle.deleteChargeSchedule}
            />
          )}

          {activeTab === 'clima' && (
            <ClimateView
              state={vehicle.state}
              onToggleClimate={vehicle.toggleClimate}
              onSetTargetTemp={vehicle.setTargetTemp}
              onToggleDefrost={vehicle.toggleDefrost}
              onToggleHeatedSeats={vehicle.toggleHeatedSeats}
              onToggleHeatedWheel={vehicle.toggleHeatedWheel}
              onToggleSchedule={vehicle.toggleClimateSchedule}
              onAddSchedule={vehicle.addClimateSchedule}
              onDeleteSchedule={vehicle.deleteClimateSchedule}
            />
          )}

          {activeTab === 'widget' && (
            <WidgetAndSettingsView
              state={vehicle.state}
              variant={vehicle.variant}
              estimatedRangeKm={vehicle.estimatedRangeKm}
              pushPermission={permission}
              bridgeMode={vehicle.bridgeMode}
              bridgeConnected={vehicle.bridgeConnected}
              onRequestPush={requestPermission}
              onSendTestPush={handleSendTestPush}
              onToggleAlertRule={vehicle.toggleAlertRule}
              onToggleAlertChannel={vehicle.toggleAlertChannel}
              onClearAlertHistory={vehicle.clearAlertHistory}
              onUpdateWidget={vehicle.updateWidgetConfig}
              onToggleLock={vehicle.toggleLock}
              onToggleClimate={vehicle.toggleClimate}
              onToggleCharging={vehicle.toggleCharging}
              onUpdateProfile={vehicle.updateVehicleProfile}
              onUpdateLocation={vehicle.updateLocationNote}
              onSetTheme={vehicle.setTheme}
              onResetDemo={vehicle.resetDemoData}
            />
          )}
        </div>
      </main>

      {/* Quiet minimal footer */}
      <footer className="hidden md:block border-t border-black/[0.05] dark:border-white/[0.05] py-5">
        <div className="mx-auto max-w-7xl px-6 lg:px-8 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-500">
          <span>Frontera EV · GS Naranja</span>
          <span>Compatible offline</span>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Tab Bar (4 clean tabs, 60px) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] pb-safe bg-[#F7F7F8]/90 dark:bg-[#08090B]/90 backdrop-blur-xl border-t border-black/[0.06] dark:border-white/[0.06] grid grid-cols-4 items-center"
        aria-label="Navegación inferior"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 transition-all duration-200 active:scale-95 cursor-pointer ${
                active
                  ? 'text-[#C2410C] dark:text-[#F97316]'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Offline indicator */}
      {!isOnline && (
        <div className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg animate-toast-enter">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          Sin conexión · Datos guardados
        </div>
      )}

      {/* Smooth non-blocking toasts */}
      <div
        className="fixed bottom-20 md:bottom-5 right-4 z-50 flex flex-col gap-2 w-[calc(100%-2rem)] max-w-xs pointer-events-none"
        aria-live="polite"
      >
        {vehicle.toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto animate-toast-enter rounded-2xl bg-zinc-900 dark:bg-white text-white dark:text-[#08090B] px-4 py-3 shadow-2xl border border-white/10 dark:border-black/10 flex items-start justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-[11px] opacity-80 leading-snug">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => vehicle.dismissToast(toast.id)}
              aria-label="Cerrar aviso"
              className="opacity-60 hover:opacity-100 shrink-0 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
