// 用法：CW_FAMILY_PASSWORD=家庭密码 CW_UPLOAD_TOKEN=github_pat_xxx node journal-tools/encrypt-token.mjs
// 把 AES-GCM 密文写入 citywalk-assets/journal-auth.js（不写入任何明文）。
import { webcrypto as c } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const pw = process.env.CW_FAMILY_PASSWORD, tok = process.env.CW_UPLOAD_TOKEN;
if (!pw || !tok) { console.error('需要环境变量 CW_FAMILY_PASSWORD 和 CW_UPLOAD_TOKEN'); process.exit(1); }
if (!/^(github_pat_|ghp_)/.test(tok)) { console.error('CW_UPLOAD_TOKEN 看起来不是 GitHub token'); process.exit(1); }
const IT = 600000, b64 = (u) => Buffer.from(u).toString('base64');
const salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12));
const km = await c.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
const key = await c.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: IT, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const ct = new Uint8Array(await c.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(tok)));
const out = resolve(dirname(fileURLToPath(import.meta.url)), '../citywalk-assets/journal-auth.js');
writeFileSync(out, '/* 家长上传凭据（AES-GCM 密文，PBKDF2-SHA256 ' + IT + ' 次）。由 journal-tools/encrypt-token.mjs 生成。 */\nwindow.CWAUTH=' + JSON.stringify({ v: 1, it: IT, s: b64(salt), iv: b64(iv), ct: b64(ct) }) + ';\n');
console.log('已写入', out);
