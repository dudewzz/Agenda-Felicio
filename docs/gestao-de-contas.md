# Gestão de contas da Agenda Felício

No painel da direção, abra **Usuários**. A conta titular pode gerenciar contas ativas de vice-direção, professores e bibliotecários. Contas com perfil Diretor, inclusive a própria, não aparecem como alvos. O perfil Vice-diretor mantém as permissões de cadastro que já possuía, mas não pode redefinir senhas nem desativar contas.

- **Redefinir senha:** confira o nome e confirme. A senha anterior deixa de funcionar e as sessões existentes são encerradas. Copie a senha temporária e entregue-a em particular; o funcionário precisará definir uma senha pessoal antes de acessar o painel. A senha temporária não fica disponível no histórico.
- **Desativar conta:** confira o nome e confirme. Novos logins são bloqueados, as sessões existentes são encerradas e o histórico da conta permanece. O painel não exclui nem reativa contas.

## Manutenção

Aplique `database/staff-account-management.sql` no Supabase antes de publicar `staff-manage` e o frontend. A função de gerenciamento verifica a sessão e as permissões no servidor. O Supabase Auth e a alteração do perfil/registro de auditoria fazem parte da mesma transação do Auth. Não arquive a resposta da redefinição: ela contém a senha temporária. A função de criação de contas existente não é alterada.

Os testes de interface usam contas fictícias e interceptam chamadas ao Supabase. Os testes da função exercitam o contrato HTTP localmente; o teste SQL roda em um banco isolado. Nunca use registros de alunos ou funcionários reais para testar essas ações.
