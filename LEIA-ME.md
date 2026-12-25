# Iron Rats: treino e dieta

App que instala no celular, funciona sem internet e guarda os dados no seu próprio Firebase (Google), no plano gratuito.
Desenvolvido por Josué Silveira.

Dá para fazer tudo pelo celular.

## 1. Criar o servidor (Firebase)

1. Entre em console.firebase.google.com com a sua conta Google e toque em **Criar um projeto**. O nome pode ser `iron-rats`. O Google Analytics pode ficar desligado.
2. Abra **Authentication → Vamos começar**, escolha **E-mail/senha**, ative a primeira chave e salve.
   Para o botão **Continuar com o Google**: em **Authentication → Método de login → Adicionar provedor**, ative **Google** e escolha o e-mail de suporte. Depois, em **Authentication → Configurações → Domínios autorizados**, adicione o endereço do site sem `https://` e sem a pasta, por exemplo `SEU-USUARIO.github.io`. Por último, mude `google` para `true` no `config.js`.
3. Abra **Firestore Database → Criar banco de dados**. Escolha a região `southamerica-east1 (São Paulo)`, que não pode ser trocada depois, e o **modo de produção**.
4. Ainda no Firestore, abra a aba **Regras**, apague o que estiver lá, cole todo o conteúdo de `firestore.rules` e toque em **Publicar**. São elas que impedem uma pessoa de ver os dados da outra.
5. Toque na engrenagem → **Configurações do projeto → Geral → Seus apps** e no ícone `</>` (Web). Registre o app sem marcar o Hosting.
6. Copie `apiKey`, `authDomain`, `projectId` e `appId` para o `config.js`.

Esses quatro valores podem ficar públicos. Nunca coloque no repositório uma chave privada ou um arquivo de conta de serviço.

### Foto do prato (opcional)

A IA do Google estima os alimentos de uma foto. Funciona no plano gratuito, com um limite diário definido pelo Google, e só para maiores de 18 anos.

1. No Firebase, abra **AI Services → AI Logic → Começar** e escolha **Gemini Developer API**.
2. Em console.cloud.google.com/security/recaptcha, com o mesmo projeto, crie uma chave do tipo **Web** com o domínio do site (por exemplo `SEU-USUARIO.github.io`) e deixe a caixa de seleção ("checkbox") desmarcada.
3. No Firebase, em **Security → App Check → Apps**, registre o app Web com **reCAPTCHA Enterprise** e cole a chave.
4. Coloque a mesma chave em `fotoComida`, no `config.js`. É uma chave pública.

## 2. Publicar (GitHub Pages)

1. No navegador do celular, entre no github.com e crie um repositório público, por exemplo `treino`.
2. Extraia o arquivo zip no app Arquivos (Android ou iPhone).
3. No repositório, toque em **Add file → Upload files**, selecione **todos** os arquivos e confirme em **Commit changes**. Eles ficam soltos na raiz, sem pastas.
4. Vá em **Settings → Pages**. Em **Branch**, escolha `main` e `/ (root)` e salve.
5. Em alguns minutos o endereço aparece no topo da página: `https://SEU-USUARIO.github.io/treino/`.

## 3. Usar

### Instalar no celular

- **Android (Chrome)**: menu ⋮ → **Instalar app**.
- **iPhone (Safari)**: Compartilhar → **Adicionar à Tela de Início**. Entre na conta de novo dentro do app instalado, porque ele não divide os dados com o Safari.

### Competição

Quem tem conta abre a aba **Ranking**, no menu de baixo, escolhe um apelido e entra na competição. O placar mostra quem falta menos e quem treina mais, na semana, em 4 ou em 12 semanas.

- A participação é opcional. Quem não entra não aparece e não vê o ranking.
- O ranking confia no que cada pessoa registra. O app não tem como conferir se ela foi mesmo à academia.
- Todas as contas do seu app ficam no mesmo ranking.
- Para tirar alguém, abra **Firestore Database → competicao** no Firebase e apague o documento com o apelido dela.

### Lembretes

Em **Mais → Lembretes**, crie os horários e toque em **Pôr no calendário do celular**. Os alarmes tocam pelo calendário, mesmo com o app fechado.

### Limites do plano gratuito

Por dia: 50 mil leituras e 20 mil gravações. No total: 1 GB de dados, com as fotos do corpo incluídas. Se um limite diário acabar, os registros continuam salvos no celular e sobem depois. Sem cartão cadastrado, não há cobrança.

## Atualizar o app

1. Envie os arquivos novos pelo **Add file → Upload files**. **Não substitua o seu `config.js`.**
2. Se você mudou algum arquivo por conta própria, aumente o número em `VERSAO` no `sw.js`. Sem isso, o celular continua com a versão antiga.
3. O app mostra "Há uma versão nova" e você toca em **Atualizar**.

## Se algo der errado

| O que aparece | O que fazer |
|---|---|
| "Não consegui baixar os dados da sua conta" | Confira se o Firestore foi criado e se as regras foram publicadas (passo 1). |
| "O servidor recusou o acesso" | Cole de novo o `firestore.rules` em **Firestore → Regras** e publique. |
| "O login ainda não foi ativado no Firebase" | Ative **E-mail/senha** em **Authentication**. |
| O e-mail de nova senha não chega | Olhe o spam. |
| A câmera não abre | Permita a câmera nos ajustes do navegador, ou use a foto ou o número. |

## O que o app não faz

- Não lê o Apple Saúde nem o contador de passos. Os passos são digitados.
- Não conecta relógio ou cinta por Bluetooth no iPhone.
- Não envia notificação com o app fechado. Os lembretes usam o calendário.
- Não sincroniza com o app fechado. A sincronização acontece ao abrir e durante o uso.
- O GPS do cardio só mede com a tela ligada.
- No iPhone não há vibração. O som do fim do descanso só toca com o app aberto.
- Não consulta preços. O custo do cardápio usa o que você digita.
- Não substitui médico, nutricionista ou profissional de educação física.

## Privacidade

- Cada pessoa só acessa os próprios registros (regras do `firestore.rules`). A exceção é a competição: quem participa vê o apelido, a cor, os dias treinados e as faltas dos outros participantes. As fotos do corpo também são só da dona da conta.
- **Mais → Ajustes → Excluir conta** apaga a conta, os registros e as fotos do servidor e do aparelho. Fica só uma marca com o código interno da conta, sem nome nem e-mail, para impedir que outro celular reenvie os dados.
- Quem administra o projeto Firebase consegue ver os dados pelo painel. Se outras pessoas usarem o seu app, avise.
- A foto do prato, se você ativar, vai para a IA do Google. No plano gratuito, o Google pode usá-la para melhorar os produtos dele, com revisão por pessoas. O app não guarda a foto.
- Ao ler um código de barras, só o número vai para o Open Food Facts. As fotos dos exercícios vêm do GitHub.
