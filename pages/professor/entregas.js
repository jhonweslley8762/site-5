/* TELAS de atividades, entregas e presença — conteúdo em js/entregas.js */
[["criar-atividade", "criar atividade"], ["lista-entrega", "lista de entrega"],
 ["atualizar-entrega", "atualização de entrega"], ["presenca", "presença"],
 ["responder-atividade", "atividades da turma"]].forEach(([nome, titulo]) => {
  PAGES[nome] = `
<section class="screen screen-app">
  <header class="app-bar ent-barra"><span class="app-bar-title">${titulo}</span></header>
  <div class="back-row"><button class="btn-voltar" data-voltar>← voltar</button></div>
  <div class="cal" id="ent"></div>
</section>`;
});
