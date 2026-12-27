/* CALENDÁRIO — datas, regras e telas (sala, escolar, professor e gestão) */
const LIMITE_SEMANA = 4; // máximo de atividades por turma na semana (somando todos os professores)

const Calendario = (() => {
  const MESES = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];

  // Datas viram texto "AAAA-MM-DD": fácil de comparar e sem problema de fuso
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const data = (s) => { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d); };
  const somar = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const br = (s) => s.split("-").reverse().join("/");
  const segunda = (s) => { const d = data(s); return iso(somar(d, -((d.getDay() + 6) % 7))); };

  // Algoritmo do domingo de Páscoa (calendário gregoriano)
  function pascoa(ano) {
    const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100;
    const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const n = h + l - 7 * m + 114;
    return new Date(ano, Math.floor(n / 31) - 1, (n % 31) + 1);
  }

  function feriados(ano) {
    const lista = {};
    [["01-01","Confraternização Universal"],["04-21","Tiradentes"],["05-01","Dia do Trabalho"],
     ["09-07","Independência do Brasil"],["10-12","Nossa Senhora Aparecida"],["11-02","Finados"],
     ["11-15","Proclamação da República"],["11-20","Consciência Negra"],["12-25","Natal"]]
      .forEach(([d, nome]) => (lista[`${ano}-${d}`] = nome));
    lista[iso(somar(pascoa(ano), -2))] = "Sexta-feira Santa";
    return lista;
  }

  /* ---------- dados salvos, separados por escola ---------- */
  const lerEscola = (e) => Storage.lerDado(`calendario:${e}`, { eventos: [], removidos: [] });
  const salvarEscola = (e, v) => Storage.salvarDado(`calendario:${e}`, v);
  const lerAtividades = (e) => Storage.lerDado(`calendario-atividades:${e}`, []);
  const salvarAtividades = (e, v) => Storage.salvarDado(`calendario-atividades:${e}`, v);

  function doDia(escola, dia) {
    const base = lerEscola(escola);
    const nacional = feriados(data(dia).getFullYear())[dia];
    const eventos = base.eventos.filter((e) => e.inicio <= dia && dia <= e.fim);
    const feriado = nacional && !base.removidos.includes(dia) ? nacional : "";
    const semAula = Boolean(feriado) || eventos.some((e) => e.tipo !== "evento");
    return { nacional, feriado, eventos, semAula };
  }

  const naSemana = (escola, turma, dia) =>
    lerAtividades(escola).filter((a) => a.turma === turma && segunda(a.data) === segunda(dia));

  /* Devolve o motivo do bloqueio, ou "" se o professor pode marcar */
  function bloqueio(escola, turma, dia) {
    const semana = data(dia).getDay();
    if (dia < iso(new Date())) return "essa data já passou.";
    if (semana === 0 || semana === 6) return "não dá para marcar prazo no fim de semana.";
    if (doDia(escola, dia).semAula) return "não haverá aula neste dia.";
    if (naSemana(escola, turma, dia).length >= LIMITE_SEMANA)
      return `a turma já tem ${LIMITE_SEMANA} atividades nesta semana. escolha outra semana.`;
    return "";
  }

  /* ---------- tela ---------- */
  function iniciar(modo) { // "sala" | "escolar" | "professor" | "gestao"
    ligarNavegacao();
    const conta = contaAgora();
    const escola = conta.escola;
    const el = document.getElementById("cal");
    const turmas = Escola.turmasDaEscola(escola).map((t) => t.nome);
    const hoje = iso(new Date());
    let turma = modo === "sala" ? conta.turma || "" : modo === "escolar" ? "" : turmas[0] || "";
    let ano = new Date().getFullYear(), mes = new Date().getMonth(), dia = hoje;

    const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

    function desenhar(erro = "") {
      const atividades = turma ? lerAtividades(escola).filter((a) => a.turma === turma) : [];
      const vazios = (new Date(ano, mes, 1).getDay() + 6) % 7;
      const total = new Date(ano, mes + 1, 0).getDate();
      let grade = '<span class="cal-vazio"></span>'.repeat(vazios);
      for (let n = 1; n <= total; n++) {
        const d = iso(new Date(ano, mes, n));
        const info = doDia(escola, d);
        const tem = atividades.some((a) => a.data === d);
        const classes = [info.semAula && "sem-aula", tem && "atividade",
          info.eventos.some((e) => e.tipo === "evento") && "evento",
          d === hoje && "hoje", d === dia && "escolhido"].filter(Boolean).join(" ");
        const rotulo = [br(d), info.semAula && "sem aula", tem && "tem atividade"].filter(Boolean).join(", ");
        grade += `<button class="${classes}" data-dia="${d}" aria-label="${rotulo}">${n}</button>`;
      }

      el.innerHTML = `
        ${(modo === "professor" || modo === "gestao") && turmas.length ? `<label class="cal-campo">turma
          <select class="input" id="cal-turma">${turmas.map((t) =>
            `<option ${t === turma ? "selected" : ""}>${escaparTexto(t)}</option>`).join("")}</select></label>` : ""}
        <div class="cal-nav"><button data-ano="-1" aria-label="ano anterior">‹</button><h2>${ano}</h2><button data-ano="1" aria-label="próximo ano">›</button></div>
        <div class="cal-moldura"><div class="cal-folha">
          <div class="cal-nav"><button data-mes="-1" aria-label="mês anterior">‹</button><h3>${MESES[mes]}</h3><button data-mes="1" aria-label="próximo mês">›</button></div>
          <div class="cal-grade">${["seg","ter","qua","qui","sex","sáb","dom"].map((s) => `<b>${s}</b>`).join("")}${grade}</div>
        </div></div>
        <p class="cal-legenda"><i class="sem-aula"></i>sem aula <i class="atividade"></i>atividade <i class="evento"></i>evento</p>
        ${detalhes(erro)}`;
    }

    function detalhes(erro) {
      const info = doDia(escola, dia);
      const doAluno = turma ? lerAtividades(escola).filter((a) => a.turma === turma && a.data === dia) : [];
      const apagar = (tipo, id) => `<button class="cal-apagar" data-${tipo}="${id}">apagar</button>`;
      const nomes = { evento: "evento", feriado: "feriado", "sem-aula": "sem aula" };
      let itens = info.feriado ? `<li><strong>feriado nacional:</strong> ${info.feriado}</li>` : "";
      itens += info.eventos.map((e) => `<li><strong>${nomes[e.tipo]}:</strong> ${escaparTexto(e.titulo)}
        ${modo === "gestao" ? apagar("evento", e.id) : ""}</li>`).join("");
      itens += doAluno.map((a) => `<li><strong>entregar:</strong> ${escaparTexto(a.titulo)} (prof. ${escaparTexto(a.profNome)})
        ${info.semAula ? "<em>atenção: dia sem aula, combine nova data.</em>" : ""}
        ${modo === "professor" && a.profCpf === conta.cpf ? apagar("atividade", a.id) : ""}</li>`).join("");

      let form = "";
      if (modo === "gestao") {
        form = `${info.nacional ? `<button class="ele-btn ele-btn-sec ele-btn-largo" data-acao="alternar">
            ${info.feriado ? "haverá aula neste feriado" : "restaurar feriado"}</button>` : ""}
          <label class="cal-campo">tipo<select class="input" id="cal-tipo">
            <option value="sem-aula">dia sem aula</option><option value="feriado">feriado</option><option value="evento">evento da escola</option></select></label>
          <label class="cal-campo">até (para vários dias)<input class="input" type="date" id="cal-fim" value="${dia}" min="${dia}"></label>
          <label class="cal-campo">nome ou motivo<input class="input" id="cal-titulo" maxlength="120" placeholder="ex.: falta de água"></label>
          <button class="ele-btn ele-btn-largo" data-acao="evento">salvar no calendário</button>`;
      } else if (modo === "professor" && turma) {
        const usadas = naSemana(escola, turma, dia).length;
        const motivo = bloqueio(escola, turma, dia);
        form = `<p>nesta semana: <strong>${usadas} de ${LIMITE_SEMANA}</strong> atividades da turma.</p>` +
          (motivo ? `<p class="error">${motivo}</p>` : `
          <label class="cal-campo">atividade para entregar neste dia<input class="input" id="cal-titulo" maxlength="120" placeholder="ex.: trabalho de biologia"></label>
          <button class="ele-btn ele-btn-largo" data-acao="atividade">marcar prazo</button>`);
      }
      return `<div class="cal-dia"><h3>${br(dia)}</h3>
        <ul>${itens || "<li>nada marcado neste dia.</li>"}</ul>
        ${erro ? `<p class="error">${erro}</p>` : ""}${form}</div>`;
    }

    el.addEventListener("change", (ev) => {
      if (ev.target.id === "cal-turma") { turma = ev.target.value; desenhar(); }
    });

    el.addEventListener("click", (ev) => {
      const b = ev.target.closest("button");
      if (!b) return;
      const d = b.dataset;
      if (d.ano || d.mes) {
        const novo = new Date(ano + Number(d.ano || 0), mes + Number(d.mes || 0), 1);
        ano = novo.getFullYear(); mes = novo.getMonth(); dia = iso(novo);
      } else if (d.dia) {
        dia = d.dia;
      } else if (d.evento && modo === "gestao") {
        const base = lerEscola(escola);
        base.eventos = base.eventos.filter((e) => e.id !== d.evento);
        salvarEscola(escola, base);
      } else if (d.atividade && modo === "professor") {
        salvarAtividades(escola, lerAtividades(escola).filter((a) => a.id !== d.atividade || a.profCpf !== conta.cpf));
      } else if (d.acao === "alternar") {
        const base = lerEscola(escola);
        base.removidos = base.removidos.includes(dia) ? base.removidos.filter((x) => x !== dia) : [...base.removidos, dia];
        salvarEscola(escola, base);
      } else if (d.acao) {
        const titulo = document.getElementById("cal-titulo").value.trim();
        if (!titulo) return desenhar("escreva o nome ou o motivo antes de salvar.");
        if (d.acao === "evento") {
          const fim = document.getElementById("cal-fim").value || dia;
          if (fim < dia) return desenhar("a data final não pode ser antes da inicial.");
          const base = lerEscola(escola);
          base.eventos.push({ id: novoId(), tipo: document.getElementById("cal-tipo").value, titulo, inicio: dia, fim });
          salvarEscola(escola, base);
        } else {
          const motivo = bloqueio(escola, turma, dia); // confere de novo na hora de salvar
          if (motivo) return desenhar(motivo);
          salvarAtividades(escola, [...lerAtividades(escola),
            { id: novoId(), turma, data: dia, titulo, profCpf: conta.cpf, profNome: conta.username }]);
        }
      }
      desenhar();
    });

    desenhar();
  }

  return { iniciar, feriados, pascoa, iso, bloqueio, lerAtividades, salvarAtividades };
})();
