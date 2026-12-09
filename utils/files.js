// Identifies a file by its leading bytes, so a renamed or mislabelled file is rejected.
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPG = Buffer.from([0xff, 0xd8, 0xff]);

function detectImageType(buffer) {
  if (buffer.subarray(0, PNG.length).equals(PNG)) return { mimeType: 'image/png', ext: '.png' };
  if (buffer.subarray(0, JPG.length).equals(JPG)) return { mimeType: 'image/jpeg', ext: '.jpg' };
  return null;
}

module.exports = { detectImageType };
