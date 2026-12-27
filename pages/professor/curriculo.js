/* TELA: CURRÍCULO DO PROFESSOR (ver e editar; salvo por CPF) */
PAGES["curriculo-professor"] = `
<section class="screen screen-app">
  <header class="app-bar-professor"><span class="app-bar-title">currículo</span></header>
  <div class="back-row"><button class="btn-voltar" data-voltar>← voltar</button></div>
  <div class="cv" id="cv"></div>
</section>`;

function initCurriculo() {
  ligarNavegacao();
  const conta = contaAgora();
  const chave = `curriculo:${conta.cpf}`;
  const el = document.getElementById("cv");
  const CONTATOS = [["cargo", "cargo"], ["email", "e-mail"], ["telefone", "telefone"], ["local", "cidade"]];
  const SECOES = [["perfil", "Perfil"], ["experiencia", "Experiência profissional"],
    ["formacao", "Formação"], ["habilidades", "Habilidades"]];
  const ler = () => Storage.lerDado(chave, {});

  function ver() {
    const c = ler();
    const contatos = [c.email, c.telefone, c.local].filter(Boolean);
    el.innerHTML = `
      <article class="cv-folha">
        <div class="cv-topo"><h2>${escaparTexto(conta.username)}</h2><p>${escaparTexto(c.cargo || "Professor(a)")}</p></div>
        ${contatos.length ? `<p class="cv-contato">${contatos.map(escaparTexto).join("<br>")}</p>` : ""}
        ${SECOES.filter(([k]) => c[k]).map(([k, t]) => `<h3>${t}</h3><p>${escaparTexto(c[k])}</p>`).join("")
          || "<p>Seu currículo está vazio. Toque em editar para preencher.</p>"}
      </article>
      <button class="ele-btn ele-btn-largo" data-acao="editar">editar currículo</button>`;
  }

  function editar() {
    const c = ler();
    el.innerHTML = CONTATOS.map(([k, t]) =>
      `<label class="cal-campo">${t}<input class="input" data-k="${k}" maxlength="100" value="${escaparTexto(c[k] || "")}"></label>`).join("")
      + SECOES.map(([k, t]) =>
      `<label class="cal-campo">${t.toLowerCase()}<textarea class="input" data-k="${k}" rows="4" maxlength="1500">${escaparTexto(c[k] || "")}</textarea></label>`).join("")
      + `<button class="ele-btn ele-btn-largo" data-acao="salvar">salvar currículo</button>`;
  }

  el.addEventListener("click", (ev) => {
    const acao = ev.target.dataset.acao;
    if (acao === "editar") editar();
    if (acao === "salvar") {
      const novo = {};
      el.querySelectorAll("[data-k]").forEach((i) => (novo[i.dataset.k] = i.value.trim()));
      Storage.salvarDado(chave, novo);
      ver();
    }
  });
  ver();
}
