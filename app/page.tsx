import { VoiceChat } from "@/components/voice-chat";
import { modelName } from "@/lib/ai";

export default function Page() {
  return <VoiceChat modelName={modelName} />;
}
