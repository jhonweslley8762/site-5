/* MENU SANDUÍCHE (☰): painel lateral conforme quem está logado */
(() => {
  const SEM_MENU = ["welcome", "role", "login", "primeiro-login", "escola-cadastro", "escola-login", "escola-credenciais"];
  const MENUS = {
    aluno: [["página inicial", "dashboard"], ["área do estudante", "estudante"], ["página pessoal", "pagina-pessoal"],
      ["sala do aluno", "sala-aluno"], ["página escolar", "pagina-escolar"], ["representante de sala", "eleicao-sala"], ["grupos estudantis", "grupos"]],
    professor: [["página inicial", "dashboard"], ["página do professor", "professor"], ["página pessoal", "pagina-pessoal-professor"],
      ["criar atividade", "criar-atividade"], ["lista de entrega", "lista-entrega"], ["presença", "presenca"]],
    gestao: [["página inicial", "dashboard"], ["página da gestão", "gestao"], ["calendário", "calendario-gestao"], ["comunicados", "comunicados-gestao"]],
    escola: [["painel da escola", "escola-painel"]],
  };
  const fechar = () => document.getElementById("gaveta")?.remove();

  function abrir() {
    const tela = Router.lerHash();
    const daEscola = /^(escola-|turma-grade$)/.test(tela);
    const perfil = daEscola ? "escola" : (state.contaAtual || Storage.contaLogada())?.role.id;
    const itens = MENUS[perfil] || [];
    const cor = (i) => (i % 2 ? (perfil === "aluno" ? "green" : "yellow") : "blue");
    fechar();
    const fundo = document.createElement("div");
    fundo.id = "gaveta";
    fundo.innerHTML = `<nav aria-label="menu">${[...itens, ["sair da conta", ""]].map(([nome, destino], i) =>
      `<button class="nav-btn ${destino ? "nav-" + cor(i) : "gaveta-sair"}" data-destino="${destino}" style="animation-delay:${i * 60}ms">${nome}</button>`).join("")}</nav>`;
    fundo.addEventListener("click", (ev) => {
      if (ev.target === fundo) return fechar();
      const botao = ev.target.closest("[data-destino]");
      if (!botao) return;
      fechar();
      if (botao.dataset.destino) return Router.navigate(botao.dataset.destino);
      Storage.limparSessao();
      Escola.salvarSessaoEscola("");
      state.contaAtual = null;
      state.escolaAtual = null;
      Router.navigate("welcome");
    });
    document.body.appendChild(fundo);
    fundo.querySelector("button").focus();
  }

  // Garante o ☰ em todo cabeçalho das telas de quem já entrou
  const conteudo = document.getElementById("app-content");
  new MutationObserver(() => {
    const barra = conteudo.querySelector('header[class*="app-bar"]');
    if (!barra) return;
    const botao = barra.querySelector(".app-bar-menu");
    if (SEM_MENU.includes(Router.lerHash())) return botao?.remove();
    if (!botao) barra.insertAdjacentHTML("beforeend", '<button class="app-bar-menu" aria-label="menu">☰</button>');
  }).observe(conteudo, { childList: true, subtree: true });

  document.addEventListener("click", (ev) => { if (ev.target.closest(".app-bar-menu")) abrir(); });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") fechar(); });
  window.addEventListener("hashchange", fechar);
})();
