# Vitrine local dos componentes do chat

Para iniciar a vitrine a partir da raiz do projeto:

```sh
bunx vite --config tools/chat-gallery/vite.config.mjs
```

Abra `http://127.0.0.1:4174/`. A página usa os componentes do projeto com dados de demonstração e não envia mensagens. Os exemplos não estão conectados ao backend do Electron.

Os exemplos marcados como **Proposta** são protótipos isolados da seção Trabalho da IA; eles ainda não alteram o chat. A edição de arquivo usa a biblioteca `@pierre/diffs` já presente no projeto. Os exemplos de Worked for, busca na web e Thinking continuam mostrando os componentes existentes.

As sequências de exploração, plano, tarefas e ferramentas usam o componente Chain of Thought da Prompt Kit, adicionado pelo registro shadcn. Seus dados e ajustes visuais são apenas exemplos da vitrine.

O exemplo **Comando sugerido** usa o Code Block (Clean) da Affect UI para demonstrar uma resposta com comando copiável, separado dos comandos executados pelo agente.

Use o filtro **Para revisar** para ocultar os componentes que já foram refinados, ou **Todos** para voltar a vê-los.
