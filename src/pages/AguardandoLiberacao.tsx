import { useAuth } from '@/hooks/useAuth'

export default function AguardandoLiberacao() {
  const { perfil, sair, recarregarPerfil } = useAuth()

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 p-6">
      <h1 className="text-xl font-semibold">Aguardando liberação</h1>
      <p className="text-slate-600">
        {perfil
          ? 'Seu cadastro foi recebido, mas ainda não foi liberado. Peça a um administrador para ativar seu acesso.'
          : 'Não encontramos um perfil para este usuário. Peça a um administrador para verificar seu cadastro.'}
      </p>
      <div className="flex gap-2">
        <button
          onClick={() => void recarregarPerfil()}
          className="rounded bg-teal-700 px-4 py-2 text-white hover:bg-teal-800"
        >
          Já fui liberado
        </button>
        <button
          onClick={() => void sair()}
          className="rounded border border-slate-300 px-4 py-2 hover:bg-slate-100"
        >
          Sair
        </button>
      </div>
    </main>
  )
}
