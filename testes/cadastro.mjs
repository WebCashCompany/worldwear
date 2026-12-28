// Conta, administração, dados, escolha da loja, contrato e primeira mensalidade.
import { EN, codigo, conf, diz, email, foto, id, nova, rodar, sb } from './base.mjs';
const pe = (p, r) => p.getByLabel(r, { exact: true });
async function criar(p, mail) {
  await p.goto(`${EN}/criar-conta`); await p.getByLabel('E-mail').fill(mail); await p.getByLabel('Crie uma senha').fill('senha-forte-1'); await p.getByRole('button', { name: 'Criar conta' }).click();
  await p.getByRole('heading', { name: 'Veja o seu e-mail' }).waitFor(); await p.getByLabel('Código').fill(codigo(await email(mail))); await p.getByRole('button', { name: 'Confirmar e-mail' }).click(); await p.waitForURL(/primeiro-acesso/);
}
const A = `admin-${id}@teste.com`, L = `dona-${id}@teste.com`, NOME = `Loja ${id}`, SLUG = `loja${id}`, LOJA = EN.replace('://', `://${SLUG}.`);
await rodar('cadastro', async () => {
  const adm = await nova();
  diz('administração: conta e ativação'); await criar(adm, A); await adm.goto(`${EN}/admin/ativar`);
  if (await adm.getByLabel('Código').count()) { await adm.getByLabel('Código').fill('errado-errado'); await adm.getByRole('button', { name: 'Ativar' }).click(); await adm.getByText('Código errado.').waitFor(); await adm.getByLabel('Código').fill(process.env.CODIGO_ADMIN); await adm.getByRole('button', { name: 'Ativar' }).click(); await adm.waitForURL(/admin\/sistema/); }
  else { const { data } = await sb.auth.admin.listUsers({ perPage: 1000 }); await sb.from('admins').insert({ user_id: data.users.find(u => u.email === A).id }); await adm.goto(`${EN}/admin/sistema`); } // a ativação só vale uma vez por banco
  diz('administração: configurações');
  const grupo = t => adm.locator('section.quadro').filter({ hasText: t }).first(), salva = async (t, d) => { const g = grupo(t); for (const [k, v] of Object.entries(d)) await g.getByLabel(k, { exact: true }).fill(v); await g.getByRole('button', { name: 'Salvar' }).click(); await g.getByText('Pronto').waitFor(); };
  await salva('Aparece no contrato', { 'Razão social': 'Cashwear Tecnologia Ltda', CNPJ: '11222333000181', 'Endereço completo': 'Rua Augusta, 100, São Paulo/SP', 'E-mail de atendimento': 'oi@cashwear.com.br', 'WhatsApp de atendimento': '11999998888' });
  await salva('O cliente paga nesta chave', { 'Chave Pix da Cashwear': '11222333000181', 'Nome do titular': 'Cashwear', Cidade: 'São Paulo' });
  await salva('Onde ficam as fotos', { 'ID da conta': 'conta', 'Nome do bucket': 'fotos', 'Access Key ID': 'AK', 'Secret Access Key': 'segredo' }); await grupo('Onde ficam as fotos').getByRole('button', { name: 'Testar' }).click(); await adm.getByText('R2 gravando e lendo').waitFor();
  await foto(adm, 'admin-sistema', true);

  diz('lojista: site e criação de conta'); const p = await nova(); await p.goto(EN); await p.getByLabel('Digite o nome da sua loja').fill(NOME); await p.getByText(`${SLUG}.cashwear.com.br`).waitFor(); await p.getByRole('button', { name: 'Criar minha loja' }).first().click(); await p.waitForURL(/criar-conta/); await foto(p, 'criar-conta');
  await p.getByLabel('E-mail').fill(L); await p.getByLabel('Crie uma senha').fill('senha-forte-1'); await p.getByRole('button', { name: 'Criar conta' }).click(); await p.getByLabel('Código').fill(codigo(await email(L))); await p.getByRole('button', { name: 'Confirmar e-mail' }).click(); await p.waitForURL(/primeiro-acesso/);
  diz('lojista: dados pessoais'); await p.getByRole('button', { name: 'Continuar para a loja' }).click(); await p.getByText('Digite nome e sobrenome.').waitFor(); await foto(p, 'dados-erros');
  await pe(p, 'Nome completo').fill('Marina de Souza'); await pe(p, 'CPF').last().fill('52998224725'); await pe(p, 'Data de nascimento').fill('1990-05-10'); await pe(p, 'Celular').fill('11987654321'); await pe(p, 'CEP').fill('01310100'); await p.waitForFunction(() => document.querySelector('[name=cidade]').value !== '', null, { timeout: 9000 }).catch(() => {});
  for (const [k, v] of [['rua', 'Avenida Paulista'], ['bairro', 'Bela Vista'], ['cidade', 'São Paulo']]) if (!(await p.locator(`[name=${k}]`).inputValue())) await p.locator(`[name=${k}]`).fill(v); if (!(await p.locator('[name=uf]').inputValue())) await p.locator('[name=uf]').selectOption('SP'); await p.locator('[name=numero]').fill('900'); await foto(p, 'dados', true);
  await p.getByRole('button', { name: 'Continuar para a loja' }).click();
  diz('lojista: escolha da loja'); await p.waitForURL(/etapa=loja/); await p.reload(); await p.getByText('disponível').waitFor(); conf((await p.locator('#nl').inputValue()) === NOME, 'o nome digitado no site não veio junto'); await p.locator('.esc-m .it > button').nth(3).click(); await foto(p, 'escolher-loja', true); await p.locator('.esc-m .it > button').first().click(); await p.getByRole('button', { name: 'Continuar para o contrato' }).click();
  diz('lojista: contrato'); await p.getByRole('button', { name: 'Assinar contrato' }).click(); await p.getByText('Marque para continuar.').waitFor(); await p.locator('#li').check(); await p.locator('#ass').fill('Outra Pessoa'); await p.getByRole('button', { name: 'Assinar contrato' }).click(); await p.locator('.cp.mau').waitFor(); await p.locator('#ass').fill('Marina de Souza'); await foto(p, 'contrato', true); await p.getByRole('button', { name: 'Assinar contrato' }).click();
  diz('lojista: mensalidade'); await p.locator('.pg-pix .qr').waitFor(); await p.getByText('R$ 49,90').first().waitFor(); await foto(p, 'pagar', true);
  diz('administração: confirma o Pix da mensalidade'); await adm.goto(`${EN}/admin`); await adm.locator('tr', { hasText: NOME }).getByRole('button', { name: 'Recebi' }).click(); await adm.getByRole('button', { name: 'Confirmar pagamento' }).click(); await adm.getByText('Pagamento confirmado').waitFor(); await foto(adm, 'admin', true);
  diz('lojista: painel liberado'); await p.goto(`${EN}/painel`); await p.waitForURL(/\/painel/); await foto(p, 'painel-vazio', true);

});
