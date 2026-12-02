# Telas do Projeto 1 (S4)

Front: `npx http-server -p 5500 -c-1` em `frontend/` · API: `npm run dev` em `backend/`

| Lista | Estado | Como provocar | O que aparece |
|---|---|---|---|
| Objetivos | carregando | Network → throttling 3G → F5 | spinner "Carregando objetivos…" |
| Objetivos | vazio | API recém-iniciada | "Nenhum objetivo ainda…" |
| Objetivos | erro | Ctrl+C na API → F5 | "Não consegui falar com a API…" + Tentar de novo |
| Objetivos | sucesso | cadastrar "Aprender SQL" | tabela com 1 linha |
| Tarefas | vazio | sem tarefas | "Nenhuma tarefa ainda…" |
| Tarefas | sucesso | criar "Revisar JOINs" no objetivo 1 | tabela com o título do objetivo |
| Objetivos | erro de regra | cadastrar "Aprender SQL" de novo | aviso "Já existe um objetivo com este título" (409) |
| Objetivos | erro de regra | remover objetivo que tem tarefas | aviso "Não é possível remover um objetivo que ainda tem tarefas ou anotações" (409) |

## Estados acrescentados (API v1.1)

| Lista | Estado | Como provocar | O que aparece |
|---|---|---|---|
| Visão geral | carregando | F5 com 3G lento | cards com "—" e "Carregando resumo..." |
| Visão geral | erro | Ctrl+C na API → concluir uma tarefa | cards com "—" e "Não consegui carregar o resumo agora." |
| Visão geral | vazio | usuário novo | cards com 0 e "Cadastre um objetivo e crie tarefas..." |
| Visão geral | sucesso | conta demo | 4 cards + barras de progresso por objetivo |
| Tarefas | sem resultado | buscar "zzz" | "Nenhuma tarefa com esses filtros." (não o vazio genérico) |
| Tarefas | atrasada | pendente com prazo anterior a hoje | prazo em vermelho + marca "ATRASADA" |
| Tarefas | concluir | botão Concluir / Reabrir | status muda e os cards da Visão geral atualizam |
| Anotações | vazio | usuário novo | "Você ainda não tem anotações." |
| Anotações | sem resultado | buscar "zzz" | "Nenhuma anotação com esses filtros." |
| Anotações | sucesso | conta demo | cartões com título, objetivo, data e texto |
| Login | limite | 11 senhas erradas seguidas | aviso "Muitas tentativas..." (429) |

## Camadas
- api: `js/api.js` · services: `js/services/` · state: `js/state/store.js` · ui: `js/ui/` · utilitários: `js/utils/`