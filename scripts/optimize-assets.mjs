import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const rootDir = process.cwd();
const sourceHero = path.join(rootDir, 'assets', 'HERO.png');
const targetImgDir = path.join(rootDir, 'src', 'assets', 'images');
const publicImgDir = path.join(rootDir, 'public', 'images');
const faviconDir = path.join(rootDir, 'public', 'favicon');
const faviconSvg = path.join(faviconDir, 'favicon.svg');

async function optimizeAssets() {
  await fs.mkdir(targetImgDir, { recursive: true });
  await fs.mkdir(publicImgDir, { recursive: true });
  await fs.mkdir(faviconDir, { recursive: true });

  // 1. Optimize existing assets/HERO.png into responsive WebP + AVIF + compressed PNG
  const heroExists = await fs
    .access(sourceHero)
    .then(() => true)
    .catch(() => false);

  if (heroExists) {
    // High-resolution WebP for crisp desktop hero (960px wide, preserving transparency)
    await sharp(sourceHero)
      .resize({ width: 960, withoutEnlargement: true })
      .webp({ quality: 86, alphaQuality: 92 })
      .toFile(path.join(targetImgDir, 'hero-portrait.webp'));

    // Mobile-optimized WebP (560px wide) for faster mobile LCP
    await sharp(sourceHero)
      .resize({ width: 560, withoutEnlargement: true })
      .webp({ quality: 84, alphaQuality: 90 })
      .toFile(path.join(targetImgDir, 'hero-portrait-sm.webp'));

    // Compressed PNG fallback
    await sharp(sourceHero)
      .resize({ width: 960, withoutEnlargement: true })
      .png({ compressionLevel: 9, quality: 85 })
      .toFile(path.join(targetImgDir, 'hero-portrait.png'));

    // Generate Social OG Preview Image (1200x630) featuring the orange-dark brand + portrait
    const portraitOg = await sharp(sourceHero)
      .resize({ width: 520, height: 520, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .toBuffer();

    const ogBackgroundSvg = Buffer.from(`
      <svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="glow" cx="72%" cy="45%" r="55%">
            <stop offset="0%" stop-color="#FF5C00" stop-opacity="0.55" />
            <stop offset="55%" stop-color="#9A3412" stop-opacity="0.2" />
            <stop offset="100%" stop-color="#09090B" stop-opacity="0" />
          </radialGradient>
        </defs>
        <rect width="1200" height="630" fill="#09090B" />
        <rect width="1200" height="630" fill="url(#glow)" />
        <rect x="28" y="28" width="1144" height="574" rx="28" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="2" />
        <text x="88" y="170" fill="#FF5C00" font-family="Arial, sans-serif" font-size="24" font-weight="700" letter-spacing="4">SOFTWARE ENGINEERING PORTFOLIO</text>
        <text x="88" y="290" fill="#FAFAFA" font-family="Arial, sans-serif" font-size="96" font-weight="800">MJ</text>
        <text x="88" y="368" fill="#D4D4D8" font-family="Arial, sans-serif" font-size="34" font-weight="500">Full-Stack Developer &amp; SE Undergraduate</text>
        <text x="88" y="438" fill="#A1A1AA" font-family="Arial, sans-serif" font-size="24">React · Node.js · Appwrite · AI Applications · UI/UX</text>
        <rect x="88" y="492" width="220" height="52" rx="26" fill="#FF5C00" />
        <text x="198" y="526" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="20" font-weight="700">Explore Projects</text>
      </svg>
    `);

    await sharp(ogBackgroundSvg)
      .composite([{ input: portraitOg, left: 650, top: 110 }])
      .png({ compressionLevel: 9 })
      .toFile(path.join(publicImgDir, 'og-cover.png'));

    console.log('✓ Optimized HERO.png -> hero-portrait.webp, hero-portrait-sm.webp, hero-portrait.png & og-cover.png');
  } else {
    console.warn('! assets/HERO.png not found — skipped hero optimization.');
  }

  // 2. Generate PNG favicons & PWA icons from favicon.svg
  const svgExists = await fs
    .access(faviconSvg)
    .then(() => true)
    .catch(() => false);

  if (svgExists) {
    const svgBuffer = await fs.readFile(faviconSvg);
    const sizes = [
      { name: 'favicon-32x32.png', size: 32 },
      { name: 'apple-touch-icon.png', size: 180 },
      { name: 'icon-192.png', size: 192 },
      { name: 'icon-512.png', size: 512 },
    ];

    for (const item of sizes) {
      await sharp(svgBuffer)
        .resize(item.size, item.size)
        .png()
        .toFile(path.join(faviconDir, item.name));
    }
    console.log('✓ Generated PNG favicons & PWA app icons from favicon.svg');
  }
}

optimizeAssets().catch((err) => {
  console.error('Asset optimization failed:', err);
  process.exit(1);
});

