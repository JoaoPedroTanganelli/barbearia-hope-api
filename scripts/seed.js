require("dotenv").config();

const bcrypt = require("bcryptjs");
const pool = require("../src/db");

async function seed() {
  const adminPassword = await bcrypt.hash("123456", 10);
  const barberPassword = await bcrypt.hash("123456", 10);
  const clientPassword = await bcrypt.hash("123456", 10);

  // ADMIN
  await pool.query(`
    INSERT INTO usuarios
      (usuario_tipo, email_do_usuario, usuario_senha, nome_do_usuario, usuario_telefone)
    VALUES ('ADMIN', 'admin@barbeariahope.com', ?, 'Administrador Hope', '(00) 00000-0000')
    ON DUPLICATE KEY UPDATE
      usuario_senha = VALUES(usuario_senha),
      usuario_tipo = 'ADMIN'
  `, [adminPassword]);

  // BARBEIRO
  const [barberUser] = await pool.query(
    "SELECT usuario_id FROM usuarios WHERE email_do_usuario = ?",
    ["barbeiro@barbeariahope.com"]
  );

  let barberId;

  if (barberUser.length) {
    barberId = barberUser[0].usuario_id;

    await pool.query(`
      UPDATE usuarios
      SET usuario_senha = ?, usuario_tipo = 'BARBEIRO',
          nome_do_usuario = 'Barbeiro Hope'
      WHERE usuario_id = ?
    `, [barberPassword, barberId]);

    await pool.query(`
      INSERT INTO barbeiros
        (barbeiro_id, barbeiro_especialidade, barbeiro_foto)
      VALUES (?, 'Cortes masculinos', NULL)
      ON DUPLICATE KEY UPDATE
        barbeiro_especialidade = VALUES(barbeiro_especialidade)
    `, [barberId]);
  } else {
    const [result] = await pool.query(`
      INSERT INTO usuarios
        (usuario_tipo, email_do_usuario, usuario_senha,
         nome_do_usuario, usuario_telefone)
      VALUES ('BARBEIRO', ?, ?, 'Barbeiro Hope', '(00) 00000-0001')
    `, ["barbeiro@barbeariahope.com", barberPassword]);

    barberId = result.insertId;

    await pool.query(`
      INSERT INTO barbeiros
        (barbeiro_id, barbeiro_especialidade, barbeiro_foto)
      VALUES (?, 'Cortes masculinos', NULL)
    `, [barberId]);
  }

  // CLIENTE
  const [clientUser] = await pool.query(
    "SELECT usuario_id FROM usuarios WHERE email_do_usuario = ?",
    ["cliente@barbeariahope.com"]
  );

  let clientId;

  if (clientUser.length) {
    clientId = clientUser[0].usuario_id;

    await pool.query(`
      UPDATE usuarios
      SET usuario_senha = ?, usuario_tipo = 'CLIENTE',
          nome_do_usuario = 'Cliente Hope'
      WHERE usuario_id = ?
    `, [clientPassword, clientId]);

    await pool.query(`
      INSERT IGNORE INTO clientes (usuario_id) VALUES (?)
    `, [clientId]);
  } else {
    const [result] = await pool.query(`
      INSERT INTO usuarios
        (usuario_tipo, email_do_usuario, usuario_senha,
         nome_do_usuario, usuario_telefone)
      VALUES ('CLIENTE', ?, ?, 'Cliente Hope', '(00) 00000-0002')
    `, ["cliente@barbeariahope.com", clientPassword]);

    clientId = result.insertId;

    await pool.query(
      "INSERT INTO clientes (usuario_id) VALUES (?)",
      [clientId]
    );
  }

  // SERVICOS DE TESTE
  let serviceId;

  const [services] = await pool.query(
    "SELECT servico_id FROM servicos WHERE servico_nome = 'Corte Normal' LIMIT 1"
  );

  if (services.length) {
    serviceId = services[0].servico_id;
  } else {
    const [result] = await pool.query(`
      INSERT INTO servicos
        (servico_nome, servico_duracao, servico_preco, descricao_do_servico)
      VALUES ('Corte Normal', 30, 35.00, 'Corte masculino tradicional')
    `);

    serviceId = result.insertId;
  }

  await pool.query(`
    INSERT INTO barbeiros_servicos (barbeiro_id, servico_id)
    VALUES (?, ?)
    ON DUPLICATE KEY UPDATE servico_id = VALUES(servico_id)
  `, [barberId, serviceId]);

  // Horarios de segunda a sabado: 09:00 as 18:00.
  for (let day = 1; day <= 6; day++) {
    const [existing] = await pool.query(`
      SELECT id_horario_disponivel
      FROM horas_disponiveis
      WHERE barbeiro_id = ? AND dia_da_semana = ?
      LIMIT 1
    `, [barberId, day]);

    if (!existing.length) {
      await pool.query(`
        INSERT INTO horas_disponiveis
          (dia_da_semana, hora_inicio, hora_fim,
           intervalo_minutos, barbeiro_id)
        VALUES (?, '09:00:00', '18:00:00', 30, ?)
      `, [day, barberId]);
    }
  }

  // PRODUTO DE TESTE
  const [products] = await pool.query(
    "SELECT produto_id FROM produtos WHERE produto_nome = 'Pomada Hope' LIMIT 1"
  );

  if (!products.length) {
    await pool.query(`
      INSERT INTO produtos
        (produto_nome, descricao_do_produto, produto_preco,
         produto_custo, produto_estoque, produto_estoque_minimo)
      VALUES ('Pomada Hope', 'Produto de teste', 25.00, 12.00, 20, 5)
    `);
  }

  console.log("");
  console.log("==============================================");
  console.log(" DADOS DE TESTE DA BARBEARIA HOPE");
  console.log("==============================================");
  console.log("ADMIN    : admin@barbeariahope.com / 123456");
  console.log("BARBEIRO : barbeiro@barbeariahope.com / 123456");
  console.log("CLIENTE  : cliente@barbeariahope.com / 123456");
  console.log(`barbeiroId: ${barberId}`);
  console.log(`clienteId : ${clientId}`);
  console.log(`servicoId : ${serviceId}`);
  console.log("==============================================");
  console.log("");

  await pool.end();
}

seed().catch(async error => {
  console.error("Erro no seed:", error);
  await pool.end();
  process.exit(1);
});
