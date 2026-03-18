# Codeflow

Plataforma unificada e colaborativa de Code Review. Aprenda, interaja e aprimore sua base de conhecimento compartilhando trechos de código com a comunidade. 

![Next.js](https://img.shields.io/badge/Next.js-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![Pusher](https://img.shields.io/badge/Pusher-white?style=for-the-badge&logo=pusher)
![Gemini](https://img.shields.io/badge/Google_Gemini-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-black?style=for-the-badge&logo=vercel)

## Funcionalidades
- **Revisão em Tempo Real**: Comente linha a linha e veja respostas de outros desenvolvedores instântaneamente sem recarregar a tela.
- **Análise com IA Automatizada**: Qualquer submissão pode solicitar um relatório inteligente destacando pontos fortes e identificando vulnerabilidades (powered by Gemini Flash).
- **Gamificação e Reputação**: Ganhe badges progressivos (*Novato*, *Revisor*, *Especialista*, *Mentor*) engajando-se na comunidade, recebendo curtidas ou resolvendo revisões.
- **Feed Otimizado**: Busque soluções usando debouncing em tempo real com scroll infinito amparado por cache local.
- **Funcionalidade de Projetos**: Crie projetos privados ou públicos, adicione arquivos, convide membros para o projeto, versionamento de histórico de edições dos arquivos, e integração de comentários de review e análise de IA nativa nos arquivos versionados. 
- **Leaderboard Global**: Mostre sua maestria no rank TOP 50.

---

## Stack Gratuita (Serverless Ecosystem)
Este projeto foi arquitetado 100% voltado aos generosos **Tiers Gratuitos** do paradigma moderno de Web Development:

- **Banco de Dados**: [Neon.tech](https://neon.tech/) (Postgres Serverless Rápido)
- **WebSockets / Mensageria**: [Pusher](https://pusher.com/) (Channels Live-Sync)
- **Inteligência Artificial**: [Google AI Studio](https://aistudio.google.com/) (Gemini 1.5 Flash API)
- **Cache Estável e Limite de Taxa**: [Upstash](https://upstash.com/) (Redis Serverless)
- **Deploy**: [Vercel](https://vercel.com/) (Global Edge Network)

---

## Instalação e Setup

Siga os **6 passos** exatos para rodar localmente sem percalços:

1. **Crie suas Contas**: Garanta que você tem contas registradas gratuitas nos 5 serviços citados na seção acima (e um OAuth app no GitHub).
2. **Preencha as Variáveis de Ambiente**: Copie o mock `.env.example` criando um local `.env` e preencha todas as URIs das suas contas criadas na etapa 1.
3. **Instale as Dependências**:
   ```bash
   npm install
   ```
4. **Migre a Estrutura do Banco SQL**:
   ```bash
   npm run db:migrate
   ```
5. **Povoe o Banco de Dados com Testes (Seed)**:
   ```bash
   npm run db:seed
   ```
6. **Inicie o Servidor de Desenvolvimento**:
   ```bash
   npm run dev
   ```

---

## Arquitetura de Fluxos (Mermaid)

### Interatividade em Tempo Real (Comentários)
```mermaid
sequenceDiagram
    participant User A as Visitante
    participant API as Next.js API (/api/comments)
    participant Redis as Banco (Prisma)
    participant Pusher as Pusher Channel (WSS)
    participant User B as Submissor Ativo

    User A->>API: 1. Dispara Submissão de Comentário
    API->>Redis: 2. Grava no Postgres
    API->>Pusher: 3. Dispara evento (`comment:new`) 
    API-->>User A: 4. Otimisticamente acoplado na UI
    Pusher-->>User B: 5. Transmissão imediata (Pusher Broadcast)
```

### Inteligência Artificial Rate-Limited
```mermaid
sequenceDiagram
    participant User as Revisor
    participant API as Route (/api/ai/analyze)
    participant Limit as Upstash (Redis)
    participant Gemini as Google Generative AI
    participant DB as Neon.tech (Prisma)
    participant Client as React (Realtime Provider)

    User->>API: 1. Clicar no botão 'Analisar'
    API->>Limit: 2. Avalia Rate Limit (Token Bucket)
    Limit-->>API: 3. PassOrFail
    API->>Gemini: 4. Prompt customizado com Code String
    Gemini-->>API: 5. Payload de Análise Extensa (Markdown)
    API->>DB: 6. Cache da resposta na tabela da Submission
    API->>Client: 7. BroadCast Serverless (ai:ready)
```

---

## Decisões Técnicas de Projeto

- **Por que Pusher e não Servidor de WebSocket Próprio (`ws/Socket.io`)?**
  Ao hospedar nossa Node runtime na Vercel (onde ambientes atuam em escopos efêmeros serverless), nós perdemos o princípio de statefulness essencial para manter pools prolongadas de WebSockets abertas de maneira síncrona. O Pusher unifica e agrupa eventos desobrigando o Next.js de ficar preso com descargas em idle.
  
- **Por que Gemini?**
  O generoso Tier Gratuito diário (frequentemente até 15 tokens/segundos por request) ultrapassa massivamente a flexibilidade da OpenAI. Somado a eficiência de velocidade do Flash 1.5, o Gemini refina prompts volumosos de códigos instantaneamente via Edge.
  
- **Por que Paginação por Scroll Infinito via Cursor?**
  `Offset Pagination` degrada o desempenho do banco para registros imensos. Cursor-bases (retornando sempre um marcador `id` a partir do último array local) previne desordem de IDs nos caches efêmeros para o caso de exclusões e aumenta a assertividade das indexações Postgres em Feed.
  
- **Por que Shiki Server-Side renderizado linha a linha nativamente e não Client-only?**
  A biblioteca Highlight/Prisma injeta DOM pesada nos terminais do cliente que muitas vezes dessincronizam eventos interativos do framework. Utilizando os Tokens abstratos do Shiki **antes de virar DOM no NextJS Core Server**, nós renderizamos estaticamente o código em blocos `<pre>` limpos e altamente mapeados nativos no próprio React Tree Server-side Component, minimizando o bundle de javascript transferido.
