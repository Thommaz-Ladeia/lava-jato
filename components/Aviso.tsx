export default function Aviso({ children, aoTentar }: { children: React.ReactNode; aoTentar?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl bg-vermelho-claro px-4 py-3 font-medium text-vermelho-escuro">
      <p>{children}</p>
      {aoTentar && <button type="button" onClick={aoTentar} className="botao-neutro !bg-white">Tentar de novo</button>}
    </div>
  );
}
