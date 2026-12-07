# Verificação em duas etapas da direção

Diretor e vice-diretor cadastram o próprio aplicativo autenticador em **Configurações → Verificação em duas etapas**. Escaneie o QR ou use a chave no autenticador e confirme com o código de seis dígitos. Não compartilhe o QR, a chave de configuração ou códigos.

A adesão inicial é opcional: quem ainda não confirmou um autenticador continua com o acesso atual. Depois da confirmação, cada novo login naquela conta pede o código. O banco exige uma sessão com MFA antes de liberar a função administrativa daquela conta. Uma sessão que está esperando o código só pode consultar o próprio perfil mínimo para abrir o formulário correto; não libera o painel.

## Recuperação se o autenticador for perdido

- Não remova o fator a pedido recebido só por mensagem. Confirme a identidade com a escola por um canal já conhecido e registre quem autorizou.
- Apenas um operador autorizado do Supabase deve executar a recuperação. Identifique a conta exata. Para uma conta da direção usando endereço interno sem caixa postal, use a administração de Auth autorizada, não um e-mail de recuperação nem a interface pública. Troque para uma senha temporária única primeiro, verifique a invalidação das sessões antigas e só depois remova o fator perdido pelo recurso administrativo oficial do Supabase.
- Entregue a senha temporária por canal privado, acione a troca obrigatória no perfil e acompanhe a configuração de um novo autenticador. Não envie chave de serviço, senha nem código em logs ou chat. Não utilize o procedimento para uma conta real sem a confirmação apropriada.
- A ativação, o novo login e a recuperação foram exercitados com identidade fictícia em Supabase Auth e PostgreSQL isolados. Nenhum fator foi cadastrado nas contas reais nesta implantação.

[Manual oficial de MFA por aplicativo](https://supabase.com/docs/guides/auth/auth-mfa/totp) · [Administração de fatores](https://supabase.com/docs/reference/javascript/auth-admin-mfa-deletefactor)
