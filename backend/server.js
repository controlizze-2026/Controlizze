// ==========================================
// 1. IMPORTAÇÕES E CONFIGURAÇÃO
// ==========================================
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const app = express();

// Permite qualquer origem (para testes locais)
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));


// Permite receber JSON
app.use(express.json());


// ==========================================
// 2. CONEXÃO COM MONGODB
// ==========================================
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB conectado com sucesso!"))
  .catch(err => console.error("❌ Erro ao conectar com MongoDB:", err));

// ==========================================
// 3. MODELO (SCHEMA) DO USUÁRIO
// ==========================================
const UsuarioSchema = new mongoose.Schema({
  nome: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  senha: { type: String, required: true },
  
  // Dados pessoais
  telefone: { type: String, default: "" },
  cidade: { type: String, default: "" },
  
  // Perfil financeiro
  financeiro: {
    moeda: { type: String, default: 'BRL' },
    renda: { type: String, default: '0.00' },
    ciclo: { type: String, default: 'mensal' }
  },
  
  // Dados do Dashboard
  despesas: [
    { nome: String, valor: Number, categoria: String }
  ],
  metas: [
    { nome: String, atual: Number, alvo: Number, emoji: String }
  ],
  categoriasGrafico: [
    { label: String, porcentagem: Number, cor: String }
  ]
}, { timestamps: true }); // Adiciona data de criação e atualização

const Usuario = mongoose.model('Usuario', UsuarioSchema);

// ==========================================
// 4. MIDDLEWARE DE AUTENTICAÇÃO
// ==========================================
function autenticarToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: "Acesso negado. Faça login." });

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: "Token inválido ou expirado." });
        req.userId = user.id;
        next();
    });
}

// ==========================================
// 5. ROTAS DA API
// ==========================================
app.post('/api/cadastro', async (req, res) => {
  try {
    const { nome, email, senha } = req.body;
    
    const userExists = await Usuario.findOne({ email });
    if (userExists) return res.status(400).json({ error: "E-mail já cadastrado." });

    const salt = await bcrypt.genSalt(10);
    const senhaCriptografada = await bcrypt.hash(senha, salt);

    const novoUsuario = new Usuario({ nome, email, senha: senhaCriptografada });
    await novoUsuario.save();

    res.status(201).json({ message: "Usuário criado com sucesso!" });
  } catch (err) {
    res.status(500).json({ error: "Erro no servidor ao cadastrar." });
  }
});

// --- LOGIN ---
app.post('/api/login', async (req, res) => {
  try {
    const { email, senha } = req.body;

    const usuario = await Usuario.findOne({ email });
    if (!usuario) return res.status(400).json({ error: "E-mail ou senha inválidos." });

    const senhaValida = await bcrypt.compare(senha, usuario.senha);
    if (!senhaValida) return res.status(400).json({ error: "E-mail ou senha inválidos." });

    const token = jwt.sign({ id: usuario._id }, process.env.JWT_SECRET, { expiresIn: '1d' });

    res.json({ token, nome: usuario.nome });
  } catch (err) {
    res.status(500).json({ error: "Erro no servidor ao logar." });
  }
});

// --- BUSCAR DADOS DO USUÁRIO ---
app.get('/api/usuario', autenticarToken, async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.userId).select('-senha');
    if (!usuario) return res.status(404).json({ error: "Usuário não encontrado." });
    res.json(usuario);
  } catch (err) {
    res.status(500).json({ error: "Erro ao buscar dados." });
  }
});

// --- ATUALIZAR DADOS DO USUÁRIO ---
app.put('/api/usuario', autenticarToken, async (req, res) => {
  try {
    const { nome, email, telefone, cidade, financeiro, despesas, metas, categoriasGrafico } = req.body;
    
    const dadosParaAtualizar = {};
    if (nome !== undefined) dadosParaAtualizar.nome = nome;
    if (email !== undefined) dadosParaAtualizar.email = email;
    if (telefone !== undefined) dadosParaAtualizar.telefone = telefone;
    if (cidade !== undefined) dadosParaAtualizar.cidade = cidade;
    if (financeiro !== undefined) dadosParaAtualizar.financeiro = financeiro;
    if (despesas !== undefined) dadosParaAtualizar.despesas = despesas;
    if (metas !== undefined) dadosParaAtualizar.metas = metas;
    if (categoriasGrafico !== undefined) dadosParaAtualizar.categoriasGrafico = categoriasGrafico;

    const usuarioAtualizado = await Usuario.findByIdAndUpdate(
        req.userId, 
        dadosParaAtualizar,
        { new: true }
    ).select('-senha');

    res.json(usuarioAtualizado);
  } catch (err) {
    res.status(500).json({ error: "Erro ao atualizar dados." });
  }
});

// ==========================================
// 6. INICIALIZAÇÃO DO SERVIDOR
// ==========================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));

module.exports = app;