# Pokédex Voice

Assistente de Pokédex por voz em português brasileiro. Pergunte sobre qualquer Pokémon, tipo ou habilidade falando — a aplicação transcreve sua fala, consulta a [PokeAPI](https://pokeapi.co/) através de um LLM local (Ollama) e responde por escrito **e** em áudio.

[![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38BDF8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![AI SDK](https://img.shields.io/badge/AI%20SDK-6-FF6F00)](https://sdk.vercel.ai/)
![License](https://img.shields.io/badge/license-MIT-green.svg)

---

## Sobre o projeto

A **Pokédex Voice** é uma interface conversacional onde o usuário fala (ou digita) perguntas como _"Conte sobre o Pikachu"_, _"Quais ataques o Charizard aprende até o nível 50?"_ ou _"Quais as fraquezas do tipo água?"_ e recebe respostas curtas, adequadas para leitura por voz.

A transcrição é feita **diretamente no navegador** usando a [Web Speech API](https://developer.mozilla.org/docs/Web/API/Web_Speech_API) — sem servidor de transcrição. O motor de raciocínio é um modelo Ollama auto-hospedado (default `llama3.1:8b`) que tem acesso a ferramentas para consultar a PokeAPI em tempo real.

![Pokédex Voice em uso](assets/image.png)

> ⚠️ **Use o Google Chrome.** A `SpeechRecognition` é uma API nativa do navegador e **não funciona no Firefox**. Veja [Compatibilidade](#compatibilidade-de-navegador) e a [alternativa com Whisper](#alternativa-whisper).

## Funcionalidades

- 🎙️ **Entrada por voz em pt-BR** com transcrição em tempo real (resultados interim).
- 🔊 **Resposta falada** via `SpeechSynthesisUtterance` (lang=pt-BR).
- ⌨️ **Fallback por texto** — caixa de entrada e Enter para enviar quando voz não estiver disponível.
- 🧠 **LLM local via Ollama** com respostas em streaming (AI SDK 6).
- 🛠️ **5 ferramentas de Pokédex** invocadas automaticamente pelo modelo ([lib/tools.ts](lib/tools.ts)):
  - `get_pokemon` — tipos, altura, peso, habilidades, stats base
  - `get_pokemon_species` — descrição, geração, habitat, cor, lendário/mítico
  - `get_pokemon_moves` — golpes aprendidos por nível em uma versão dos jogos
  - `get_type` — fraquezas, resistências e imunidades de um tipo
  - `get_ability` — efeito de uma habilidade
- 🎛️ **Indicadores de estado** — _Ouvindo… / Pensando… / Falando…_
- 🚨 **Tratamento de erros** — microfone negado, sem fala detectada, Ollama offline, modelo não encontrado, problemas de rede.
- 🌗 **Tema claro/escuro** via `next-themes`.
- 🎨 **UI** com shadcn/ui (Radix + Tailwind 4) e ícones [lucide-react](https://lucide.dev/).
- 📋 **Ações por mensagem** — copiar texto e ouvir novamente (TTS coordenado com auto-speak).

## Stack

| Camada    | Tecnologia                                   |
| --------- | -------------------------------------------- |
| Framework | Next.js 16 (App Router + Turbopack)          |
| UI        | React 19, shadcn/ui, Radix, Tailwind CSS 4   |
| Linguagem | TypeScript 5.9                               |
| AI        | AI SDK 6 + `ollama-ai-provider-v2`           |
| Pokémon   | `pokenode-ts` (PokeAPI)                      |
| Voz       | Web Speech API (`SpeechRecognition` nativa)  |
| Testes    | Vitest, Testing Library, Playwright          |
| Lint/Fmt  | Ultracite (oxlint + oxfmt), ESLint, Prettier |

## Pré-requisitos

- **Node.js 20+**
- **pnpm**
- **[Ollama](https://ollama.com/)** rodando local ou remoto, com um modelo **que suporte tool calling** baixado: `ollama pull llama3.1:8b`.
  Veja [modelos com suporte a tools](https://ollama.com/search?c=tools) — `llama3.1`, `qwen2.5`, `mistral-nemo`, `firefunction-v2` funcionam. Modelos sem suporte (ex.: `qwen2.5-coder`, `codellama`, `deepseek-coder`) **não chamam as ferramentas da Pokédex** e respostas ficam sem dados.
- **Google Chrome** (recomendado) ou Edge / Safari — Firefox não suporta `SpeechRecognition`.

## Como rodar

```bash
pnpm install

# crie um .env.local com a URL do seu Ollama
echo "OLLAMA_BASE_URL=http://localhost:11434" > .env.local
echo "OLLAMA_MODEL=llama3.1:8b" >> .env.local

pnpm dev
```

Abra **`http://localhost:3000` no Google Chrome** (a aplicação foi testada nessa plataforma porque depende da Web Speech API nativa).

Permita o acesso ao microfone na primeira vez que clicar no botão de voz.

### Variáveis de ambiente

Validadas em tempo de execução por `@t3-oss/env-nextjs` em [lib/env.ts](lib/env.ts):

| Variável          | Default                     | Descrição                                |
| ----------------- | --------------------------- | ---------------------------------------- |
| `OLLAMA_BASE_URL` | `http://192.168.3.67:11434` | URL base do servidor Ollama              |
| `OLLAMA_MODEL`    | `llama3.1:8b`               | Modelo Ollama usado para gerar respostas |

## Compatibilidade de navegador

| Navegador     | Reconhecimento de voz | Síntese de voz |
| ------------- | --------------------- | -------------- |
| Chrome / Edge | ✅                    | ✅             |
| Safari        | ✅ (prefixo webkit)   | ✅             |
| Firefox       | ❌                    | ✅             |

Quando `SpeechRecognition` não está disponível, o app degrada para entrada de texto e exibe o aviso: _"Reconhecimento de voz não suportado neste navegador. Use Chrome ou Safari."_

## Alternativa: Whisper

A dependência da Web Speech API é o que limita o suporte a navegadores. Para rodar em **qualquer browser** (incluindo Firefox), uma alternativa é mover a transcrição para o servidor usando **Whisper**:

- **Transcrição (STT)** — [OpenAI Whisper API](https://platform.openai.com/docs/guides/speech-to-text) ou [`whisper.cpp`](https://github.com/ggerganov/whisper.cpp) self-hosted. Grave o áudio no client com `MediaRecorder` e envie o blob para uma route handler que retorna o texto.
- **Síntese (TTS)** — substituir `SpeechSynthesisUtterance` por um serviço como [ElevenLabs](https://elevenlabs.io/), [Google Cloud TTS](https://cloud.google.com/text-to-speech) ou [Piper](https://github.com/rhasspy/piper) (self-hosted).

**Trade-off:** elimina a restrição de navegador, mas adiciona latência de rede, custo de API e infraestrutura adicional.

## Scripts

```bash
pnpm dev          # servidor de dev (Turbopack)
pnpm build        # build de produção
pnpm start        # roda o build
pnpm lint         # ESLint
pnpm typecheck    # tsc --noEmit
pnpm format       # Prettier
pnpm check        # ultracite check
pnpm fix          # ultracite fix (autofix)
pnpm test         # Vitest (uma vez)
pnpm test:watch   # Vitest em watch
```

## Estrutura

```text
app/
  api/chat/route.ts       # endpoint streaming do chat
  layout.tsx              # layout raiz + theme provider
  page.tsx                # entrada — renderiza VoiceChat
assets/
  image.png               # screenshot usado no README
components/
  theme-provider.tsx      # provider de tema + hotkey "d"
  voice-chat/             # UI do chat modularizada
    index.tsx             # orquestrador (boundary "use client")
    chat-header.tsx       # header com nome do modelo
    message-list.tsx      # lista de mensagens + auto-scroll
    user-message.tsx      # bubble do usuário
    assistant-message.tsx # avatar + texto + ações
    assistant-actions.tsx # botões Copiar / Ouvir
    chat-composer.tsx     # form com textarea + mic + submit
    empty-state.tsx       # placeholder da pokébola
    status-line.tsx       # "Ouvindo… / Pensando… / Falando…"
    error-banner.tsx      # banner de erro
    icon-button.tsx       # botão redondo reutilizável
    errors.ts             # mensagens de erro pt-BR
  ui/                     # primitivas shadcn/ui
hooks/
  use-auto-scroll.ts         # ref + scrollTo on deps change
  use-chat-composer.ts       # input/submit/mic/recognition combinados
  use-speech-recognition.ts  # wrapper da Web Speech API
  use-speech-synthesis.ts    # wrapper de TTS
  use-voice-chat.ts          # estado do chat + speak() coordenado
  __tests__/helpers/         # mocks de SpeechRecognition/Synthesis
lib/
  ai.ts                   # cliente Ollama + system prompt
  env.ts                  # validação de env vars
  messages.ts             # getMessageText / getToolParts (UIMessage)
  pokeapi.ts              # cliente PokeAPI (pokenode-ts)
  tools.ts                # 5 tools expostas ao LLM
  utils.ts                # cn() (tailwind-merge + clsx)
types/
  speech.d.ts             # tipagem da Web Speech API
```

## Arquitetura do chat

`VoiceChat` é o único componente com a diretiva `"use client"` — filhos herdam pelo bundler. Estado dividido para minimizar re-renders ([rerender-defer-reads](https://github.com/vercel/next.js)):

- `useVoiceChat` — mensagens, status do streaming, auto-speak por sentença, `speak(text)` para repetir uma mensagem.
- `useChatComposer` — input local + recognition; isola keystrokes do `MessageList`.
- `useAutoScroll(deps)` — scroll suave para o fim quando deps mudam.

## Testes

```bash
pnpm test
```

Cobre os hooks de UI (`use-auto-scroll`, `use-chat-composer`), helpers de mensagens, e os hooks de Web Speech (`use-speech-recognition`, `use-speech-synthesis`, `use-voice-chat`). Mocks em [hooks/\_\_tests\_\_/helpers/](hooks/__tests__/helpers/).
