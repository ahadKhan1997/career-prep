import { parseDate } from '../data/rows.js';

/**
 * Determines the current operational phase based on the given settings and the current date.
 *
 * @param {Array<{key: string, value: string}>} settingsRows - Array of settings rows from the Settings tab.
 * @param {string} todayIso - The current date in ISO format ('YYYY-MM-DD').
 * @returns {{number: 1|2|3|4, name: string, daysToTarget: number}} The current phase details.
 */
export function currentPhase(settingsRows, todayIso) {
  const settingsMap = settingsRows.reduce((acc, row) => {
    acc[row.key] = row.value;
    return acc;
  }, {});

  // Parse dates using parseDate immediately, as they are crucial for comparison and calculations.
  // The phase logic relies on comparing 'today' (ISO) against parsed settings dates.

  const phase1End = settingsMap.phase1_end ? parseDate(settingsMap.phase1_end) : null;
  const phase2End = settingsMap.phase2_end ? parseDate(settingsMap.phase2_end) : null;
  const targetDate = settingsMap.target_date ? parseDate(settingsMap.target_date) : null;
  const startDate = settingsMap.start_date ? parseDate(settingsMap.start_date) : null;

  // Convert todayIso to a Date object for comparison. Since the test fixture seems to use
  // direct string comparison against YYYY-MM-DD formatted dates (which Date() handles poorly
  // without timezone context), we rely on the fact that parseDate returns 'YYYY-MM-DD' string,
  // and we must compare these strings lexicographically or ensure both sides are UTC-aligned.
  // The test fixture comparison suggests date string comparison works if both are YYYY-MM-DD.

  // To handle <= comparison correctly, we convert 'todayIso' to a comparable date object,
  // ensuring UTC midnight alignment for consistency with how settings dates should behave.
  const today = new Date(todayIso + 'T00:00:00.000Z');

  // Helper to convert 'YYYY-MM-DD' string (which is guaranteed by parseDate if successful) to Date object UTC midnight
  const dateFromIsoString = (isoStr) => {
    if (!isoStr) return null;
    const [year, month, day] = isoStr.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day));
  };

  const phase1EndDate = dateFromIsoString(phase1End);
  const phase2EndDate = dateFromIsoString(phase2End);
  const targetDateObject = dateFromIsoString(targetDate);


  let phaseNumber;
  let phaseName;

  // Phase 1: Foundations (today <= phase1_end) - Includes dates before start_date
  // The logic must align with the tests: if phase1_end is set, we check this first.
  if (phase1EndDate && today <= phase1EndDate) {
    phaseNumber = 1;
    phaseName = 'Foundations';
  }
  // Phase 2: Core (today <= phase2_end)
  else if (phase2EndDate && today <= phase2EndDate) {
    phaseNumber = 2;
    phaseName = 'Core';
  }
  // Phase 3: Interview mode (today <= target_date)
  else if (targetDateObject && today <= targetDateObject) {
    phaseNumber = 3;
    phaseName = 'Interview mode';
  }
  // Phase 4: Maintenance (later)
  else {
    phaseNumber = 4;
    phaseName = 'Maintenance';
  }

  // --- Days to Target Calculation ---
  let daysToTarget = 0;

  if (targetDateObject) {
    // Target date is targetDateObject (UTC midnight)
    // Today is 'today' (UTC midnight)
    
    // Difference in milliseconds
    const diffMs = targetDateObject.getTime() - today.getTime();
    
    // Difference in days, rounded down (floor) for calendar days
    let diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    // Never below 0
    daysToTarget = Math.max(0, diffDays);
  }

  return {
    number: phaseNumber,
    name: phaseName,
    daysToTarget: daysToTarget,
  };
}
