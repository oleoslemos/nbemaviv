import { useState } from 'react'
import { Link } from 'react-router-dom'
import { UserPlus } from 'lucide-react'
import ConviteWhatsApp from '@/components/ConviteWhatsApp'
import FormularioUsuario from '@/components/FormularioUsuario'
import { CabecalhoPagina } from '@/components/ui'
import { criarUsuario, type Convite, type DadosUsuario } from '@/lib/usuarios'

const VAZIO: DadosUsuario = { nome: '', usuario: '', email: '', whatsapp: '', papel: 'representante' }

export default function NovoUsuario() {
  const [convite, setConvite] = useState<Convite | null>(null)
  // Muda a cada "Cadastrar outro" para limpar o formulário.
  const [chave, setChave] = useState(0)

  async function criar(dados: DadosUsuario): Promise<string | null> {
    const resposta = await criarUsuario(dados)
    if (resposta.dados === null) return resposta.erro
    setConvite(resposta.dados)
    return null
  }

  if (convite) {
    return (
      <>
        <CabecalhoPagina titulo="Usuário criado" voltar={{ para: '/usuarios', rotulo: 'Usuários' }} />
        <div className="flex max-w-2xl flex-col gap-4">
          <ConviteWhatsApp convite={convite} />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setConvite(null)
                setChave((c) => c + 1)
              }}
              className="btn-secundario"
            >
              <UserPlus className="size-4" aria-hidden /> Cadastrar outro
            </button>
            <Link to="/usuarios" className="btn-fantasma">
              Voltar para a lista
            </Link>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <CabecalhoPagina
        titulo="Novo usuário"
        voltar={{ para: '/usuarios', rotulo: 'Usuários' }}
        descricao="A pessoa já entra liberada. Depois de salvar, você envia o link pelo WhatsApp para ela criar a própria senha."
      />
      <FormularioUsuario
        key={chave}
        inicial={VAZIO}
        rotuloBotao="Criar e gerar link"
        rotuloEnviando="Criando…"
        onEnviar={criar}
      />
    </>
  )
}
