// ==========================================
// CONFIGURAÇÃO DA API
// ==========================================
const API_URL = 'https://controlizze-backend.onrender.com/api';
const token = localStorage.getItem("token");

// ==========================================
// FUNÇÕES AUXILIARES
// ==========================================
function formatarMoeda(valor) {
    return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// ==========================================
// INICIALIZAÇÃO DO DASHBOARD
// ==========================================
document.addEventListener("DOMContentLoaded", async () => {
    
    // 1. BUSCAR NOME DO USUÁRIO (Backend ou localStorage)
    const elNome = document.getElementById('nome-usuario');
    let nomeUsuario = localStorage.getItem("nomeUsuario") || "Usuário";

    if (token) {
        try {
            const resposta = await fetch(`${API_URL}/usuario`, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (resposta.ok) {
                const usuario = await resposta.json();
                nomeUsuario = usuario.nome;
                localStorage.setItem("nomeUsuario", nomeUsuario);
            }
        } catch (error) {
            console.warn("Erro ao buscar nome no backend, usando cache.", error);
        }
    }
    
    if (elNome) elNome.innerText = nomeUsuario;

    // 2. LER DADOS FINANCEIROS DO LOCALSTORAGE
    const rendaMensal = parseFloat(localStorage.getItem('rendaMensal')) || 0;
    const totalDespesas = parseFloat(localStorage.getItem('totalDespesasGeral')) || 0;
    const metasLista = JSON.parse(localStorage.getItem('metas')) || [];
    const subtotaisString = localStorage.getItem('subtotaisCategorias');
    const subtotais = subtotaisString ? JSON.parse(subtotaisString) : {};

    // 3. DATA ATUAL
    const elDataAtual = document.getElementById('data-atual');
    if (elDataAtual) {
        const dataHoje = new Date();
        const opcoesData = { month: 'long', year: 'numeric' };
        let dataFormatada = dataHoje.toLocaleDateString('pt-BR', opcoesData);
        elDataAtual.innerText = dataFormatada.charAt(0).toUpperCase() + dataFormatada.slice(1);
    }

    // 4. RESUMO FINANCEIRO (Saldo e Despesas)
    const saldo = rendaMensal - totalDespesas;
    const elSaldo = document.getElementById('valor-saldo');
    const elDespesas = document.getElementById('valor-despesas');

    if (elSaldo) {
        elSaldo.innerText = formatarMoeda(saldo);
        if (saldo < 0) {
            elSaldo.classList.replace('value-green', 'value-red');
        } else {
            elSaldo.classList.replace('value-red', 'value-green');
        }
    }
    if (elDespesas) elDespesas.innerText = formatarMoeda(totalDespesas);

    // 5. SIMULADOR DE ORÇAMENTO (Gráfico de Rosca Dinâmico)
    const elRendaSimulador = document.getElementById('renda-simulador');
    if (elRendaSimulador) elRendaSimulador.innerText = formatarMoeda(rendaMensal);

    const elDonutChart = document.getElementById('donut-chart');
    const elLegendaGrafico = document.getElementById('legenda-grafico');

    const categoriasConfig = [
        { chave: 'necessidades', nome: 'Necessidades', cor: '#f04b55' },
        { chave: 'lazer', nome: 'Lazer', cor: '#ffa30b' },
        { chave: 'alimentacao', nome: 'Alimentação', cor: '#27ad2e' },
        { chave: 'transporte', nome: 'Transporte', cor: '#3b82f6' },
        { chave: 'objetivos', nome: 'Objetivos', cor: '#05bfd2' },
        { chave: 'reserva', nome: 'Reserva', cor: '#a99be0' }
    ];

    if (elDonutChart && elLegendaGrafico) {
        // Limpa o container completamente
        elDonutChart.innerHTML = "";
        elLegendaGrafico.innerHTML = "";

        if (totalDespesas <= 0) {
            // Se não tiver despesas, cria um círculo cinza e a legenda padrão
            const bgDiv = document.createElement("div");
            bgDiv.style.cssText = "position:absolute; inset:0; border-radius:50%; background:var(--border-color); z-index:0;";
            elDonutChart.appendChild(bgDiv);
            
            categoriasConfig.forEach(cat => {
                const legendItem = document.createElement('div');
                legendItem.className = 'legend-item';
                legendItem.innerHTML = `<span class="legend-dot" style="background: ${cat.cor};"></span> ${cat.nome}`;
                elLegendaGrafico.appendChild(legendItem);
            });
        } else {
            // 1. Cria o fundo colorido (o gráfico)
            const bgDiv = document.createElement("div");
            bgDiv.style.cssText = "position:absolute; inset:0; border-radius:50%; z-index:0;";
            
            let gradientString = "";
            let acumuladoPorcentagem = 0;

            categoriasConfig.forEach(cat => {
                const valor = subtotais[cat.chave] || 0;
                const porcentagem = (valor / totalDespesas) * 100;

                if (porcentagem > 0) {
                    const inicio = acumuladoPorcentagem;
                    const fim = acumuladoPorcentagem + porcentagem;
                    gradientString += `${cat.cor} ${inicio}% ${fim}%, `;
                    
                    // Posicionamento do texto da porcentagem
                    const anguloMeio = inicio + (porcentagem / 2);
                    const radianos = (anguloMeio / 100) * 2 * Math.PI;
                    const anguloCalculado = radianos - (Math.PI / 2);
                    const raio = 35; 
                    const x = 50 + raio * Math.cos(anguloCalculado);
                    const y = 50 + raio * Math.sin(anguloCalculado);

                    const percentEl = document.createElement('span');
                    percentEl.className = 'chart-percent';
                    percentEl.innerText = `${porcentagem.toFixed(0)}%`;
                    percentEl.style.left = `${x}%`;
                    percentEl.style.top = `${y}%`;
                    elDonutChart.appendChild(percentEl);

                    acumuladoPorcentagem = fim;
                }

                const legendItem = document.createElement('div');
                legendItem.className = 'legend-item';
                legendItem.innerHTML = `<span class="legend-dot" style="background: ${cat.cor};"></span> ${cat.nome}`;
                elLegendaGrafico.appendChild(legendItem);
            });

            if (gradientString) {
                gradientString = gradientString.slice(0, -2);
                bgDiv.style.background = `conic-gradient(${gradientString})`;
            }
            
            // Adiciona o fundo colorido
            elDonutChart.appendChild(bgDiv);

            // 2. Recria o buraco central (que foi apagado)
            const holeDiv = document.createElement("div");
            holeDiv.className = "donut-chart-inner";
            holeDiv.innerHTML = `
                <span>Rend.</span>
                <strong>${formatarMoeda(rendaMensal)}</strong>
            `;
            elDonutChart.appendChild(holeDiv);
        }
    }

    // 6. META MENSAL (Principal)
    if (metasLista.length > 0) {
        const metaPrincipal = metasLista[0];
        const elMetaNome = document.getElementById('meta-nome');
        const elMetaValores = document.getElementById('meta-valores');
        const elMetaPorcentagem = document.getElementById('meta-porcentagem');
        const elMetaBarra = document.getElementById('meta-barra');

        if (elMetaNome) {
            const porcentagemMeta = (metaPrincipal.atual / metaPrincipal.alvo) * 100;
            elMetaNome.innerText = `${metaPrincipal.emoji || '🎯'} ${metaPrincipal.nome}`;
            elMetaValores.innerText = `${formatarMoeda(metaPrincipal.atual)} / ${formatarMoeda(metaPrincipal.alvo)}`;
            elMetaPorcentagem.innerText = `${porcentagemMeta.toFixed(2)}%`;
            if (elMetaBarra) elMetaBarra.style.width = `${Math.min(porcentagemMeta, 100)}%`;
        }
    } else {
        const elMetaNome = document.getElementById('meta-nome');
        if (elMetaNome) elMetaNome.innerText = "Nenhuma meta cadastrada";
    }

    // 7. MINHAS METAS (Lista)
    const elListaMetas = document.getElementById('lista-metas');
    if (elListaMetas) {
        elListaMetas.innerHTML = "";
        if (metasLista.length === 0) {
            elListaMetas.innerHTML = "<p style='color: var(--text-secondary); font-size: 0.8rem;'>Nenhuma meta cadastrada.</p>";
        } else {
            metasLista.slice(0, 3).forEach(meta => {
                const porcentagem = (meta.atual / meta.alvo) * 100;
                const div = document.createElement('div');
                div.className = 'goal-item';
                div.innerHTML = `<span>${meta.emoji || '🎯'} ${meta.nome} - ${porcentagem.toFixed(0)}%</span>`;
                elListaMetas.appendChild(div);
            });
        }
    }
});

// ==========================================
// FUNÇÃO DE EXPORTAÇÃO
// ==========================================
function exportarDados(formato) {
    const despesas = JSON.parse(localStorage.getItem('despesas')) || [];
    if (despesas.length === 0) {
        alert("Não há dados para exportar.");
        return;
    }

    const dadosExportacao = despesas.map(despesa => ({
        Nome: despesa.descricao,
        Categoria: despesa.categoria,
        Valor: despesa.valor,
        Data: despesa.data
    }));

    const total = despesas.reduce((acc, d) => acc + d.valor, 0);
    dadosExportacao.push({ Nome: "TOTAL", Categoria: "-", Valor: total, Data: "-" });

    const nomeArquivo = `Relatorio_${new Date().toISOString().split('T')[0]}`;

    if (formato === 'json') {
        const jsonString = JSON.stringify(dadosExportacao, null, 2);
        baixarArquivo(jsonString, `${nomeArquivo}.json`, 'application/json');
    } else if (formato === 'csv') {
        let csvString = "Nome;Categoria;Valor;Data\n";
        dadosExportacao.forEach(item => {
            csvString += `${item.Nome};${item.Categoria};${item.Valor.toFixed(2).replace('.', ',')};${item.Data}\n`;
        });
        baixarArquivo('\uFEFF' + csvString, `${nomeArquivo}.csv`, 'text/csv;charset=utf-8;');
    } else if (formato === 'excel') {
        let tableHtml = "<table><tr><th>Nome</th><th>Categoria</th><th>Valor</th><th>Data</th></tr>";
        dadosExportacao.forEach(item => {
            tableHtml += `<tr><td>${item.Nome}</td><td>${item.Categoria}</td><td>${item.Valor}</td><td>${item.Data}</td></tr>`;
        });
        tableHtml += "</table>";
        baixarArquivo(tableHtml, `${nomeArquivo}.xls`, 'application/vnd.ms-excel');
    } else if (formato === 'pdf') {
        const janelaImpressao = window.open('', '_blank');
        if (!janelaImpressao) {
            alert("Por favor, permita pop-ups para exportar o PDF.");
            return;
        }
        
        janelaImpressao.document.write(`
            <html>
            <head>
                <title>Relatório PDF</title>
                <style>
                    body { font-family: sans-serif; padding: 20px; }
                    h1 { color: #333; }
                    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                    th { background-color: #8b5cf6; color: white; }
                </style>
            </head>
            <body>
                <h1>Relatório Financeiro - ${localStorage.getItem("nomeUsuario") || "Usuário"}</h1>
                <p>Data: ${new Date().toLocaleDateString('pt-BR')}</p>
                <table>
                    <tr><th>Nome</th><th>Categoria</th><th>Valor (R$)</th><th>Data</th></tr>
                    ${dadosExportacao.map(item => `<tr><td>${item.Nome}</td><td>${item.Categoria}</td><td>R$ ${item.Valor.toFixed(2).replace('.', ',')}</td><td>${item.Data}</td></tr>`).join('')}
                </table>
            </body>
            </html>
        `);
        janelaImpressao.document.close();
        janelaImpressao.focus();
        setTimeout(() => {
            janelaImpressao.print();
            janelaImpressao.close();
        }, 500);
    }
}

function baixarArquivo(conteudo, nomeArquivo, tipoMime) {
    const blob = new Blob([conteudo], { type: tipoMime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    link.href = url;
    link.download = nomeArquivo;
    document.body.appendChild(link);
    link.click();
    
    setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }, 100);
}