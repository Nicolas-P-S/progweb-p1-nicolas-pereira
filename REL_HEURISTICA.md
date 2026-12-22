# Relatório de Avaliação Heurística — Projeto 1

- Autor(a): Nicolas Pereira de Souza
- Projeto: Trilha de Estudos
- O que foi avaliado: frontend local (backend local ligado)
- Navegador: Brave

## Lighthouse (Acessibilidade, Desktop)

- Antes das correções: 75 / 100 ![Lighthouse antes](docs/s6/lighthouse-antes.png)
- Depois das correções: 96 / 100 ![Lighthouse depois](docs/s6/lighthouse-depois.png)

## Teste do teclado

- Consegui cadastrar um item só com o teclado? Sim. Tab e Enter funcionaram.
- O foco é visível? sim
- Depois de remover um item, o foco foi para: inicio da página

## Problema 1
- Onde: barra lateral, textos "opcional", botões Salvar, Editar e Remover e alerta de erro
- O que observei: vários textos e botões ficam com pouco contraste contra o fundo escuro e são difíceis de ler (o Lighthouse apontou a sidebar, o rodapé dela, os textos "opcional", os botões de salvar, editar e remover e o alerta vermelho)
- Heurística violada: WCAG, princípio Perceptível (contraste mínimo de 4,5:1)
- Gravidade: 2
- Correção proposta: clarear a cor do texto (e escurecer ou clarear os botões) no tema escuro, conferindo a razão no DevTools

## Problema 2
- Onde: aba de anotações
- O que observei: aparece, no alerta vermelho, "Rota GET /anotacoes não existe", e o botão de recarregar não resolve
- Heurística violada: 9 (reconhecer, diagnosticar e sair do erro) e 2 (linguagem do usuário)
- Gravidade: 3
- Correção proposta: mostrar uma frase clara, como "Não foi possível carregar suas anotações. Tente de novo mais tarde." A causa é que a rota GET /anotacoes não existe no backend.

## Problema 3
- Onde: aba de resumo
- O que observei: os cartões PARA HOJE, ATRASADAS, PENDENTES e CONCLUÍDAS aparecem indicando que não há tarefas pendentes nem atrasadas, mas existem tarefas assim. Embaixo aparece "Não consegui carregar o resumo agora".
- Heurística violada: 1 (visibilidade do status do sistema) e 9
- Gravidade: 3
- Correção proposta: quando o resumo falha, esconder os cartões ou mostrar "não disponível" no lugar de números que contradizem a realidade, com mensagem clara e opção de tentar de novo

## Problema 4
- Onde: botão Remover da lista de objetivos
- O que observei: a confirmação pergunta "Remover o objetivo #1?". Aparece o número, não o nome do objetivo.
- Heurística violada: 2 (correspondência com o mundo real) e 6 (reconhecer em vez de lembrar)
- Gravidade: 2
- Correção proposta: mostrar o nome do objetivo na pergunta, por exemplo "Remover o objetivo x? Esta ação não pode ser desfeita."

## Problema 5
- Onde: lista de objetivos, depois de remover um item
- O que observei: depois de confirmar, o item some e não aparece nenhuma mensagem nem animação. Com o teclado, o foco não vai para lugar nenhum.
- Heurística violada: 1 (visibilidade do status do sistema) e princípio Operável da WCAG
- Gravidade: 3
- Correção proposta: mostrar o aviso "Objetivo x removido" numa região com role="status" e mandar o foco para o título da lista, com tabindex="-1"

## Resumo

- Total de problemas: 5
- De gravidade 3 ou 4: 3
- De acessibilidade: 2 · Específicos de SPA: 3
- Os 3 que vou resolver no Projeto 2 (protótipo da próxima semana):
  1. Problema 2: sem anotações a tela de anotações não serve para nada, e a mensagem é técnica
  2. Problema 3: o resumo mostra informação que contradiz a realidade
  3. Problema 5: remover sem aviso nem foco deixa o usuário sem saber o que aconteceu