# Barbearia Hope API

API REST completa para o sistema de agendamento da Barbearia Hope.

Esta versão foi reorganizada para ficar mais fácil de entender e testar:

```text
src/
├── controller.js       -> recebe req/res e chama o service
├── service.js          -> regras da aplicação
├── repository.js       -> consultas SQL
├── routes.js           -> URLs e permissões
├── db.js               -> conexão MySQL
├── utils.js            -> funções auxiliares
├── server.js           -> inicia o Express
└── middleware/
    └── auth.js         -> JWT e controle de acesso
```

A ideia é deixar **um arquivo central para o Controller**, **um arquivo central para o Service** e **um arquivo central para o Repository**, como solicitado.

---

## 1. Tecnologias

- Node.js
- Express
- MySQL
- mysql2
- JWT
- bcryptjs
- Zod
- CORS
- Nodemon

---

## 2. Como instalar

Abra o terminal dentro da pasta do projeto:

```bash
npm install
```

Crie um banco MySQL usando:

```text
database.sql
```

Depois copie:

```text
.env.example
```

para:

```text
.env
```

Exemplo:

```env
PORT=3000
JWT_SECRET=uma-chave-secreta-da-barbearia
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=barbearia_hope
```

---

## 3. Criar dados de teste

Depois de criar o banco:

```bash
npm run seed
```

O seed cria usuários, barbeiro, cliente, serviço, horários e produto para facilitar os testes.

### Usuários

```text
ADMIN
E-mail: admin@barbeariahope.com
Senha: 123456

BARBEIRO
E-mail: barbeiro@barbeariahope.com
Senha: 123456

CLIENTE
E-mail: cliente@barbeariahope.com
Senha: 123456
```

O seed também mostra no terminal os IDs criados.

---

## 4. Iniciar a API

Modo normal:

```bash
npm start
```

Modo desenvolvimento:

```bash
npm run dev
```

A API ficará em:

```text
http://localhost:3000
```

Teste primeiro:

```http
GET http://localhost:3000/
```

Depois:

```http
GET http://localhost:3000/health
```

Se o MySQL estiver conectado, o `/health` deve retornar:

```json
{
  "status": "ok",
  "database": "connected"
}
```

---

# 5. Testando no Thunder Client

## PASSO 1 - Login

### Cliente

```http
POST http://localhost:3000/api/auth/login
Content-Type: application/json
```

Body:

```json
{
  "email": "cliente@barbeariahope.com",
  "senha": "123456"
}
```

Copie o campo:

```text
token
```

Esse token será usado nas rotas que precisam de autenticação.

No Thunder Client, coloque:

```text
Authorization
Bearer SEU_TOKEN_AQUI
```

---

# 6. Ver barbeiros

Não precisa de token.

```http
GET http://localhost:3000/api/barbeiros
```

---

# 7. Ver serviços

Não precisa de token.

```http
GET http://localhost:3000/api/servicos
```

---

# 8. Ver serviços de um barbeiro

Exemplo:

```http
GET http://localhost:3000/api/barbeiros/1/servicos
```

Troque `1` pelo `barbeiroId` mostrado pelo seed.

---

# 9. Consultar horários disponíveis

Exemplo:

```http
GET http://localhost:3000/api/barbeiros/1/horarios-disponiveis?data=2026-08-24&servicoId=1
```

A API calcula os horários de acordo com:

- horário de trabalho do barbeiro;
- duração do serviço;
- agendamentos existentes;
- conflitos de horário.

Exemplo de resposta:

```json
{
  "data": "2026-08-24",
  "barbeiroId": 1,
  "servicoId": 1,
  "duracao": 30,
  "horarios": [
    {
      "startTime": "09:00:00",
      "endTime": "09:30:00",
      "price": 35
    },
    {
      "startTime": "09:30:00",
      "endTime": "10:00:00",
      "price": 35
    }
  ]
}
```

---

# 10. Criar agendamento

Faça login como CLIENTE.

```http
POST http://localhost:3000/api/agendamentos
Authorization: Bearer SEU_TOKEN
Content-Type: application/json
```

### Formato recomendado

```json
{
  "barbeiroServicoId": 1,
  "inicio": "2026-08-24 10:00:00",
  "observacoes": "Cortar somente na tesoura",
  "formaPagamento": "PIX"
}
```

### Também é aceito o formato separado

Isso facilita a integração com o site/app:

```json
{
  "barbeiroId": 1,
  "serviceId": 1,
  "date": "2026-08-24",
  "startTime": "10:00",
  "observacoes": "Corte normal",
  "formaPagamento": "PIX"
}
```

A API calcula o horário final automaticamente usando a duração do serviço.

---

# 11. Ver meus agendamentos

Como CLIENTE:

```http
GET http://localhost:3000/api/agendamentos
Authorization: Bearer SEU_TOKEN
```

O cliente só recebe os próprios agendamentos.

Como ADMIN ou BARBEIRO também é possível filtrar:

```http
GET http://localhost:3000/api/agendamentos?barbeiroId=1
Authorization: Bearer SEU_TOKEN
```

ou:

```http
GET http://localhost:3000/api/agendamentos?clienteId=2
Authorization: Bearer SEU_TOKEN
```

---

# 12. Alterar status do agendamento

```http
PATCH http://localhost:3000/api/agendamentos/1/status
Authorization: Bearer SEU_TOKEN
Content-Type: application/json
```

Body:

```json
{
  "status": "CONFIRMADO"
}
```

Estados disponíveis:

```text
AGENDADO
CONFIRMADO
CONCLUIDO
CANCELADO
```

---

# 13. Cadastrar barbeiro

Faça login como ADMIN.

```http
POST http://localhost:3000/api/barbeiros
Authorization: Bearer TOKEN_DO_ADMIN
Content-Type: application/json
```

Body:

```json
{
  "nome": "Carlos Barbeiro",
  "email": "carlos@barbeariahope.com",
  "senha": "123456",
  "telefone": "(14) 99999-9999",
  "especialidade": "Cortes masculinos"
}
```

---

# 14. Cadastrar serviço

ADMIN ou BARBEIRO:

```http
POST http://localhost:3000/api/servicos
Authorization: Bearer SEU_TOKEN
Content-Type: application/json
```

Body:

```json
{
  "nome": "Corte Degradê",
  "duracao": 45,
  "preco": 45,
  "descricao": "Corte degradê masculino"
}
```

A duração é em minutos.

---

# 15. Vincular serviço ao barbeiro

ADMIN ou BARBEIRO:

```http
POST http://localhost:3000/api/barbeiros/1/servicos
Authorization: Bearer SEU_TOKEN
Content-Type: application/json
```

Body:

```json
{
  "servicoId": 1
}
```

---

# 16. Cadastrar horário de trabalho

ADMIN ou BARBEIRO:

```http
POST http://localhost:3000/api/barbeiros/1/horarios
Authorization: Bearer SEU_TOKEN
Content-Type: application/json
```

Body:

```json
{
  "diaSemana": 1,
  "horaInicio": "09:00",
  "horaFim": "18:00",
  "intervaloMinutos": 30
}
```

Dias:

```text
0 = Domingo
1 = Segunda
2 = Terça
3 = Quarta
4 = Quinta
5 = Sexta
6 = Sábado
```

---

# 17. Cadastrar produto

ADMIN ou BARBEIRO:

```http
POST http://localhost:3000/api/produtos
Authorization: Bearer SEU_TOKEN
Content-Type: application/json
```

Body:

```json
{
  "nome": "Pomada Premium",
  "descricao": "Pomada para cabelo",
  "preco": 30,
  "custo": 15,
  "estoque": 20,
  "estoqueMinimo": 5
}
```

---

# 18. Atualizar produto

```http
PUT http://localhost:3000/api/produtos/1
Authorization: Bearer SEU_TOKEN
Content-Type: application/json
```

Body:

```json
{
  "nome": "Pomada Premium",
  "descricao": "Pomada para cabelo",
  "preco": 35,
  "custo": 15,
  "estoque": 25,
  "estoqueMinimo": 5,
  "ativo": 1
}
```

---

# 19. Vincular produto ao serviço

```http
POST http://localhost:3000/api/servicos/1/produtos
Authorization: Bearer SEU_TOKEN
Content-Type: application/json
```

Body:

```json
{
  "produtoId": 1,
  "quantidade": 1,
  "precoUnitario": 15,
  "desconto": 0
}
```

---

# 20. Criar venda

ADMIN ou BARBEIRO:

```http
POST http://localhost:3000/api/vendas
Authorization: Bearer SEU_TOKEN
Content-Type: application/json
```

Body:

```json
{
  "clienteId": 2,
  "formaPagamento": "PIX",
  "desconto": 0,
  "itens": [
    {
      "produtoId": 1,
      "quantidade": 2
    }
  ]
}
```

A API:

1. verifica o produto;
2. verifica o estoque;
3. calcula o total;
4. cria a venda;
5. cria os itens da venda;
6. baixa o estoque;
7. usa transação MySQL.

---

# 21. Listar vendas

```http
GET http://localhost:3000/api/vendas
Authorization: Bearer SEU_TOKEN
```

---

# 22. Registrar pagamento

```http
POST http://localhost:3000/api/pagamentos
Authorization: Bearer SEU_TOKEN
Content-Type: application/json
```

Body:

```json
{
  "agendamentoId": 1,
  "valor": 35,
  "desconto": 0,
  "dadosPagamento": "Pagamento via PIX",
  "caracteristica": "PIX"
}
```

---

# 23. Consultar pagamento de um agendamento

```http
GET http://localhost:3000/api/pagamentos/1
Authorization: Bearer SEU_TOKEN
```

---

# 24. Dashboard

ADMIN ou BARBEIRO:

```http
GET http://localhost:3000/api/dashboard
Authorization: Bearer SEU_TOKEN
```

Exemplo:

```json
{
  "agendamentosHoje": 2,
  "faturamentoVendas": 150,
  "atendimentosConcluidos": 10,
  "produtosEstoqueBaixo": 3
}
```

---

# 25. Bens

Listar:

```http
GET http://localhost:3000/api/bens
Authorization: Bearer SEU_TOKEN
```

Cadastrar:

```http
POST http://localhost:3000/api/bens
Authorization: Bearer SEU_TOKEN
Content-Type: application/json
```

Body:

```json
{
  "nome": "Cadeira de barbeiro",
  "descricao": "Cadeira principal",
  "valor": 1200,
  "dados": "Compra para a barbearia",
  "comprovante": "NF-001"
}
```

---

# 26. Estrutura explicada

## controller.js

É responsável por receber:

```javascript
req
res
```

Exemplo:

```javascript
async function createService(req, res) {
  try {
    const result = await service.createService(req.body);
    return res.status(201).json(result);
  } catch (error) {
    return sendError(res, error);
  }
}
```

O controller não faz SQL.

---

## service.js

É onde ficam as regras.

Exemplo:

```javascript
const service = await repository.findBarberService(
  data.barbeiroServicoId
);
```

Depois ele verifica duração, conflito, estoque, permissões da regra de negócio etc.

---

## repository.js

É onde ficam os comandos SQL.

Exemplo:

```javascript
async function listServices() {
  const [rows] = await pool.query(
    `SELECT * FROM servicos
     WHERE servico_ativo = 1
     ORDER BY servico_nome`
  );

  return rows;
}
```

---

## routes.js

Liga a URL ao controller:

```javascript
router.post(
  "/servicos",
  auth,
  roles("ADMIN", "BARBEIRO"),
  controller.createService
);
```

---

## middleware/auth.js

Verifica JWT:

```text
Authorization: Bearer TOKEN
```

Também verifica o tipo de usuário:

```text
CLIENTE
BARBEIRO
ADMIN
```

---

# 27. Fluxo da API

Para entender a arquitetura:

```text
THUNDER CLIENT
      |
      v
   routes.js
      |
      v
 controller.js
      |
      v
   service.js
      |
      v
 repository.js
      |
      v
    MySQL
```

O retorno faz o caminho contrário:

```text
MySQL
  |
  v
Repository
  |
  v
Service
  |
  v
Controller
  |
  v
Thunder Client
```

---

# 28. Observação importante

A API original foi analisada e reorganizada sem simplesmente diminuir o código.

As funcionalidades principais foram mantidas:

- login;
- cadastro de cliente;
- JWT;
- usuários;
- barbeiros;
- serviços;
- serviços por barbeiro;
- horários de trabalho;
- cálculo de horários disponíveis;
- verificação de conflitos;
- agendamentos;
- alteração de status;
- pagamentos;
- produtos;
- estoque;
- produtos usados em serviços;
- vendas;
- bens;
- dashboard.

Também foi adicionada compatibilidade para criar agendamento usando:

```json
{
  "barbeiroId": 1,
  "serviceId": 1,
  "date": "2026-08-24",
  "startTime": "10:00"
}
```

ou:

```json
{
  "barbeiroServicoId": 1,
  "inicio": "2026-08-24 10:00:00"
}
```

Assim fica mais fácil integrar com o aplicativo/site da Barbearia Hope.


## Test mode without MySQL

The MySQL connection in `src/db.js` is commented out intentionally. This lets you start the API and test the HTTP structure in Thunder Client without configuring the database.

When you want to use the real database, uncomment the MySQL block in `src/db.js`. Requests that need repository data will return HTTP 503 while the database is disabled.
