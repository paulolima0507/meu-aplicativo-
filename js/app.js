
(function () {
  'use strict';
  var VERSAO_APP = '1.0.1 (Etapa 1)';
  var Util = PLima.Util, Banco = PLima.Banco;
  var TITULOS = { painel: 'Painel', historico: 'Histórico', relatorios: 'Relatórios', ajustes: 'Ajustes' };
  var temporizador;

  function el(id) { return document.getElementById(id); }

  function aviso(texto) {
    var a = el('aviso');
    a.textContent = texto;
    a.classList.add('aviso--visivel');
    clearTimeout(temporizador);
    temporizador = setTimeout(function () { a.classList.remove('aviso--visivel'); }, 2200);
  }

  function mostrarTela(nome) {
    if (!TITULOS[nome]) nome = 'painel';
    document.querySelectorAll('.tela').forEach(function (t) {
      t.classList.toggle('tela--ativa', t.id === 'tela-' + nome);
    });
    document.querySelectorAll('.aba').forEach(function (b) {
      b.classList.toggle('aba--ativa', b.dataset.tela === nome);
    });
    el('titulo-tela').textContent = TITULOS[nome];
    history.replaceState(null, '', '#' + nome);
    window.scrollTo(0, 0);
  }

  function atualizarPainel() {
    return Promise.all([Banco.lerConfig('diaInicioCiclo', 1), Banco.contar('despesas')]).then(function (r) {
      el('p-ciclo').textContent = 'Ciclo iniciado no dia ' + r[0] + ' de cada mês';
      el('p-qtd').textContent = r[1];
      el('p-total').textContent = Util.formatarMoeda(0);
      el('p-anterior').textContent = Util.formatarMoeda(0);
    });
  }

  function iniciarAjustes() {
    var sel = el('dia-ciclo');
    for (var d = 1; d <= 31; d++) {
      var o = document.createElement('option');
      o.value = d; o.textContent = 'Dia ' + d;
      sel.appendChild(o);
    }
    Banco.lerConfig('diaInicioCiclo', 1).then(function (v) { sel.value = v; }).catch(function () {});
    sel.addEventListener('change', function () {
      Banco.gravarConfig('diaInicioCiclo', Number(sel.value))
        .then(atualizarPainel).then(function () { aviso('Dia do ciclo salvo'); })
        .catch(function () { aviso('Não foi possível salvar'); });
    });
    el('i-versao').textContent = VERSAO_APP;
    var instalado = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    el('i-inst').textContent = instalado ? 'Sim' : 'Não (use Compartilhar > Adicionar à Tela de Início)';
  }

  function iniciarBanco() {
    Banco.protegerArmazenamento().then(function (p) {
      el('i-persist').textContent = p ? 'Sim' : 'Não';
    });
    return Banco.abrir().then(function () {
      return Promise.all([Banco.contar('categorias'), atualizarPainel()]);
    }).then(function (r) {
      el('i-banco').textContent = 'Pronto';
      el('i-cats').textContent = r[0];
    }).catch(function () {
      el('i-banco').textContent = 'Indisponível';
      aviso('Não foi possível abrir o armazenamento local');
    });
  }

  function registrarServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    var tinha = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (tinha) aviso('Atualização instalada. Reabra o app para aplicar.');
    });
    function registrar() {
      navigator.serviceWorker.register('service-worker.js').catch(function () {});
    }
    if (document.readyState === 'complete') registrar();
    else window.addEventListener('load', registrar);
  }

  function iniciar() {
    document.querySelectorAll('.aba').forEach(function (b) {
      b.addEventListener('click', function () { mostrarTela(b.dataset.tela); });
    });
    function conexao() { el('offline').hidden = navigator.onLine; }
    window.addEventListener('online', conexao);
    window.addEventListener('offline', conexao);
    conexao();
    iniciarAjustes();
    mostrarTela(location.hash.replace('#', ''));
    iniciarBanco();
    registrarServiceWorker();
  }

  document.addEventListener('DOMContentLoaded', iniciar);
})();
