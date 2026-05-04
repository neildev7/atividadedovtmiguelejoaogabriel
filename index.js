const express = require('express');
const app = express();

// Permite que a API entenda requisições no formato JSON
app.use(express.json());

// Banco de dados em memória (para simular e testar a API)
const usuariosDb = [
    { nome: 'João', email: 'joao@email.com', senha: 'senha_segura' }
];

// ============================================================================
// PASSO 3: Criar a exceção personalizada
// ============================================================================
class NegocioException extends Error {
    constructor(mensagem) {
        super(mensagem);
        this.name = "NegocioException";
    }
}

// ============================================================================
// ENDPOINT DE CADASTRO
// ============================================================================
app.post('/usuarios', (req, res, next) => {
    try {
        // PASSO 1: DTO / Filtro contra Mass Assignment
        // Pegamos estritamente apenas os campos que nos interessam do req.body.
        // Se o usuário enviar { nome, email, senha, is_admin: true }, o 'is_admin' será ignorado.
        const { nome, email, senha } = req.body;

        // PASSO 2: Validação (E-mail válido e tamanho da senha)
        if (!nome || !email || !senha) {
            throw new NegocioException("Todos os campos (nome, email, senha) são obrigatórios.");
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            throw new NegocioException("Formato de e-mail inválido.");
        }

        if (senha.length < 6) {
            throw new NegocioException("A senha deve ter pelo menos 6 caracteres.");
        }

        // Regra de negócio: Verificar se o e-mail já existe
        const emailJaExiste = usuariosDb.find(user => user.email === email);
        if (emailJaExiste) {
            throw new NegocioException("Este e-mail já está em uso.");
        }

        // Se passou por todas as barreiras, "salvamos" o usuário
        const novoUsuario = { nome, email, senha };
        usuariosDb.push(novoUsuario);

        // Retornamos sucesso (201 Created) sem devolver a senha na resposta
        res.status(201).json({
            mensagem: "Usuário cadastrado com sucesso!",
            usuario: { nome, email } 
        });

    } catch (erro) {
        // Envia o erro para o Global Error Handler
        next(erro);
    }
});

// ============================================================================
// PASSO 4: Global Error Handler
// ============================================================================
// Um middleware de erro no Express sempre recebe 4 parâmetros: (err, req, res, next)
app.use((err, req, res, next) => {
    // Se for um erro das nossas regras de negócio (Validação, E-mail duplicado)
    if (err instanceof NegocioException) {
        return res.status(400).json({
            erro: "Erro de Validação/Negócio",
            mensagem: err.message
        });
    }

    // Se for um erro inesperado (falha no servidor, banco de dados fora do ar, etc)
    // Ocultamos o Stack Trace do usuário final por segurança
    console.error("Erro interno:", err.stack); // Fica apenas no log do servidor
    
    return res.status(500).json({
        erro: "Erro Interno",
        mensagem: "Ocorreu um erro inesperado no servidor. Tente novamente mais tarde."
    });
});

// Iniciando o servidor
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
console.log(`Envie requisições POST para http://localhost:${PORT}/usuarios`);
});