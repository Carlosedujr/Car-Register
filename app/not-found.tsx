import { EmptyState } from "@/components/EmptyState";

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-16 sm:px-6">
      <EmptyState
        icon="car"
        title="Página não encontrada"
        text="O endereço não existe ou o item que você procura não está mais disponível."
        action={{ href: "/", label: "Ir para o Painel" }}
      />
    </div>
  );
}
