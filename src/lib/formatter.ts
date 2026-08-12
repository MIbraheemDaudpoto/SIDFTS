export const normalizeDistrict = (district: string): string => {
  if (!district) return '';
  return district.toLowerCase().trim().replace(/\s+/g, '-');
};

export const formatCNIC = (value: string): string => {
  const digits = value.replace(/\D/g, '').slice(0, 13);
  let res = '';
  if (digits.length > 0) res += digits.slice(0, 5);
  if (digits.length > 5) res += '-' + digits.slice(5, 12);
  if (digits.length > 12) res += '-' + digits.slice(12, 13);
  return res;
};

export const formatPhone = (value: string): string => {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 4) return digits;
  return `${digits.slice(0, 4)}-${digits.slice(4)}`;
};
