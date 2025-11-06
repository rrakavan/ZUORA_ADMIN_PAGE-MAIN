/**
 * Maps country names to ISO 3166-1 alpha-2 country codes
 * Returns the input if it's already a valid 2-letter code
 */

const countryNameToCodeMap: Record<string, string> = {
  // United Kingdom variations
  'united kingdom': 'GB',
  'uk': 'GB',
  'great britain': 'GB',
  'britain': 'GB',
  
  // United States variations
  'united states': 'US',
  'united states of america': 'US',
  'usa': 'US',
  'us': 'US',
  
  // Common European countries
  'germany': 'DE',
  'deutschland': 'DE',
  'france': 'FR',
  'spain': 'ES',
  'espana': 'ES',
  'italy': 'IT',
  'italia': 'IT',
  'netherlands': 'NL',
  'holland': 'NL',
  'belgium': 'BE',
  'portugal': 'PT',
  'greece': 'GR',
  'poland': 'PL',
  'austria': 'AT',
  'switzerland': 'CH',
  'sweden': 'SE',
  'norway': 'NO',
  'denmark': 'DK',
  'finland': 'FI',
  'ireland': 'IE',
  'czech republic': 'CZ',
  'hungary': 'HU',
  'romania': 'RO',
  'bulgaria': 'BG',
  
  // Other common countries
  'canada': 'CA',
  'australia': 'AU',
  'new zealand': 'NZ',
  'japan': 'JP',
  'china': 'CN',
  'india': 'IN',
  'brazil': 'BR',
  'mexico': 'MX',
  'south korea': 'KR',
  'singapore': 'SG',
  'hong kong': 'HK',
  'south africa': 'ZA',
};

/**
 * Converts a country name to ISO 3166-1 alpha-2 country code
 * @param countryName - Country name or already a country code
 * @returns ISO 3166-1 alpha-2 code (e.g., "GB", "US") or undefined if invalid
 */
export function getCountryCode(countryName: string): string | undefined {
  if (!countryName || typeof countryName !== 'string') {
    return undefined;
  }

  const normalized = countryName.trim().toLowerCase();

  // If it's already a 2-letter code (uppercase or lowercase), return uppercase
  if (/^[A-Za-z]{2}$/.test(normalized)) {
    return normalized.toUpperCase();
  }

  // Check the mapping
  const code = countryNameToCodeMap[normalized];
  if (code) {
    return code;
  }

  // If not found in map but looks like it might be a code, return uppercase
  // Otherwise return undefined to indicate we couldn't convert it
  return undefined;
}

/**
 * Checks if a string is a valid ISO 3166-1 alpha-2 country code
 */
export function isValidCountryCode(code: string): boolean {
  return /^[A-Z]{2}$/.test(code.trim().toUpperCase());
}
