import { mkdir, readFile, readdir, rm, writeFile, copyFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';

const chunkSize = 6000;
const sourceDir = 'node_modules/three/build';
const vendorDir = 'dist/vendor';
const chunkDir = `${vendorDir}/chunks`;

await mkdir(chunkDir, { recursive: true });
for (const name of await readdir(chunkDir)) await rm(`${chunkDir}/${name}`, { recursive: true, force: true });
await copyFile(`${sourceDir}/three.core.min.js`, `${vendorDir}/three.core.min.js`);
await copyFile(`${sourceDir}/three.module.min.js`, `${vendorDir}/three.module.min.js`);

const [css, template, boot, rules, gameApp] = await Promise.all([
  readFile('dist/style.css', 'utf8'),
  readFile('src/index.template.html', 'utf8'),
  readFile('src/boot.js', 'utf8'),
  readFile('dist/rules.js', 'utf8'),
  readFile('src/game-app.js', 'utf8')
]);

const cssSplit = css.indexOf('@media(min-height:900px)');
if (cssSplit < 0) throw new Error('Cannot split style.css');
await writeFile('dist/style-1.css', css.slice(0, cssSplit));
await writeFile('dist/style-2.css', css.slice(cssSplit));
await writeFile('dist/index.html', template.replace('/* SKYHOP_BOOT */', boot));

const gameData = gzipSync(Buffer.from(`${rules}\n${gameApp}`, 'utf8'), { level: 9 });
const parts = Math.ceil(gameData.length / chunkSize);
for (let index = 0; index < parts; index++) {
  await writeFile(`${chunkDir}/game.${index}.bin`, gameData.subarray(index * chunkSize, (index + 1) * chunkSize));
}
await writeFile(`${chunkDir}/manifest.json`, JSON.stringify({ game: { base: './vendor/chunks/game', parts } }));
await rm('dist/game-app.js', { force: true });
console.log(`Game chunks: ${parts}, ${gameData.length} compressed bytes`);
