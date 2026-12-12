// src/data/rows.js

/**
 * Converts a 2D array of values (where row 1 is header) into an array of objects.
 * Row numbers are 1-based Sheet row numbers.
 * @param {string[][]} values - The raw sheet data.
 * @returns {{rowNumber: number, [key: string]: any}[]} Array of structured objects.
 */
export function rowsToObjects(values) {
  if (!values || values.length === 0) {
    return [];
  }

  const headerRow = values[0];
  // Headers are derived from the first row, only considering non-empty strings
  // Keep each header's column position; a blank header cell is skipped, never shifts the rest.
  const headers = headerRow.map((cell) => (typeof cell === 'string' ? cell.trim() : String(cell ?? '').trim()));
  const results = [];

  for (let i = 1; i < values.length; i++) {
    const rowData = values[i];
    const rowNumber = i + 1;

    // Check if the row is fully blank (empty array or all cells are whitespace/empty)
    const isRowBlank = rowData.every(cell => 
      typeof cell === 'string' ? cell.trim() === '' : 
      cell === null || cell === undefined || String(cell) === ''
    );
    
    // If the row is empty array OR it's completely blank, we skip adding to results, but the loop structure handles rowNumber progression implicitly.
    // Note: The test implies that if a row is blank, it should NOT be included in the resulting array.
    if (isRowBlank && rowData.length === 0) {
        continue;
    }
    
    // A row is considered blank if it is empty, OR every cell is empty/whitespace.
    const isTrulyBlank = rowData.length === 0 || rowData.every(cell => 
        typeof cell === 'string' ? cell.trim() === '' : cell === null || cell === undefined
    );

    if (isTrulyBlank) {
        continue;
    }

    const rowObject = { rowNumber };

    // Map data fields based on available headers
    for (let j = 0; j < headers.length; j++) {
      const header = headers[j];
      if (!header) continue;
      let value = rowData[j];
      
      // Handle null/undefined
      if (value === null || value === undefined) {
        value = '';
      } else if (typeof value !== 'string') {
        // Non-string cells converted using String()
        value = String(value);
      }
      
      // Set value, which naturally handles missing trailing cells being undefined in rowData[j] if rowData is short,
      // but we need to explicitly handle the case where rowData[j] might be undefined due to being shorter than headers.
      rowObject[header] = (rowData[j] === undefined) ? '' : value;
    }

    // Handle cases where the row data might be longer than headers, or if headers were extracted incompletely (though unlikely given the structure).
    // The requirement "Unknown columns are kept" implies we only worry about mapping to defined headers.
    
    results.push(rowObject);
  }

  return results;
}

/**
 * Converts a 0-based column index to its Excel column letter representation.
 * @param {number} index0 - The 0-based column index.
 * @returns {string} The column letter (e.g., 'A', 'AA').
 */
export function columnLetter(index0) {
  let dividend = index0 + 1;
  let column = '';
  while (dividend > 0) {
    const remainder = (dividend - 1) % 26;
    column = String.fromCharCode(65 + remainder) + column;
    dividend = Math.floor((dividend - 1) / 26);
  }
  return column;
}

/**
 * Generates an A1 style cell range string.
 * @param {string} tab - The name of the worksheet tab.
 * @param {string[]} headers - Array of known column headers.
 * @param {string} field - The header name to locate.
 * @param {number} rowNumber - The 1-based row number.
 * @returns {string} The cell range string (e.g., 'Sheet'!K7).
 * @throws {Error} If the field is not found in headers.
 */
export function cellRange(tab, headers, field, rowNumber) {
  const fieldIndex = headers.indexOf(field);
  if (fieldIndex === -1) {
    throw new Error(`Field '${field}' not found in headers.`);
  }

  const columnLetterStr = columnLetter(fieldIndex);
  const range = `${columnLetterStr}${rowNumber}`;
  
  // Escape single quotes in tab name
  const escapedTab = tab.replace(/'/g, "''");
  
  return `'${escapedTab}'!${range}`;
}

/**
 * Parses a date string into 'YYYY-MM-DD' format if valid, otherwise returns null.
 * Accepts 'YYYY-MM-DD', 'd/m/yyyy', or 'dd/mm/yyyy'.
 * @param {string} s - The date string to parse.
 * @returns {'YYYY-MM-DD' | null} The ISO date string or null.
 */
export function parseDate(s) {
  if (typeof s !== 'string') return null;
  const t = s.trim();
  let y, m, d;
  let match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (match) {
    [y, m, d] = [match[1], match[2], match[3]].map(Number);
  } else if ((match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t))) {
    [d, m, y] = [match[1], match[2], match[3]].map(Number); // en_IE: day first
  } else {
    return null;
  }
  // Round-trip check rejects impossible dates (31/02, month 13) instead of rolling them over.
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/**
 * Gets the calendar date string for 'now' in a specified time zone using 'en-CA' format.
 * @param {Date} now - The Date object to use.
 * @param {string} [tz='Europe/Dublin'] - The target timezone string.
 * @returns {string} The date in 'YYYY-MM-DD' format specific to the target timezone.
 */
export function todayIso(now, tz = 'Europe/Dublin') {
  const options = {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  };
  // Use 'en-CA' for YYYY-MM-DD formatting consistency
  return new Intl.DateTimeFormat('en-CA', options).format(now);
}
