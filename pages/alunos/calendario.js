/* TELAS DE CALENDÁRIO — o conteúdo é desenhado por js/calendario.js */
[["calendario", "calendário da turma"], ["calendario-escolar", "calendário escolar"],
 ["calendario-professor", "prazos de atividades"], ["calendario-gestao", "calendário da gestão"]]
  .forEach(([nome, titulo]) => {
    PAGES[nome] = `
<section class="screen screen-app">
  <header class="app-bar"><span class="app-bar-title">${titulo}</span></header>
  <div class="back-row"><button class="btn-voltar" data-voltar>← voltar</button></div>
  <div class="cal" id="cal"></div>
</section>`;
  });
