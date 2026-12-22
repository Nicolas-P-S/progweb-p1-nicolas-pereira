# Relatório de Avaliação Heurística — Projeto 1

- Autor(a): Nicolas Pereira de Souza
- Projeto: Trilha de Estudos
- O que foi avaliado: frontend local (`s4/banco-frontend` — tela `SISBANK :: MÓDULO CAD_CLI v0.3`)
- Navegador: Brave

## Lighthouse (Acessibilidade, Desktop)

- Antes das correções: 47 / 100 ![Lighthouse antes](docs/lighthouse-antes.png)

- Depois das correções: a medir após o commit de correções / 100 ![Lighthouse depois](docs/lighthouse-depois.png)

## Teste do teclado

- Consegui cadastrar um item só com o teclado? não, porque, é impossivel chegar no botao "post" apenas com  o teclado.
- O foco é visível? não
- Depois de remover um item, o foco foi para: registros

## Problema 1
- Onde: Formulário `REGISTRO` (campos `nm_cliente`, `nr_doc`, `ds_email` e botão `POST`)
- O que observei: Campos sem `<label>` explícito usando apenas *placeholders* técnicos em `snake_case`, além de botão rotulado como `POST` (verbo HTTP) e bloqueio de acesso ao botão via teclado.
- Heurística violada: 2 — Correspondência entre o sistema e o mundo real; Operável (O) e Compreensível (U) na WCAG.
- Gravidade: 4
- Correção proposta: Adicionar `<label>` visíveis em português (ex.: Nome completo, Documento, E-mail), renomear o botão para "Cadastrar" e garantir que o botão seja focável e acionável por `Tab`/`Enter`.

- Evidência: 

![Formulário REGISTRO com placeholders técnicos e botão POST](docs/p1.png)

## Problema 2
- Onde: Navegação por teclado e estado de foco em toda a interface
- O que observei: Indicador de foco ausente/invisível ao percorrer elementos interativos e perda/desvio de foco para `registros` após excluir um item.
- Heurística violada: 1 — Visibilidade do status do sistema; Operável (O) na WCAG.
- Gravidade: 3
- Correção proposta: Estilizar `:focus-visible` com alto contraste e gerenciar o foco programaticamente após remoção (mover para o próximo/anterior item ou região de status `role="status"`).

- Evidência: ![Ausência de foco visível na tela do módulo CAD_CLI](docs/p2.png)

## Problema 3
- Onde: Tabela `REGISTROS (GET /CLIENTES)` — cabeçalhos e coluna de ações
- O que observei: Colunas com abreviações de banco (`id`, `nm`, `doc`, `email`), texto `alt` solto ao lado de um ícone `X` verde para remover registros (cor associada a confirmação/sucesso, não a exclusão).
- Heurística violada: 2 — Correspondência entre o sistema e o mundo real e 4 — Consistência e padrões; Perceptível (P) e Compreensível (U) na WCAG.
- Gravidade: 3
- Correção proposta: Usar cabeçalhos legíveis (`ID`, `Nome`, `Documento`, `E-mail`), botão `<button type="button" aria-label="Excluir registro de ...">` com ícone/cor de alerta sem `alt` solto e feedback acessível após exclusão.

- Evidência: 

![Tabela de registros com abreviações e ícone X verde](docs/p3.png)

## Problema 4
- Onde: Cabeçalho superior (`SISBANK :: MÓDULO CAD_CLI v0.3`, `store v0.3 | req: 1 | env=dev | build 2026-11`) e textos secundários
- O que observei: Exposição de metadados internos de *build*/ambiente e baixo contraste tipográfico nos *placeholders*, cabeçalhos e linhas da tabela.
- Heurística violada: 8 — Estética e design minimalista; Perceptível (P) na WCAG.
- Gravidade: 2
- Correção proposta: Ocultar/mover metadados técnicos para modo debug e ajustar cores para atender ao contraste mínimo da WCAG AA.
- Evidência: ![Cabeçalho técnico e textos de baixo contraste](docs/p4.png)

## Correções feitas

| Problema | O que mudei | Commit |
|----------|-------------|--------|
| 1–2 | Garantir acessibilidade do botão de envio via teclado e `:focus-visible` | pendente (`<hash curto>`) |
| 2 | Rótulos em todos os campos do formulário | pendente (`<hash curto>`) |
| 3 | Cabeçalhos legíveis e botão de exclusão acessível com `aria-label` | pendente (`<hash curto>`) |
| 4 | Região de avisos com role="status" e ajuste de contraste | pendente (`<hash curto>`) |

## Resumo

- Total de problemas: 4
- De gravidade 3 ou 4: 3
- De acessibilidade: 4 · Específicos de SPA: 1 (gerenciamento de foco após remoção na lista/tabela)
- Os 3 que vou resolver no Projeto 2 (protótipo da próxima semana):
  1. Problema 1: Impede o cadastro via teclado e dificulta o entendimento imediato dos campos por usuários reais.
  2. Problema 2: Elimina a perda de desorientação do foco após ações dinâmicas (como excluir um registro).
  3. Problema 3: Reduz o risco de exclusão acidental causado pelo ícone `X` verde e abreviações técnicas.