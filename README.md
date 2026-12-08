# Agenda Felício | Kaavora

Sistema escolar para organização de reservas de espaços e acompanhamento de empréstimos da biblioteca. Kaavora é a marca desenvolvedora.

## Desenvolvimento local

Projeto Next.js 16, React e TypeScript. Use Node.js compatível com a versão do Next.js indicada em package.json.

```bash
npm ci
npm run dev
```

Abra http://localhost:3000. Antes de propor alterações, execute:

```bash
npm run lint
npm run build
```

Consulte AGENTS.md antes de modificar código. A implantação utiliza Vercel e a infraestrutura de dados e autenticação utiliza Supabase. Não copie credenciais de produção para ambientes locais, nem versione segredos. Configure apenas credenciais de um ambiente de teste autorizado.

## Escopo funcional e critérios de aceitação

Os itens abaixo descrevem o comportamento esperado, não uma certificação de que todos os fluxos já passaram por homologação.

- Direção e vice-direção: contas individuais, permissões verificadas no servidor e operações administrativas conforme autorização.
- Professores: consulta de disponibilidade, reservas de períodos consecutivos, edição e cancelamento autorizados, prevenção de conflitos.
- Biblioteca: cadastro mínimo de alunos, empréstimos, devoluções e histórico de avisos de atraso.
- Ano letivo: revisão dos alunos antes da progressão, tratamento de reprovados e formandos, prevenção de execução duplicada.
- Sincronização: alterações autorizadas devem aparecer em sessões independentes sem sobrescrita por respostas antigas.

## Segurança e homologação

Antes do uso definitivo, registrar evidências dos seguintes testes:

- Limitação de tentativas de autenticação e recuperação sem bloqueio indevido de contas.
- Matriz de permissões dos quatro perfis, incluindo chamadas diretas à API e políticas do banco.
- MFA da direção com adesão e recuperação testadas antes de qualquer exigência obrigatória.
- Reservas concorrentes, sincronização entre sessões, empréstimos e encerramento de ano letivo.
- Backup e restauração em ambiente isolado, com verificação de integridade.
- Carga progressiva autenticada até 1500 usuários exclusivamente em ambiente autorizado, com limites e critérios de interrupção. Requisições HTTP isoladas não equivalem a usuários autenticados simultâneos.
- Revisão dos botões, mensagens de erro e fluxos de cada perfil.

A proteção nativa paga contra senhas comprometidas foi adiada. A checagem na interface não equivale à rejeição no servidor.

Siga o [roteiro de homologação com a direção](docs/homologacao-direcao.md) para separar resultados locais, validação hospedada e recuperação do backup.

Não utilizar dados reais de alunos ou funcionários nos testes. Não executar carga contra produção. Não realizar operações destrutivas ou contratar serviços pagos sem aprovação.

## Publicação e evidências

Alterações devem passar por branch, pull request e CI aprovada antes da publicação em produção. Registrar commit, execução da CI, implantação e resultados dos testes; distinguir aprovação automatizada de homologação funcional.

Referências históricas de 05/12/2026 (não representam a versão atual):

- [CI do commit c27b77fa](https://github.com/dudewzz/Agenda-Felicio/actions/runs/47444842397): concluída com sucesso.
- [Implantação original e4ab538c](https://vercel.com/du-d853/agenda-felicio/ArfqEeK7DAPs6ZTGy54zAgjL5FpT): READY.
- [Implantação c27b77fa](https://vercel.com/du-d853/agenda-felicio/GoTbeWNCGfA98VbBQHnMf5jeEbM3): READY.

Essas evidências não substituem a homologação final.
