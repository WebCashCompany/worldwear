import { esquemaItens } from '@/lib/esquemas';
import { corpoJson, freio, lojaAtiva, resposta, sacolaAtual } from '@/servidor/api';
import { config } from '@/servidor/config';
import { comEnderecoPublico } from '@/servidor/imagens';
import { produtosDaLoja } from '@/servidor/loja';

export async function POST(req: Request) {
  const c = await corpoJson(req), itens = esquemaItens.safeParse(c?.itens); if (!itens.success) return resposta({ erro: 'Sacola inválida.' }, 400);
  if (!(await freio(req, 'sacola', 60, 300))) return resposta({ erro: 'Espere um minuto e tente de novo.' }, 429);
  const loja = await lojaAtiva(c.loja); if (!loja) return resposta({ erro: 'Loja fora do ar.' }, 404);
  return resposta({ itens: comEnderecoPublico(sacolaAtual(await produtosDaLoja(loja.id, true), itens.data), await config()) });
}
