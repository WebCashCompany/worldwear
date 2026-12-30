// Prepara o sistema para rodar neste computador: cria o .env.local e pede só a chave secreta do Supabase.
// Rode com: npm run preparar. Nunca troca o que já está preenchido.
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';

const raiz = new URL('../', import.meta.url), arq = fileURLToPath(new URL('.env.local', raiz)), modelo = readFileSync(new URL('.env.example', raiz), 'utf8');
let texto = (existsSync(arq) ? readFileSync(arq, 'utf8') : modelo.replace(/^ENDERECO=.*$/m, 'ENDERECO=http://localhost:3000').replace(/^# Copie para .env.*$/m, '# Só deste computador. Nunca vai para o GitHub.')).replace(/\r\n/g, '\n');
const le = k => texto.match(new RegExp(`^${k}=[ \\t]*(.*)$`, 'm'))?.[1].trim().replace(/^(["'])(.*)\1$/, '$2') || '';
const poe = (k, v) => { const linha = `${k}=${v}`, r = new RegExp(`^(?:# ?)?${k}=.*$`, 'm'); texto = r.test(texto) ? texto.replace(r, () => linha) : `${texto.trimEnd()}\n${linha}\n`; };
const padrao = k => modelo.match(new RegExp(`^${k}=(.*)$`, 'm'))?.[1].trim() || '';
const guarda = () => writeFileSync(arq, texto, { mode: 0o600 });

for (const k of ['SUPABASE_URL', 'SUPABASE_CHAVE_PUBLICA']) if (!le(k)) poe(k, padrao(k));
if (!le('ENDERECO')) poe('ENDERECO', 'http://localhost:3000');
if (!le('CHAVE_SEGREDOS')) poe('CHAVE_SEGREDOS', randomBytes(32).toString('hex'));
if (!le('CODIGO_ADMIN')) poe('CODIGO_ADMIN', randomBytes(9).toString('hex'));
if (!le('RECORTE_URL')) poe('RECORTE_URL', 'http://127.0.0.1:7000');
guarda();

const papel = c => { try { return JSON.parse(Buffer.from(c.split('.')[1], 'base64url').toString()).role; } catch { return ''; } };
/** Devolve o motivo se a chave não servir. */
async function confere(c) {
  if (c.startsWith('sb_publishable_') || papel(c) === 'anon') return 'Essa é a chave pública. Copie a que começa com sb_secret_.';
  if (!c.startsWith('sb_secret_') && papel(c) !== 'service_role') return 'Isso não parece a chave secreta. Ela começa com sb_secret_.';
  const r = await fetch(`${le('SUPABASE_URL')}/rest/v1/configuracao?select=chave&limit=1`, { headers: { apikey: c, ...(papel(c) && { Authorization: `Bearer ${c}` }) }, signal: AbortSignal.timeout(20_000) }).catch(() => null);
  return !r ? 'Sem conexão com o Supabase. Confira a internet e tente de novo.' : r.ok ? '' : r.status === 401 ? 'O Supabase recusou a chave. Copie de novo, inteira.' : `O Supabase respondeu com erro ${r.status}. Confira se o projeto está ligado.`;
}
function perguntar(t) { // o que for colado não aparece na tela
  return new Promise(ok => { const r = createInterface({ input: process.stdin, output: process.stdout, terminal: true }); let mudo = false; r._writeToOutput = s => { if (!mudo) process.stdout.write(s); }; r.question(t, v => { r.close(); process.stdout.write('\n'); ok(v.trim().replace(/^["']|["']$/g, '')); }); r.on('SIGINT', () => { process.stdout.write('\n'); process.exit(1); }); mudo = true; });
}

const ref = le('SUPABASE_URL').match(/^https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1], onde = ref ? `https://supabase.com/dashboard/project/${ref}/settings/api-keys` : 'Supabase, em Project Settings > API Keys';
let chave = le('SUPABASE_CHAVE_SECRETA'), erro = chave ? await confere(chave) : 'vazia';
if (erro && !process.stdin.isTTY) { console.log(`Falta a chave secreta do Supabase${chave ? `: ${erro}` : ''}. Coloque em SUPABASE_CHAVE_SECRETA, no arquivo .env.local.\nEla fica em ${onde}`); process.exit(1); }
if (erro) console.log(`\nFalta só a chave secreta do Supabase.\n\n1. Abra ${onde}\n2. Em "Secret keys", copie a chave que começa com sb_secret_\n3. Cole aqui e aperte Enter. Ela não aparece na tela.\n`);
for (let n = 0; erro && n < 5; n++) { chave = await perguntar('Chave secreta: '); erro = chave ? await confere(chave) : 'Nada foi colado.'; if (erro) console.log(erro); }
if (erro) process.exit(1);
poe('SUPABASE_CHAVE_SECRETA', chave); guarda();
console.log(`\nTudo pronto. O banco respondeu.\n\nLigue o sistema com:  npm run dev\nDepois abra:          ${le('ENDERECO')}\n\nPara abrir a administração, crie a sua conta e use em /admin/ativar o código ${le('CODIGO_ADMIN')}${ref ? '\n\nAtenção: aqui você usa o banco de verdade. O que criar fica lá.' : ''}\n`);
