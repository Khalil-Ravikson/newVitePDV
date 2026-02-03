#!/bin/bash

echo "Iniciando a aplicação PDV com Docker Compose..."

# Constrói e executa os contêineres em modo "detach" (em segundo plano)
docker-compose up --build -d

echo "Aplicação iniciada com sucesso!"
echo "O frontend está acessível em http://localhost:80"
echo "O backend está acessível em http://localhost:5000"
