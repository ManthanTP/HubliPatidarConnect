import { resolve } from 'node:path';
import sharp from 'sharp';

const sourceIcon = resolve(process.cwd(), 'brand/app-icon-1024.png');

async function generate() {
  // Web favicons & PWA icons
  await sharp(sourceIcon)
    .resize(32, 32)
    .png()
    .toFile(resolve(process.cwd(), 'public/favicon-32x32.png'));
  await sharp(sourceIcon)
    .resize(180, 180)
    .png()
    .toFile(resolve(process.cwd(), 'public/apple-touch-icon.png'));
  await sharp(sourceIcon)
    .resize(192, 192)
    .png()
    .toFile(resolve(process.cwd(), 'public/icon-192.png'));
  await sharp(sourceIcon)
    .resize(512, 512)
    .png()
    .toFile(resolve(process.cwd(), 'public/icon-512.png'));

  // Android adaptive icon background (#5C1031 solid)
  await sharp({
    create: {
      width: 1024,
      height: 1024,
      channels: 4,
      background: { r: 92, g: 16, b: 49, alpha: 1 },
    },
  })
    .png()
    .toFile(resolve(process.cwd(), 'assets/icon-background.png'));

  // Android adaptive icon foreground with artwork inside the central 66% safe zone (676x676 centered)
  const scaledForeground = await sharp(sourceIcon).resize(676, 676).png().toBuffer();
  await sharp({
    create: {
      width: 1024,
      height: 1024,
      channels: 4,
      background: { r: 92, g: 16, b: 49, alpha: 1 },
    },
  })
    .composite([{ input: scaledForeground, gravity: 'center' }])
    .png()
    .toFile(resolve(process.cwd(), 'assets/icon-foreground.png'));

  console.log('Generated web favicons and Android adaptive icon source layers.');
}

void generate();
