import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const [inputPath, outputDir] = process.argv.slice(2);
if (!inputPath || !outputDir) throw new Error('Usage: node tools/extract-armory-icons.mjs <sheet.png> <output-dir>');

const source = PNG.sync.read(readFileSync(inputPath));
const columns = 3;
const rows = 2;
const cellWidth = Math.floor(source.width / columns);
const cellHeight = Math.floor(source.height / rows);
const names = ['iron-sword', 'mithril', 'battle-axe', 'war-hammer', 'arcane-staff', 'gold-sword'];

for (const [index, name] of names.entries()) {
  const output = new PNG({ width: cellWidth, height: cellHeight });
  const sourceX = (index % columns) * cellWidth;
  const sourceY = Math.floor(index / columns) * cellHeight;
  PNG.bitblt(source, output, sourceX, sourceY, cellWidth, cellHeight, 0, 0);
  writeFileSync(`${outputDir}/${name}.png`, PNG.sync.write(output));
}
