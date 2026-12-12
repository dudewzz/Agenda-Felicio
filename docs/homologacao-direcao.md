# Roteiro de homologação da Agenda Felício

A direção conduz o ensaio. Quem acompanha registra o que aconteceu, sem anotar senhas, códigos, chaves, nomes reais ou dados de alunos. Este roteiro não certifica que os cenários já passaram.

## Antes de começar

- Registre data, commit e ambiente (`local isolado` ou `hospedado isolado`).
- Se usar uma URL hospedada, confirme que tanto a aplicação quanto a autenticação e as funções apontam para o projeto de testes autorizado. Uma URL de prévia, sozinha, não prova isolamento. Se não houver ambiente hospedado isolado, execute localmente e deixe o resultado hospedado em aberto.
- Separe quatro sessões de navegador independentes: direção, vice-direção, professor e biblioteca. Use contas individuais fictícias sob controle dos participantes e somente registros fictícios. Não reaproveite credenciais ou sessões de produção.

## Ficha do ensaio

Marque cada linha como **Aprovado**, **Falhou** ou **Não executado**. Para falhas, anote o resultado observado, caminho da tela e uma captura sem informações sensíveis, se ajudar.

| Cenário | Resultado esperado | Resultado observado |
| --- | --- | --- |
| Acesso pelos quatro perfis | Cada sessão abre o painel do papel certo. Perfis comuns não acessam a área de gestão de contas. | |
| Cadastro conduzido pela direção | A direção cria um funcionário fictício; o funcionário recebe sua senha temporária em particular, troca no primeiro acesso e entra no painel certo. | |
| Dois fatores | Em uma conta fictícia de direção, confirme o autenticador, saia, entre de novo e verifique que o painel só abre com o código válido. Consulte o [procedimento de recuperação](mfa-direcao.md). | |
| Reserva em sessões diferentes | O professor reserva dois períodos consecutivos. A vice-direção vê o bloqueio pendente; outro professor fictício vê a ocupação no calendário sem ter acesso aos detalhes privados. Ao cancelar, confirme que o horário é liberado. | |
| Empréstimo e devolução | A biblioteca registra empréstimo e devolução para um aluno fictício. A direção vê a atualização em sua sessão; o professor não vê a ficha nem o empréstimo. | |
| Catálogo e exemplares entre bibliotecárias | Em duas sessões fictícias independentes, cadastre e encontre um didático e uma edição literária com dois exemplares. A sessão A seleciona a edição, empresta um exemplar e depois devolve. Na sessão B, sem recarregar manualmente, confirme **disponíveis 2 → 1 → 2**, **total 2** em todas as etapas e o título didático sem alterações. Confira um movimento de devolução para esse empréstimo. | |
| Encerramento do ano letivo | Em uma base descartável, revise promoção, retenção e conclusão. Um empréstimo literário em aberto do formando bloqueia a operação; após a devolução, confirme as mudanças em outra sessão e que não é possível repetir o encerramento. | |

**Critério para aprovar:** todos os itens críticos aprovados, sem exposição de dados nem inconsistência entre sessões. Se algo não puder ser executado, registre o motivo e mantenha a pendência. Validação local não substitui homologação hospedada. Ao terminar, descarte apenas o ambiente de ensaio; nunca use a limpeza, o encerramento letivo ou a recuperação de senha de teste na base da escola.

## Verificações separadas

- **Carga:** o ensaio autenticado em ambiente local isolado chegou a 1.500 usuários virtuais ativos e completou 11.046 operações sem erro no estágio de pico. Isso não mede a capacidade da hospedagem. Nunca simule carga no site escolar.
- **Limites de login:** o limite foi observado no Auth isolado; ainda falta verificar a configuração hospedada em condições autorizadas, sem provocar bloqueios em contas reais.
- **Backup:** exportação criptografada bem-sucedida não prova recuperação. No ensaio, obtenha o arquivo mais recente que ainda esteja disponível. Registre o ID do artefato e o resultado da descriptografia local, da importação isolada e da abertura do aplicativo restaurado. Na recuperação do acervo, confira os livros, o vínculo dos empréstimos com as edições e o histórico de movimentações. Se não houver registros na cópia real, verifique a presença das tabelas e use dados fictícios em uma cópia separada para comprovar o ciclo completo. Não envie a chave privada ou a cópia em texto claro.
- **Senhas vazadas:** a proteção nativa paga foi adiada. A checagem na interface não equivale à rejeição no servidor.
