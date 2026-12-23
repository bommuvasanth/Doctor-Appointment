// Calculates admin commission and total payable amount using integer cents/paise
// to avoid floating-point rounding errors (e.g., 220 + 10% = 22 commission, 242 total).
export function getAppointmentFeeBreakdown(consultationFee, commissionRate) {
  const consultationCents = Math.round(Number(consultationFee) * 100);
  const rate = Number(commissionRate);
  if (!Number.isFinite(consultationCents) || consultationCents < 0 ||
      !Number.isFinite(rate) || rate < 0 || rate > 100) {
    throw new Error('Invalid appointment fee configuration');
  }

  const commissionCents = Math.round((consultationCents * rate) / 100);
  return {
    commissionAmount: commissionCents / 100,
    totalFee: (consultationCents + commissionCents) / 100,
  };
}
