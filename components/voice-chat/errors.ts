export const ERROR_MESSAGES: Record<string, string> = {
  audio_capture: "Microfone indisponível.",
  language_not_supported: "pt-BR não suportado neste navegador.",
  network: "Problema de rede no reconhecimento de voz.",
  no_speech: "Nenhuma fala detectada. Tente novamente.",
  permission_denied:
    "Permita acesso ao microfone nas configurações do navegador.",
  unknown: "Erro no reconhecimento de voz.",
};

export const chatErrorMessage = (error: Error): string => {
  const msg = error.message;
  if (msg.includes("ollama_offline")) {
    return "Ollama offline. Verifique o servidor em OLLAMA_BASE_URL.";
  }
  if (msg.includes("model_missing")) {
    return "Modelo não encontrado no Ollama. Faça `ollama pull` do modelo configurado.";
  }
  return msg || "Erro na requisição.";
};
