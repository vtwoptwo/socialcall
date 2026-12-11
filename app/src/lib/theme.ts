import { Platform } from 'react-native';

export const C = {
  bg: '#F2F5F0',
  card: '#FFFFFF',
  ink: '#232B26',
  sub: '#56625A',
  green: '#2F6B4E',
  greenSoft: '#3F7358',
  greenPale: '#E3F0E8',
  dark: '#1F2A24',
  line: '#DCE4DC',
  border: '#CBD6CC',
  orange: '#B5400B',
  orangePale: '#FBE9DE',
  map: '#E4EBE3',
};

export const F = {
  light: 'Outfit_300Light',
  regular: 'Outfit_400Regular',
  medium: 'Outfit_500Medium',
};

export const ITEM_LABEL: Record<string, string> = {
  pads: 'Pads',
  tampons: 'Tampons',
  bin: 'Bin in the cubicle',
  lock: 'Door locks',
};

export const ITEM_SHORT: Record<string, string> = {
  pads: 'Pads',
  tampons: 'Tampons',
  bin: 'Bin',
  lock: 'Door locks',
};

export function metres(m: number | null | undefined) {
  if (m == null) return '';
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
}

export function dayLabel(day: string | null | undefined) {
  if (!day) return '';
  const d = new Date(`${day}T12:00:00`);
  const diff = Math.round((Date.now() - d.getTime()) / 86400000);
  if (diff <= 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return d.toLocaleDateString('en-GB', { weekday: 'short' });
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

// On the web the system tab bar sits at the top, so tab screens leave room for it.
export const TAB_TOP = Platform.OS === 'web' ? 56 : 0;
// Room for the floating system tab bar at the bottom of tab screens (none on the web).
// On iOS the native tab bar is already part of the bottom safe-area inset.
export const TAB_BAR = Platform.OS === 'web' ? 20 : 0;

// Straight-line distance in metres between two points.
export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
