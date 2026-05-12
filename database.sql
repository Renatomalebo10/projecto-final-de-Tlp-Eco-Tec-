-- ======================================================
-- BANCO DE DADOS ECOTEC ANGOLA - SEM CRIPTOGRAFIA
-- ======================================================

DROP DATABASE IF EXISTS ecotec;
CREATE DATABASE ecotec;
USE ecotec;

-- 1. Tabela de Províncias
CREATE TABLE provincia (
    id_provincia INT AUTO_INCREMENT PRIMARY KEY,
    nome_provincia VARCHAR(50) NOT NULL
);

-- 2. Tabela de Municípios
CREATE TABLE municipio (
    id_municipio INT AUTO_INCREMENT PRIMARY KEY,
    nome_municipio VARCHAR(50) NOT NULL,
    id_provincia INT,
    FOREIGN KEY (id_provincia) REFERENCES provincia(id_provincia) ON DELETE CASCADE
);

-- 3. Tabela de Bairros
CREATE TABLE bairro (
    id_bairro INT AUTO_INCREMENT PRIMARY KEY,
    nome_bairro VARCHAR(50) NOT NULL,
    id_municipio INT,
    FOREIGN KEY (id_municipio) REFERENCES municipio(id_municipio) ON DELETE CASCADE
);

-- 4. Tabela de Categorias
CREATE TABLE categoria (
    id_categoria INT AUTO_INCREMENT PRIMARY KEY,
    nome_categoria VARCHAR(100) NOT NULL
);

-- 5. Tabela de Usuários (senha em texto plano)
CREATE TABLE usuario (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    primeiro_nome VARCHAR(50) NOT NULL,
    ultimo_nome VARCHAR(50) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    senha VARCHAR(100) NOT NULL,
    telefone VARCHAR(20),
    bi VARCHAR(30) UNIQUE NOT NULL,
    tipo ENUM('cidadao', 'admin') NOT NULL DEFAULT 'cidadao',
    status ENUM('ativo', 'bloqueado') DEFAULT 'ativo',
    data_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Tabela de Ocorrências
CREATE TABLE ocorrencia (
    id_ocorrencia INT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(150) NOT NULL,
    descricao TEXT NOT NULL,
    foto_url VARCHAR(500),
    status ENUM('pendente', 'em_analise', 'resolvido') DEFAULT 'pendente',
    data_ocorrencia TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    id_usuario INT,
    id_categoria INT,
    id_provincia INT,
    id_municipio INT,
    id_bairro INT,
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario),
    FOREIGN KEY (id_categoria) REFERENCES categoria(id_categoria),
    FOREIGN KEY (id_provincia) REFERENCES provincia(id_provincia),
    FOREIGN KEY (id_municipio) REFERENCES municipio(id_municipio),
    FOREIGN KEY (id_bairro) REFERENCES bairro(id_bairro)
);

-- ======================================================
-- DADOS INICIAIS
-- ======================================================

-- 1. Província
INSERT INTO provincia (id_provincia, nome_provincia) VALUES (1, 'Luanda');

-- 2. Municípios
INSERT INTO municipio (id_municipio, nome_municipio, id_provincia) VALUES 
(1, 'Luanda', 1),
(2, 'Cazenga', 1),
(3, 'Viana', 1),
(4, 'Belas', 1),
(5, 'Cacuaco', 1),
(6, 'Talatona', 1),
(7, 'Kilamba Kiaxi', 1),
(8, 'Icolo e Bengo', 1),
(9, 'Quiçama', 1);

-- 3. Bairros
INSERT INTO bairro (id_bairro, nome_bairro, id_municipio) VALUES 
(1, 'Ingombota', 1), (2, 'Maianga', 1), (3, 'Samba', 1), (4, 'Rangel', 1), 
(5, 'Sambizanga', 1), (6, 'Neves Bendinha', 1), (7, 'Rocha Pinto', 1),
(8, 'Hoji-ya-Henda', 2), (9, 'Tala Hady', 2), (10, 'Kalawenda', 2), 
(11, 'Cassequel', 2), (12, 'Cazenga Popular', 2),
(13, 'Viana Sede', 3), (14, 'Zango', 3), (15, 'Kikuxi', 3),
(16, 'Kilamba', 4), (17, 'Morro dos Veados', 4),
(18, 'Cacuaco Sede', 5), (19, 'Sequele', 5),
(20, 'Benfica', 6), (21, 'Camama', 6),
(22, 'Palanca', 7), (23, 'Golf', 7),
(24, 'Catete', 8), (25, 'Bom Jesus', 8),
(26, 'Muxima', 9), (27, 'Cabo Ledo', 9);

-- 4. Categorias
INSERT INTO categoria (id_categoria, nome_categoria) VALUES 
(1, 'Lixo / Resíduos Ilegais'),
(2, 'Poluição da Água'),
(3, 'Poluição do Ar'),
(4, 'Desmatamento'),
(5, 'Caça Ilegal / Fauna'),
(6, 'Poluição Industrial'),
(7, 'Queimada Ilegal'),
(8, 'Esgoto a céu aberto'),
(9, 'Construção ilegal'),
(10, 'Outro');

-- 5. USUÁRIOS COM SENHA EM TEXTO PLANO (SEM CRIPTOGRAFIA)
INSERT INTO usuario (id_usuario, primeiro_nome, ultimo_nome, email, senha, telefone, bi, tipo, status) VALUES 
(1, 'Administrador', 'EcoTec', 'admin@ecotec.ao', 'Admin123@', '+244 999 999 999', 'ADMIN001', 'admin', 'ativo'),
(2, 'Usuário', 'Teste', 'teste@email.com', 'teste123', '+244 923 456 789', 'TESTE001', 'cidadao', 'ativo');

ALTER TABLE usuario AUTO_INCREMENT = 3;

-- 6. Denúncias de exemplo
INSERT INTO ocorrencia (titulo, descricao, foto_url, status, id_usuario, id_categoria, id_provincia, id_municipio, id_bairro) VALUES 
('Lixo acumulado na Ingombota', 'Há um acúmulo enorme de lixo há mais de 2 semanas na Rua 1 de Maio, causando mau cheiro e atraindo ratos.', NULL, 'pendente', 2, 1, 1, 1, 1),
('Poluição do Rio Kwanza', 'Despejo de esgoto industrial no rio perto da Barra do Kwanza, afetando a pesca local.', NULL, 'em_analise', 2, 2, 1, 4, 16),
('Desmatamento na Palanca', 'Área de mata está sendo derrubada ilegalmente para construção irregular no bairro Palanca.', NULL, 'resolvido', 2, 4, 1, 7, 22);

SELECT '✅ Banco de dados ECOTEC criado com sucesso!' as Mensagem;