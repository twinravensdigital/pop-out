// Builds the folder the Android app loads (www/). Run with: node build-www.js
const fs = require('fs');
const esbuild = require('esbuild');
const path = require('path');
const root = __dirname;
const out = path.join(root, 'www');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
['index.html', 'fonts.css', 'bungee-latin-400-normal.woff2', 'space-grotesk-latin-500-normal.woff2', 'space-grotesk-latin-700-normal.woff2', 'icon-1024.png'].forEach((f) => fs.copyFileSync(path.join(root, f), path.join(out, f)));
esbuild.buildSync({ entryPoints: [path.join(root, 'native.src.js')], bundle: true, minify: true, format: 'iife', target: 'es2019', outfile: path.join(out, 'native.js') });
// The store app loads native.js first so the plugins exist before the game starts.
const idx = path.join(out, 'index.html');
let html = fs.readFileSync(idx, 'utf8');
if (!html.includes('<script>')) throw new Error('index.html has no <script> tag to put native.js before');
html = html.replace('<script>', '<script src="native.js"></script>\n<script>');
fs.writeFileSync(idx, html);
console.log('www/ built: ' + fs.readdirSync(out).length + ' files');
