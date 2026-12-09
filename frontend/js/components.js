/* ========================================== */
/* 0. CONFIGURAÇÃO DE AMBIENTE E PROTEÇÃO     */
/* ========================================== */

const path = window.location.pathname;

// 1. Define se é Landing Page (index.html) ou App (dashboard, config, etc)
const isLandingPage = path.endsWith('pages/index.html') || path === '/' || path.endsWith('/');

// 2. Verifica se está logado (Agora usando Token JWT)
const isLogado = localStorage.getItem("token") !== null;

// 3. Lista de páginas que exigem login obrigatoriamente
const paginasProtegidas = [
    'dashboard_premium.html', 
    'config.html', 
    'despesas.html', 
    'resultados.html', 
    'simulador.html'
];
const isPaginaProtegida = paginasProtegidas.some(pagina => path.includes(pagina));

// 4. Lista de páginas "Camaleão" (mudam de layout dependendo do login)
const paginasCamaleao = ['politica.html', 'planos.html']; 
const isPaginaCamaleao = paginasCamaleao.some(pagina => path.includes(pagina));

// 5. Lógica de Proteção de Rotas
if (isPaginaProtegida && !isLogado) {
    alert("Você precisa fazer login para acessar esta página.");
    // Redireciona para a index (raiz). Se estiver em /pages/, sobe um nível.
    window.location.href = path.includes('/pages/') ? "../pages/index.html" : "pages/index.html"; 
} 

if (isLandingPage && isLogado) {
    // Se já está logado, não pode ficar na landing page. Vai para o dashboard.
    window.location.href = "./pages/dashboard_premium.html";
}

// 6. Define qual layout usar
let TIPO_LAYOUT = 'app'; // Padrão é o layout do App

if (isLandingPage) {
    TIPO_LAYOUT = 'landing'; // Index sempre é landing
} else if (isPaginaCamaleao && !isLogado) {
    TIPO_LAYOUT = 'landing'; // Se for política e não estiver logado, vira landing
}

// 7. Função Global de Logout
function fazerLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("nomeUsuario");
    
    // LIMPA TODOS OS DADOS FINANCEIROS
    localStorage.removeItem("rendaMensal");
    localStorage.removeItem("despesas");
    localStorage.removeItem("metas");
    localStorage.removeItem("subtotaisCategorias");
    localStorage.removeItem("totalDespesasGeral");
    localStorage.removeItem("historicoRenda");
    localStorage.removeItem("controlizze_simulacao_v1"); // Simulador

    if (path.includes('/pages/')) {
        window.location.href = "../pages/index.html"; // ou "../pages/index.html" se o index estiver em pages
    } else {
        window.location.href = "./pages/index.html"; 
    }

}


/* ========================================== */
/* 1. CRIAÇÃO DO NAVBAR                       */
/* ========================================== */
function criarNavbar() {
    const isActive = (pagina) => path.includes(pagina) ? 'active' : '';

    // --- NAVBAR DA LANDING PAGE (Deslogado ou Index) ---
    if (TIPO_LAYOUT === 'landing') {
        return `
        <header class="navbar">
            <div class="nav-container">
                <a href="./index.html">
                    <img class="logo-img" src="../assets/img/controlizze-logo-dois.png" alt="Logo do site">
                </a>
                <nav class="nav-links">
                    <a href="./../pages/index.html" class="${isActive('index')}">Início</a>
                    <a href="./../pages/planos.html" class="${isActive('planos')}">Planos</a>
                    <a href="./../pages/telaCadastro.html" class="${isActive('telaCadastro')}">Cadastre-se</a>
                    <a href="./../pages/telaLogin.html" class="${isActive('telaLogin')}">Login</a>
                </nav>
            </div>
        </header>`;
    }
 
    // --- NAVBAR PADRÃO (APP / Logado) ---
    if (TIPO_LAYOUT === 'app') {
        return `
    <header class="navbar">
        <div class="nav-container">
            <a href="../index.html" class="logo">
                <img src="./../assets/img/controlizze-logo-dois.png" alt="Controlizze Logo" class="logo-img">
            </a>
            <nav class="nav-links">
                <a href="./../pages/dashboard_premium.html" class="${isActive('dashboard_premium')}">Início</a>
                <a href="./../pages/planos.html" class="${isActive('planos')}">Planos</a>
                <a href="./../pages/simulador.html" class="${isActive('simulador')}">Simulador</a>
                <a href="./../pages/despesas.html" class="${isActive('despesas')}">Despesas</a>
                <a href="./../pages/resultados.html" class="${isActive('resultados')}">Resultados</a>
            </nav>
            <div class="nav-profile">
                <div class="avatar-icon"><a href="./../pages/config.html"><i class="ph ph-user"></i></a></div>
            </div>
        </div>
    </header>`;
    }
}

/* ========================================== */
/* 2. CRIAÇÃO DO FOOTER                       */
/* ========================================== */
function criarFooter() {
    // --- FOOTER DA LANDING PAGE (Deslogado ou Index) ---
    if (TIPO_LAYOUT === 'landing') {
        return `
        <footer>
            <div id="footer_content">
                <div id="footer_contacts">
                    <img src="./../assets/img/LogoReto.svg" alt="Controlizze">
                    <p>Organize seu dinheiro. Conquiste seus planos.</p>
                </div>
                
                <ul class="footer-list">
                    <li><h3>Navegação</h3></li>
                    <li><a href="./telaLogin.html" class="footer-link">Login</a></li>
                    <li><a href="./index.html" class="footer-link">Início</a></li>
                    <li><a href="./planos.html" class="footer-link">Planos</a></li>
                    <li><a href="./telaCadastro.html" class="footer-link">Cadastre-se</a></li>
                </ul>
                
                <ul class="footer-list">
                    <li><h3>Legal</h3></li>
                    <li><a href="./politica.html#lgpd" class="footer-link">LGPD</a></li>
                    <li><a href="./politica.html#termos" class="footer-link">Termos de Uso</a></li>
                    <li><a href="./politica.html" class="footer-link">Política de Privacidade</a></li>
                </ul>
                
                <div class="footer-list">
                    <h3>Contato</h3>
                    <div id="footer_social_media">
                        <a href="mailto:controlizze@gmail.com" aria-label="E-mail">
                            <div class="social-icon"><i class="ph ph-envelope-simple"></i></div>
                        </a>
                        <a href="#" aria-label="Discord">
                            <div class="social-icon"><i class="ph ph-facebook-logo"></i></div>
                        </a>
                        <a href="# aria-label="GitHub">
                            <div class="social-icon"><i class="ph ph-linkedin-logo"></i></div>
                        </a>
                    </div>
                </div>
            </div>
            
            <div id="footer_copyright">
                <span>© 2026 Controlizze. Todos os direitos reservados.</span>
                <span><span class="coracao">♥</span> Feito com dedicação para você.</span>
                <button class="botao-ajuda" id="botaoAjuda" aria-label="Ajuda">?</button>
            </div>
        </footer>`;
    }

    // --- FOOTER PADRÃO (APP / Logado) ---
    if (TIPO_LAYOUT === 'app') {
        return `
    <footer class="footer">
        <div class="footer-container">
            <div class="footer-top">
                <div class="footer-left">
                    <img src="./../assets/img/controlizze-logo.png" alt="Controlizze Logo" class="footer-logo-img">
                </div>
                <div class="footer-right">
                    <a href="mailto:controlizze@gmail.com" aria-label="E-mail">
                        <div class="social-icon"><i class="ph ph-envelope-simple"></i></div>
                    </a>
                    <a href="#" aria-label="Discord">
                        <div class="social-icon"><i class="ph ph-facebook-logo"></i></div>
                    </a>
                    <a href="#" aria-label="GitHub">
                        <div class="social-icon"><i class="ph ph-linkedin-logo"></i></div>
                    </a>
                </div>
            </div>
            
            <div class="footer-divider"></div>
            
            <div class="footer-bottom">
                <span class="copyright">© 2026 Controlizze.</span>
                <div class="footer-center">
                    <a href="./politica.html">Política de Privacidade</a>
                    <a href="./politica.html#termos">Termos de Uso</a>
                    <a href="./politica.html#lgpd">LGPD</a>
                </div>
            </div>
        </div>
    </footer>`;
    }
}

/* ========================================== */
/* 3. INICIALIZAÇÃO E EVENTOS                 */
/* ========================================== */
document.addEventListener("DOMContentLoaded", () => {

    // === INJETAR VLIBRAS ===
    // Cria a estrutura do VLibras
    const vlibrasDiv = document.createElement('div');
    vlibrasDiv.setAttribute('vw', '');
    vlibrasDiv.classList.add('enabled');
    vlibrasDiv.innerHTML = `
        <div vw-access-button class="active"></div>
        <div vw-plugin-wrapper>
            <div class="vw-plugin-top-wrapper"></div>
        </div>
    `;
    document.body.appendChild(vlibrasDiv);

    // Carrega o script do VLibras
    const vlibrasScript = document.createElement('script');
    vlibrasScript.src = "https://vlibras.gov.br/app/vlibras-plugin.js";
    document.body.appendChild(vlibrasScript);

    // Inicializa o widget após o script carregar
    vlibrasScript.onload = () => {
        new window.VLibras.Widget('https://vlibras.gov.br/app');
    };
    // Injeta o Navbar
    const navPlaceholder = document.createElement('div');
    document.body.prepend(navPlaceholder);
    navPlaceholder.outerHTML = criarNavbar();

    // Injeta o Footer
    const footerPlaceholder = document.createElement('div');
    document.body.append(footerPlaceholder);
    footerPlaceholder.outerHTML = criarFooter();

    // Procura qualquer link que tenha o texto "Sair da conta" ou "Sair"
    const linksLogout = document.querySelectorAll('a');
    linksLogout.forEach(link => {
        if (link.textContent.includes('Sair da conta') || link.textContent.trim() === 'Sair') {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                fazerLogout();
            });
        }
    });


    const btnAjuda = document.getElementById('botaoAjuda');
    if (btnAjuda) {
        btnAjuda.addEventListener('click', () => {
            alert("Precisa de ajuda? Entre em contato com a equipe Controlizze!");
        });
    }
});