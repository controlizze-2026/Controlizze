const API_URL = 'https://controlizze-backend.onrender.com/api';
document.addEventListener('DOMContentLoaded', () => {
  // Lógica de mostrar/ocultar senha
  const passwordInput = document.getElementById('password');
  const togglePasswordBtn = document.querySelector('.btn-toggle-password');
  if (passwordInput && togglePasswordBtn) {
    togglePasswordBtn.addEventListener('click', () => {
      const isPassword = passwordInput.type === 'password';
      passwordInput.type = isPassword ? 'text' : 'password';
      togglePasswordBtn.classList.toggle('is-visible', isPassword);
    });
  }

  // Lógica de Login
  const formLogin = document.querySelector('form');
  if (formLogin) {
    formLogin.addEventListener('submit', async (e) => {
      e.preventDefault();

      const email = document.getElementById('email').value.trim();
      const senha = document.getElementById('password').value;

      if (!email || !senha) {
        alert("Preencha e-mail e senha.");
        return;
      }

      try {
        const resposta = await fetch(`${API_URL}/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, senha })
        });

        const dados = await resposta.json();

        if (resposta.ok) {
          // Salva o token e o nome do usuário no localStorage
          localStorage.setItem("token", dados.token);
          localStorage.setItem("nomeUsuario", dados.nome);

          alert(`Bem-vindo(a), ${dados.nome}!`);
          window.location.href = "./dashboard_premium.html";
        } else {
          alert(dados.error);
        }
      } catch (error) {
        alert("Erro ao conectar com o servidor.");
      }
    });
  }
});
