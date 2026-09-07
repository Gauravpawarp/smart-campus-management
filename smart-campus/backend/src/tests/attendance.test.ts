import { describe, it, expect } from 'vitest';

function calculateAttendanceStats(logs: { status: 'present' | 'absent' | 'late' }[]) {
  if (!logs || logs.length === 0) {
    return { total: 0, present: 0, percentage: 0, isAtRisk: false };
  }
  const total = logs.length;
  const presentCount = logs.filter((l) => l.status === 'present' || l.status === 'late').length;
  const percentage = Math.round((presentCount / total) * 100);
  return {
    total,
    present: presentCount,
    percentage,
    isAtRisk: percentage < 75,
  };
}

describe('Strict Attendance & Risk Module Tests', () => {
  it('should calculate attendance percentage accurately', () => {
    const logs: { status: 'present' | 'absent' | 'late' }[] = [
      { status: 'present' },
      { status: 'present' },
      { status: 'present' },
      { status: 'absent' },
    ];
    const stats = calculateAttendanceStats(logs);
    expect(stats.total).toBe(4);
    expect(stats.present).toBe(3);
    expect(stats.percentage).toBe(75);
    expect(stats.isAtRisk).toBe(false);
  });

  it('should flag student as at-risk when attendance falls below 75%', () => {
    const logs: { status: 'present' | 'absent' | 'late' }[] = [
      { status: 'present' },
      { status: 'absent' },
      { status: 'absent' },
      { status: 'present' },
      { status: 'absent' },
    ];
    const stats = calculateAttendanceStats(logs);
    expect(stats.percentage).toBe(40);
    expect(stats.isAtRisk).toBe(true);
  });

  it('should handle zero logs gracefully', () => {
    const stats = calculateAttendanceStats([]);
    expect(stats.total).toBe(0);
    expect(stats.percentage).toBe(0);
    expect(stats.isAtRisk).toBe(false);
  });
});
