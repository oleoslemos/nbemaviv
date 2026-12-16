import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ConviteWhatsApp from '@/components/ConviteWhatsApp'
import { useAuth } from '@/hooks/useAuth'
import { mascararWhatsapp } from '@/lib/formatos'
import { supabase } from '@/lib/supabase'
import { definirAtivo, gerarNovoLink, type Convite } from '@/lib/usuarios'
import { COLUNAS_PERFIL, ROTULO_PAPEL, type Perfil } from '@/types'

export default function Usuarios() {
  const { perfil: eu } = useAuth()
  const [usuarios, setUsuarios] = useState<Perfil[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [convite, setConvite] = useState<Convite | null>(null)
  const [mostrarDesativados, setMostrarDesativados] = useState(false)

  const carregar = useCallback(async () => {
    const { data, error } = await supabase
      .from('bemaviv_perfis')
      .select(COLUNAS_PERFIL)
      .order('ativo', { ascending: false })
      .order('nome', { ascending: true })
    if (error) setErro('Não foi possível carregar os usuários.')
    else setUsuarios(data as Perfil[])
  }, [])

  useEffect(() => {
    void carregar()
  }, [carregar])

  async function alternarAtivo(u: Perfil) {
    if (u.ativo && !window.confirm(`Desativar ${u.nome}? A pessoa perde o acesso ao sistema.`)) return
    setErro(null)
    setOcupado(u.id)
    const resposta = await definirAtivo(u.id, !u.ativo)
    if (resposta.dados === null) setErro(resposta.erro)
    else setUsuarios((lista) => lista?.map((x) => (x.id === u.id ? { ...x, ativo: !u.ativo } : x)) ?? null)
    setOcupado(null)
  }

  async function novoLink(id: string) {
    setErro(null)
    setConvite(null)
    setOcupado(id)
    const resposta = await gerarNovoLink(id)
    if (resposta.dados === null) setErro(resposta.erro)
    else setConvite(resposta.dados)
    setOcupado(null)
  }

  if (!usuarios && !erro) return <p className="text-slate-500">Carregando…</p>

  const ativos = usuarios?.filter((u) => u.ativo).length ?? 0
  const desativados = (usuarios?.length ?? 0) - ativos
  const visiveis = usuarios?.filter((u) => u.ativo || mostrarDesativados) ?? []

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Usuários</h1>
          <p className="text-sm text-slate-600">
            {ativos} {ativos === 1 ? 'usuário ativo' : 'usuários ativos'}.
            {desativados > 0 && (
              <>
                {' '}
                <button
                  type="button"
                  onClick={() => setMostrarDesativados((v) => !v)}
                  className="text-teal-800 underline"
                >
                  {mostrarDesativados ? 'Ocultar desativados' : `Mostrar desativados (${desativados})`}
                </button>
              </>
            )}
          </p>
        </div>
        <Link
          to="/usuarios/novo"
          className="rounded bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          Novo usuário
        </Link>
      </div>

      {erro && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{erro}</p>}
      {convite && <ConviteWhatsApp convite={convite} onFechar={() => setConvite(null)} />}

      <ul className="flex flex-col gap-3">
        {visiveis.map((u) => {
          const ehEu = u.id === eu?.id
          const contato = [u.usuario && `@${u.usuario}`, u.email, u.whatsapp && mascararWhatsapp(u.whatsapp)]
            .filter(Boolean)
            .join(' · ')
          return (
            <li
              key={u.id}
              className={`rounded border p-3 ${u.ativo ? 'border-slate-200 bg-white' : 'border-slate-200 bg-slate-100'}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium">
                    {u.nome} {ehEu && <span className="text-xs text-slate-500">(você)</span>}
                  </p>
                  <p className="text-sm text-slate-600">{contato || 'Sem dados de contato'}</p>
                </div>
                <span
                  className={`rounded px-2 py-0.5 text-xs ${u.ativo ? 'bg-teal-50 text-teal-800' : 'bg-slate-300 text-slate-700'}`}
                >
                  {u.ativo ? ROTULO_PAPEL[u.papel] : 'Desativado'}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
                <Link to={`/usuarios/${u.id}/editar`} className="text-teal-800 underline">
                  Editar
                </Link>
                {u.ativo && u.usuario && u.whatsapp && (
                  <button
                    type="button"
                    disabled={ocupado === u.id}
                    onClick={() => void novoLink(u.id)}
                    className="text-teal-800 underline disabled:opacity-60"
                  >
                    {ocupado === u.id ? 'Gerando…' : 'Novo link'}
                  </button>
                )}
                {!ehEu && (
                  <button
                    type="button"
                    disabled={ocupado === u.id}
                    onClick={() => void alternarAtivo(u)}
                    className={`underline disabled:opacity-60 ${u.ativo ? 'text-red-700' : 'text-teal-800'}`}
                  >
                    {u.ativo ? 'Desativar' : 'Reativar'}
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
