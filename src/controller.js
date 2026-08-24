const service = require("./service");



function sendError(res, error) {
  console.error(error);

  const status = error.status || 400;

  return res.status(status).json({
    message: error.message || "Erro na requisicao.",
    ...(process.env.NODE_ENV !== "production"
      ? { error: error.message }
      : {})
  });
}

// AUTH
async function register(req, res) {
  try {
    const result = await service.registerClient(req.body);
    return res.status(201).json(result);
  } catch (error) {
    return sendError(res, error);
  }
}

async function login(req, res) {
  try {
    const result = await service.login(req.body);
    return res.json(result);
  } catch (error) {
    return sendError(res, error);
  }
}

async function me(req, res) {
  try {
    const result = await service.getMyUser(req.user.id);
    return res.json(result);
  } catch (error) {
    return sendError(res, error);
  }
}

// BARBEIROS
async function listBarbers(req, res) {
  try {
    return res.json(await service.getBarbers());
  } catch (error) {
    return sendError(res, error);
  }
}

async function createBarber(req, res) {
  try {
    return res.status(201).json(await service.createBarber(req.body));
  } catch (error) {
    return sendError(res, error);
  }
}

// SERVICOS
async function listServices(req, res) {
  try {
    return res.json(await service.getServices());
  } catch (error) {
    return sendError(res, error);
  }
}

async function createService(req, res) {
  try {
    return res.status(201).json(await service.createService(req.body));
  } catch (error) {
    return sendError(res, error);
  }
}

async function updateService(req, res) {
  try {
    return res.json(
      await service.editService(Number(req.params.id), req.body)
    );
  } catch (error) {
    return sendError(res, error);
  }
}

async function deleteService(req, res) {
  try {
    return res.json(
      await service.removeService(Number(req.params.id))
    );
  } catch (error) {
    return sendError(res, error);
  }
}

// SERVICOS DO BARBEIRO
async function listBarberServices(req, res) {
  try {
    return res.json(
      await service.getBarberServices(Number(req.params.barbeiroId))
    );
  } catch (error) {
    return sendError(res, error);
  }
}

async function addBarberService(req, res) {
  try {
    return res.status(201).json(
      await service.linkServiceToBarber(
        Number(req.params.barbeiroId),
        req.body
      )
    );
  } catch (error) {
    return sendError(res, error);
  }
}

// HORARIOS
async function createAvailableHour(req, res) {
  try {
    return res.status(201).json(
      await service.createScheduleHour(
        Number(req.params.barbeiroId),
        req.body
      )
    );
  } catch (error) {
    return sendError(res, error);
  }
}

async function listAvailableHours(req, res) {
  try {
    return res.json(
      await service.getAvailableHours(
        Number(req.params.barbeiroId),
        req.query
      )
    );
  } catch (error) {
    return sendError(res, error);
  }
}

// AGENDAMENTOS
async function listAppointments(req, res) {
  try {
    return res.json(
      await service.getAppointments(req.user, req.query)
    );
  } catch (error) {
    return sendError(res, error);
  }
}

async function createAppointment(req, res) {
  try {
    return res.status(201).json(
      await service.createAppointment(req.user, req.body)
    );
  } catch (error) {
    return sendError(res, error);
  }
}

async function updateAppointmentStatus(req, res) {
  try {
    return res.json(
      await service.changeAppointmentStatus(
        req.user,
        Number(req.params.id),
        req.body
      )
    );
  } catch (error) {
    return sendError(res, error);
  }
}

// PAGAMENTOS
async function createPayment(req, res) {
  try {
    return res.status(201).json(
      await service.createPayment(req.body)
    );
  } catch (error) {
    return sendError(res, error);
  }
}

async function listPayments(req, res) {
  try {
    return res.json(
      await service.getPayments(Number(req.params.agendamentoId))
    );
  } catch (error) {
    return sendError(res, error);
  }
}

// PRODUTOS
async function listProducts(req, res) {
  try {
    return res.json(await service.getProducts());
  } catch (error) {
    return sendError(res, error);
  }
}

async function createProduct(req, res) {
  try {
    return res.status(201).json(
      await service.createProduct(req.body)
    );
  } catch (error) {
    return sendError(res, error);
  }
}

async function updateProduct(req, res) {
  try {
    return res.json(
      await service.editProduct(Number(req.params.id), req.body)
    );
  } catch (error) {
    return sendError(res, error);
  }
}

// PRODUTOS DOS SERVICOS
async function addProductToService(req, res) {
  try {
    return res.status(201).json(
      await service.addProductToService(
        Number(req.params.servicoId),
        req.body
      )
    );
  } catch (error) {
    return sendError(res, error);
  }
}

async function listProductsOfService(req, res) {
  try {
    return res.json(
      await service.getProductsOfService(
        Number(req.params.servicoId)
      )
    );
  } catch (error) {
    return sendError(res, error);
  }
}

// VENDAS
async function createSale(req, res) {
  try {
    return res.status(201).json(
      await service.createSale(req.body)
    );
  } catch (error) {
    return sendError(res, error);
  }
}

async function listSales(req, res) {
  try {
    return res.json(await service.getSales());
  } catch (error) {
    return sendError(res, error);
  }
}

// BENS
async function listAssets(req, res) {
  try {
    return res.json(await service.getAssets());
  } catch (error) {
    return sendError(res, error);
  }
}

async function createAsset(req, res) {
  try {
    return res.status(201).json(
      await service.createAsset(req.body)
    );
  } catch (error) {
    return sendError(res, error);
  }
}

// DASHBOARD
async function dashboard(req, res) {
  try {
    return res.json(await service.getDashboard());
  } catch (error) {
    return sendError(res, error);
  }
}

module.exports = {
  register,
  login,
  me,
  listBarbers,
  createBarber,
  listServices,
  createService,
  updateService,
  deleteService,
  listBarberServices,
  addBarberService,
  createAvailableHour,
  listAvailableHours,
  listAppointments,
  createAppointment,
  updateAppointmentStatus,
  createPayment,
  listPayments,
  listProducts,
  createProduct,
  updateProduct,
  addProductToService,
  listProductsOfService,
  createSale,
  listSales,
  listAssets,
  createAsset,
  dashboard
};
