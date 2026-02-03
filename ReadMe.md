# SysResto PDV - Sistema de Ponto de Venda para Restaurantes

SysResto PDV é uma aplicação de desktop moderna para gerenciamento de ponto de venda, construída com tecnologias web de ponta. O sistema opera de forma híbrida, utilizando um banco de dados local para garantir o funcionamento offline, com capacidade futura de sincronização com a nuvem.

---

## Sumário

* [Funcionalidades Principais](#funcionalidades-principais)
* [Arquitetura e Tecnologias](#arquitetura-e-tecnologias)
* [Resumo da Jornada do Projeto](#resumo-da-jornada-do-projeto)
* [Como Rodar em Ambiente de Desenvolvimento](#como-rodar-em-ambiente-de-desenvolvimento)
* [Instalação em Produção (Para Usuários Finais)](#instalação-em-produção-para-usuários-finais)
    * [Passo 1: Instalar o PostgreSQL](#passo-1-instalar-o-postgresql)
        * [No Linux (Debian/Ubuntu)](#no-linux-debianubuntu)
        * [No Windows](#no-windows)
    * [Passo 2: Configurar o Banco de Dados](#passo-2-configurar-o-banco-de-dados)
    * [Passo 3: Instalar e Rodar o PDV](#passo-3-instalar-e-rodar-o-pdv)
* [Scripts Úteis](#scripts-úteis)

---

## Funcionalidades Principais

* **Dashboard em Tempo Real:** Visão geral do faturamento, pedidos, mesas ocupadas e produtos com baixo estoque.
* **Visão do Salão:** Gerenciamento visual de mesas com status (disponível, ocupada, reservada).
* **Gerenciamento de Comandas:** Criação e finalização de pedidos diretamente pelo modal da mesa.
* **Venda Rápida:** Um PDV otimizado para vendas de balcão ou delivery.
* **Controle de Estoque:** Cadastro de produtos e gerenciamento de estoque com filtros por nome e categoria.
* **Relatórios Gerenciais:** Geração de relatórios de vendas, produtos mais vendidos e inventário por período.
* **Fechamento de Caixa:** Funcionalidade para abrir e fechar o caixa, salvando um relatório diário.
* **Divisão de Conta:** Opção no modal de pagamento para dividir o total da comanda entre um número de pessoas.

## Arquitetura e Tecnologias

O projeto foi construído sob uma **arquitetura híbrida**. Ele funciona 100% offline, se comunicando com um banco de dados PostgreSQL local, e está preparado para futuras integrações com um sistema na nuvem para sincronização de dados.

* **Frontend:** [React](https://reactjs.org/) (com Vite) e [React-Bootstrap](https://react-bootstrap.github.io/)
* **Backend:** [Node.js](https://nodejs.org/) com [Express.js](https://expressjs.com/)
* **Banco de Dados:** [PostgreSQL](https://www.postgresql.org/)
* **Aplicação Desktop:** [Electron](https://www.electronjs.org/)
* **Empacotamento:** [Electron Builder](https://www.electron.build/)

## Resumo da Jornada do Projeto

Este projeto passou por uma migração significativa para aumentar sua robustez e escalabilidade.
1.  **Início com SQLite:** A primeira versão utilizava um banco de dados SQLite, que é ótimo para simplicidade, mas limitado em concorrência e funcionalidades.
2.  **Migração para PostgreSQL:** Decidimos migrar para o PostgreSQL para obter um banco de dados mais poderoso e padrão de mercado. Todo o backend foi refatorado:
    * Os `controllers` e `services` foram convertidos para o padrão **assíncrono** (`async/await`).
    * A lógica de transações foi refeita para garantir a integridade dos dados.
3.  **Correções no Frontend:** O frontend foi ajustado para lidar com as pequenas diferenças de como os dados são retornados pelo PostgreSQL (ex: preços como `string`), garantindo a estabilidade da interface.
4.  **Empacotamento com Electron Builder:** A aplicação foi configurada para ser empacotada em instaladores `.AppImage` (Linux) e `.exe` (Windows), com o backend Express rodando embutido no aplicativo Electron.

## Como Rodar em Ambiente de Desenvolvimento

Siga os passos abaixo para configurar o ambiente de desenvolvimento.

**Pré-requisitos:**
* Node.js (v18 ou superior)
* NPM
* Docker e Docker Compose

**Passos:**
1.  **Clone o repositório:**
    ```bash
    git clone <url-do-seu-repositorio>
    cd pdv-restaurante
    ```
2.  **Instale as dependências:**
    ```bash
    npm install
    ```
3.  **Configure as variáveis de ambiente:**
    * Crie o arquivo `.env` na pasta raiz (`VITEPDV/`) com as credenciais do banco.
    * Crie o arquivo `.env` na pasta `pdv-restaurante/server/` com as credenciais para o `nodemon`.
4.  **Inicie o banco de dados com Docker:**
    Na pasta raiz (`VITEPDV/`), execute:
    ```bash
    docker-compose up -d
    ```
5.  **Inicie a aplicação em modo de desenvolvimento:**
    Na pasta `pdv-restaurante/`, execute:
    ```bash
    npm run electron:dev
    ```

## Instalação em Produção (Para Usuários Finais)

Para que o PDV funcione, o computador precisa ter o PostgreSQL instalado.

### Passo 1: Instalar o PostgreSQL

#### No Linux (Debian/Ubuntu)
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

#### No Windows
1.  Baixe o instalador oficial do [PostgreSQL via EDB](https://www.enterprisedb.com/downloads/postgres-postgresql-downloads).
2.  Execute o instalador. Durante a instalação, ele pedirá para você definir uma senha para o superusuário `postgres`. **Anote essa senha.**
3.  Continue a instalação com as opções padrão.

### Passo 2: Configurar o Banco de Dados

Após instalar o PostgreSQL, você precisa criar o banco de dados e o usuário para a aplicação.

1.  **Abra o terminal `psql`:**
    * **No Linux:** `sudo -u postgres psql`
    * **No Windows:** Abra o "SQL Shell (psql)" no Menu Iniciar. Ele pedirá servidor (`localhost`), banco (`postgres`), porta (`5432`) e usuário (`postgres`). Pressione Enter para os padrões e digite a senha que você definiu na instalação.
2.  **Execute os seguintes comandos, um por um, pressionando Enter após cada linha terminada com `;`:**
    ```sql
    CREATE DATABASE pdv_local_db;
    CREATE USER meu_pdv_admin WITH ENCRYPTED PASSWORD 'senhaSuperSecreta123';
    GRANT ALL PRIVILEGES ON DATABASE pdv_local_db TO meu_pdv_admin;
    ```
3.  **Saia do psql:**
    ```sql
    \q
    ```

### Passo 3: Instalar e Rodar o PDV

1.  Encontre o arquivo de instalação na pasta `release` do projeto (ex: `PDVRestaurante-1.0.0.AppImage` ou `PDVRestaurante Setup 1.0.0.exe`).
2.  **No Linux:** Dê permissão de execução ao arquivo (`chmod +x PDVRestaurante-1.0.0.AppImage`) e execute-o com um duplo clique.
3.  **No Windows:** Execute o arquivo `.exe` e siga o assistente de instalação.
4.  Abra a aplicação. Ela se conectará automaticamente ao banco de dados que você configurou.

## Scripts Úteis

* `npm run electron:dev`: Inicia a aplicação completa em modo de desenvolvimento com hot-reload.
* `npm run server`: Inicia apenas o servidor backend com `nodemon`.
* `npm run dev`: Inicia apenas o servidor frontend com `Vite`.
* `npm run package:all`: Empacota a aplicação para Linux e Windows.