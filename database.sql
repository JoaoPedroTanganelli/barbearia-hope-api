CREATE DATABASE IF NOT EXISTS barbearia_hope
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE barbearia_hope;

CREATE TABLE usuarios (
  usuario_id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_tipo ENUM('CLIENTE','BARBEIRO','ADMIN') NOT NULL DEFAULT 'CLIENTE',
  email_do_usuario VARCHAR(150) NOT NULL UNIQUE,
  usuario_senha VARCHAR(255) NOT NULL,
  nome_do_usuario VARCHAR(120) NOT NULL,
  usuario_telefone VARCHAR(30),
  usuario_ativo TINYINT(1) NOT NULL DEFAULT 1,
  usuario_data_nascimento DATE,
  usuario_dt_cadastro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE clientes (
  usuario_id INT PRIMARY KEY,
  CONSTRAINT fk_clientes_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(usuario_id)
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE barbeiros (
  barbeiro_id INT AUTO_INCREMENT PRIMARY KEY,
  barbeiro_especialidade VARCHAR(120),
  barbeiro_foto VARCHAR(500),
  CONSTRAINT fk_barbeiro_usuario
    FOREIGN KEY (barbeiro_id) REFERENCES usuarios(usuario_id)
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE servicos (
  servico_id INT AUTO_INCREMENT PRIMARY KEY,
  servico_nome VARCHAR(120) NOT NULL,
  servico_duracao INT NOT NULL,
  servico_preco DECIMAL(10,2) NOT NULL,
  descricao_do_servico TEXT,
  servico_ativo TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE barbeiros_servicos (
  barbeiro_servico_id INT AUTO_INCREMENT PRIMARY KEY,
  barbeiro_id INT NOT NULL,
  servico_id INT NOT NULL,
  UNIQUE KEY uq_barbeiro_servico (barbeiro_id, servico_id),
  CONSTRAINT fk_bs_barbeiro FOREIGN KEY (barbeiro_id)
    REFERENCES barbeiros(barbeiro_id) ON DELETE CASCADE,
  CONSTRAINT fk_bs_servico FOREIGN KEY (servico_id)
    REFERENCES servicos(servico_id) ON DELETE CASCADE
);

CREATE TABLE horas_disponiveis (
  id_horario_disponivel INT AUTO_INCREMENT PRIMARY KEY,
  dia_da_semana TINYINT NOT NULL,
  hora_inicio TIME NOT NULL,
  hora_fim TIME NOT NULL,
  intervalo_minutos INT NOT NULL DEFAULT 30,
  barbeiro_id INT NOT NULL,
  CONSTRAINT fk_hora_barbeiro FOREIGN KEY (barbeiro_id)
    REFERENCES barbeiros(barbeiro_id) ON DELETE CASCADE
);

CREATE TABLE agendamentos (
  agendamento_id INT AUTO_INCREMENT PRIMARY KEY,
  agendamento_dt_hr_inicio DATETIME NOT NULL,
  agendamentos_dt_hr_fim DATETIME NOT NULL,
  agendamentos_status ENUM('AGENDADO','CONFIRMADO','CONCLUIDO','CANCELADO') NOT NULL DEFAULT 'AGENDADO',
  agendamentos_observacoes TEXT,
  agendamentos_criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  agendamentos_atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  agendamentos_forma_pagamento VARCHAR(50),
  barbeiro_servico_id INT NOT NULL,
  id_cliente INT NOT NULL,
  CONSTRAINT fk_agendamento_bs FOREIGN KEY (barbeiro_servico_id)
    REFERENCES barbeiros_servicos(barbeiro_servico_id),
  CONSTRAINT fk_agendamento_cliente FOREIGN KEY (id_cliente)
    REFERENCES clientes(usuario_id)
);

CREATE TABLE pagamentos (
  id_da_caracteristica INT AUTO_INCREMENT PRIMARY KEY,
  valor_de_carga DECIMAL(10,2) NOT NULL,
  desconto_de_vestacao DECIMAL(10,2) NOT NULL DEFAULT 0,
  pagamento_de_dados_de_pag VARCHAR(255),
  id_da_caracteristica_ref VARCHAR(100),
  agendamento_id INT NOT NULL,
  CONSTRAINT fk_pagamento_agendamento FOREIGN KEY (agendamento_id)
    REFERENCES agendamentos(agendamento_id) ON DELETE CASCADE
);

CREATE TABLE produtos (
  produto_id INT AUTO_INCREMENT PRIMARY KEY,
  produto_nome VARCHAR(150) NOT NULL,
  descricao_do_produto TEXT,
  produto_preco DECIMAL(10,2) NOT NULL,
  produto_custo DECIMAL(10,2) NOT NULL DEFAULT 0,
  produto_estoque INT NOT NULL DEFAULT 0,
  produto_estoque_minimo INT NOT NULL DEFAULT 0,
  produto_ativo TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE servico_produto (
  servico_id INT NOT NULL,
  produto_id INT NOT NULL,
  sev_pro_preco_unitario DECIMAL(10,2),
  sev_pro_quantidade DECIMAL(10,3) NOT NULL DEFAULT 1,
  sev_pro_desconto DECIMAL(10,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (servico_id, produto_id),
  CONSTRAINT fk_sp_servico FOREIGN KEY (servico_id)
    REFERENCES servicos(servico_id) ON DELETE CASCADE,
  CONSTRAINT fk_sp_produto FOREIGN KEY (produto_id)
    REFERENCES produtos(produto_id) ON DELETE CASCADE
);

CREATE TABLE venda (
  id_da_venda INT AUTO_INCREMENT PRIMARY KEY,
  id_cliente INT,
  dados_de_compra TEXT,
  valor_total DECIMAL(10,2) NOT NULL DEFAULT 0,
  oferta_desconto DECIMAL(10,2) NOT NULL DEFAULT 0,
  forma_de_pagamento VARCHAR(50),
  status_da_venda ENUM('ABERTA','PAGA','CANCELADA') NOT NULL DEFAULT 'ABERTA',
  CONSTRAINT fk_venda_cliente FOREIGN KEY (id_cliente)
    REFERENCES clientes(usuario_id) ON DELETE SET NULL
);

CREATE TABLE produto_vendas (
  produto_id INT NOT NULL,
  id_da_venda INT NOT NULL,
  pdt_vnd_quantidade DECIMAL(10,3) NOT NULL,
  pdt_vnd_preco_unitario DECIMAL(10,2) NOT NULL,
  pdt_vnd_desconto DECIMAL(10,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (produto_id, id_da_venda),
  CONSTRAINT fk_pv_produto FOREIGN KEY (produto_id)
    REFERENCES produtos(produto_id),
  CONSTRAINT fk_pv_venda FOREIGN KEY (id_da_venda)
    REFERENCES venda(id_da_venda) ON DELETE CASCADE
);

CREATE TABLE bem (
  id_da_cozinha INT AUTO_INCREMENT PRIMARY KEY,
  nome_de_colzimento VARCHAR(150) NOT NULL,
  descricao_da_oferta TEXT,
  cocao_valor DECIMAL(10,2) NOT NULL DEFAULT 0,
  dados_de_cozimento TEXT,
  observação_comprovante TEXT
);

CREATE INDEX idx_agendamento_barbeiro_data
  ON agendamentos (barbeiro_servico_id, agendamento_dt_hr_inicio, agendamentos_dt_hr_fim);

CREATE INDEX idx_agendamento_cliente
  ON agendamentos (id_cliente);
