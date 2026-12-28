import 'server-only';
import { createTransport } from 'nodemailer';
import { config } from './config';

export const h = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export async function emailLigado() { const c = await config(); return !!(c.smtp_host && c.smtp_remetente); }

type Carta = { para: string; assunto: string; linhas: string[]; botao?: { texto: string; url: string }; nomeRemetente?: string; responder?: string; cor?: string; marca?: string };
/** Manda um e-mail simples. Nunca derruba a ação principal: se falhar, registra e devolve false. */
export async function enviarEmail(m: Carta) {
  const c = await config();
  if (!c.smtp_host || !c.smtp_remetente) { console.warn(`E-mail não enviado (SMTP não configurado): ${m.assunto}`); return false; }
  const porta = Number(c.smtp_porta) || 465, marca = m.marca || 'cashwear', cor = m.cor || '#d9122a';
  const html = `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f7eef1;padding:28px 12px;font:16px/1.55 Arial,Helvetica,sans-serif;color:#3a0717"><table role="presentation" align="center" width="100%" style="max-width:540px;background:#fff;border-radius:8px"><tr><td style="padding:28px 30px 34px"><p style="margin:0 0 22px"><b style="background:${h(cor)};color:#fff;padding:7px 14px;font-size:17px">${h(marca)}</b></p>${m.linhas.map(l => `<p style="margin:0 0 14px">${l}</p>`).join('')}${m.botao ? `<p style="margin:24px 0 0"><a href="${h(m.botao.url)}" style="background:#3a0717;color:#fff;text-decoration:none;padding:13px 22px;border-radius:8px;display:inline-block;font-weight:bold">${h(m.botao.texto)}</a></p>` : ''}</td></tr></table></body></html>`;
  const texto = m.linhas.map(l => l.replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")).join('\n\n') + (m.botao ? `\n\n${m.botao.texto}: ${m.botao.url}` : '');
  try {
    const t = createTransport({ host: c.smtp_host, port: porta, secure: porta === 465, requireTLS: porta === 587, auth: c.smtp_usuario ? { user: c.smtp_usuario, pass: c.smtp_senha } : undefined, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000 });
    await t.sendMail({ from: { name: (m.nomeRemetente || 'Cashwear').replace(/["<>\r\n]/g, ''), address: c.smtp_remetente }, to: m.para, replyTo: m.responder, subject: m.assunto.replace(/[\r\n]/g, ' '), html, text: texto });
    return true;
  } catch (e) { console.error('Falha ao enviar e-mail:', (e as Error).message); return false; }
}
