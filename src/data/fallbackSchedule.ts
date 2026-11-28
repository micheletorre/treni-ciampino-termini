import type { Direction, TrainDeparture } from '../types/trains';

interface StaticSlot {
  time: string;
  lineBadge: string;
  category: string;
  trainNumber: string;
  destination: string;
  durationMinutes: number;
  platform: string | null;
}

const CIAMPINO_TO_TERMINI_SLOTS: StaticSlot[] = [
  { time: '05:32', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20052', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '05:52', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12650', destination: 'Roma Termini', durationMinutes: 15, platform: '4' },
  { time: '06:12', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20054', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '06:32', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20056', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '06:52', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12652', destination: 'Roma Termini', durationMinutes: 15, platform: '4' },
  { time: '07:12', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20058', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '07:28', lineBadge: 'RV', category: 'RV', trainNumber: 'RV 4504', destination: 'Roma Termini', durationMinutes: 12, platform: '4' },
  { time: '07:42', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20060', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '07:58', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12654', destination: 'Roma Termini', durationMinutes: 15, platform: '4' },
  { time: '08:12', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20062', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '08:32', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20064', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '08:52', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12656', destination: 'Roma Termini', durationMinutes: 15, platform: '4' },
  { time: '09:12', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20066', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '09:52', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12658', destination: 'Roma Termini', durationMinutes: 15, platform: '4' },
  { time: '10:12', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20068', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '10:32', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20070', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '10:52', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12660', destination: 'Roma Termini', durationMinutes: 15, platform: '4' },
  { time: '11:12', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20072', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '11:52', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12662', destination: 'Roma Termini', durationMinutes: 15, platform: '4' },
  { time: '12:12', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20074', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '12:32', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20076', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '12:52', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12664', destination: 'Roma Termini', durationMinutes: 15, platform: '4' },
  { time: '13:12', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20078', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '13:32', lineBadge: 'RV', category: 'RV', trainNumber: 'RV 4512', destination: 'Roma Termini', durationMinutes: 12, platform: '4' },
  { time: '13:52', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12666', destination: 'Roma Termini', durationMinutes: 15, platform: '4' },
  { time: '14:12', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20080', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '14:52', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12668', destination: 'Roma Termini', durationMinutes: 15, platform: '4' },
  { time: '15:12', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20082', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '15:52', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12670', destination: 'Roma Termini', durationMinutes: 15, platform: '4' },
  { time: '16:12', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20084', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '16:32', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20086', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '16:52', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12672', destination: 'Roma Termini', durationMinutes: 15, platform: '4' },
  { time: '17:12', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20088', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '17:32', lineBadge: 'RV', category: 'RV', trainNumber: 'RV 4518', destination: 'Roma Termini', durationMinutes: 12, platform: '4' },
  { time: '17:52', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12674', destination: 'Roma Termini', durationMinutes: 15, platform: '4' },
  { time: '18:12', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20090', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '18:32', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20092', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '18:52', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12676', destination: 'Roma Termini', durationMinutes: 15, platform: '4' },
  { time: '19:12', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20094', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '19:52', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12678', destination: 'Roma Termini', durationMinutes: 15, platform: '4' },
  { time: '20:12', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20096', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '20:52', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12680', destination: 'Roma Termini', durationMinutes: 15, platform: '4' },
  { time: '21:18', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20098', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '21:52', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12682', destination: 'Roma Termini', durationMinutes: 15, platform: '4' },
  { time: '22:22', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20100', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
  { time: '22:52', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20102', destination: 'Roma Termini', durationMinutes: 15, platform: '3' },
];

const TERMINI_TO_CIAMPINO_SLOTS: StaticSlot[] = [
  { time: '05:45', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20051', destination: 'VELLETRI', durationMinutes: 15, platform: '22' },
  { time: '06:06', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12651', destination: 'CASSINO', durationMinutes: 15, platform: '20' },
  { time: '06:21', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20053', destination: 'ALBANO LAZIALE', durationMinutes: 15, platform: '23' },
  { time: '06:36', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20055', destination: 'FRASCATI', durationMinutes: 15, platform: '24' },
  { time: '07:06', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12653', destination: 'FROSINONE', durationMinutes: 15, platform: '21' },
  { time: '07:21', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20057', destination: 'VELLETRI', durationMinutes: 15, platform: '22' },
  { time: '07:45', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20059', destination: 'ALBANO LAZIALE', durationMinutes: 15, platform: '23' },
  { time: '08:06', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12655', destination: 'CASSINO', durationMinutes: 15, platform: '20' },
  { time: '08:36', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20061', destination: 'FRASCATI', durationMinutes: 15, platform: '24' },
  { time: '09:06', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12657', destination: 'COLLEFERRO', durationMinutes: 15, platform: '21' },
  { time: '09:36', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20063', destination: 'VELLETRI', durationMinutes: 15, platform: '22' },
  { time: '10:06', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12659', destination: 'CASSINO', durationMinutes: 15, platform: '20' },
  { time: '10:21', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20065', destination: 'ALBANO LAZIALE', durationMinutes: 15, platform: '23' },
  { time: '10:36', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20067', destination: 'FRASCATI', durationMinutes: 15, platform: '24' },
  { time: '11:06', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12661', destination: 'FROSINONE', durationMinutes: 15, platform: '21' },
  { time: '11:36', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20069', destination: 'VELLETRI', durationMinutes: 15, platform: '22' },
  { time: '12:06', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12663', destination: 'CASSINO', durationMinutes: 15, platform: '20' },
  { time: '12:36', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20071', destination: 'FRASCATI', durationMinutes: 15, platform: '24' },
  { time: '13:06', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12665', destination: 'COLLEFERRO', durationMinutes: 15, platform: '21' },
  { time: '13:21', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20073', destination: 'ALBANO LAZIALE', durationMinutes: 15, platform: '23' },
  { time: '13:36', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20075', destination: 'VELLETRI', durationMinutes: 15, platform: '22' },
  { time: '14:06', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12667', destination: 'CASSINO', durationMinutes: 15, platform: '20' },
  { time: '14:36', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20077', destination: 'FRASCATI', durationMinutes: 15, platform: '24' },
  { time: '15:06', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12669', destination: 'FROSINONE', durationMinutes: 15, platform: '21' },
  { time: '15:36', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20079', destination: 'VELLETRI', durationMinutes: 15, platform: '22' },
  { time: '16:06', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12671', destination: 'CASSINO', durationMinutes: 15, platform: '20' },
  { time: '16:21', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20081', destination: 'ALBANO LAZIALE', durationMinutes: 15, platform: '23' },
  { time: '16:36', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20083', destination: 'FRASCATI', durationMinutes: 15, platform: '24' },
  { time: '17:06', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12673', destination: 'FROSINONE', durationMinutes: 15, platform: '21' },
  { time: '17:21', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20085', destination: 'VELLETRI', durationMinutes: 15, platform: '22' },
  { time: '17:45', lineBadge: 'RV', category: 'RV', trainNumber: 'RV 4519', destination: 'CASSINO', durationMinutes: 12, platform: '19' },
  { time: '18:06', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12675', destination: 'CASSINO', durationMinutes: 15, platform: '20' },
  { time: '18:21', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20087', destination: 'ALBANO LAZIALE', durationMinutes: 15, platform: '23' },
  { time: '18:36', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20089', destination: 'FRASCATI', durationMinutes: 15, platform: '24' },
  { time: '19:06', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12677', destination: 'COLLEFERRO', durationMinutes: 15, platform: '21' },
  { time: '19:36', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20091', destination: 'VELLETRI', durationMinutes: 15, platform: '22' },
  { time: '20:06', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12679', destination: 'CASSINO', durationMinutes: 15, platform: '20' },
  { time: '20:36', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20093', destination: 'FRASCATI', durationMinutes: 15, platform: '24' },
  { time: '21:06', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12681', destination: 'FROSINONE', durationMinutes: 15, platform: '21' },
  { time: '21:36', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20095', destination: 'VELLETRI', durationMinutes: 15, platform: '22' },
  { time: '22:06', lineBadge: 'FL6', category: 'REG', trainNumber: 'REG 12683', destination: 'CASSINO', durationMinutes: 15, platform: '20' },
  { time: '22:42', lineBadge: 'FL4', category: 'REG', trainNumber: 'REG 20097', destination: 'CIAMPINO', durationMinutes: 15, platform: '23' },
];

function addMinutes(hhmm: string, minutesToAdd: number): string {
  const [hStr, mStr] = hhmm.split(':');
  const total = (Number(hStr) * 60 + Number(mStr) + minutesToAdd) % (24 * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function toTodayTimestamp(hhmm: string, now: Date): number {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(now);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

export function getFallbackTrains(
  direction: Direction,
  now: Date = new Date()
): TrainDeparture[] {
  const slots =
    direction === 'ciampino-termini'
      ? CIAMPINO_TO_TERMINI_SLOTS
      : TERMINI_TO_CIAMPINO_SLOTS;

  const cutoffMs = now.getTime() - 5 * 60 * 1000;

  const upcoming = slots
    .map((slot) => {
      const ts = toTodayTimestamp(slot.time, now);
      return {
        id: `fallback-${direction}-${slot.trainNumber}-${slot.time}`,
        trainNumber: slot.trainNumber,
        category: slot.category,
        lineBadge: slot.lineBadge,
        destination: slot.destination,
        departureTime: slot.time,
        departureTimestamp: ts,
        estimatedArrivalTime: addMinutes(slot.time, slot.durationMinutes),
        durationMinutes: slot.durationMinutes,
        delayMinutes: 0,
        platform: slot.platform,
        isProgrammedPlatform: true,
        status: 'not-departed' as const,
        statusLabel: 'Orario programmato',
        isLive: false,
      };
    })
    .filter((t) => t.departureTimestamp >= cutoffMs);

  return upcoming;
}
