import React, { useEffect, useMemo, useRef, useState } from "react";
import { MessageCircle, Mic, MicOff, Send, Volume2, X } from "lucide-react";

function respostaDoAvatar(texto, realidades = [], proxima = 1) {
  const pergunta = texto.toLowerCase().trim();
  const realidadeAtual = realidades.find((item) => item.status === "ativa") || realidades[0];
  const nomeAtual = realidadeAtual?.nome || "a próxima realidade";

  if (/^(oi|olá|ola|hey|bom dia|boa tarde|boa noite)/i.test(pergunta)) {
    return "Eu estou aqui. O corredor está estável por enquanto. O que você quer investigar?";
  }
  if (pergunta.includes("quem é você") || pergunta.includes("quem voce") || pergunta.includes("seu nome")) {
    return "Sou o guardião da Caixa Dark Matter. Não tenho todas as respostas, mas reconheço as portas antes que elas reconheçam você.";
  }
  if (pergunta.includes("andar") || pergunta.includes("caminh") || pergunta.includes("moviment")) {
    return "Eu já estou caminhando. Cada passo mede a distância entre a memória e a anomalia. Você pode orbitar a câmera e observar meu trajeto.";
  }
  if (pergunta.includes("porta") || pergunta.includes("fase") || pergunta.includes("realidade")) {
    return `A próxima abertura é a porta ${String(proxima).padStart(3, "0")}. A coordenada mais próxima que consigo sentir é ${nomeAtual}. Escolha com cuidado: algumas portas aprendem o caminho de volta.`;
  }
  if (pergunta.includes("anomalia") || pergunta.includes("perigo") || pergunta.includes("medo")) {
    return "A anomalia não é apenas um lugar. É uma resposta que chegou antes da pergunta. Mantenha o foco nos sinais ciano e não atravesse uma porta instável sem registrar o que viu.";
  }
  if (pergunta.includes("mapa") || pergunta.includes("caminho") || pergunta.includes("onde")) {
    return "O mapa encadeia as realidades por dependências. Quando uma porta se ilumina em ciano, a sequência está respondendo ao seu progresso.";
  }
  if (pergunta.includes("ajuda") || pergunta.includes("fazer") || pergunta.includes("dica")) {
    return "Observe as mudanças de luz, registre cada divergência e converse comigo antes de abrir uma porta bloqueada. O corredor costuma avisar uma vez.";
  }
  return "Eu ouvi você. Ainda estou traduzindo essa frequência. Tente perguntar sobre o corredor, as portas, as anomalias ou o mapa.";
}

export default function AvatarConversa({ realidades, proxima }) {
  const [aberto, setAberto] = useState(false);
  const [entrada, setEntrada] = useState("");
  const [ouvindo, setOuvindo] = useState(false);
  const [mensagens, setMensagens] = useState([
    { id: "welcome", autor: "avatar", texto: "A conexão foi estabelecida. Pode falar comigo." },
  ]);
  const listaRef = useRef(null);
  const reconhecimentoRef = useRef(null);

  const suportaFala = useMemo(() => {
    if (typeof window === "undefined") return false;
    const browserWindow = /** @type {any} */ (window);
    return Boolean(browserWindow.SpeechRecognition || browserWindow.webkitSpeechRecognition);
  }, []);

  useEffect(() => {
    listaRef.current?.scrollTo({ top: listaRef.current.scrollHeight, behavior: "smooth" });
  }, [mensagens, aberto]);

  useEffect(() => () => reconhecimentoRef.current?.stop?.(), []);

  const falar = (texto) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(texto);
    utterance.lang = "pt-BR";
    utterance.rate = 0.93;
    utterance.pitch = 0.82;
    window.speechSynthesis.speak(utterance);
  };

  const enviar = (valor = entrada) => {
    const texto = valor.trim();
    if (!texto) return;
    const resposta = respostaDoAvatar(texto, realidades, proxima);
    setMensagens((anteriores) => [
      ...anteriores,
      { id: `${Date.now()}-user`, autor: "usuario", texto },
      { id: `${Date.now()}-avatar`, autor: "avatar", texto: resposta },
    ]);
    setEntrada("");
    falar(resposta);
  };

  const iniciarEscuta = () => {
    if (!suportaFala || ouvindo) return;
    const browserWindow = /** @type {any} */ (window);
    const SpeechRecognition = browserWindow.SpeechRecognition || browserWindow.webkitSpeechRecognition;
    const reconhecimento = new SpeechRecognition();
    reconhecimento.lang = "pt-BR";
    reconhecimento.interimResults = false;
    reconhecimento.continuous = false;
    reconhecimento.onstart = () => setOuvindo(true);
    reconhecimento.onresult = (evento) => {
      const texto = evento.results?.[0]?.[0]?.transcript || "";
      setEntrada(texto);
      enviar(texto);
    };
    reconhecimento.onerror = () => setOuvindo(false);
    reconhecimento.onend = () => setOuvindo(false);
    reconhecimentoRef.current = reconhecimento;
    reconhecimento.start();
  };

  return (
    <div className="absolute right-5 top-28 z-30 w-[min(360px,calc(100vw-2.5rem))] md:right-8 md:top-24">
      {!aberto ? (
        <button
          type="button"
          onClick={() => setAberto(true)}
          className="ml-auto flex items-center gap-2 border border-[#00e1ff]/45 bg-[#071117]/80 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#8feeff] shadow-lg backdrop-blur transition-colors hover:border-[#00e1ff] hover:bg-[#0b1e27]"
        >
          <MessageCircle className="h-3.5 w-3.5" /> Conversar com o avatar
        </button>
      ) : (
        <section className="overflow-hidden border border-[#00e1ff]/40 bg-[#050b10]/90 shadow-2xl backdrop-blur-xl">
          <header className="flex items-center justify-between border-b border-white/10 px-3 py-2.5">
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.24em] text-[#00e1ff]">Canal de consciência</p>
              <p className="mt-0.5 text-[11px] text-slate-300">Avatar do corredor · resposta local</p>
            </div>
            <button type="button" onClick={() => setAberto(false)} className="text-slate-500 transition-colors hover:text-white" aria-label="Fechar conversa">
              <X className="h-4 w-4" />
            </button>
          </header>
          <div ref={listaRef} className="max-h-56 space-y-2 overflow-y-auto p-3">
            {mensagens.map((mensagem) => (
              <div key={mensagem.id} className={mensagem.autor === "usuario" ? "ml-8 text-right" : "mr-5"}>
                <span className="font-mono text-[8px] uppercase tracking-[0.18em] text-slate-500">
                  {mensagem.autor === "usuario" ? "você" : "avatar"}
                </span>
                <p className={mensagem.autor === "usuario" ? "mt-1 border border-[#f5ab3d]/25 bg-[#f5ab3d]/10 px-2.5 py-2 text-left text-[11px] leading-relaxed text-[#f7d5a0]" : "mt-1 border border-[#00e1ff]/20 bg-[#00e1ff]/5 px-2.5 py-2 text-[11px] leading-relaxed text-slate-200"}>
                  {mensagem.texto}
                </p>
              </div>
            ))}
          </div>
          <form onSubmit={(evento) => { evento.preventDefault(); enviar(); }} className="flex items-center gap-1.5 border-t border-white/10 p-2">
            <input
              value={entrada}
              onChange={(evento) => setEntrada(evento.target.value)}
              placeholder={ouvindo ? "ouvindo..." : "fale com o avatar"}
              className="min-w-0 flex-1 bg-transparent px-1.5 py-2 text-[11px] text-white outline-none placeholder:text-slate-600"
              aria-label="Mensagem para o avatar"
            />
            {suportaFala && (
              <button type="button" onClick={iniciarEscuta} className={`p-2 transition-colors ${ouvindo ? "text-[#f5ab3d]" : "text-slate-500 hover:text-[#00e1ff]"}`} aria-label={ouvindo ? "Parar microfone" : "Falar com o avatar"}>
                {ouvindo ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              </button>
            )}
            <button type="submit" className="p-2 text-[#00e1ff] transition-colors hover:text-white" aria-label="Enviar mensagem">
              <Send className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={() => falar(mensagens[mensagens.length - 1]?.texto || "")} className="p-2 text-slate-500 transition-colors hover:text-[#00e1ff]" aria-label="Ouvir última resposta">
              <Volume2 className="h-3.5 w-3.5" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
