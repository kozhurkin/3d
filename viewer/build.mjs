// Сборка просмотрщика в один файл index.html: node build.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import * as esbuild from 'esbuild';
const dir = path.dirname(fileURLToPath(import.meta.url));
const r = await esbuild.build({ entryPoints: [path.join(dir, 'src/app.js')], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const sample = fs.readFileSync(path.join(dir, 'samples/тумбаВан.b3d')).toString('base64'); // пример, открывается при запуске
let html = fs.readFileSync(path.join(dir, 'src/template.html'), 'utf8').replace('__SAMPLE__', sample);
const i = html.indexOf('__APP__'); html = html.slice(0, i) + js + html.slice(i + 7);
fs.writeFileSync(path.join(dir, 'index.html'), html);
console.log('index.html', (html.length / 1024).toFixed(0), 'КБ');
