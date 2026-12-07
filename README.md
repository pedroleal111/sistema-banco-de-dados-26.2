# sistema-banco-de-dados-26.2
Github copilot - comando: me dê o passo a passo detalhado pra começar a trabalhar com código compartilhado no github em um projeto da faculdade, com 2 amigos. resposta: 
"A forma mais simples para vocês três é usar **um repositório compartilhado**: uma pessoa cria o repositório, convida os outros dois e cada um trabalha em uma branch. Depois, as mudanças entram na branch principal (`main`) por meio de *pull requests*. O Git guarda o histórico das mudanças; o GitHub hospeda o repositório e oferece ferramentas para revisão e colaboração. [Sobre o Git](https://docs.github.com/en/get-started/using-git/about-git) · [GitHub flow](https://docs.github.com/en/get-started/using-github/github-flow)


## 1. Preparem as contas e os computadores

1. Cada integrante deve ter uma conta no GitHub e verificar o endereço de e-mail.
2. Instalem o **Git** nos computadores ou usem o **GitHub Desktop**, que inclui o Git e oferece uma interface gráfica. [Configurar o Git](https://docs.github.com/en/get-started/git-basics/set-up-git) · [Começar com GitHub Desktop](https://docs.github.com/en/desktop/overview/getting-started-with-github-desktop)
3. Se usarem o terminal, cada pessoa configura sua identificação uma vez:

```bash
git config --global user.name "Seu Nome"
git config --global user.email "seu-email"
```

Use o e-mail associado à sua conta do GitHub — ou o endereço `noreply` fornecido pelo GitHub, se preferir não exibir seu e-mail pessoal nos commits.

## 2. Criem o repositório do projeto

Uma pessoa do grupo — por exemplo, quem ficará responsável por criar o projeto no GitHub — faz o seguinte:

1. No GitHub, clique em **New repository**.
2. Dê um nome claro ao repositório, como `sistema-biblioteca-faculdade`.
3. Escolha **Private** se quiserem que o código fique visível apenas para o grupo; escolham **Public** se quiserem que qualquer pessoa possa vê-lo.
4. Marque **Add a README file**. Se fizer sentido para a linguagem escolhida, adicionem também um `.gitignore` adequado.
5. Clique em **Create repository**. Um repositório reúne os arquivos do projeto e o histórico de versões. [Criar um repositório](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-new-repository)

No README, vale registrar o objetivo do projeto, como executá-lo e quem são os integrantes.

## 3. Convidem os outros dois integrantes

No repositório:

1. Abram **Settings**.
2. Procurem **Collaborators** ou **Collaborators and teams**.
3. Escolham **Add people** e procurem cada amigo pelo nome de usuário ou e-mail do GitHub.
4. Enviem os convites. Cada amigo precisa aceitá-los.

Assim, todos trabalham no mesmo repositório. Para um projeto de vocês, normalmente não é necessário criar *forks*.

## 4. Cada pessoa baixa o projeto para o próprio computador

No GitHub, abram a página do repositório, cliquem em **Code**, copiem a URL HTTPS e, no terminal, executem:

```bash
git clone https://github.com/USUARIO/NOME-DO-REPOSITORIO.git
cd NOME-DO-REPOSITORIO
```

Substituam a URL pelo endereço real do repositório. O `clone` cria uma cópia local que inclui os arquivos e o histórico. [Clonar um repositório](https://docs.github.com/en/repositories/creating-and-managing-repositories/cloning-a-repository)

## 5. Combinem como dividir o trabalho

Antes de programar, decidam tarefas pequenas, por exemplo:

- Pessoa 1: tela de cadastro.
- Pessoa 2: banco de dados.
- Pessoa 3: testes e documentação.

Vocês podem registrar as tarefas como **Issues** no repositório. Combinem também alguns padrões: nomes de branches, formato das mensagens de commit e quem revisa as mudanças. Tentem manter cada tarefa em uma branch própria e evitar que várias pessoas alterem as mesmas partes ao mesmo tempo.

## 6. Para cada tarefa, criem uma branch

Antes de começar uma tarefa, cada pessoa atualiza a branch principal e cria uma branch nova:

```bash
git switch main
git pull origin main
git switch -c feat/tela-cadastro
```

Troquem `feat/tela-cadastro` por um nome relacionado à tarefa, como `fix/erro-login` ou `docs/guia-instalacao`. A branch separa o trabalho em andamento do código principal.

## 7. Salvem e publiquem as mudanças

Depois de editar e testar os arquivos:

```bash
git status
git add .
git commit -m "Adiciona tela de cadastro"
git push -u origin feat/tela-cadastro
```

- `git status` mostra o que mudou.
- `git add .` prepara as mudanças para serem registradas. Se quiserem, podem adicionar arquivos específicos em vez de todos.
- `git commit` salva um conjunto de mudanças no histórico, com uma mensagem que explica o que foi feito.
- `git push` envia a branch para o GitHub.

Prefiram mensagens curtas e descritivas, como `Corrige validação do formulário`.

## 8. Abram um pull request e revisem o código

Depois do `push`:

1. Abram o repositório no GitHub. Normalmente aparecerá a opção **Compare & pull request**; se não, abram **Pull requests** e cliquem em **New pull request**.
2. Confiram que a base é `main` e a branch de comparação é a branch da tarefa.
3. Escrevam o que foi alterado e como testaram.
4. Peçam para um dos amigos revisar o código.
5. O revisor pode comentar, pedir ajustes ou aprovar.
6. Depois da revisão e dos testes, cliquem em **Merge pull request**.

Um *pull request* permite discutir e revisar as mudanças antes de incorporá-las à branch principal. Esse ciclo — criar branch, fazer commits, abrir PR, revisar e integrar — é o fluxo recomendado pelo [GitHub flow](https://docs.github.com/en/get-started/using-github/github-flow).

## 9. Comecem a próxima tarefa com o código atualizado

Depois que uma tarefa for integrada, atualizem a cópia local antes de começar outra:

```bash
git switch main
git pull origin main
git switch -c feat/proxima-tarefa
```

Assim, todos começam a próxima tarefa com as mudanças mais recentes.

## 10. Se aparecer um conflito

Conflitos podem acontecer quando duas pessoas mudam a mesma parte de um arquivo. Quando isso ocorrer:

1. Atualizem a branch de trabalho com as mudanças mais recentes de `main`.
2. Abram o arquivo indicado pelo Git e decidam quais alterações devem permanecer.
3. Removam os marcadores de conflito (`<<<<<<<`, `=======` e `>>>>>>>`).
4. Testem o projeto.
5. Registrem a resolução e enviem a branch:

```bash
git add .
git commit -m "Resolve conflito na tela de cadastro"
git push
```

## Cuidados importantes

- **Não enviem senhas, tokens ou chaves de API** para o repositório. Mantenham esses valores fora do código e adicionem arquivos locais de configuração, como `.env`, ao `.gitignore`.
- Façam commits pequenos e frequentes; isso facilita entender e reverter mudanças.
- Se o projeto for de grupo, conversem antes de alterar arquivos importantes ou reorganizar pastas.
- Para começar com menos atrito, podem usar o GitHub Desktop no lugar dos comandos; os conceitos de branch, commit, push e pull request continuam os mesmos. [Conectar-se ao GitHub](https://docs.github.com/en/get-started/using-github/connecting-to-github)"
