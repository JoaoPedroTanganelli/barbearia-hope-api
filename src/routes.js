const express = require("express");
const controller = require("./controller");
const { auth, roles } = require("./middleware/auth");

const router = express.Router();


// AUTENTICACAO
router.post("/auth/register", controller.register);
router.post("/auth/login", controller.login);
router.get("/usuarios/me", auth, controller.me);

// BARBEIROS
router.get("/barbeiros", controller.listBarbers);
router.post(
  "/barbeiros",
  auth,
  roles("ADMIN"),
  controller.createBarber
);

// SERVICOS
router.get("/servicos", controller.listServices);
router.post(
  "/servicos",
  auth,
  roles("ADMIN", "BARBEIRO"),
  controller.createService
);
router.put(
  "/servicos/:id",
  auth,
  roles("ADMIN", "BARBEIRO"),
  controller.updateService
);
router.delete(
  "/servicos/:id",
  auth,
  roles("ADMIN", "BARBEIRO"),
  controller.deleteService
);

// SERVICOS DO BARBEIRO
router.get(
  "/barbeiros/:barbeiroId/servicos",
  controller.listBarberServices
);

router.post(
  "/barbeiros/:barbeiroId/servicos",
  auth,
  roles("ADMIN", "BARBEIRO"),
  controller.addBarberService
);

// HORARIOS DE TRABALHO
router.post(
  "/barbeiros/:barbeiroId/horarios",
  auth,
  roles("ADMIN", "BARBEIRO"),
  controller.createAvailableHour
);

router.get(
  "/barbeiros/:barbeiroId/horarios-disponiveis",
  controller.listAvailableHours
);

// AGENDAMENTOS
router.get(
  "/agendamentos",
  auth,
  controller.listAppointments
);

router.post(
  "/agendamentos",
  auth,
  roles("CLIENTE", "ADMIN"),
  controller.createAppointment
);

router.patch(
  "/agendamentos/:id/status",
  auth,
  controller.updateAppointmentStatus
);

// PAGAMENTOS
router.post(
  "/pagamentos",
  auth,
  roles("ADMIN", "BARBEIRO"),
  controller.createPayment
);

router.get(
  "/pagamentos/:agendamentoId",
  auth,
  controller.listPayments
);

// PRODUTOS
router.get("/produtos", controller.listProducts);

router.post(
  "/produtos",
  auth,
  roles("ADMIN", "BARBEIRO"),
  controller.createProduct
);

router.put(
  "/produtos/:id",
  auth,
  roles("ADMIN", "BARBEIRO"),
  controller.updateProduct
);

// PRODUTOS USADOS EM SERVICOS
router.post(
  "/servicos/:servicoId/produtos",
  auth,
  roles("ADMIN", "BARBEIRO"),
  controller.addProductToService
);

router.get(
  "/servicos/:servicoId/produtos",
  controller.listProductsOfService
);

// VENDAS
router.post(
  "/vendas",
  auth,
  roles("ADMIN", "BARBEIRO"),
  controller.createSale
);

router.get(
  "/vendas",
  auth,
  roles("ADMIN", "BARBEIRO"),
  controller.listSales
);

// BENS
router.get(
  "/bens",
  auth,
  roles("ADMIN", "BARBEIRO"),
  controller.listAssets
);

router.post(
  "/bens",
  auth,
  roles("ADMIN", "BARBEIRO"),
  controller.createAsset
);

// DASHBOARD
router.get(
  "/dashboard",
  auth,
  roles("ADMIN", "BARBEIRO"),
  controller.dashboard
);

module.exports = router;
