// countries.js

window.CountryData = {
  countries: [
    // GCC Countries
    { code: '+966', country: 'SA', name: 'Saudi Arabia', flag: '🇸🇦', pattern: /^[5][0-9]{8}$/, placeholder: '501234567' },
    { code: '+971', country: 'AE', name: 'United Arab Emirates', flag: '🇦🇪', pattern: /^[5][0-9]{8}$/, placeholder: '501234567' },
    { code: '+973', country: 'BH', name: 'Bahrain', flag: '🇧🇭', pattern: /^[3679][0-9]{7}$/, placeholder: '36123456' },
    { code: '+965', country: 'KW', name: 'Kuwait', flag: '🇰🇼', pattern: /^[569][0-9]{7}$/, placeholder: '51234567' },
    { code: '+968', country: 'OM', name: 'Oman', flag: '🇴🇲', pattern: /^[79][0-9]{7}$/, placeholder: '71234567' },
    { code: '+974', country: 'QA', name: 'Qatar', flag: '🇶🇦', pattern: /^[3567][0-9]{7}$/, placeholder: '51234567' },

    // Middle East
    { code: '+962', country: 'JO', name: 'Jordan', flag: '🇯🇴', pattern: /^[7][0-9]{8}$/, placeholder: '712345678' },
    { code: '+961', country: 'LB', name: 'Lebanon', flag: '🇱🇧', pattern: /^[3-9][0-9]{7}$/, placeholder: '71234567' },
    { code: '+20', country: 'EG', name: 'Egypt', flag: '🇪🇬', pattern: /^[1][0-9]{9}$/, placeholder: '1012345678' },
    { code: '+90', country: 'TR', name: 'Turkey', flag: '🇹🇷', pattern: /^[5][0-9]{9}$/, placeholder: '5012345678' },
    { code: '+98', country: 'IR', name: 'Iran', flag: '🇮🇷', pattern: /^[9][0-9]{9}$/, placeholder: '9012345678' },
    { code: '+964', country: 'IQ', name: 'Iraq', flag: '🇮🇶', pattern: /^[7][0-9]{9}$/, placeholder: '7012345678' },

    // Europe
    { code: '+44', country: 'GB', name: 'United Kingdom', flag: '🇬🇧', pattern: /^[1-9][0-9]{9,10}$/, placeholder: '7123456789' },
    { code: '+33', country: 'FR', name: 'France', flag: '🇫🇷', pattern: /^[1-9][0-9]{8}$/, placeholder: '612345678' },
    { code: '+49', country: 'DE', name: 'Germany', flag: '🇩🇪', pattern: /^[1-9][0-9]{10,11}$/, placeholder: '15123456789' },
    { code: '+39', country: 'IT', name: 'Italy', flag: '🇮🇹', pattern: /^[3][0-9]{8,9}$/, placeholder: '3123456789' },
    { code: '+34', country: 'ES', name: 'Spain', flag: '🇪🇸', pattern: /^[6-9][0-9]{8}$/, placeholder: '612345678' },
    { code: '+31', country: 'NL', name: 'Netherlands', flag: '🇳🇱', pattern: /^[6][0-9]{8}$/, placeholder: '612345678' },
    { code: '+41', country: 'CH', name: 'Switzerland', flag: '🇨🇭', pattern: /^[7][0-9]{8}$/, placeholder: '712345678' },
    { code: '+43', country: 'AT', name: 'Austria', flag: '🇦🇹', pattern: /^[6-7][0-9]{8,13}$/, placeholder: '6123456789' },
    { code: '+32', country: 'BE', name: 'Belgium', flag: '🇧🇪', pattern: /^[4][0-9]{8}$/, placeholder: '412345678' },
    { code: '+46', country: 'SE', name: 'Sweden', flag: '🇸🇪', pattern: /^[7][0-9]{8}$/, placeholder: '712345678' },
    { code: '+47', country: 'NO', name: 'Norway', flag: '🇳🇴', pattern: /^[4-9][0-9]{7}$/, placeholder: '41234567' },
    { code: '+45', country: 'DK', name: 'Denmark', flag: '🇩🇰', pattern: /^[2-9][0-9]{7}$/, placeholder: '21234567' },

    // North America
    { code: '+1', country: 'US', name: 'United States', flag: '🇺🇸', pattern: /^[2-9][0-9]{9}$/, placeholder: '2123456789' },
    { code: '+1', country: 'CA', name: 'Canada', flag: '🇨🇦', pattern: /^[2-9][0-9]{9}$/, placeholder: '4161234567' },

    // Asia
    { code: '+91', country: 'IN', name: 'India', flag: '🇮🇳', pattern: /^[6-9][0-9]{9}$/, placeholder: '9123456789' },
    { code: '+86', country: 'CN', name: 'China', flag: '🇨🇳', pattern: /^[1][0-9]{10}$/, placeholder: '13123456789' },
    { code: '+81', country: 'JP', name: 'Japan', flag: '🇯🇵', pattern: /^[7-9][0-9]{9}$/, placeholder: '9012345678' },
    { code: '+82', country: 'KR', name: 'South Korea', flag: '🇰🇷', pattern: /^[1][0-9]{9}$/, placeholder: '1012345678' },
    { code: '+60', country: 'MY', name: 'Malaysia', flag: '🇲🇾', pattern: /^[1][0-9]{8,9}$/, placeholder: '123456789' },
    { code: '+65', country: 'SG', name: 'Singapore', flag: '🇸🇬', pattern: /^[8-9][0-9]{7}$/, placeholder: '81234567' },
    { code: '+66', country: 'TH', name: 'Thailand', flag: '🇹🇭', pattern: /^[6-9][0-9]{8}$/, placeholder: '812345678' },
    { code: '+84', country: 'VN', name: 'Vietnam', flag: '🇻🇳', pattern: /^[3-9][0-9]{8}$/, placeholder: '912345678' },
    { code: '+63', country: 'PH', name: 'Philippines', flag: '🇵🇭', pattern: /^[9][0-9]{9}$/, placeholder: '9123456789' },
    { code: '+62', country: 'ID', name: 'Indonesia', flag: '🇮🇩', pattern: /^[8][0-9]{8,11}$/, placeholder: '812345678' },
    { code: '+92', country: 'PK', name: 'Pakistan', flag: '🇵🇰', pattern: /^[3][0-9]{9}$/, placeholder: '3012345678' },
    { code: '+880', country: 'BD', name: 'Bangladesh', flag: '🇧🇩', pattern: /^[1][0-9]{9}$/, placeholder: '1712345678' },

    // Africa
    { code: '+27', country: 'ZA', name: 'South Africa', flag: '🇿🇦', pattern: /^[6-8][0-9]{8}$/, placeholder: '712345678' },
    { code: '+234', country: 'NG', name: 'Nigeria', flag: '🇳🇬', pattern: /^[7-9][0-9]{9}$/, placeholder: '8012345678' },
    { code: '+254', country: 'KE', name: 'Kenya', flag: '🇰🇪', pattern: /^[7][0-9]{8}$/, placeholder: '712345678' },
    { code: '+212', country: 'MA', name: 'Morocco', flag: '🇲🇦', pattern: /^[6-7][0-9]{8}$/, placeholder: '612345678' },
    { code: '+213', country: 'DZ', name: 'Algeria', flag: '🇩🇿', pattern: /^[5-7][0-9]{8}$/, placeholder: '551234567' },
    { code: '+216', country: 'TN', name: 'Tunisia', flag: '🇹🇳', pattern: /^[2-9][0-9]{7}$/, placeholder: '21234567' },

    // Oceania
    { code: '+61', country: 'AU', name: 'Australia', flag: '🇦🇺', pattern: /^[4][0-9]{8}$/, placeholder: '412345678' },
    { code: '+64', country: 'NZ', name: 'New Zealand', flag: '🇳🇿', pattern: /^[2][0-9]{7,9}$/, placeholder: '21234567' },

    // South America
    { code: '+55', country: 'BR', name: 'Brazil', flag: '🇧🇷', pattern: /^[1-9][0-9]{10}$/, placeholder: '11987654321' },
    { code: '+54', country: 'AR', name: 'Argentina', flag: '🇦🇷', pattern: /^[9][0-9]{8}$/, placeholder: '911234567' },
    { code: '+56', country: 'CL', name: 'Chile', flag: '🇨🇱', pattern: /^[9][0-9]{8}$/, placeholder: '912345678' },
    { code: '+57', country: 'CO', name: 'Colombia', flag: '🇨🇴', pattern: /^[3][0-9]{9}$/, placeholder: '3012345678' },
    { code: '+51', country: 'PE', name: 'Peru', flag: '🇵🇪', pattern: /^[9][0-9]{8}$/, placeholder: '912345678' },
    { code: '+52', country: 'MX', name: 'Mexico', flag: '🇲🇽', pattern: /^[1][0-9]{9}$/, placeholder: '1234567890' }
  ],

  // Helper functions
  getCountryByCode: function(code) {
    return this.countries.find(country => country.code === code);
  },

  getPatternByCode: function(code) {
    const country = this.getCountryByCode(code);
    return country ? country.pattern : null;
  },

  getPlaceholderByCode: function(code) {
    const country = this.getCountryByCode(code);
    return country ? country.placeholder : '';
  },

  validatePhone: function(countryCode, phoneNumber) {
    const pattern = this.getPatternByCode(countryCode);
    if (!pattern) return true; // Allow if no pattern defined
    const cleanNumber = phoneNumber.replace(/\D/g, '');
    return pattern.test(cleanNumber);
  }
};