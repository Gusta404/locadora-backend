const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Configurações da conexão com o Azure MySQL
const dbConfig = {
  host: 'server-bd-cn1.mysql.database.azure.com',
  user: 'useradmin',
  password: 'admin@123',
  database: 'gustavop',
  port: 3306,
  ssl: {
    rejectUnauthorized: false // Importante para Azure
  }
};

// Testar conexão com o banco
async function testConnection() {
  try {
    const connection = await mysql.createConnection(dbConfig);
    console.log('✅ Conectado ao banco MySQL Azure com sucesso!');
    await connection.end();
  } catch (error) {
    console.error('❌ Erro ao conectar ao banco:', error.message);
  }
}
testConnection();

// Rota de teste
app.get('/', (req, res) => {
  res.send('🚗 API da Locadora está online!');
});

// ==============================
// ROTAS DE CLIENTES
// ==============================

// Listar todos os clientes
app.get('/clientes', async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.query('SELECT * FROM clientes');
    await connection.end();
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Cadastrar novo cliente
app.post('/clientes', async (req, res) => {
  const { nome, email, telefone, cpf } = req.body;
  if (!nome || !email || !telefone || !cpf) {
    return res.status(400).json({ error: 'Todos os campos são obrigatórios.' });
  }
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [result] = await connection.query(
      'INSERT INTO clientes (nome, email, telefone, cpf) VALUES (?, ?, ?, ?)',
      [nome, email, telefone, cpf]
    );
    await connection.end();
    res.status(201).json({ id: result.insertId, nome, email, telefone, cpf });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Editar cliente
app.put('/clientes/:id', async (req, res) => {
  const { id } = req.params;
  const { nome, email, telefone, cpf } = req.body;
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [result] = await connection.query(
      'UPDATE clientes SET nome = ?, email = ?, telefone = ?, cpf = ? WHERE id = ?',
      [nome, email, telefone, cpf, id]
    );
    await connection.end();
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Cliente não encontrado' });
    }
    res.json({ message: 'Cliente atualizado com sucesso' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Excluir cliente
app.delete('/clientes/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [result] = await connection.query('DELETE FROM clientes WHERE id = ?', [id]);
    await connection.end();
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Cliente não encontrado' });
    }
    res.json({ message: 'Cliente excluído com sucesso' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==============================
// ROTAS DE VEÍCULOS
// ==============================

// Listar veículos com filtros opcionais
app.get('/veiculos', async (req, res) => {
  try {
    const { marca, modelo, disponivel } = req.query;

    let query = 'SELECT * FROM veiculos WHERE 1=1';
    const params = [];

    if (marca) {
      query += ' AND marca LIKE ?';
      params.push(`%${marca}%`);
    }
    if (modelo) {
      query += ' AND modelo LIKE ?';
      params.push(`%${modelo}%`);
    }
    if (disponivel !== undefined) {
      query += ' AND disponivel = ?';
      params.push(disponivel === 'true' ? 1 : 0);
    }

    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.query(query, params);
    await connection.end();

    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Cadastrar novo veículo
app.post('/veiculos', async (req, res) => {
  const { marca, modelo, ano, placa, disponivel = true } = req.body;

  if (!marca || !modelo || !ano || !placa) {
    return res.status(400).json({ error: 'Todos os campos são obrigatórios.' });
  }

  try {
    const connection = await mysql.createConnection(dbConfig);
    const [result] = await connection.query(
      'INSERT INTO veiculos (marca, modelo, ano, placa, disponivel) VALUES (?, ?, ?, ?, ?)',
      [marca, modelo, ano, placa, disponivel]
    );
    await connection.end();
    res.status(201).json({ id: result.insertId, marca, modelo, ano, placa, disponivel });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Editar veículo
app.put('/veiculos/:id', async (req, res) => {
  const { id } = req.params;
  const { marca, modelo, ano, placa, disponivel } = req.body;
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [result] = await connection.query(
      'UPDATE veiculos SET marca = ?, modelo = ?, ano = ?, placa = ?, disponivel = ? WHERE id = ?',
      [marca, modelo, ano, placa, disponivel, id]
    );
    await connection.end();
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Veículo não encontrado' });
    }
    res.json({ message: 'Veículo atualizado com sucesso' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Excluir veículo
app.delete('/veiculos/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [result] = await connection.query('DELETE FROM veiculos WHERE id = ?', [id]);
    await connection.end();
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Veículo não encontrado' });
    }
    res.json({ message: 'Veículo excluído com sucesso' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==============================
// ROTAS DE LOCAÇÕES
// ==============================

// Listar locações com info de cliente e veículo
app.get('/locacoes', async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.query(`
      SELECT locacoes.*, clientes.nome AS cliente_nome, veiculos.marca AS veiculo_marca, veiculos.modelo AS veiculo_modelo
      FROM locacoes
      JOIN clientes ON locacoes.cliente_id = clientes.id
      JOIN veiculos ON locacoes.veiculo_id = veiculos.id
    `);
    await connection.end();
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Cadastrar nova locação
app.post('/locacoes', async (req, res) => {
  const { cliente_id, veiculo_id, data_inicio, data_fim, valor } = req.body;
  if (!cliente_id || !veiculo_id || !data_inicio || !data_fim || !valor) {
    return res.status(400).json({ error: 'Todos os campos são obrigatórios.' });
  }
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [result] = await connection.query(
      'INSERT INTO locacoes (cliente_id, veiculo_id, data_inicio, data_fim, valor) VALUES (?, ?, ?, ?, ?)',
      [cliente_id, veiculo_id, data_inicio, data_fim, valor]
    );
    await connection.end();
    res.status(201).json({ id: result.insertId, cliente_id, veiculo_id, data_inicio, data_fim, valor });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Editar locação
app.put('/locacoes/:id', async (req, res) => {
  const { id } = req.params;
  const { cliente_id, veiculo_id, data_inicio, data_fim, valor } = req.body;
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [result] = await connection.query(
      'UPDATE locacoes SET cliente_id = ?, veiculo_id = ?, data_inicio = ?, data_fim = ?, valor = ? WHERE id = ?',
      [cliente_id, veiculo_id, data_inicio, data_fim, valor, id]
    );
    await connection.end();
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Locação não encontrada' });
    }
    res.json({ message: 'Locação atualizada com sucesso' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Excluir locação
app.delete('/locacoes/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [result] = await connection.query('DELETE FROM locacoes WHERE id = ?', [id]);
    await connection.end();
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Locação não encontrada' });
    }
    res.json({ message: 'Locação excluída com sucesso' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando na porta ${PORT}`);
});
