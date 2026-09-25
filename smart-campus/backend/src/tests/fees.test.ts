import { describe, it, expect } from 'vitest';

function calculateFeeSummary(fees: { totalAmount: number; paidAmount: number }[]) {
  const totalDue = fees.reduce((acc, f) => acc + (f.totalAmount - f.paidAmount), 0);
  const totalPaid = fees.reduce((acc, f) => acc + f.paidAmount, 0);
  const isFullyCleared = totalDue === 0;
  return { totalDue, totalPaid, isFullyCleared };
}

describe('Strict Fee Module Tests', () => {
  it('should compute fee balance correctly', () => {
    const fees = [
      { totalAmount: 50000, paidAmount: 30000 },
      { totalAmount: 15000, paidAmount: 15000 },
    ];

    const summary = calculateFeeSummary(fees);
    expect(summary.totalDue).toBe(20000);
    expect(summary.totalPaid).toBe(45000);
    expect(summary.isFullyCleared).toBe(false);
  });

  it('should verify fully cleared status when zero due balance remains', () => {
    const fees = [
      { totalAmount: 50000, paidAmount: 50000 },
    ];
    const summary = calculateFeeSummary(fees);
    expect(summary.totalDue).toBe(0);
    expect(summary.isFullyCleared).toBe(true);
  });
});
