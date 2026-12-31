// Fastech-Editor — janelas próprias de confirmação, aviso e texto.
// Substitui confirm()/alert()/prompt() nativos do navegador ("localhost:4600 diz")
// por uma janela com a identidade do programa. Todas retornam Promise:
//   confirmarFastech(texto)  -> true (confirmou) / false (cancelou, Esc ou clique fora)
//   avisarFastech(texto)     -> undefined (só o botão Entendi)
//   pedirTextoFastech(texto, valorInicial) -> texto digitado / null (cancelou)
// Ações destrutivas (apagar, remover, tirar, descartar, excluir) ganham botão de
// perigo, foco inicial no Cancelar, Enter não confirma e clique fora não cancela.
(function () {
  'use strict';
  var fila = Promise.resolve();

  function ehPerigo(texto) {
    return /\b(apagar|remover|tirar|descartar|excluir|exclu[ií]d)/i.test(String(texto || ''));
  }
  // Primeira linha vira título quando é uma pergunta/frase curta e há mais texto depois.
  function partir(texto) {
    var t = String(texto == null ? '' : texto);
    var corte = t.indexOf('\n');
    if (corte > 0) {
      var titulo = t.slice(0, corte).trim();
      var corpo = t.slice(corte).replace(/^\n+/, '').trim();
      if (titulo && corpo && titulo.length <= 90) return { titulo: titulo, corpo: corpo };
    }
    return { titulo: 'Fastech-Editor', corpo: t.trim() };
  }

  function garantirEstilo() {
    if (document.getElementById('fj-estilo')) return;
    var s = document.createElement('style');
    s.id = 'fj-estilo';
    s.textContent = [
      '.fj-fundo{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;',
      'background:rgba(4,6,18,.66);backdrop-filter:blur(3px);padding:20px;box-sizing:border-box;',
      'font-family:Inter,"Segoe UI",system-ui,sans-serif}',
      '.fj-caixa{width:min(440px,100%);background:linear-gradient(180deg,#171E3D,#141B4D);color:#F5F7FF;',
      'border:1px solid rgba(0,212,245,.28);border-radius:16px;padding:22px 22px 18px;box-sizing:border-box;',
      'box-shadow:0 24px 60px rgba(0,0,0,.55),0 0 0 1px rgba(0,212,245,.08),0 0 34px rgba(0,212,245,.14)}',
      '.fj-titulo{font-family:Sora,Inter,"Segoe UI",sans-serif;font-size:17px;font-weight:700;line-height:1.35;margin:0 0 8px}',
      '.fj-corpo{font-size:14px;line-height:1.55;color:#A8B0D1;white-space:pre-line;margin:0}',
      '.fj-entrada{width:100%;margin-top:14px;padding:10px 12px;border-radius:10px;box-sizing:border-box;',
      'background:#0B1026;color:#F5F7FF;border:1px solid rgba(0,212,245,.35);font:inherit;font-size:14px;outline:none}',
      '.fj-entrada:focus{border-color:#00D4F5;box-shadow:0 0 0 3px rgba(0,212,245,.18)}',
      '.fj-botoes{display:flex;gap:10px;justify-content:flex-end;margin-top:20px;flex-wrap:wrap}',
      '.fj-botao{appearance:none;border:1px solid rgba(168,176,209,.35);background:transparent;color:#F5F7FF;',
      'border-radius:10px;padding:9px 18px;font:inherit;font-size:14px;font-weight:600;cursor:pointer}',
      '.fj-botao:hover{border-color:rgba(0,212,245,.6)}',
      '.fj-botao:focus-visible{outline:2px solid #00D4F5;outline-offset:2px}',
      '.fj-ok{background:linear-gradient(90deg,#00D4F5,#00B8D9);border-color:transparent;color:#04121A}',
      '.fj-ok:hover{filter:brightness(1.08)}',
      '.fj-perigo{background:linear-gradient(90deg,#FF4757,#FF6A00);border-color:transparent;color:#1A0505}',
      '.fj-perigo:hover{filter:brightness(1.08)}'
    ].join('');
    document.head.appendChild(s);
  }

  function abrir(tipo, texto, valorInicial) {
    return new Promise(function (resolver) {
      garantirEstilo();
      var perigo = tipo === 'confirmar' && ehPerigo(texto);
      var partes = partir(texto);
      var fundo = document.createElement('div');
      fundo.className = 'fj-fundo';
      var caixa = document.createElement('div');
      caixa.className = 'fj-caixa';
      caixa.setAttribute('role', tipo === 'avisar' ? 'alertdialog' : 'dialog');
      caixa.setAttribute('aria-modal', 'true');
      caixa.setAttribute('aria-label', partes.titulo);

      var titulo = document.createElement('p');
      titulo.className = 'fj-titulo';
      titulo.textContent = partes.titulo;
      caixa.appendChild(titulo);
      if (partes.corpo) {
        var corpo = document.createElement('p');
        corpo.className = 'fj-corpo';
        corpo.textContent = partes.corpo;
        caixa.appendChild(corpo);
      }

      var entrada = null;
      if (tipo === 'texto') {
        entrada = document.createElement('input');
        entrada.className = 'fj-entrada';
        entrada.type = 'text';
        entrada.value = valorInicial == null ? '' : String(valorInicial);
        caixa.appendChild(entrada);
      }

      var botoes = document.createElement('div');
      botoes.className = 'fj-botoes';
      var btCancelar = null;
      if (tipo !== 'avisar') {
        btCancelar = document.createElement('button');
        btCancelar.type = 'button';
        btCancelar.className = 'fj-botao';
        btCancelar.textContent = 'Cancelar';
        botoes.appendChild(btCancelar);
      }
      var btOk = document.createElement('button');
      btOk.type = 'button';
      btOk.className = 'fj-botao ' + (perigo ? 'fj-perigo' : 'fj-ok');
      btOk.textContent = tipo === 'avisar' ? 'Entendi' : (tipo === 'texto' ? 'Salvar' : 'Confirmar');
      botoes.appendChild(btOk);
      caixa.appendChild(botoes);
      fundo.appendChild(caixa);

      var anterior = document.activeElement;
      var fechado = false;
      function fechar(valor) {
        if (fechado) return;
        fechado = true;
        document.removeEventListener('keydown', tecla, true);
        fundo.remove();
        if (anterior && anterior.focus) { try { anterior.focus(); } catch (e) { /* foco antigo sumiu */ } }
        resolver(valor);
      }
      function cancelar() { fechar(tipo === 'texto' ? null : false); }
      function confirmar() { fechar(tipo === 'texto' ? entrada.value : (tipo === 'avisar' ? undefined : true)); }
      function tecla(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (tipo === 'avisar') confirmar(); else cancelar(); }
        else if (e.key === 'Enter' && !perigo) { e.preventDefault(); e.stopPropagation(); confirmar(); }
        else if (e.key === 'Tab') {
          // mantém o foco dentro da janela
          var focaveis = [entrada, btCancelar, btOk].filter(Boolean);
          var i = focaveis.indexOf(document.activeElement);
          e.preventDefault();
          var proximo = e.shiftKey ? (i <= 0 ? focaveis.length - 1 : i - 1) : (i === focaveis.length - 1 ? 0 : i + 1);
          focaveis[proximo].focus();
        }
      }
      document.addEventListener('keydown', tecla, true);
      fundo.addEventListener('mousedown', function (e) {
        if (e.target === fundo && !perigo) { if (tipo === 'avisar') confirmar(); else cancelar(); }
      });
      btOk.addEventListener('click', confirmar);
      if (btCancelar) btCancelar.addEventListener('click', cancelar);

      document.body.appendChild(fundo);
      // foco inicial no botão seguro: Cancelar nas destrutivas, campo no texto, OK nas demais
      if (entrada) { entrada.focus(); entrada.select(); }
      else if (perigo && btCancelar) btCancelar.focus();
      else btOk.focus();
    });
  }

  function enfileirar(tipo, texto, valorInicial) {
    var resultado = fila.then(function () { return abrir(tipo, texto, valorInicial); });
    fila = resultado.then(function () {}, function () {});
    return resultado;
  }

  var raiz = typeof window !== 'undefined' ? window : globalThis;
  raiz.confirmarFastech = function (texto) { return enfileirar('confirmar', texto); };
  raiz.avisarFastech = function (texto) { return enfileirar('avisar', texto); };
  raiz.pedirTextoFastech = function (texto, valorInicial) { return enfileirar('texto', texto, valorInicial); };
  // exposto para teste da lógica pura
  raiz.__janelasFastech = { ehPerigo: ehPerigo, partir: partir };
})();
