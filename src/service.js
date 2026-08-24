const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { z } = require("zod");

const pool = require("./db");
const repository = require("./repository");

const {
  minutes,
  timeFromMinutes,
  dateTime,
  overlap,
  calculateEndDateTime,
  normalizeDateTime
} = require("./utils");



function createToken(user) {
  return jwt.sign(
    {
      id: user.usuario_id,
      nome: user.nome_do_usuario,
      email: user.email_do_usuario,
      tipo: user.usuario_tipo
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

// AUTENTICACAO
async function registerClient(body) {
  const data = z.object({
    nome: z.string().min(2),
    email: z.string().email(),
    senha: z.string().min(6),
    telefone: z.string().optional(),
    nascimento: z.string().optional()
  }).parse(body);

  const existing = await repository.findUserByEmail(data.email);

  if (existing) {
    const error = new Error("E-mail ja cadastrado.");
    error.status = 409;
    throw error;
  }

  const hash = await bcrypt.hash(data.senha, 10);
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const userId = await repository.createUser(connection, {
      tipo: "CLIENTE",
      email: data.email,
      senha: hash,
      nome: data.nome,
      telefone: data.telefone,
      nascimento: data.nascimento
    });

    await repository.createClient(connection, userId);

    await connection.commit();

    return {
      message: "Cliente cadastrado.",
      usuario_id: userId
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function login(body) {
  const data = z.object({
    email: z.string().email(),
    senha: z.string()
  }).parse(body);

  const user = await repository.findUserByEmail(data.email);

  if (!user || !user.usuario_ativo) {
    const error = new Error("E-mail ou senha incorretos.");
    error.status = 401;
    throw error;
  }

  const passwordCorrect = await bcrypt.compare(data.senha, user.usuario_senha);

  if (!passwordCorrect) {
    const error = new Error("E-mail ou senha incorretos.");
    error.status = 401;
    throw error;
  }

  return {
    token: createToken(user),
    usuario: {
      id: user.usuario_id,
      tipo: user.usuario_tipo,
      nome: user.nome_do_usuario,
      email: user.email_do_usuario,
      telefone: user.usuario_telefone
    }
  };
}

async function getMyUser(userId) {
  const user = await repository.findUserById(userId);

  if (!user) {
    const error = new Error("Usuario nao encontrado.");
    error.status = 404;
    throw error;
  }

  return user;
}

// BARBEIROS
async function getBarbers() {
  return repository.listBarbers();
}

async function createBarber(body) {
  const data = z.object({
    nome: z.string().min(2),
    email: z.string().email(),
    senha: z.string().min(6),
    telefone: z.string().optional(),
    especialidade: z.string().optional(),
    foto: z.string().optional()
  }).parse(body);

  if (await repository.findUserByEmail(data.email)) {
    const error = new Error("E-mail ja cadastrado.");
    error.status = 409;
    throw error;
  }

  data.senha = await bcrypt.hash(data.senha, 10);
  data.tipo = "BARBEIRO";

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const id = await repository.createBarber(connection, data);

    await connection.commit();

    return {
      message: "Barbeiro cadastrado.",
      barbeiro_id: id
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// SERVICOS
async function getServices() {
  return repository.listServices();
}

async function createService(body) {
  const data = z.object({
    nome: z.string().min(2),
    duracao: z.coerce.number().int().positive(),
    preco: z.coerce.number().nonnegative(),
    descricao: z.string().optional()
  }).parse(body);

  const id = await repository.createService(data);

  return {
    message: "Servico cadastrado.",
    servico_id: id
  };
}

async function editService(id, body) {
  const data = z.object({
    nome: z.string().min(2),
    duracao: z.coerce.number().int().positive(),
    preco: z.coerce.number().nonnegative(),
    descricao: z.string().optional(),
    ativo: z.coerce.number().int().min(0).max(1).optional()
  }).parse(body);

  const affected = await repository.updateService(id, data);

  if (!affected) {
    const error = new Error("Servico nao encontrado.");
    error.status = 404;
    throw error;
  }

  return {
    message: "Servico atualizado."
  };
}

async function removeService(id) {
  const affected = await repository.deactivateService(id);

  if (!affected) {
    const error = new Error("Servico nao encontrado.");
    error.status = 404;
    throw error;
  }

  return {
    message: "Servico desativado."
  };
}

// SERVICOS DO BARBEIRO
async function getBarberServices(barberId) {
  return repository.listBarberServices(barberId);
}

async function linkServiceToBarber(barberId, body) {
  const data = z.object({
    servicoId: z.coerce.number().int().positive()
  }).parse(body);

  const barberServices = await repository.listBarberServices(barberId);
  const service = await repository.findServiceById(data.servicoId);

  if (!service || !service.servico_ativo) {
    const error = new Error("Servico nao encontrado.");
    error.status = 404;
    throw error;
  }

  await repository.addServiceToBarber(barberId, data.servicoId);

  return {
    message: "Servico vinculado ao barbeiro."
  };
}

// HORARIOS
async function createScheduleHour(barberId, body) {
  const data = z.object({
    diaSemana: z.coerce.number().int().min(0).max(6),
    horaInicio: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
    horaFim: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
    intervaloMinutos: z.coerce.number().int().positive().default(30)
  }).parse(body);

  if (minutes(data.horaFim) <= minutes(data.horaInicio)) {
    const error = new Error("A hora final precisa ser maior que a hora inicial.");
    error.status = 400;
    throw error;
  }

  const id = await repository.createAvailableHour(barberId, data);

  return {
    message: "Horario de trabalho cadastrado.",
    id_horario_disponivel: id
  };
}

async function getAvailableHours(barberId, query) {
  const data = query.data;
  const servicoId = Number(query.servicoId);

  if (!data || !query.servicoId || Number.isNaN(servicoId)) {
    const error = new Error("Informe data e servicoId.");
    error.status = 400;
    throw error;
  }

  // Usamos meio-dia para evitar problemas de mudanca de dia por fuso horario.
  const dayOfWeek = new Date(`${data}T12:00:00`).getDay();

  const services = await repository.listBarberServices(barberId);
  const service = services.find(item => Number(item.servico_id) === servicoId);

  if (!service) {
    const error = new Error("Esse servico nao esta disponivel para esse barbeiro.");
    error.status = 404;
    throw error;
  }

  const hours = await repository.listAvailableHours(barberId, dayOfWeek);
  const appointments =
    await repository.listAppointmentsForBarberAndDate(barberId, data);

  const result = [];

  for (const hour of hours) {
    let start = minutes(hour.hora_inicio);
    const endOfWork = minutes(hour.hora_fim);
    const step = Number(hour.intervalo_minutos || 30);

    while (start + Number(service.servico_duracao) <= endOfWork) {
      const startTime = timeFromMinutes(start);
      const endTime = timeFromMinutes(
        start + Number(service.servico_duracao)
      );

      const startDateTime = dateTime(data, startTime);
      const endDateTime = dateTime(data, endTime);

      const occupied = appointments.some(appointment =>
        overlap(
          startDateTime,
          endDateTime,
          appointment.inicio,
          appointment.fim
        )
      );

      if (!occupied) {
        result.push({
          startTime,
          endTime,
          price: Number(service.servico_preco)
        });
      }

      start += step;
    }
  }

  return {
    data,
    barbeiroId: Number(barberId),
    servicoId,
    duracao: Number(service.servico_duracao),
    horarios: result
  };
}

// AGENDAMENTOS
async function getAppointments(user, query) {
  return repository.listAppointments(user, {
    clienteId: query.clienteId,
    barbeiroId: query.barbeiroId,
    data: query.data
  });
}

async function createAppointment(user, body) {
  const data = z.object({
    barbeiroServicoId: z.coerce.number().int().positive().optional(),
    barbeiroId: z.coerce.number().int().positive().optional(),
    serviceId: z.coerce.number().int().positive().optional(),
    inicio: z.string().optional(),
    date: z.string().optional(),
    startTime: z.string().regex(/^\\d{2}:\\d{2}(:\\d{2})?$/).optional(),
    observacoes: z.string().optional(),
    formaPagamento: z.string().optional()
  }).parse(body);

  // Aceitamos os dois formatos:
  // 1) barbeiroServicoId + inicio
  // 2) barbeiroId + serviceId + date + startTime
  if (!data.barbeiroServicoId && (!data.barbeiroId || !data.serviceId)) {
    const error = new Error(
      "Informe barbeiroServicoId ou informe barbeiroId e serviceId."
    );
    error.status = 400;
    throw error;
  }

  let barberServiceId = data.barbeiroServicoId;
  let service;

  if (barberServiceId) {
    service = await repository.findBarberService(barberServiceId);
  } else {
    service = await repository.findBarberServiceByBarberAndService(
      data.barbeiroId,
      data.serviceId
    );
    barberServiceId = service ? service.barbeiro_servico_id : null;
  }

  if (!service) {
    const error = new Error("Servico do barbeiro nao encontrado.");
    error.status = 404;
    throw error;
  }

  let inicioInformado = data.inicio;

  if (!inicioInformado && data.date && data.startTime) {
    inicioInformado = `${data.date} ${data.startTime}`;
  }

  if (!inicioInformado) {
    const error = new Error(
      "Informe inicio ou informe date e startTime."
    );
    error.status = 400;
    throw error;
  }

  const inicio = normalizeDateTime(inicioInformado);

  // Verifica se o formato realmente virou uma data valida.
  const startDate = new Date(inicio.replace(" ", "T"));

  if (Number.isNaN(startDate.getTime())) {
    const error = new Error(
      "Data invalida. Use o formato YYYY-MM-DD HH:mm:ss."
    );
    error.status = 400;
    throw error;
  }

  const fim = calculateEndDateTime(
    inicio,
    Number(service.servico_duracao)
  );

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const conflicts = await repository.findConflictingAppointments(
      connection,
      service.barbeiro_id,
      inicio,
      fim
    );

    if (conflicts.length) {
      await connection.rollback();

      const error = new Error("Horario ja esta ocupado.");
      error.status = 409;
      throw error;
    }

    const appointmentId = await repository.createAppointment(connection, {
      inicio,
      fim,
      observacoes: data.observacoes,
      formaPagamento: data.formaPagamento,
      barbeiroServicoId: barberServiceId,
      clienteId: user.id
    });

    await connection.commit();

    return {
      message: "Agendamento criado com sucesso.",
      agendamentoId: appointmentId,
      inicio,
      fim,
      servico: service.servico_nome,
      valor: Number(service.servico_preco)
    };
  } catch (error) {
    try {
      await connection.rollback();
    } catch (_) {
      // A transacao pode ja ter sido finalizada.
    }

    throw error;
  } finally {
    connection.release();
  }
}

async function changeAppointmentStatus(user, id, body) {
  const data = z.object({
    status: z.enum([
      "AGENDADO",
      "CONFIRMADO",
      "CONCLUIDO",
      "CANCELADO"
    ])
  }).parse(body);

  const appointment = await repository.findAppointment(id);

  if (!appointment) {
    const error = new Error("Agendamento nao encontrado.");
    error.status = 404;
    throw error;
  }

  // Cliente so pode alterar o proprio agendamento.
  if (
    user.tipo === "CLIENTE" &&
    Number(appointment.id_cliente) !== Number(user.id)
  ) {
    const error = new Error("Voce nao pode alterar esse agendamento.");
    error.status = 403;
    throw error;
  }

  const affected = await repository.updateAppointmentStatus(id, data.status);

  if (!affected) {
    const error = new Error("Agendamento nao encontrado.");
    error.status = 404;
    throw error;
  }

  return {
    message: "Status atualizado.",
    status: data.status
  };
}

// PAGAMENTOS
async function createPayment(body) {
  const data = z.object({
    agendamentoId: z.coerce.number().int().positive(),
    valor: z.coerce.number().nonnegative(),
    desconto: z.coerce.number().nonnegative().default(0),
    dadosPagamento: z.string().optional(),
    caracteristica: z.string().optional()
  }).parse(body);

  const appointment = await repository.findAppointment(data.agendamentoId);

  if (!appointment) {
    const error = new Error("Agendamento nao encontrado.");
    error.status = 404;
    throw error;
  }

  const paymentId = await repository.createPayment(data);

  return {
    message: "Pagamento registrado.",
    pagamentoId: paymentId
  };
}

async function getPayments(appointmentId) {
  return repository.listPayments(appointmentId);
}

// PRODUTOS
async function getProducts() {
  return repository.listProducts();
}

async function createProduct(body) {
  const data = z.object({
    nome: z.string().min(2),
    descricao: z.string().optional(),
    preco: z.coerce.number().nonnegative(),
    custo: z.coerce.number().nonnegative().default(0),
    estoque: z.coerce.number().int().nonnegative().default(0),
    estoqueMinimo: z.coerce.number().int().nonnegative().default(0)
  }).parse(body);

  const id = await repository.createProduct(data);

  return {
    message: "Produto cadastrado.",
    produtoId: id
  };
}

async function editProduct(id, body) {
  const data = z.object({
    nome: z.string().min(2),
    descricao: z.string().optional(),
    preco: z.coerce.number().nonnegative(),
    custo: z.coerce.number().nonnegative(),
    estoque: z.coerce.number().int().nonnegative(),
    estoqueMinimo: z.coerce.number().int().nonnegative(),
    ativo: z.coerce.number().int().min(0).max(1).default(1)
  }).parse(body);

  const affected = await repository.updateProduct(id, data);

  if (!affected) {
    const error = new Error("Produto nao encontrado.");
    error.status = 404;
    throw error;
  }

  return {
    message: "Produto atualizado."
  };
}

// PRODUTOS DOS SERVICOS
async function addProductToService(serviceId, body) {
  const data = z.object({
    produtoId: z.coerce.number().int().positive(),
    quantidade: z.coerce.number().positive(),
    precoUnitario: z.coerce.number().nonnegative().optional(),
    desconto: z.coerce.number().nonnegative().default(0)
  }).parse(body);

  if (!(await repository.findServiceById(serviceId))) {
    const error = new Error("Servico nao encontrado.");
    error.status = 404;
    throw error;
  }

  await repository.addProductToService(serviceId, data);

  return {
    message: "Produto vinculado ao servico."
  };
}

async function getProductsOfService(serviceId) {
  return repository.listProductsOfService(serviceId);
}

// VENDAS
async function createSale(body) {
  const data = z.object({
    clienteId: z.coerce.number().int().positive().optional(),
    formaPagamento: z.string().optional(),
    desconto: z.coerce.number().nonnegative().default(0),
    itens: z.array(z.object({
      produtoId: z.coerce.number().int().positive(),
      quantidade: z.coerce.number().positive()
    })).min(1)
  }).parse(body);

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    let total = 0;
    const calculatedItems = [];

    for (const item of data.itens) {
      const product = await repository.findProductForSale(
        connection,
        item.produtoId
      );

      if (!product) {
        throw new Error(`Produto ${item.produtoId} nao encontrado.`);
      }

      if (Number(product.produto_estoque) < Number(item.quantidade)) {
        throw new Error(
          `Estoque insuficiente para o produto ${item.produtoId}.`
        );
      }

      const unitPrice = Number(product.produto_preco);
      total += unitPrice * Number(item.quantidade);

      calculatedItems.push({
        produtoId: item.produtoId,
        quantidade: Number(item.quantidade),
        precoUnitario: unitPrice
      });
    }

    total = Math.max(0, total - Number(data.desconto));

    const saleId = await repository.createSale(connection, {
      clienteId: data.clienteId,
      total,
      desconto: data.desconto,
      formaPagamento: data.formaPagamento
    });

    for (const item of calculatedItems) {
      await repository.addSaleItem(connection, {
        ...item,
        vendaId: saleId
      });

      await repository.decreaseProductStock(
        connection,
        item.produtoId,
        item.quantidade
      );
    }

    await connection.commit();

    return {
      message: "Venda realizada.",
      vendaId: saleId,
      total
    };
  } catch (error) {
    try {
      await connection.rollback();
    } catch (_) {}

    throw error;
  } finally {
    connection.release();
  }
}

async function getSales() {
  return repository.listSales();
}

// BENS
async function getAssets() {
  return repository.listAssets();
}

async function createAsset(body) {
  const data = z.object({
    nome: z.string().min(2),
    descricao: z.string().optional(),
    valor: z.coerce.number().nonnegative(),
    dados: z.string().optional(),
    comprovante: z.string().optional()
  }).parse(body);

  const id = await repository.createAsset(data);

  return {
    message: "Bem cadastrado.",
    bemId: id
  };
}

// DASHBOARD
async function getDashboard() {
  return repository.dashboard();
}

module.exports = {
  registerClient,
  login,
  getMyUser,
  getBarbers,
  createBarber,
  getServices,
  createService,
  editService,
  removeService,
  getBarberServices,
  linkServiceToBarber,
  createScheduleHour,
  getAvailableHours,
  getAppointments,
  createAppointment,
  changeAppointmentStatus,
  createPayment,
  getPayments,
  getProducts,
  createProduct,
  editProduct,
  addProductToService,
  getProductsOfService,
  createSale,
  getSales,
  getAssets,
  createAsset,
  getDashboard
};
