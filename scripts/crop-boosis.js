const sharp = require('sharp');
const path = require('path');

async function cropBoosis() {
  const inputPath = path.join(__dirname, '../assets/boo/choose-your-boosis.png');
  const outputDir = path.join(__dirname, '../assets/boo');

  // Get image dimensions
  const metadata = await sharp(inputPath).metadata();
  const { width, height } = metadata;

  console.log(`Image dimensions: ${width}x${height}`);

  // 2 rows, 3 columns
  const cols = 3;
  const rows = 2;
  const cellWidth = Math.floor(width / cols);
  const cellHeight = Math.floor(height / rows);

  console.log(`Cell dimensions: ${cellWidth}x${cellHeight}`);

  // Boosis positions and names (Type 1-6)
  const boosisTypes = [
    { type: 1, row: 0, col: 0, name: 'boosis-type-1' }, // Top left - very fair
    { type: 2, row: 0, col: 1, name: 'boosis-type-2' }, // Top middle - fair/light peach
    { type: 3, row: 0, col: 2, name: 'boosis-type-3' }, // Top right - medium tan
    { type: 4, row: 1, col: 0, name: 'boosis-type-4' }, // Bottom left - warm tan
    { type: 5, row: 1, col: 1, name: 'boosis-type-5' }, // Bottom middle - brown
    { type: 6, row: 1, col: 2, name: 'boosis-type-6' }, // Bottom right - dark brown
  ];

  for (const boosis of boosisTypes) {
    const left = boosis.col * cellWidth;
    const top = boosis.row * cellHeight;

    const outputPath = path.join(outputDir, `${boosis.name}.png`);

    await sharp(inputPath)
      .extract({
        left,
        top,
        width: cellWidth,
        height: cellHeight,
      })
      .toFile(outputPath);

    console.log(`Created: ${boosis.name}.png`);
  }

  console.log('Done! All 6 Boosis cropped successfully.');
}

cropBoosis().catch(console.error);
