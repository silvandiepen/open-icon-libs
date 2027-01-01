import { writeFile } from 'node:fs/promises';
import { loadReferences, renderSheet, sheetPath } from './sheet.mjs';

await writeFile(sheetPath, renderSheet(await loadReferences()));
console.log(`Wrote ${sheetPath}`);
