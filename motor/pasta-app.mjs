// Fastech-Editor — pasta de dados do programa e compatibilidade com a instalação anterior.
// Os dados novos ficam em %APPDATA%\Fastech-Editor. Se só existir a pasta antiga
// %APPDATA%\VolktraEditor, ela é copiada uma vez para a nova, sem apagar a original.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE_APP = process.env.APPDATA || path.join(os.homedir(), '.config');
export const PASTA_APP = path.join(BASE_APP, 'Fastech-Editor');
export const PASTA_APP_ANTIGA = path.join(BASE_APP, 'VolktraEditor');

export function migrarPastaApp() {
  try {
    if (!fs.existsSync(PASTA_APP) && fs.existsSync(PASTA_APP_ANTIGA)) {
      fs.cpSync(PASTA_APP_ANTIGA, PASTA_APP, { recursive: true, errorOnExist: false });
    }
  } catch {}
  return PASTA_APP;
}

export const envFastech = (nome) => process.env[`FASTECH_${nome}`] || process.env[`VOLKTRA_${nome}`];

migrarPastaApp();
