import { useState } from 'react'
import { Link } from 'react-router-dom'
import ConviteWhatsApp from '@/components/ConviteWhatsApp'
import FormularioUsuario from '@/components/FormularioUsuario'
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
      <section className="flex max-w-lg flex-col gap-4">
        <h1 className="text-xl font-semibold">Usuário criado</h1>
        <ConviteWhatsApp convite={convite} />
        <div className="flex gap-4 text-sm">
          <button
            type="button"
            onClick={() => {
              setConvite(null)
              setChave((c) => c + 1)
            }}
            className="text-teal-800 underline"
          >
            Cadastrar outro
          </button>
          <Link to="/usuarios" className="text-teal-800 underline">
            Voltar para a lista
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="flex max-w-lg flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold">Novo usuário</h1>
        <p className="text-sm text-slate-600">
          A pessoa já entra liberada. Depois de salvar, você envia o link para ela criar a própria senha pelo
          WhatsApp.
        </p>
      </div>
      <FormularioUsuario
        key={chave}
        inicial={VAZIO}
        rotuloBotao="Criar e gerar link"
        rotuloEnviando="Criando…"
        onEnviar={criar}
      />
    </section>
  )
}
