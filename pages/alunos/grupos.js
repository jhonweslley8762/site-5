/* TELAS: GRUPOS ESTUDANTIS (os grupos valem para a escola toda) */
const telaGrupos = (titulo, id) => `
<section class="screen screen-app">
  <header class="app-bar"><span class="app-bar-title">${titulo}</span></header>
  <div class="back-row"><button class="btn-voltar" data-voltar>← voltar</button></div>
  <div class="cv" id="${id}"></div>
</section>`;

PAGES.grupos = telaGrupos("grupos estudantis", "grupos-lista");
PAGES["criar-grupo"] = telaGrupos("criar grupo", "grupo-form");

const lerGrupos = (escola) => Storage.lerDado(`grupos:${escola}`, []);
const salvarGrupos = (escola, lista) => Storage.salvarDado(`grupos:${escola}`, lista);

function initGrupos() {
  ligarNavegacao();
  const { escola, cpf } = contaAgora();
  const el = document.getElementById("grupos-lista");

  function desenhar() {
    const lista = lerGrupos(escola);
    const card = (g) => {
      const dentro = g.membros.includes(cpf);
      const acao = dentro ? "conversar" : "participar";
      return `<div class="cv-folha"><h3>${escaparTexto(g.nome)}</h3><p>${escaparTexto(g.descricao)}</p>
        <small>${g.membros.length} participante(s)</small>
        <button class="ele-btn" data-id="${g.id}" data-acao="${acao}">${dentro ? "abrir conversa" : "entrar no grupo"}</button></div>`;
    };
    const meus = lista.filter((g) => g.membros.includes(cpf));
    const outros = lista.filter((g) => !g.membros.includes(cpf));
    el.innerHTML = `<button class="ele-btn ele-btn-largo" data-acao="novo">+ criar grupo</button>
      <h3>meus grupos</h3>${meus.map(card).join("") || "<p>você ainda não está em nenhum grupo.</p>"}
      <h3>outros grupos da escola</h3>${outros.map(card).join("") || "<p>nenhum outro grupo por enquanto.</p>"}`;
  }

  el.addEventListener("click", (ev) => {
    const { acao, id } = ev.target.dataset;
    if (!acao) return;
    if (acao === "novo") return Router.navigate("criar-grupo");
    let lista = lerGrupos(escola);
    const g = lista.find((x) => x.id === id);
    if (!g) return desenhar();
    if (acao === "conversar") { state.grupoId = id; return Router.navigate("grupo-chat"); }
    if (acao === "participar" && !g.membros.includes(cpf)) g.membros.push(cpf);
    salvarGrupos(escola, lista);
    state.grupoId = id;
    Router.navigate("grupo-chat");
  });
  desenhar();
}

function initCriarGrupo() {
  ligarNavegacao();
  const { escola, cpf } = contaAgora();
  const el = document.getElementById("grupo-form");
  el.innerHTML = `<label class="cal-campo">nome do grupo<input class="input" id="gr-nome" maxlength="50"></label>
    <label class="cal-campo">sobre o que é?<textarea class="input" id="gr-desc" rows="4" maxlength="300"></textarea></label>
    <p class="error" id="gr-erro"></p><button class="ele-btn ele-btn-largo" id="gr-criar">criar grupo</button>`;
  document.getElementById("gr-criar").addEventListener("click", () => {
    const nome = document.getElementById("gr-nome").value.trim();
    const descricao = document.getElementById("gr-desc").value.trim();
    const lista = lerGrupos(escola);
    const erro = !nome || !descricao ? "preencha o nome e a descrição."
      : lista.some((g) => g.nome.toLowerCase() === nome.toLowerCase()) ? "já existe um grupo com esse nome." : "";
    if (erro) return (document.getElementById("gr-erro").textContent = erro);
    salvarGrupos(escola, [...lista, { id: Date.now().toString(36), nome, descricao, dono: cpf, membros: [cpf] }]);
    Router.back();
  });
}

PAGES["grupo-chat"] = `
<section class="screen screen-app">
  <header class="app-bar"><span class="app-bar-title" id="chat-nome">grupo</span></header>
  <div class="back-row"><button class="btn-voltar" data-voltar>← voltar</button><button class="btn-voltar" id="chat-sair"></button></div>
  <div class="cv" id="chat-msgs"></div>
  <div class="msg-enviar"><input class="input" id="chat-texto" maxlength="500" placeholder="mensagem" aria-label="mensagem"><button class="ele-btn" id="chat-ok">enviar</button></div>
</section>`;

function initGrupoChat() {
  ligarNavegacao();
  const { escola, cpf, username } = contaAgora();
  const achar = () => lerGrupos(escola).find((g) => g.id === state.grupoId && g.membros.includes(cpf));
  if (!achar()) return Router.replace("grupos");
  const $ = (id) => document.getElementById(id);

  function desenhar() {
    const g = achar();
    $("chat-nome").textContent = g.nome;
    $("chat-sair").textContent = g.dono === cpf ? "apagar grupo" : "sair do grupo";
    $("chat-msgs").innerHTML = (g.mensagens || []).map((m) =>
      `<div class="msg ${m.cpf === cpf ? "minha" : ""}"><strong>${escaparTexto(m.nome)}</strong><br>${escaparTexto(m.texto)}</div>`).join("")
      || "<p>nenhuma mensagem ainda. comece a conversa!</p>";
    $("chat-msgs").scrollTop = $("chat-msgs").scrollHeight;
  }
  function enviar() {
    const texto = $("chat-texto").value.trim();
    const lista = lerGrupos(escola);
    const g = lista.find((x) => x.id === state.grupoId);
    if (!texto || !g) return;
    (g.mensagens ||= []).push({ cpf, nome: username, texto });
    salvarGrupos(escola, lista);
    $("chat-texto").value = "";
    desenhar();
  }
  $("chat-ok").addEventListener("click", enviar);
  $("chat-texto").addEventListener("keydown", (ev) => { if (ev.key === "Enter") enviar(); });
  $("chat-sair").addEventListener("click", () => {
    const g = achar();
    if (!g) return;
    if (g.dono === cpf && $("chat-sair").dataset.ok !== "1") {
      $("chat-sair").dataset.ok = "1";
      $("chat-sair").textContent = "toque de novo para apagar";
      return;
    }
    let lista = lerGrupos(escola);
    if (g.dono === cpf) lista = lista.filter((x) => x.id !== g.id);
    else lista.forEach((x) => { if (x.id === g.id) x.membros = x.membros.filter((m) => m !== cpf); });
    salvarGrupos(escola, lista);
    Router.back();
  });
  desenhar();
}
