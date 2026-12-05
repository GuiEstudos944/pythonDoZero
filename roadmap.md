# Roadmap Python: do zero até criar sistemas

**Ritmo:** 1 a 2 horas por dia, 5 dias por semana
**Duração estimada:** 6 a 8 meses (~36 semanas)
**Regra de ouro:** escrever código todo dia, mesmo que pouco. Assistir aula não conta como estudo.

---

## Fase 0: Preparação (semana 1)

- [ ] Instalar Python 3.12+ (no Windows, marcar "Add to PATH")
- [ ] Instalar VS Code
- [ ] Instalar Git
- [ ] Criar conta no GitHub e subir o primeiro repositório
- [ ] Aprender o básico do terminal: `cd`, `ls/dir`, `mkdir`
- [ ] Executar um arquivo com `python arquivo.py`
- [ ] Entender ambientes virtuais (`python -m venv .venv`)

---

## Fase 1: Fundamentos (semanas 2 a 6)

- [ ] Variáveis e tipos (`int`, `float`, `str`, `bool`)
- [ ] `input` e `print`
- [ ] Operadores e f-strings
- [ ] Condicionais (`if / elif / else`)
- [ ] Laços (`for`, `while`)
- [ ] Listas, tuplas, dicionários e sets
- [ ] Funções: parâmetros, retorno, escopo e valores padrão
- [ ] Tratamento de erros (`try / except`)
- [ ] Ler código alheio e interpretar erros (tracebacks)

**Mini-projetos**
- [ ] Calculadora
- [ ] Jogo de adivinhar número
- [ ] Gerador de senhas
- [ ] Lista de tarefas no terminal
- [ ] Conversor de moedas

---

## Fase 2: Intermediário (semanas 7 a 12)

- [ ] Módulos e pacotes, `pip` e `requirements.txt`
- [ ] Ler e escrever arquivos: texto, CSV e JSON
- [ ] Compreensões de lista, `lambda`, `map / filter`, geradores
- [ ] Programação orientada a objetos: classes, atributos, métodos
- [ ] Herança e encapsulamento
- [ ] Biblioteca padrão: `datetime`, `pathlib`, `random`, `re`, `collections`
- [ ] Boas práticas: PEP 8, docstrings, type hints
- [ ] Git de verdade: branches, commits claros, pull requests

**Mini-projetos**
- [ ] Agenda de contatos salva em JSON
- [ ] Organizador de arquivos da pasta Downloads
- [ ] Sistema de estoque no terminal com classes

---

## Fase 3: Ferramentas do dia a dia (semanas 13 a 18)

- [ ] Consumir APIs com `requests` (JSON, autenticação, erros)
- [ ] SQL básico e SQLite
- [ ] SQLAlchemy ou Supabase/Postgres
- [ ] Testes com `pytest`
- [ ] Debug com o depurador do VS Code e `logging`
- [ ] Web scraping simples (`BeautifulSoup`)
- [ ] Automação: scripts agendados, e-mail, planilhas com `openpyxl`

**Mini-projetos**
- [ ] App de clima consumindo uma API
- [ ] Scraper de preços
- [ ] Bot de Telegram ou Discord
- [ ] Script que gera relatórios em Excel

---

## Fase 4: Criando sistemas (semanas 19 a 28)

Escolha **um caminho principal** e aprofunde.

### Caminho A: Backend e web (recomendado)

- [ ] FastAPI: rotas e validação com Pydantic
- [ ] Documentação automática da API
- [ ] Autenticação (JWT)
- [ ] CRUD completo
- [ ] Relacionamentos no banco e migrações (Alembic)
- [ ] Deploy de API (Render, Railway ou Fly.io)

### Caminho B: Dados e automação

- [ ] `pandas` e `numpy`
- [ ] Gráficos (`matplotlib`, `plotly`)
- [ ] Dashboards com Streamlit
- [ ] Pipelines simples de dados

### Conceitos transversais

- [ ] Arquitetura em camadas (rotas, serviços, repositórios)
- [ ] Variáveis de ambiente
- [ ] Segurança básica: nunca commitar senhas, hash de senha, validação de entrada
- [ ] Docker básico

---

## Fase 5: Projetos de portfólio (semanas 29 a 36)

Construir **2 ou 3 sistemas completos**, com README, testes e deploy.

- [ ] Projeto 1: app de treinos
- [ ] Projeto 2: encurtador de URL
- [ ] Projeto 3: app financeiro

**Critério de "pronto":** outra pessoa consegue clonar o repositório, seguir o README e rodar o projeto.

---

## Como estudar

1. **Regra 70/30:** 70% escrevendo código, 30% lendo ou assistindo.
2. **Não copiar e colar.** Digitar o código, quebrar e consertar.
3. **Usar IA como professora, não como piloto automático.** Pedir explicações e revisões. Tentar resolver antes de pedir a resposta.
4. **Documentar** o que aprendeu com as próprias palavras.
5. **Revisão semanal:** todo domingo, 20 minutos para rever o que fez e planejar a próxima semana.

---

## Recursos gratuitos

- Tutorial oficial do Python (python.org)
- Curso em Vídeo (Gustavo Guanabara)
- Python Brasil e Hashtag Programação (YouTube)
- Exercism (trilha Python) e Advent of Code
- Real Python (inglês)
- Documentação do FastAPI
