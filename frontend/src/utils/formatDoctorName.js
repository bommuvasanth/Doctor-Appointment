export function formatDoctorName(name) {
  const trimmed = (name || '').trim();
  if (!trimmed) return '';
  return /^dr\.?\s+/i.test(trimmed) ? trimmed : `Dr. ${trimmed}`;
}

export default formatDoctorName;
