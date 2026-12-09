const API_URL = 'https://controlizze-backend.onrender.com/api';
document.addEventListener('DOMContentLoaded', () => {
  // Lógica de mostrar/ocultar senha (já existente)
  const passwordInput = document.getElementById('password');
  const togglePasswordBtn = document.querySelector('.btn-toggle-password');
  if (passwordInput && togglePasswordBtn) {
    togglePasswordBtn.addEventListener('click', () => {
      const isPassword = passwordInput.type === 'password';
      passwordInput.type = isPassword ? 'text' : 'password';
      togglePasswordBtn.classList.toggle('is-visible', isPassword);
    });
  }

  // Lógica de envio do formulário
  const formCadastro = document.querySelector('form');
  if (formCadastro) {
    formCadastro.addEventListener('submit', async (e) => {
      e.preventDefault();

      const nome = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const senha = document.getElementById('password').value;

      if (!nome || !email || !senha) {
        alert("Preencha todos os campos.");
        return;
      }

      try {
        // Faz a requisição para o seu backend
        const resposta = await fetch(`${API_URL}/cadastro`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nome, email, senha })
        });

        const dados = await resposta.json();

        if (resposta.ok) {
          alert("Conta criada com sucesso! Faça login.");
          window.location.href = "./telaLogin.html";
        } else {
          alert(dados.error);
        }
      } catch (error) {
        alert("Erro ao conectar com o servidor. O backend está rodando?");
      }
    });
  }
});
