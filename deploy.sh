#!/bin/bash

# Script de Deploy Automático
# Execute na instância EC2: bash deploy.sh

set -e

echo "🚀 Iniciando deploy do backend..."

# Cores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# 1. Atualizar código
echo -e "${YELLOW}📦 Baixando última versão do código...${NC}"
git pull origin main

# 2. Instalar dependências
echo -e "${YELLOW}📚 Instalando dependências...${NC}"
npm install --production=false

# 3. Buildar projeto
echo -e "${YELLOW}🔨 Buildando projeto...${NC}"
npm run build

# 4. Reiniciar aplicação
echo -e "${YELLOW}♻️  Reiniciando aplicação...${NC}"
pm2 restart backend-floricultura

# 5. Salvar configuração PM2
pm2 save

echo -e "${GREEN}✅ Deploy concluído com sucesso!${NC}"
echo -e "${GREEN}📊 Status da aplicação:${NC}"
pm2 status

echo ""
echo -e "${YELLOW}📋 Para ver os logs:${NC}"
echo "  pm2 logs backend-floricultura"
