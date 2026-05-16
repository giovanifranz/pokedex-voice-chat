import Image from "next/image";

export const EmptyState = () => (
  <div className="flex h-[60svh] flex-col items-center justify-center text-center">
    <Image
      alt="Pokébola"
      className="mb-4"
      height={48}
      priority
      src="/pokebola.png"
      width={48}
    />

    <p className="text-sm text-muted-foreground">
      Pergunte sobre qualquer Pokémon, tipo ou habilidade.
    </p>
    <p className="text-xs text-muted-foreground mt-2">
      Exemplo: <span className="italic">{`«Conte sobre o Pikachu»`}</span>
    </p>
  </div>
);
