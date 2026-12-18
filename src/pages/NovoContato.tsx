import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Aviso, Campo, CabecalhoPagina, Secao } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useFeedback } from '@/hooks/useFeedback'
import { criarContato } from '@/lib/contatos'
import { mascararWhatsapp, somenteDigitos } from '@/lib/formatos'

export default function NovoContato() {
  const { perfil } = useAuth()
  const { avisar } = useFeedback()
  const navegar = useNavigate()
  const [nome, setNome] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [email, setEmail] = useState('')
  const [nascimento, setNascimento] = useState('')
  const [bairro, setBairro] = useState('')
  const [cidade, setCidade] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function salvar(e: FormEvent) {
    e.preventDefault()
    if (!perfil) return
    const nomeLimpo = nome.trim().replace(/\s+/g, ' ')
    const digitos = somenteDigitos(whatsapp)
    if (nomeLimpo.length < 2) return setErro('Informe o nome completo.')
    if (digitos.length < 10 || digitos.length > 11) return setErro('Informe o WhatsApp com DDD, por exemplo (48) 99999-0000.')
    setErro(null)
    setEnviando(true)
    const r = await criarContato(
      { nome: nomeLimpo, whatsapp: digitos, email: email.trim(), data_nascimento: nascimento, bairro, cidade, observacoes },
      perfil.id,
    )
    setEnviando(false)
    if (r.dados === null) return setErro(r.erro)
    avisar('Contato cadastrado.')
    navegar(`/contatos/${r.dados.id}`, { replace: true })
  }

  return (
    <>
      <CabecalhoPagina titulo="Novo contato" descricao="Pré-cadastro do cliente. Depois, registre cada conversa no follow-up." voltar={{ para: '/contatos', rotulo: 'Contatos' }} />
      <form onSubmit={(e) => void salvar(e)} className="flex max-w-2xl flex-col gap-4">
        {erro && <Aviso tom="erro">{erro}</Aviso>}
        <Secao titulo="Dados do cliente">
          <Campo rotulo="Nome completo">
            <input className="campo uppercase" value={nome} onChange={(e) => setNome(e.target.value.toLocaleUpperCase('pt-BR'))} maxLength={120} autoComplete="off" />
          </Campo>
          <Campo rotulo="WhatsApp">
            <input
              className="campo"
              inputMode="tel"
              placeholder="(48) 9 9999-9999"
              value={whatsapp}
              onChange={(e) => setWhatsapp(mascararWhatsapp(e.target.value))}
              autoComplete="off"
            />
          </Campo>
          <Campo rotulo="E-mail (opcional)">
            <input className="campo" type="email" value={email} onChange={(e) => setEmail(e.target.value.trim().toLowerCase())} maxLength={160} autoComplete="off" />
          </Campo>
          <Campo rotulo="Data de nascimento (opcional)">
            <input className="campo" type="date" value={nascimento} onChange={(e) => setNascimento(e.target.value)} />
          </Campo>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Bairro (opcional)">
              <input className="campo" value={bairro} onChange={(e) => setBairro(e.target.value)} maxLength={80} />
            </Campo>
            <Campo rotulo="Cidade (opcional)">
              <input className="campo" value={cidade} onChange={(e) => setCidade(e.target.value)} maxLength={80} />
            </Campo>
          </div>
          <Campo rotulo="Observações (opcional)">
            <textarea className="campo min-h-24" value={observacoes} onChange={(e) => setObservacoes(e.target.value)} maxLength={1000} />
          </Campo>
        </Secao>
        <div className="flex gap-2">
          <button type="button" className="btn-secundario" onClick={() => navegar('/contatos')}>
            Cancelar
          </button>
          <button type="submit" className="btn-primario flex-1 sm:flex-none" disabled={enviando}>
            {enviando ? 'Salvando…' : 'Cadastrar contato'}
          </button>
        </div>
      </form>
    </>
  )
}
