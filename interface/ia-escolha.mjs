// Fastech-Editor — escolha do motor de IA (OpenCode ou Claude Code opcional).
// Guardada em projetos\ia-escolha.json. A escolha antiga do Claude continua em
// projetos\claude-escolha.json e não é apagada nem convertida.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MOTORES = {
  opencode: 'OpenCode — sem assinatura',
  claude: 'Claude Code — opcional',
};
export const MODELO_OPENCODE_PREFERIDO = 'opencode/deepseek-v4.1-flash-free';

const ARQ = process.env.FASTECH_IA_ESCOLHA || path.join(
  path.dirname(fileURLToPath(import.meta.url)), '..', 'projetos', 'ia-escolha.json');

const modeloValido = (v) => {
  const s = String(v ?? '').trim();
  return /^[A-Za-z0-9][A-Za-z0-9._-]*\/[A-Za-z0-9][A-Za-z0-9._:/-]*$/.test(s) && s.length <= 200 ? s : '';
};
const limpar = (d = {}) => ({
  // '' = ainda não escolheu explicitamente; o padrão depende do que está instalado
  motor: Object.hasOwn(MOTORES, String(d.motor ?? '')) ? String(d.motor) : '',
  modeloOpenCode: modeloValido(d.modeloOpenCode),
});

let atual = null;
export function escolhaIA() {
  if (!atual) {
    try { atual = limpar(JSON.parse(fs.readFileSync(ARQ, 'utf8'))); }
    catch { atual = limpar(); }
  }
  return { ...atual };
}

export function salvarEscolhaIA(d = {}) {
  atual = limpar({ ...escolhaIA(), ...d });
  try {
    fs.mkdirSync(path.dirname(ARQ), { recursive: true });
    fs.writeFileSync(ARQ, JSON.stringify(atual, null, 1), 'utf8');
  } catch {}
  return escolhaIA();
}

/** Motor efetivo: escolha explícita vence; sem ela, OpenCode se instalado, senão Claude. */
export function resolverMotor(infoOpenCode = null) {
  const g = escolhaIA();
  if (g.motor) return g.motor;
  return infoOpenCode?.instalado ? 'opencode' : 'claude';
}

/**
 * Modelo OpenCode efetivo. Um provider/model vindo no pedido vence; depois a escolha
 * salva; sem escolha, o DeepSeek gratuito se ele estiver na lista; senão '' (padrão do OpenCode).
 */
export function resolverModeloOpenCode(modeloPedido = '', infoOpenCode = null) {
  const pedido = modeloValido(modeloPedido);
  if (pedido) return pedido;
  const salvo = escolhaIA().modeloOpenCode;
  if (salvo) return salvo;
  const modelos = infoOpenCode?.modelos || [];
  return modelos.includes(MODELO_OPENCODE_PREFERIDO) ? MODELO_OPENCODE_PREFERIDO : '';
}

export { modeloValido as modeloOpenCodeValido };
