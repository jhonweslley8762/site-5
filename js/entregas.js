/* ATIVIDADES, ENTREGAS E PRESENÇA */
function initEntregas(tela) {
  ligarNavegacao();
  const conta = contaAgora();
  const escola = conta.escola;
  const el = document.getElementById("ent");
  const $ = (id) => document.getElementById(id);
  const esc = escaparTexto;
  const todas = () => Calendario.lerAtividades(escola);
  const gravar = (a) => Calendario.salvarAtividades(escola, todas().map((x) => (x.id === a.id ? a : x)));
  const turmas = Escola.turmasDaEscola(escola).map((t) => t.nome);
  const hoje = Calendario.iso(new Date());
  const seletor = () => `<label class="cal-campo">turma<select class="input" id="ent-turma">${turmas.map((t) =>
    `<option ${t === state.turmaEditando ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;
  const marcar = (alunos, marcados) => alunos.map((a) => `<label class="ent-aluno">
    <input type="checkbox" value="${a.cpf}" ${marcados.includes(a.cpf) ? "checked" : ""}> ${esc(a.username)}</label>`).join("")
    || "<p>nenhum aluno nesta turma.</p>";
  const marcadosNaTela = () => [...el.querySelectorAll("input[type=checkbox]:checked")].map((c) => c.value);
  const botao = (acao, texto) => `<button class="ele-btn ele-btn-largo" data-acao="${acao}">${texto}</button>`;
  if (!turmas.includes(state.turmaEditando)) state.turmaEditando = turmas[0] || "";
  let questoes = [];

  const telas = {
    "criar-atividade"() {
      return `${seletor()}
        <label class="cal-campo">tipo<select class="input" id="at-tipo"><option>atividade</option><option>prova</option></select></label>
        <label class="cal-campo">título<input class="input" id="at-titulo" maxlength="120"></label>
        <label class="cal-campo">pontos<input class="input" id="at-pontos" type="number" min="0" step="0.5" value="2"></label>
        <label class="cal-campo">prazo<input class="input" id="at-data" type="date" min="${hoje}"></label>
        <div id="at-questoes"></div>
        <button class="ele-btn ele-btn-sec ele-btn-largo" data-acao="questao">+ questão de marcar (opcional)</button>
        <p class="error" id="ent-msg"></p>${botao("criar", "criar atividade")}`;
    },
    "lista-entrega"() {
      const lista = todas().filter((a) => a.turma === state.turmaEditando && a.profCpf === conta.cpf);
      const a = lista.find((x) => x.id === state.atividadeId) || lista[0];
      state.atividadeId = a && a.id;
      if (!a) return `${seletor()}<p>você ainda não criou atividades para esta turma.</p>`;
      const entregues = Escola.alunosDaTurma(escola, a.turma).filter((al) => (a.entregas || []).includes(al.cpf));
      return `${seletor()}
        <label class="cal-campo">atividade<select class="input" id="ent-atividade">${lista.map((x) =>
          `<option value="${x.id}" ${x === a ? "selected" : ""}>${esc(x.titulo)}</option>`).join("")}</select></label>
        <div class="ent-faixa"><span>${a.tipo || "atividade"}: ${esc(a.titulo)}</span><span>${a.pontos ?? "—"} pontos</span></div>
        <ol class="ent-lista">${entregues.map((al) => `<li>${esc(al.username)}</li>`).join("") || "<p>ninguém entregou ainda.</p>"}</ol>
        ${botao("abrir", "atualizar")}`;
    },
    "atualizar-entrega"() {
      const a = todas().find((x) => x.id === state.atividadeId && x.profCpf === conta.cpf);
      if (!a) return "<p>escolha a atividade na lista de entrega.</p>";
      return marcar(Escola.alunosDaTurma(escola, a.turma), a.entregas || []) + botao("entregas", "salvar entregas");
    },
    presenca(dia = hoje) {
      const chave = `presenca:${escola}:${state.turmaEditando}:${dia}`;
      return `${seletor()}<label class="cal-campo">data<input class="input" type="date" id="pr-data" value="${dia}" max="${hoje}"></label>
        <p>marque quem está presente.</p>
        ${marcar(Escola.alunosDaTurma(escola, state.turmaEditando), Storage.lerDado(chave, []))}
        <p id="ent-msg"></p>${botao("presenca", "salvar presença")}`;
    },
    "responder-atividade"() {
      const lista = todas().filter((a) => a.turma === conta.turma && a.questoes?.length);
      return lista.map((a) => {
        const feita = (a.entregas || []).includes(conta.cpf);
        const nota = a.acertos?.[conta.cpf];
        return `<div class="cal-dia" data-id="${a.id}"><h3>${esc(a.titulo)}</h3>
          <p>prazo: ${a.data.split("-").reverse().join("/")}</p>
          ${feita ? `<p>entregue${nota === undefined ? "" : `: ${nota} de ${a.questoes.length} acertos`}.</p>`
          : a.data < hoje ? "<p>prazo encerrado.</p>"
          : a.questoes.map((q, i) => `<p>${i + 1}º ${esc(q.p)}</p>${q.alt.map((t, j) =>
              `<label class="ent-aluno"><input type="radio" name="${a.id}-${i}" value="${j}"> ${"abcd"[j]}) ${esc(t)}</label>`).join("")}`).join("")
            + `<p class="error"></p>${botao("finalizar", "finalizar")}`}</div>`;
      }).join("") || "<p>nenhuma atividade para responder.</p>";
    },
  };

  const desenhar = (...args) => (el.innerHTML = telas[tela](...args));

  el.addEventListener("change", (ev) => {
    const { id, value } = ev.target;
    if (id === "ent-turma") { state.turmaEditando = value; questoes = []; desenhar(); }
    if (id === "ent-atividade") { state.atividadeId = value; desenhar(); }
    if (id === "pr-data" && value) desenhar(value);
  });

  el.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-acao]");
    if (!b) return;
    const acao = b.dataset.acao;
    if (acao === "abrir") return Router.navigate("atualizar-entrega");
    if (acao === "questao") {
      const div = document.createElement("div");
      div.className = "cal-dia ent-questao";
      div.innerHTML = `<input class="input q-p" placeholder="enunciado">${[..."abcd"].map((l) =>
        `<input class="input q-alt" placeholder="alternativa ${l}">`).join("")}
        <label class="cal-campo">correta<select class="input q-c"><option value="0">a</option><option value="1">b</option><option value="2">c</option><option value="3">d</option></select></label>`;
      $("at-questoes").appendChild(div);
    } else if (acao === "criar") {
      const titulo = $("at-titulo").value.trim(), data = $("at-data").value;
      questoes = [...el.querySelectorAll(".ent-questao")].map((q) => ({
        p: q.querySelector(".q-p").value.trim(),
        alt: [...q.querySelectorAll(".q-alt")].map((i) => i.value.trim()),
        c: Number(q.querySelector(".q-c").value) }));
      const erro = !state.turmaEditando ? "a escola não tem turmas."
        : !titulo || !data ? "preencha o título e o prazo."
        : questoes.some((q) => !q.p || q.alt.some((t) => !t)) ? "complete todas as questões."
        : Calendario.bloqueio(escola, state.turmaEditando, data);
      if (erro) return ($("ent-msg").textContent = erro);
      const nova = { id: Date.now().toString(36), turma: state.turmaEditando, data, titulo, questoes, entregas: [],
        tipo: $("at-tipo").value, pontos: Number($("at-pontos").value), profCpf: conta.cpf, profNome: conta.username };
      Calendario.salvarAtividades(escola, [...todas(), nova]);
      state.atividadeId = nova.id;
      Router.navigate("lista-entrega");
    } else if (acao === "entregas") {
      const a = todas().find((x) => x.id === state.atividadeId);
      gravar({ ...a, entregas: marcadosNaTela() });
      Router.back();
    } else if (acao === "presenca") {
      Storage.salvarDado(`presenca:${escola}:${state.turmaEditando}:${$("pr-data").value}`, marcadosNaTela());
      $("ent-msg").textContent = "presença salva.";
    } else if (acao === "finalizar") {
      const card = b.closest("[data-id]");
      const a = todas().find((x) => x.id === card.dataset.id);
      const resp = a.questoes.map((q, i) => card.querySelector(`[name="${a.id}-${i}"]:checked`));
      if (resp.some((r) => !r)) return (card.querySelector(".error").textContent = "responda todas as questões.");
      const acertos = resp.filter((r, i) => Number(r.value) === a.questoes[i].c).length;
      gravar({ ...a, entregas: [...(a.entregas || []), conta.cpf], acertos: { ...a.acertos, [conta.cpf]: acertos } });
      desenhar();
    }
  });

  desenhar();
}
