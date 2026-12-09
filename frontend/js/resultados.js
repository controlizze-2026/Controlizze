(() => {
  document.documentElement.classList.add("sequencia-ativa");
  
  const API_URL = 'https://controlizze-backend.onrender.com/api';
  const token = localStorage.getItem("token");
  
  const formatarMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const formatarPorcentagem = (valor) => `${valor.toFixed(0)}%`;

  // ==========================================
  // FUNÇÕES AUXILIARES
  // ==========================================
  function animarContador(elemento) {
    const valorFinal = Number(elemento.dataset.count);
    const atrasoInformado = Number(elemento.dataset.delay);
    if (!Number.isFinite(valorFinal)) return;
    const atraso = Number.isFinite(atrasoInformado) ? Math.max(0, atrasoInformado) : 0;
    const duracao = 600;
    setTimeout(() => {
      const inicio = performance.now();
      function atualizar(tempoAtual) {
        const tempoDecorrido = tempoAtual - inicio;
        const progresso = Math.min(tempoDecorrido / duracao, 1);
        const suavizacao = 1 - Math.pow(1 - progresso, 3);
        const valorAtual = valorFinal * suavizacao;
        elemento.textContent = formatarMoeda.format(progresso === 1 ? valorFinal : valorAtual);
        if (progresso < 1) requestAnimationFrame(atualizar);
      }
      requestAnimationFrame(atualizar);
    }, atraso);
  }

  // ==========================================
  // 1. BUSCAR DADOS DO BACKEND
  // ==========================================
  async function carregarDadosDoBackend() {
    if (!token) return null;
    try {
      const resposta = await fetch(`${API_URL}/usuario`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (resposta.ok) {
        const usuario = await resposta.json();
        return {
          renda: parseFloat(usuario.financeiro?.renda || 0),
          despesas: usuario.despesas || [],
          metas: usuario.metas || []
        };
      }
    } catch (error) {
      console.error("Erro ao buscar dados do backend:", error);
    }
    return null;
  }

  // ==========================================
  // 2. ATUALIZAR SALDO E RESUMO
  // ==========================================
  function atualizarResumoFinanceiro(rendaMensal, totalDespesas) {
    const saldo = rendaMensal - totalDespesas;

    const hoje = new Date();
    const ultimoDiaDoMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();
    const diasRestantes = ultimoDiaDoMes - hoje.getDate() + 1;
    
    let gastoPorDia = 0;
    if (diasRestantes > 0 && saldo > 0) {
      gastoPorDia = saldo / diasRestantes;
    } else if (saldo < 0) {
      gastoPorDia = 0; 
    }

    const gastoIdealAteHoje = (rendaMensal / ultimoDiaDoMes) * hoje.getDate();
    
    let mensagemComparacao = "";
    let elComparacao = document.querySelector('.comparison');

    if (totalDespesas === 0) {
      mensagemComparacao = "Nenhum gasto registrado ainda este mês.";
    } else if (totalDespesas > gastoIdealAteHoje && gastoIdealAteHoje > 0) {
      const diferenca = ((totalDespesas - gastoIdealAteHoje) / gastoIdealAteHoje) * 100;
      mensagemComparacao = `Atenção: você gastou ${diferenca.toFixed(0)}% a mais do que o ritmo ideal.`;
      elComparacao.style.color = 'var(--food)'; 
    } else if (gastoIdealAteHoje > 0) {
      const diferenca = ((gastoIdealAteHoje - totalDespesas) / gastoIdealAteHoje) * 100;
      mensagemComparacao = `Você gastou ${diferenca.toFixed(0)}% a menos do que o ritmo esperado.`;
      elComparacao.style.color = 'var(--muted)'; 
    }

    const elSaldo = document.querySelector('.balance-value .money-counter');
    if (elSaldo) {
      elSaldo.setAttribute('data-count', saldo);
      elSaldo.style.color = saldo < 0 ? 'var(--food)' : 'var(--text)';
    }

    const elGastoDia = document.querySelector('.spending-summary strong');
    if (elGastoDia) {
      elGastoDia.innerText = `${formatarMoeda.format(gastoPorDia)} / dia`;
    }

    if (elComparacao) {
      elComparacao.innerText = mensagemComparacao;
    }

    let porcentagemGasta = rendaMensal > 0 ? (totalDespesas / rendaMensal) * 100 : 0;
    const larguraBarra = Math.min(porcentagemGasta, 100);
    
    const elBarra = document.querySelector('.progress-fill');
    if (elBarra) {
      elBarra.style.width = `${larguraBarra}%`;
    }

    const elProgressoCaption = document.querySelector('.progress-caption');
    if (elProgressoCaption) {
      elProgressoCaption.innerText = `Progresso da meta: ${porcentagemGasta.toFixed(1)}% da renda utilizada`;
    }
  }

  // ==========================================
  // 3. GRÁFICO DE ROSCA
  // ==========================================
  function renderizarGrafico(despesas) {
    // Calcula os subtotais por categoria
    const subtotais = { necessidades: 0, lazer: 0, objetivos: 0, reserva: 0, alimentacao: 0, transporte: 0 };
    let totalGeral = 0;
    
    despesas.forEach(d => {
      if (subtotais[d.categoria] !== undefined) {
        subtotais[d.categoria] += d.valor;
        totalGeral += d.valor;
      }
    });

    const categoriasConfig = [
      { chave: 'necessidades', nome: 'Necessidades', cor: '#f04b55' },
      { chave: 'lazer', nome: 'Lazer', cor: '#ffa30b' },
      { chave: 'alimentacao', nome: 'Alimentação', cor: '#27ad2e' },
      { chave: 'transporte', nome: 'Transporte', cor: '#3b82f6' },
      { chave: 'objetivos', nome: 'Objetivos', cor: '#05bfd2' },
      { chave: 'reserva', nome: 'Reserva', cor: '#a99be0' }
    ];

    const donutChart = document.querySelector('.donut-chart');
    const donutHole = document.querySelector('.donut-hole');
    const legendaEl = document.getElementById('legenda-grafico');

    if (!donutChart || !legendaEl || !donutHole) return;

    legendaEl.innerHTML = '';
    donutChart.querySelectorAll('.chart-percent').forEach(el => el.remove());

    const strongHole = donutHole.querySelector('strong');
    if (strongHole) {
        strongHole.classList.remove('money-counter');
        strongHole.removeAttribute('data-count');
        strongHole.textContent = formatarMoeda.format(totalGeral);
    }

    if (totalGeral <= 0) {
      donutChart.style.background = 'var(--line)';
      categoriasConfig.forEach(cat => {
        const legendItem = document.createElement('li');
        legendItem.innerHTML = `<span class="legend-dot" style="background: ${cat.cor};"></span> ${cat.nome}`;
        legendaEl.appendChild(legendItem);
      });
      return;
    }

    let gradientString = "";
    let acumuladoPorcentagem = 0;

    categoriasConfig.forEach(cat => {
      const valor = subtotais[cat.chave] || 0;
      const porcentagem = (valor / totalGeral) * 100;

      if (porcentagem > 0) {
        const inicio = acumuladoPorcentagem;
        const fim = acumuladoPorcentagem + porcentagem;
        gradientString += `${cat.cor} ${inicio}% ${fim}%, `;
        
        const anguloMeio = inicio + (porcentagem / 2);
        const radianos = (anguloMeio / 100) * 2 * Math.PI;
        const anguloCalculado = radianos - (Math.PI / 2);
        const raio = 40; 
        const x = 50 + raio * Math.cos(anguloCalculado);
        const y = 50 + raio * Math.sin(anguloCalculado);

        const percentEl = document.createElement('span');
        percentEl.className = 'chart-percent';
        percentEl.innerText = formatarPorcentagem(porcentagem);
        percentEl.style.left = `${x}%`;
        percentEl.style.top = `${y}%`;
        donutChart.appendChild(percentEl);

        acumuladoPorcentagem = fim;
      }

      const legendItem = document.createElement('li');
      legendItem.innerHTML = `
        <span class="legend-dot" style="background: ${cat.cor};"></span>
        ${cat.nome} ${porcentagem > 0 ? `- ${formatarPorcentagem(porcentagem)}` : ''}
      `;
      legendaEl.appendChild(legendItem);
    });

    if (gradientString) {
      gradientString = gradientString.slice(0, -2); 
      donutChart.style.background = `conic-gradient(${gradientString})`;
    }
  }

  // ==========================================
  // 4. MINHAS METAS
  // ==========================================
  function renderizarMetas(metas) {
    const goalList = document.getElementById('goal-list');
    if (!goalList) return;
    
    goalList.innerHTML = '';

    if (metas.length === 0) {
      goalList.innerHTML = '<p style="color: var(--muted); font-size: 14px;">Nenhuma meta criada ainda.</p>';
      return;
    }

    metas.forEach((meta, index) => {
      const porcentagem = (meta.atual / meta.alvo) * 100;
      const div = document.createElement('div');
      div.className = 'goal-item';
      div.innerHTML = `
        <span>${meta.emoji || '🎯'}</span>
        <div class="goal-info">
          <span>${meta.nome} - ${porcentagem.toFixed(0)}%</span>
          <small>${formatarMoeda.format(meta.atual)} / ${formatarMoeda.format(meta.alvo)}</small>
        </div>
        <button class="btn-delete-goal" data-index="${index}">✕</button>
      `;
      goalList.appendChild(div);
    });

    // Eventos de delete
    goalList.querySelectorAll('.btn-delete-goal').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const index = e.target.getAttribute('data-index');
        const metasAtualizadas = [...metas];
        metasAtualizadas.splice(index, 1);
        
        // Salva no backend
        if (token) {
          try {
            await fetch(`${API_URL}/usuario`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
              body: JSON.stringify({ metas: metasAtualizadas })
            });
          } catch (error) { console.error("Erro ao excluir meta:", error); }
        }
        
        localStorage.setItem('metas', JSON.stringify(metasAtualizadas));
        renderizarMetas(metasAtualizadas);
      });
    });
  }

  // ==========================================
  // 5. ÚLTIMAS TRANSAÇÕES
  // ==========================================
  function renderizarTransacoes(despesas) {
    const transactionList = document.getElementById('transaction-list');
    if (!transactionList) return;

    const ultimas = despesas.slice(-5).reverse();
    transactionList.innerHTML = '';

    if (ultimas.length === 0) {
      transactionList.innerHTML = '<p style="color: var(--muted); font-size: 14px;">Nenhuma transação recente.</p>';
      return;
    }

    ultimas.forEach(despesa => {
      const row = document.createElement('div');
      row.className = 'transaction-row';
      
      const dataObj = new Date(despesa.data + 'T00:00:00');
      const dataFormatada = isNaN(dataObj) ? despesa.data : dataObj.toLocaleDateString('pt-BR');

      row.innerHTML = `
        <span class="transaction-name">
          <span aria-hidden="true">${getIconeEmoji(despesa.categoria)}</span> ${despesa.descricao}
        </span>
        <div class="transaction-info">
          <strong>${formatarMoeda.format(despesa.valor)}</strong>
          <time>${dataFormatada}</time>
        </div>
      `;
      transactionList.appendChild(row);
    });
  }

  function getIconeEmoji(categoria) {
    const emojis = { necessidades: '🛒', lazer: '🎮', alimentacao: '🍽️', transporte: '🚌', objetivos: '🎯', reserva: '🛡️' };
    return emojis[categoria] || '💸';
  }

  // ==========================================
  // 6. MODAL DE METAS
  // ==========================================
  function configurarModalMetas(metasExistentes) {
    const btnAdd = document.getElementById('btn-add-goal');
    const modal = document.getElementById('modal-add-goal');
    const btnClose = document.getElementById('close-goal-modal');
    const form = document.getElementById('form-goal');

    if (!btnAdd || !modal || !btnClose || !form) return;

    btnAdd.addEventListener('click', () => modal.showModal());
    btnClose.addEventListener('click', () => modal.close());
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.close(); });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const nome = document.getElementById('goal-name').value.trim();
      const emoji = document.getElementById('goal-emoji').value.trim() || '🎯';
      const alvo = parseFloat(document.getElementById('goal-target').value);
      const atual = parseFloat(document.getElementById('goal-current').value) || 0;

      if (!nome || alvo <= 0) {
        alert("Preencha o nome e o valor alvo corretamente.");
        return;
      }

      const novasMetas = [...metasExistentes, { nome, emoji, alvo, atual }];
      
      // Salva no backend
      if (token) {
        try {
          await fetch(`${API_URL}/usuario`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ metas: novasMetas })
          });
        } catch (error) { console.error("Erro ao salvar meta:", error); }
      }
      
      localStorage.setItem('metas', JSON.stringify(novasMetas));

      modal.close();
      form.reset();
      renderizarMetas(novasMetas);
    });
  }

  // ==========================================
  // 7. INICIALIZAÇÃO
  // ==========================================
  document.addEventListener("DOMContentLoaded", async () => {
    const dados = await carregarDadosDoBackend();
    
    // Fallback: se o backend falhar, usa o localStorage
    const renda = dados?.renda || parseFloat(localStorage.getItem('rendaMensal')) || 0;
    const despesas = dados?.despesas || JSON.parse(localStorage.getItem('despesas')) || [];
    const metas = dados?.metas || JSON.parse(localStorage.getItem('metas')) || [];
    
    const totalDespesas = despesas.reduce((acc, d) => acc + d.valor, 0);

    atualizarResumoFinanceiro(renda, totalDespesas);
    document.querySelectorAll(".money-counter").forEach(animarContador);
    
    setTimeout(() => {
        renderizarGrafico(despesas);
    }, 100);

    renderizarMetas(metas);
    renderizarTransacoes(despesas);
    configurarModalMetas(metas);
  });

  // Lógica dos modais de histórico
  document.querySelectorAll(".history-btn").forEach(botao => {
    botao.addEventListener("click", () => {
      document.getElementById(botao.dataset.modal).showModal();
    });
  });
  document.querySelectorAll("[data-close]").forEach(botaoFechar => {
    botaoFechar.addEventListener("click", () => {
      botaoFechar.closest("dialog").close();
    });
  });
  document.querySelectorAll(".history-modal").forEach(modal => {
    modal.addEventListener("click", (evento) => {
      if (evento.target === modal) modal.close();
    });
  });
})();