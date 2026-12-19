export type TabId = 'resumen' | 'carga' | 'clima' | 'widget';

export type BatteryVariantId = 'lfp44' | 'ext54';

export type ThemeMode = 'dark' | 'light';

export type WidgetSize = 'small' | 'medium' | 'large';
export type WidgetTheme = 'obsidian' | 'light' | 'orange';

export interface BatteryVariant {
  id: BatteryVariantId;
  label: string;
  capacityKwh: number;
  wltpKm: number;
  chemistry: string;
  maxDcKw: number;
  maxAcKw: number;
}

export const BATTERY_VARIANTS: Record<BatteryVariantId, BatteryVariant> = {
  lfp44: {
    id: 'lfp44',
    label: '44 kWh Standard',
    capacityKwh: 44,
    wltpKm: 305,
    chemistry: 'LFP',
    maxDcKw: 100,
    maxAcKw: 7.4,
  },
  ext54: {
    id: 'ext54',
    label: '54 kWh Extended Range',
    capacityKwh: 54,
    wltpKm: 408,
    chemistry: 'NMC',
    maxDcKw: 100,
    maxAcKw: 11,
  },
};

export const VEHICLE_IMAGES = {
  hero: '/src/assets/images/frontera_gs_orange_hero_1797716059309.jpg',
  charging: '/src/assets/images/frontera_gs_orange_charge_1797716061118.jpg',
  cabin: '/src/assets/images/frontera_cabin_view_1797715662884.jpg',
} as const;

export interface ChargeSchedule {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  targetPercent: number;
  days: number[];
  enabled: boolean;
}

export interface ClimateSchedule {
  id: string;
  name: string;
  time: string;
  targetTemp: number;
  defrost: boolean;
  days: number[];
  enabled: boolean;
}

export interface AlertRule {
  id: string;
  title: string;
  description: string;
  enabled: boolean;
  channel: 'push' | 'silent';
}

export interface AlertLogItem {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  type: 'charge' | 'climate' | 'security' | 'battery' | 'service';
  read: boolean;
}

export interface TirePressures {
  frontLeft: number;
  frontRight: number;
  rearLeft: number;
  rearRight: number;
}

export interface WidgetConfig {
  size: WidgetSize;
  theme: WidgetTheme;
  showRange: boolean;
  showClimate: boolean;
  showQuickActions: boolean;
  showLocation: boolean;
}

export interface VehicleState {
  vehicleName: string;
  trim: string;
  plate: string;
  variantId: BatteryVariantId;
  batteryPercent: number;
  chargeLimitPercent: number;
  isCharging: boolean;
  isPluggedIn: boolean;
  chargePowerKw: number;
  isLocked: boolean;
  climateActive: boolean;
  targetTempC: number;
  cabinTempC: number;
  outsideTempC: number;
  defrostActive: boolean;
  heatedSeatsActive: boolean;
  heatedWheelActive: boolean;
  lastSyncedAt: string;
  lastLocation: {
    address: string;
    zone: string;
    lat: number;
    lng: number;
    updatedAt: string;
  };
  tirePressures: TirePressures;
  batteryHealthPercent: number;
  nextServiceDate: string;
  lastLfpCalibration: string;
  chargeSchedules: ChargeSchedule[];
  climateSchedules: ClimateSchedule[];
  alertRules: AlertRule[];
  alertHistory: AlertLogItem[];
  widgetConfig: WidgetConfig;
  theme: ThemeMode;
}
