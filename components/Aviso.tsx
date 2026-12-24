export default function Aviso({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-lg bg-[#FBE0E2] px-4 py-3 font-medium text-[#8A1823]">
      {children}
    </p>
  );
}
