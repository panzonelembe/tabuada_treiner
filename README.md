# Tabuada Treiner

**Resumo:** Jogo de tabuada com frontend em React e backend em Flask.  
Permite treinar soma, subtração, multiplicação e divisão, ou mesclar todas.

## Tecnologias
- Frontend: React
- Backend: Python / Flask
- CI/CD: GitHub Actions
- Deploy: Vercel (frontend) + Render (backend)

## Estrutura do projeto
tabuada_treiner/
├── frontend/ # React
├── backend/ # Flask
├── .github/ # Workflows CI/CD
├── README.md
└── .gitignore



## Como rodar localmente

### Frontend
```bash
cd frontend
npm install
npm start


cd backend
python -m venv .venv
source .venv/bin/activate   # Linux/Mac
.venv\Scripts\activate      # Windows
pip install -r requirements.txt
python app.py


Branching e Fluxo de Trabalho

Usamos GitHub Flow:
main → branch principal e estável
feature/* → novas funcionalidades
hotfix/* → correções rápidas
Commits seguem o padrão Conventional Commits:
feat(...) → nova funcionalidade
fix(...) → correção de bug
chore(...) → manutenção ou tarefas gerais
docs(...) → documentação
test(...) → testes


Pipeline CI/CD

frontend-ci.yml: Lint, build e testes do React
backend-ci.yml: Lint e testes do Flask
release.yml: Criação automática de releases a partir de tags v*.*.*
Toda vez que você fizer um push ou abrir um PR, o GitHub Actions executa os checks automaticamente.


Roadmap & Milestones

Milestone 1 — Setup Inicial
Organizar estrutura do projeto
Configurar CI/CD
Preparar frontend e backend


Milestone 2 — Funcionalidades
Implementar operações matemáticas
Mesclar todas as operações
Melhorar interface React


Milestone 3 — Deploy
Deploy frontend no Vercel
Deploy backend no Render
Criar release automática

Contato
Criador: Panzo Nelembe
Projeto para fins educativos e avaliação de CI/CD
