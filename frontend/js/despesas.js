// ==========================================
// 1. CONFIGURAÇÃO E VARIÁVEIS GLOBAIS
// ==========================================
const API_URL = 'https://controlizze-backend.onrender.com/api';
const token = localStorage.getItem("token");

// Elementos do DOM
const campoRenda = document.getElementById('renda');
const totalGasto = document.getElementById('total-gasto');
const saldoRestante = document.getElementById('saldo-restante');

const formulario = document.getElementById('form-despesa');
const campoDescricao = document.getElementById('descricao');
const campoValor = document.getElementById('valor');
const campoCategoria = document.getElementById('categoria');
const campoData = document.getElementById('data');

const textoDica = document.getElementById('texto-dica');
const contador = document.getElementById('contador');
const listaDespesas = document.getElementById('lista-despesas');
const botoesFiltro = document.querySelectorAll('.filtro');
const elDataAtual = document.getElementById('data-atual');

// Variáveis de estado
let despesas = [];
let filtroAtual = 'todas';
let rendaMensal = 0;

// Ícones 
const icones = {
  necessidades: './../assets/icons/ícone-carrinho.png', 
  lazer: './../assets/icons/icone-lazer.png', 
  objetivos: './../assets/icons/icone-objetivos.png',
  reserva: './../assets/icons/ícone-reserva-de-emergencia.png',
  alimentacao: './../assets/icons/icone-alimentacao.png', 
  transporte: './../assets/icons/icone-transporte.png'
};

// ==========================================
// 2. FUNÇÕES AUXILIARES
// ==========================================
function formatarReal(numero) {
  return Number(numero).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/\s/g, '');
}

function aplicarMascara(campo) {
  const digitos = campo.value.replace(/\D/g, '');
  if (digitos === '') {
    campo.value = '';
    return;
  }
  campo.value = formatarReal(Number(digitos) / 100);
}

function lerValor(campo) {
  const digitos = campo.value.replace(/\D/g, '');
  return Number(digitos) / 100;
}

function dataDeHoje() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const dia = String(hoje.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

// ==========================================
// 3. LÓGICA DE DADOS (RENDA E DESPESAS)
// ==========================================
async function carregarRenda() {
  if (token) {
    try {
      const resposta = await fetch(`${API_URL}/usuario`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (resposta.ok) {
        const usuario = await resposta.json();
        if (usuario.financeiro && usuario.financeiro.renda) {
          rendaMensal = parseFloat(usuario.financeiro.renda);
          campoRenda.value = formatarReal(rendaMensal);
          localStorage.setItem('rendaMensal', rendaMensal);
          return;
        }
      }
    } catch (error) {
      console.warn("Erro ao buscar renda do backend, usando localStorage.", error);
    }
  }

  const rendaSalva = localStorage.getItem('rendaMensal');
  if (rendaSalva) {
    rendaMensal = parseFloat(rendaSalva);
    campoRenda.value = formatarReal(rendaMensal);
  }
}

function atualizarResumo() {
  let total = 0;
  for (const despesa of despesas) {
    total += despesa.valor;
  }

  if (totalGasto) totalGasto.textContent = formatarReal(total);
  if (saldoRestante) saldoRestante.textContent = formatarReal(rendaMensal - total);

  salvarSubtotais();
}

function salvarHistoricoRenda(novoValor) {
  let historico = JSON.parse(localStorage.getItem('historicoRenda')) || [];
  
  if (historico.length > 0 && historico[historico.length - 1].valor === novoValor) {
    return;
  }

  historico.push({
    valor: novoValor,
    data: new Date().toISOString()
  });

  if (historico.length > 12) historico.shift();

  localStorage.setItem('historicoRenda', JSON.stringify(historico));
}

async function atualizarRendaNoBackend(valor) {
  if (!token) return;
  try {
    await fetch(`${API_URL}/usuario`, {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` 
      },
      body: JSON.stringify({
        financeiro: { renda: valor.toFixed(2) }
      })
    });
  } catch (error) {
    console.error("Erro ao atualizar renda no backend:", error);
  }
}

// ==========================================
// FUNÇÃO PARA SALVAR DESPESAS NO BACKEND
// ==========================================
async function salvarDespesasNoBackend() {
  if (!token) return;
  try {
    await fetch(`${API_URL}/usuario`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ despesas: despesas })
    });
  } catch (error) {
    console.error("Erro ao salvar despesas no backend:", error);
  }
}

function mostrarLista() {
  listaDespesas.innerHTML = '';
  let quantidade = 0;

  for (const despesa of despesas) {
    if (filtroAtual === 'todas' || despesa.categoria === filtroAtual) {
      const item = document.createElement('li');
      item.className = 'despesa';

      const iconeSrc = icones[despesa.categoria] || icones['necessidades'];

      item.innerHTML = `
        <img class="icone-categoria" src="${iconeSrc}" alt="Ícone da categoria">
        <span class="nome"></span>
        <span class="preco">${formatarReal(despesa.valor)}</span>
        <button type="button" class="excluir" data-id="${despesa.id}">
          <img src="./../assets/icons/icons8-lixeira.svg" alt="Excluir despesa">
        </button>
      `;

      item.querySelector('.nome').textContent = despesa.descricao;
      listaDespesas.appendChild(item);
      quantidade++;
    }
  }

  contador.textContent = quantidade === 1 ? '1 lançamento' : `${quantidade} lançamentos`;
}

function salvarDespesas() {
  localStorage.setItem('despesas', JSON.stringify(despesas)); // Cache local
  salvarDespesasNoBackend(); // Salva no MongoDB
}

async function carregarDespesas() {
  if (token) {
    try {
      const resposta = await fetch(`${API_URL}/usuario`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (resposta.ok) {
        const usuario = await resposta.json();
        despesas = usuario.despesas || [];
        localStorage.setItem('despesas', JSON.stringify(despesas)); // Cache
        return;
      }
    } catch (error) {
      console.warn("Erro ao buscar despesas do backend, usando cache.", error);
    }
  }
  const salvas = localStorage.getItem('despesas');
  if (salvas) despesas = JSON.parse(salvas);
}

function mostrarDicaDoDia() {
  const dicas = [
    'Todas as categorias estão dentro do esperado. Continue anotando!',
    'Pague-se primeiro. Assim que o salário cair, separe uma parte para guardar, mesmo que pequena, e só depois gaste o resto. Se esperar sobrar, nunca sobra.',
    'Regra dos três dias. Quer comprar algo que não é necessidade? Espere três dias. Se o desejo passou, você economizou dinheiro. Se continuou, compre com mais consciência.',
    'Cuidado com assinaturas esquecidas. Streaming, apps e planos pequenos parecem inofensivos, mas somados pesam no fim do mês. Revise tudo uma vez por mês e cancele o que quase não usa.',
    'Monte uma reserva de emergência. O primeiro objetivo é guardar o equivalente a um mês de gastos, depois ir aumentando. Ela evita que um imprevisto vire dívida.',
    'Compare antes de comprar. Pesquise preço em pelo menos três lugares e veja se existe cupom ou versão mais em conta. Dez minutos de pesquisa podem render uma boa economia.',
    'Antes de comprar algo, divida o preço pelas vezes que você vai usar. Um tênis de 300 reais usado todo dia por um ano sai mais barato por uso do que uma blusa de 60 reais que você veste duas vezes.'
  ];
  const hoje = new Date();
  const posicao = hoje.getDate() % dicas.length;
  textoDica.textContent = dicas[posicao];
}

// ==========================================
// FUNÇÃO PARA CALCULAR E SALVAR SUBTOTAIS
// ==========================================
function salvarSubtotais() {
  const subtotais = {
    necessidades: 0,
    lazer: 0,
    objetivos: 0,
    reserva: 0,
    alimentacao: 0,
    transporte: 0
  };

  let totalGeral = 0;

  for (const despesa of despesas) {
    if (subtotais[despesa.categoria] !== undefined) {
      subtotais[despesa.categoria] += despesa.valor;
      totalGeral += despesa.valor;
    }
  }

  localStorage.setItem('subtotaisCategorias', JSON.stringify(subtotais));
  localStorage.setItem('totalDespesasGeral', totalGeral);
}

// ==========================================
// 4. EVENTOS
// ==========================================
campoRenda.addEventListener('input', function () {
  aplicarMascara(campoRenda);
  rendaMensal = lerValor(campoRenda);
  
  atualizarResumo();
  salvarHistoricoRenda(rendaMensal);
  localStorage.setItem('rendaMensal', rendaMensal);
  atualizarRendaNoBackend(rendaMensal);
});

campoValor.addEventListener('input', function () {
  aplicarMascara(campoValor);
});

formulario.addEventListener('submit', function (evento) {
  evento.preventDefault();

  const descricao = campoDescricao.value.trim();
  const valor = lerValor(campoValor);

  if (descricao === '') {
    alert('Escreva uma descrição.');
    return;
  }
  if (valor <= 0) {
    alert('Digite um valor maior que zero.');
    return;
  }

  const novaDespesa = {
    id: Date.now(),
    descricao: descricao,
    valor: valor,
    categoria: campoCategoria.value,
    data: campoData.value
  };

  despesas.push(novaDespesa);
  salvarDespesas(); // Salva no MongoDB + Cache local
  mostrarLista();
  atualizarResumo();

  formulario.reset();
  campoData.value = dataDeHoje();
});

listaDespesas.addEventListener('click', function (evento) {
  const botao = evento.target.closest('.excluir');
  if (!botao) return;

  const id = Number(botao.dataset.id);
  despesas = despesas.filter(d => d.id !== id);

  salvarDespesas(); // Salva no MongoDB + Cache local
  mostrarLista();
  atualizarResumo();
});

for (const botao of botoesFiltro) {
  botao.addEventListener('click', function () {
    filtroAtual = botao.dataset.categoria;
    mostrarLista();
  });
}

// ==========================================
// 5. INICIALIZAÇÃO
// ==========================================
document.addEventListener("DOMContentLoaded", async () => {
  if (elDataAtual) {
    const dataHoje = new Date();
    const opcoesData = { month: 'long', year: 'numeric' };
    let dataFormatada = dataHoje.toLocaleDateString('pt-BR', opcoesData);
    elDataAtual.innerText = dataFormatada.charAt(0).toUpperCase() + dataFormatada.slice(1);
  }

  await carregarDespesas(); // Busca do backend
  await carregarRenda();    // Busca do backend
  
  campoData.value = dataDeHoje();
  mostrarDicaDoDia();
  mostrarLista();
  atualizarResumo();
});