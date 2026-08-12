export const SINDH_DISTRICTS = [
  { division: 'Karachi', districts: ['Karachi Central', 'Karachi East', 'Karachi South', 'Karachi West', 'Keamari', 'Korangi', 'Malir'] },
  { division: 'Hyderabad', districts: ['Hyderabad', 'Badin', 'Dadu', 'Jamshoro', 'Matiari', 'Sujawal', 'Tando Allahyar', 'Tando Muhammad Khan', 'Thatta'] },
  { division: 'Sukkur', districts: ['Sukkur', 'Ghotki', 'Khairpur'] },
  { division: 'Larkana', districts: ['Larkana', 'Jacobabad', 'Kashmore', 'Kamber Shahdadkot', 'Shikarpur'] },
  { division: 'Mirpurkhas', districts: ['Mirpurkhas', 'Tharparkar', 'Umerkot'] },
  { division: 'Shaheed Benazirabad', districts: ['Shaheed Benazirabad', 'Naushahro Feroze', 'Sanghar'] },
];

export const ROLE_THEMES = {
  CITIZEN: { primary: 'bg-[#003366]', text: 'text-white', border: 'border-[#003366]', accent: 'bg-blue-500/10' },
  OFFICER: { primary: 'bg-[#1B4332]', text: 'text-white', border: 'border-[#1B4332]', accent: 'bg-green-500/10' }, // SHO
  SUPERVISOR: { primary: 'bg-[#1B4332]', text: 'text-white', border: 'border-[#1B4332]', accent: 'bg-green-500/10' }, // SHO
  DIVISIONAL_HEAD: { primary: 'bg-[#8B0000]', text: 'text-white', border: 'border-[#8B0000]', accent: 'bg-rose-500/10' }, // SSP
  ADMIN: { primary: 'bg-black', text: 'text-[#FFD700]', border: 'border-[#FFD700]', accent: 'bg-[#FFD700]/10' }, // IGP
};
