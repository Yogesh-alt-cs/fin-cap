export interface SensitiveCheckResult {
  blocked: boolean;
  reason?: string;
  matchedType?: 'OTP / PIN' | 'Card Number' | 'CVV' | 'Aadhaar-like Number' | 'PAN';
}

/**
 * Client-side sensitive data detector (PRD Section 9.4).
 * Blocks messages that look like 4-6 digit OTP/PIN after trigger words,
 * 16-digit card numbers, CVV, Aadhaar-like 12-digit numbers, or PAN format.
 */
export function detectSensitiveData(text: string): SensitiveCheckResult {
  const input = text.trim();
  if (!input) return { blocked: false };

  if (/(?:\b\d{4}[\s-]?){3}\d{4}\b/.test(input) || /\b\d{16}\b/.test(input)) {
    return {
      blocked: true,
      matchedType: 'Card Number',
      reason:
        'This looks like a 16-digit card number. Please remove real card numbers before sending.',
    };
  }

  if (/\b[A-Z]{5}\d{4}[A-Z]\b/i.test(input)) {
    return {
      blocked: true,
      matchedType: 'PAN',
      reason: 'This looks like a PAN number. Never share real identity numbers.',
    };
  }

  if (/\b\d{4}\s?\d{4}\s?\d{4}\b/.test(input)) {
    return {
      blocked: true,
      matchedType: 'Aadhaar-like Number',
      reason: 'This looks like a 12-digit ID/Aadhaar number. FinCap never accepts real ID numbers.',
    };
  }

  if (
    /\b(?:otp|pin|mpin|upi\s*pin|passcode|verification\s*code)\b[^0-9]{0,20}\b\d{4,6}\b/i.test(
      input,
    ) ||
    /\b\d{4,6}\b[^a-z0-9]{0,16}\b(?:is\s+my|otp|pin|mpin)\b/i.test(input)
  ) {
    return {
      blocked: true,
      matchedType: 'OTP / PIN',
      reason:
        'Blocked for your safety: this looks like an OTP or PIN. Never type or share real OTPs or UPI PINs anywhere.',
    };
  }

  if (/\bcvv\b[^0-9]{0,12}\b\d{3,4}\b/i.test(input)) {
    return {
      blocked: true,
      matchedType: 'CVV',
      reason: 'Blocked for your safety: this looks like a card CVV. Remove card details first.',
    };
  }

  return { blocked: false };
}

export interface ScamAnalysis {
  risk_level: 'safe' | 'suspicious' | 'likely_scam';
  red_flags: string[];
  explanation: string;
  what_to_do: string[];
  confidence_note: string;
}
