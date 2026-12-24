/** Indicador de carregamento. O texto também é lido pelo leitor de tela. */
export default function Carregando({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="flex flex-col items-center gap-4 py-14 text-nevoa">
      <span aria-hidden="true" className="h-10 w-10 animate-spin rounded-full border-4 border-cinza-escuro border-t-vermelho" />
      <p className="font-medium">{children}</p>
    </div>
  );
}
