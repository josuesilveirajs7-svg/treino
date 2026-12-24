# Iron Rats: treino e dieta

App que instala no celular, funciona sem internet e guarda os dados no seu próprio Supabase.
Desenvolvido por Josué Silveira.

Dá para fazer tudo pelo celular. Os passos 1 e 2 já deixam o app completo com login. Os passos 4 e 5 são opcionais.

## 1. Criar o banco (Supabase)

1. Entre em supabase.com e crie um projeto. Guarde a senha do banco.
2. Abra **SQL Editor**, cole todo o conteúdo de `1-supabase.sql` e toque em **Run**. Deve terminar sem erro.
3. Toque em **Connect** (ou **Settings → API Keys**) e copie:
   - a URL do projeto (`https://....supabase.co`);
   - a chave **publishable** (`sb_publishable_...`).
4. Abra `config.js` e cole os dois valores entre as aspas.

Nunca coloque a chave secreta (`sb_secret_...` ou `service_role`) no `config.js`. O repositório é público.

## 2. Publicar (GitHub Pages)

1. No navegador do celular, entre no github.com e crie um repositório público, por exemplo `treino`.
2. Extraia o arquivo zip no app Arquivos (Android ou iPhone).
3. No repositório, toque em **Add file → Upload files**, selecione **todos** os arquivos e confirme em **Commit changes**. Eles ficam soltos na raiz, sem pastas.
4. Vá em **Settings → Pages**. Em **Branch**, escolha `main` e `/ (root)` e salve.
5. Em alguns minutos o endereço aparece no topo da página: `https://SEU-USUARIO.github.io/treino/`.

## 3. Ligar o login ao endereço

No Supabase, em **Authentication → URL Configuration**:

- **Site URL**: o endereço do app, com a barra no final;
- **Redirect URLs**: o mesmo endereço.

Sem isso, os links de confirmação e de "esqueci a senha" abrem a página errada.

O envio de e-mail padrão do Supabase tem limite baixo por hora. Para poucos amigos, você pode desligar **Confirm email** em **Authentication → Sign In / Providers → Email**. Para a competição, deixe **Allow new users to sign up** ligado enquanto as pessoas se cadastram. Quando todos tiverem entrado, você pode desligar para ninguém de fora criar conta.

### Instalar no celular

- **Android (Chrome)**: menu ⋮ → **Instalar app**.
- **iPhone (Safari)**: Compartilhar → **Adicionar à Tela de Início**. Entre na conta de novo dentro do app instalado, porque ele não divide os dados com o Safari.

### Competição

Quem tem conta abre **Competição** na tela Hoje, escolhe um apelido e entra no ranking. O placar mostra quem falta menos e quem treina mais, na semana, em 4 ou em 12 semanas.

- A participação é opcional. Quem não entra não aparece e não vê o ranking.
- O ranking confia no que cada pessoa registra. O app não tem como conferir se ela foi mesmo à academia.
- Todas as contas do seu app ficam no mesmo ranking.
- Para tirar alguém, abra **Table Editor → competicao** no Supabase e apague a linha da pessoa.

## 4. Notificações (opcional)

1. No Supabase, abra **Edge Functions → Deploy a new function → Via Editor**.
2. Dê o nome exato `lembretes`, apague o exemplo, cole todo o `funcao-lembretes.ts` e toque em **Deploy function**.
3. Nos detalhes da função, desligue **Verify JWT** e salve. A própria função confere o login.
4. No **SQL Editor**, rode o `2-lembretes.sql`.
5. No app, abra **Mais → Lembretes → Ligar notificações** e toque em **Enviar teste**.

As chaves de notificação são criadas sozinhas no servidor. No iPhone é preciso iOS 16.4 ou mais novo e o app instalado na Tela de Início.

Sem conta ou sem esta etapa, use **Pôr no calendário do celular**, que cria alarmes na agenda.

## 5. Estimar refeição por foto (opcional, tem custo)

1. Crie uma chave em platform.claude.com e defina um limite de gasto mensal.
2. No Supabase, em **Edge Functions → Secrets**, crie `ANTHROPIC_API_KEY` com a chave.
3. Publique outra função com o nome exato `estimar-refeicao`, com o conteúdo de `funcao-estimar-refeicao.ts`, e desligue **Verify JWT**.
4. No `config.js`, mude `fotoComIA` para `true` e envie o arquivo de novo ao GitHub.

O limite é de 15 fotos por dia por pessoa. Para mudar, crie o segredo `LIMITE_FOTOS_DIA`. O modelo pode ser trocado com o segredo `MODELO_IA`. A foto do prato é enviada à Anthropic, que pode guardá-la por até 30 dias.

## Atualizar o app

1. Envie os arquivos novos pelo **Add file → Upload files**. **Não substitua o seu `config.js`.**
2. Se você mudou algum arquivo por conta própria, aumente o número em `VERSAO` no `sw.js`. Sem isso, o celular continua com a versão antiga.
3. O app mostra "Há uma versão nova" e você toca em **Atualizar**.

## Se algo der errado

| O que aparece | O que fazer |
|---|---|
| "Não consegui baixar os dados da sua conta" | Confira se o `1-supabase.sql` rodou até o fim. |
| O link do e-mail abre uma página errada | Refaça o passo 3. |
| "A função lembretes não respondeu" | Confira o nome da função e se **Verify JWT** está desligado. |
| O teste chega, mas o lembrete não | Rode o `2-lembretes.sql` de novo. |
| "O servidor ainda não tem a competição" | Rode o `1-supabase.sql` de novo. Nada é apagado. |
| A câmera não abre | Permita a câmera nos ajustes do navegador, ou use a foto ou o número. |
| Projeto pausado | O plano gratuito do Supabase pausa projetos sem uso. Reative no painel. Seus registros continuam no celular. |

## O que o app não faz

- Não lê o Apple Saúde nem o contador de passos. Os passos são digitados.
- Não conecta relógio ou cinta por Bluetooth no iPhone.
- Não sincroniza com o app fechado. A sincronização acontece ao abrir e durante o uso.
- O GPS do cardio só mede com a tela ligada.
- No iPhone não há vibração. O som do fim do descanso só toca com o app aberto.
- Não consulta preços. O custo do cardápio usa o que você digita.
- Não substitui médico, nutricionista ou profissional de educação física.

## Privacidade

- Cada pessoa só acessa os próprios registros (Row Level Security em todas as tabelas). A exceção é a competição: quem participa vê o apelido, a cor, os dias treinados e as faltas dos outros participantes. As fotos do corpo ficam em uma pasta privada.
- **Mais → Ajustes → Excluir conta** apaga a conta, os registros e as fotos do servidor e do aparelho.
- Quem administra o projeto Supabase consegue ver os dados pelo painel. Se outras pessoas usarem o seu app, avise.
- Ao ler um código de barras, só o número vai para o Open Food Facts. As fotos dos exercícios vêm do GitHub.
