const pool = require("./db");



async function findUserByEmail(email) {
  const [rows] = await pool.query(
    `SELECT usuario_id, usuario_tipo, email_do_usuario, usuario_senha,
            nome_do_usuario, usuario_telefone, usuario_ativo,
            usuario_data_nascimento, usuario_dt_cadastro
     FROM usuarios
     WHERE email_do_usuario = ?`,
    [email]
  );

  return rows[0];
}

async function findUserById(id) {
  const [rows] = await pool.query(
    `SELECT usuario_id, usuario_tipo, email_do_usuario, nome_do_usuario,
            usuario_telefone, usuario_ativo, usuario_data_nascimento,
            usuario_dt_cadastro
     FROM usuarios
     WHERE usuario_id = ?`,
    [id]
  );

  return rows[0];
}

async function createUser(connection, data) {
  const [result] = await connection.query(
    `INSERT INTO usuarios
      (usuario_tipo, email_do_usuario, usuario_senha, nome_do_usuario,
       usuario_telefone, usuario_data_nascimento)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      data.tipo,
      data.email,
      data.senha,
      data.nome,
      data.telefone || null,
      data.nascimento || null
    ]
  );

  return result.insertId;
}

async function createClient(connection, userId) {
  await connection.query(
    "INSERT INTO clientes (usuario_id) VALUES (?)",
    [userId]
  );
}

async function createBarber(connection, data) {
  const userId = await createUser(connection, data);

  await connection.query(
    `INSERT INTO barbeiros
      (barbeiro_id, barbeiro_especialidade, barbeiro_foto)
     VALUES (?, ?, ?)`,
    [userId, data.especialidade || null, data.foto || null]
  );

  return userId;
}

// BARBEIROS
async function listBarbers() {
  const [rows] = await pool.query(`
    SELECT b.barbeiro_id,
           u.nome_do_usuario AS nome,
           u.email_do_usuario AS email,
           u.usuario_telefone AS telefone,
           b.barbeiro_especialidade,
           b.barbeiro_foto
    FROM barbeiros b
    JOIN usuarios u ON u.usuario_id = b.barbeiro_id
    WHERE u.usuario_ativo = 1
    ORDER BY u.nome_do_usuario
  `);

  return rows;
}

// SERVICOS
async function listServices() {
  const [rows] = await pool.query(
    `SELECT * FROM servicos
     WHERE servico_ativo = 1
     ORDER BY servico_nome`
  );

  return rows;
}

async function findServiceById(id) {
  const [rows] = await pool.query(
    `SELECT * FROM servicos WHERE servico_id = ?`,
    [id]
  );

  return rows[0];
}

async function createService(data) {
  const [result] = await pool.query(
    `INSERT INTO servicos
      (servico_nome, servico_duracao, servico_preco, descricao_do_servico)
     VALUES (?, ?, ?, ?)`,
    [data.nome, data.duracao, data.preco, data.descricao || null]
  );

  return result.insertId;
}

async function updateService(id, data) {
  const [result] = await pool.query(
    `UPDATE servicos
     SET servico_nome = ?,
         servico_duracao = ?,
         servico_preco = ?,
         descricao_do_servico = ?,
         servico_ativo = COALESCE(?, servico_ativo)
     WHERE servico_id = ?`,
    [
      data.nome,
      data.duracao,
      data.preco,
      data.descricao || null,
      data.ativo ?? null,
      id
    ]
  );

  return result.affectedRows;
}

async function deactivateService(id) {
  const [result] = await pool.query(
    "UPDATE servicos SET servico_ativo = 0 WHERE servico_id = ?",
    [id]
  );

  return result.affectedRows;
}

// SERVICOS DO BARBEIRO
async function listBarberServices(barberId) {
  const [rows] = await pool.query(`
    SELECT bs.barbeiro_servico_id,
           s.servico_id,
           s.servico_nome,
           s.servico_duracao,
           s.servico_preco,
           s.descricao_do_servico
    FROM barbeiros_servicos bs
    JOIN servicos s ON s.servico_id = bs.servico_id
    WHERE bs.barbeiro_id = ?
      AND s.servico_ativo = 1
    ORDER BY s.servico_nome
  `, [barberId]);

  return rows;
}

async function findBarberService(barberServiceId) {
  const [rows] = await pool.query(`
    SELECT bs.barbeiro_servico_id,
           bs.barbeiro_id,
           bs.servico_id,
           s.servico_nome,
           s.servico_duracao,
           s.servico_preco
    FROM barbeiros_servicos bs
    JOIN servicos s ON s.servico_id = bs.servico_id
    WHERE bs.barbeiro_servico_id = ?
      AND s.servico_ativo = 1
  `, [barberServiceId]);

  return rows[0];
}

async function addServiceToBarber(barberId, serviceId) {
  await pool.query(
    `INSERT INTO barbeiros_servicos (barbeiro_id, servico_id)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE servico_id = VALUES(servico_id)`,
    [barberId, serviceId]
  );
}

// HORARIOS
async function createAvailableHour(barberId, data) {
  const [result] = await pool.query(
    `INSERT INTO horas_disponiveis
      (dia_da_semana, hora_inicio, hora_fim, intervalo_minutos, barbeiro_id)
     VALUES (?, ?, ?, ?, ?)`,
    [
      data.diaSemana,
      data.horaInicio,
      data.horaFim,
      data.intervaloMinutos,
      barberId
    ]
  );

  return result.insertId;
}

async function listAvailableHours(barberId, dayOfWeek) {
  const [rows] = await pool.query(
    `SELECT id_horario_disponivel, dia_da_semana,
            hora_inicio, hora_fim, intervalo_minutos
     FROM horas_disponiveis
     WHERE barbeiro_id = ? AND dia_da_semana = ?
     ORDER BY hora_inicio`,
    [barberId, dayOfWeek]
  );

  return rows;
}

async function listAppointmentsForBarberAndDate(barberId, date) {
  const [rows] = await pool.query(`
    SELECT a.agendamento_id,
           a.agendamento_dt_hr_inicio AS inicio,
           a.agendamentos_dt_hr_fim AS fim,
           a.agendamentos_status AS status
    FROM agendamentos a
    JOIN barbeiros_servicos bs
      ON bs.barbeiro_servico_id = a.barbeiro_servico_id
    WHERE bs.barbeiro_id = ?
      AND DATE(a.agendamento_dt_hr_inicio) = ?
      AND a.agendamentos_status <> 'CANCELADO'
  `, [barberId, date]);

  return rows;
}

async function findBarberServiceByBarberAndService(barberId, serviceId) {
  const [rows] = await pool.query(`
    SELECT bs.barbeiro_servico_id,
           bs.barbeiro_id,
           bs.servico_id,
           s.servico_nome,
           s.servico_duracao,
           s.servico_preco
    FROM barbeiros_servicos bs
    JOIN servicos s ON s.servico_id = bs.servico_id
    WHERE bs.barbeiro_id = ?
      AND bs.servico_id = ?
      AND s.servico_ativo = 1
  `, [barberId, serviceId]);

  return rows[0];
}

// AGENDAMENTOS
async function listAppointments(user, filters) {
  let sql = `
    SELECT a.*,
           uc.nome_do_usuario AS cliente_nome,
           ub.nome_do_usuario AS barbeiro_nome,
           s.servico_nome,
           s.servico_preco,
           s.servico_duracao,
           bs.barbeiro_id
    FROM agendamentos a
    JOIN clientes c ON c.usuario_id = a.id_cliente
    JOIN usuarios uc ON uc.usuario_id = c.usuario_id
    JOIN barbeiros_servicos bs
      ON bs.barbeiro_servico_id = a.barbeiro_servico_id
    JOIN barbeiros b ON b.barbeiro_id = bs.barbeiro_id
    JOIN usuarios ub ON ub.usuario_id = b.barbeiro_id
    JOIN servicos s ON s.servico_id = bs.servico_id
  `;

  const params = [];
  const conditions = [];

  if (user.tipo === "CLIENTE") {
    conditions.push("a.id_cliente = ?");
    params.push(user.id);
  } else {
    if (filters.clienteId) {
      conditions.push("a.id_cliente = ?");
      params.push(filters.clienteId);
    }

    if (filters.barbeiroId) {
      conditions.push("bs.barbeiro_id = ?");
      params.push(filters.barbeiroId);
    }

    if (filters.data) {
      conditions.push("DATE(a.agendamento_dt_hr_inicio) = ?");
      params.push(filters.data);
    }
  }

  if (conditions.length) {
    sql += " WHERE " + conditions.join(" AND ");
  }

  sql += " ORDER BY a.agendamento_dt_hr_inicio DESC";

  const [rows] = await pool.query(sql, params);
  return rows;
}

async function createAppointment(connection, data) {
  const [result] = await connection.query(
    `INSERT INTO agendamentos
      (agendamento_dt_hr_inicio,
       agendamentos_dt_hr_fim,
       agendamentos_status,
       agendamentos_observacoes,
       agendamentos_forma_pagamento,
       barbeiro_servico_id,
       id_cliente)
     VALUES (?, ?, 'AGENDADO', ?, ?, ?, ?)`,
    [
      data.inicio,
      data.fim,
      data.observacoes || null,
      data.formaPagamento || null,
      data.barbeiroServicoId,
      data.clienteId
    ]
  );

  return result.insertId;
}

async function findAppointment(id) {
  const [rows] = await pool.query(
    `SELECT * FROM agendamentos WHERE agendamento_id = ?`,
    [id]
  );

  return rows[0];
}

async function updateAppointmentStatus(id, status) {
  const [result] = await pool.query(
    `UPDATE agendamentos
     SET agendamentos_status = ?
     WHERE agendamento_id = ?`,
    [status, id]
  );

  return result.affectedRows;
}

async function findConflictingAppointments(connection, barberId, start, end) {
  const [rows] = await connection.query(`
    SELECT agendamento_id
    FROM agendamentos
    WHERE barbeiro_servico_id IN (
      SELECT barbeiro_servico_id
      FROM barbeiros_servicos
      WHERE barbeiro_id = ?
    )
    AND agendamentos_status <> 'CANCELADO'
    AND agendamento_dt_hr_inicio < ?
    AND agendamentos_dt_hr_fim > ?
    FOR UPDATE
  `, [barberId, end, start]);

  return rows;
}

// PAGAMENTOS
async function createPayment(data) {
  const [result] = await pool.query(`
    INSERT INTO pagamentos
      (valor_de_carga,
       desconto_de_vestacao,
       pagamento_de_dados_de_pag,
       id_da_caracteristica_ref,
       agendamento_id)
    VALUES (?, ?, ?, ?, ?)
  `, [
    data.valor,
    data.desconto,
    data.dadosPagamento || null,
    data.caracteristica || null,
    data.agendamentoId
  ]);

  return result.insertId;
}

async function listPayments(appointmentId) {
  const [rows] = await pool.query(
    "SELECT * FROM pagamentos WHERE agendamento_id = ?",
    [appointmentId]
  );

  return rows;
}

// PRODUTOS
async function listProducts() {
  const [rows] = await pool.query(
    `SELECT * FROM produtos
     WHERE produto_ativo = 1
     ORDER BY produto_nome`
  );

  return rows;
}

async function createProduct(data) {
  const [result] = await pool.query(`
    INSERT INTO produtos
      (produto_nome, descricao_do_produto, produto_preco,
       produto_custo, produto_estoque, produto_estoque_minimo)
    VALUES (?, ?, ?, ?, ?, ?)
  `, [
    data.nome,
    data.descricao || null,
    data.preco,
    data.custo,
    data.estoque,
    data.estoqueMinimo
  ]);

  return result.insertId;
}

async function updateProduct(id, data) {
  const [result] = await pool.query(`
    UPDATE produtos
    SET produto_nome = ?,
        descricao_do_produto = ?,
        produto_preco = ?,
        produto_custo = ?,
        produto_estoque = ?,
        produto_estoque_minimo = ?,
        produto_ativo = ?
    WHERE produto_id = ?
  `, [
    data.nome,
    data.descricao || null,
    data.preco,
    data.custo,
    data.estoque,
    data.estoqueMinimo,
    data.ativo,
    id
  ]);

  return result.affectedRows;
}

async function findProductForSale(connection, productId) {
  const [rows] = await connection.query(
    `SELECT produto_id, produto_nome, produto_preco, produto_estoque
     FROM produtos
     WHERE produto_id = ?
       AND produto_ativo = 1
     FOR UPDATE`,
    [productId]
  );

  return rows[0];
}

async function decreaseProductStock(connection, productId, quantity) {
  await connection.query(
    `UPDATE produtos
     SET produto_estoque = produto_estoque - ?
     WHERE produto_id = ?`,
    [quantity, productId]
  );
}

// PRODUTOS DO SERVICO
async function addProductToService(serviceId, data) {
  await pool.query(`
    INSERT INTO servico_produto
      (servico_id, produto_id, sev_pro_preco_unitario,
       sev_pro_quantidade, sev_pro_desconto)
    VALUES (?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      sev_pro_preco_unitario = VALUES(sev_pro_preco_unitario),
      sev_pro_quantidade = VALUES(sev_pro_quantidade),
      sev_pro_desconto = VALUES(sev_pro_desconto)
  `, [
    serviceId,
    data.produtoId,
    data.precoUnitario ?? null,
    data.quantidade,
    data.desconto
  ]);
}

async function listProductsOfService(serviceId) {
  const [rows] = await pool.query(`
    SELECT sp.*,
           p.produto_nome,
           p.produto_preco,
           p.produto_estoque
    FROM servico_produto sp
    JOIN produtos p ON p.produto_id = sp.produto_id
    WHERE sp.servico_id = ?
  `, [serviceId]);

  return rows;
}

// VENDAS
async function createSale(connection, data) {
  const [result] = await connection.query(`
    INSERT INTO venda
      (id_cliente, valor_total, oferta_desconto, forma_de_pagamento)
    VALUES (?, ?, ?, ?)
  `, [
    data.clienteId || null,
    data.total,
    data.desconto,
    data.formaPagamento || null
  ]);

  return result.insertId;
}

async function addSaleItem(connection, data) {
  await connection.query(`
    INSERT INTO produto_vendas
      (produto_id, id_da_venda, pdt_vnd_quantidade,
       pdt_vnd_preco_unitario, pdt_vnd_desconto)
    VALUES (?, ?, ?, ?, 0)
  `, [
    data.produtoId,
    data.vendaId,
    data.quantidade,
    data.precoUnitario
  ]);
}

async function listSales() {
  const [rows] = await pool.query(`
    SELECT v.*,
           u.nome_do_usuario AS cliente_nome
    FROM venda v
    LEFT JOIN usuarios u ON u.usuario_id = v.id_cliente
    ORDER BY v.id_da_venda DESC
  `);

  return rows;
}

// BENS
async function listAssets() {
  const [rows] = await pool.query(
    "SELECT * FROM bem ORDER BY id_da_cozinha DESC"
  );

  return rows;
}

async function createAsset(data) {
  const [result] = await pool.query(`
    INSERT INTO bem
      (nome_de_colzimento,
       descricao_da_oferta,
       cocao_valor,
       dados_de_cozimento,
       observacao_comprovante)
    VALUES (?, ?, ?, ?, ?)
  `, [
    data.nome,
    data.descricao || null,
    data.valor,
    data.dados || null,
    data.comprovante || null
  ]);

  return result.insertId;
}

// DASHBOARD
async function dashboard() {
  const [appointments] = await pool.query(`
    SELECT COUNT(*) AS total
    FROM agendamentos
    WHERE DATE(agendamento_dt_hr_inicio) = CURDATE()
      AND agendamentos_status <> 'CANCELADO'
  `);

  const [revenue] = await pool.query(`
    SELECT COALESCE(SUM(valor_total), 0) AS total
    FROM venda
    WHERE status_da_venda = 'PAGA'
  `);

  const [services] = await pool.query(`
    SELECT COUNT(*) AS total
    FROM agendamentos
    WHERE agendamentos_status = 'CONCLUIDO'
  `);

  const [stock] = await pool.query(`
    SELECT COUNT(*) AS total
    FROM produtos
    WHERE produto_ativo = 1
      AND produto_estoque <= produto_estoque_minimo
  `);

  return {
    agendamentosHoje: Number(appointments[0].total),
    faturamentoVendas: Number(revenue[0].total),
    atendimentosConcluidos: Number(services[0].total),
    produtosEstoqueBaixo: Number(stock[0].total)
  };
}

module.exports = {
  findUserByEmail,
  findUserById,
  createUser,
  createClient,
  createBarber,
  listBarbers,
  listServices,
  findServiceById,
  createService,
  updateService,
  deactivateService,
  listBarberServices,
  findBarberService,
  findBarberServiceByBarberAndService,
  addServiceToBarber,
  createAvailableHour,
  listAvailableHours,
  listAppointmentsForBarberAndDate,
  listAppointments,
  createAppointment,
  findAppointment,
  updateAppointmentStatus,
  findConflictingAppointments,
  createPayment,
  listPayments,
  listProducts,
  createProduct,
  updateProduct,
  findProductForSale,
  decreaseProductStock,
  addProductToService,
  listProductsOfService,
  createSale,
  addSaleItem,
  listSales,
  listAssets,
  createAsset,
  dashboard
};
