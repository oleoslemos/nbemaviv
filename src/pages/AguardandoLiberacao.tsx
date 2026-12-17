import { LogOut, RefreshCw } from 'lucide-react'
import TelaAcesso from '@/components/TelaAcesso'
import { Aviso } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'

export default function AguardandoLiberacao() {
  const { perfil, sair, recarregarPerfil } = useAuth()

  return (
    <TelaAcesso titulo="Aguardando liberação">
      <div className="flex flex-col gap-4">
        <Aviso tom="atencao">
          {perfil
            ? 'Seu cadastro foi recebido, mas ainda não foi liberado. Peça a um administrador para ativar seu acesso.'
            : 'Não encontramos um perfil para este usuário. Peça a um administrador para verificar seu cadastro.'}
        </Aviso>
        <button type="button" onClick={() => void recarregarPerfil()} className="btn-primario">
          <RefreshCw className="size-4" aria-hidden /> Já fui liberado
        </button>
        <button type="button" onClick={() => void sair()} className="btn-secundario">
          <LogOut className="size-4" aria-hidden /> Sair
        </button>
      </div>
    </TelaAcesso>
  )
}
