import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Link2, Mail, MessageCircle, Pencil, Search, UserCheck, UserPlus, UserX, Users } from 'lucide-react'
import ConviteWhatsApp from '@/components/ConviteWhatsApp'
import { Avatar, Aviso, CabecalhoPagina, EstadoVazio, Esqueleto } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useFeedback } from '@/hooks/useFeedback'
import { mascararWhatsapp, semAcento } from '@/lib/formatos'
import { supabase } from '@/lib/supabase'
import { definirAtivo, gerarNovoLink, type Convite } from '@/lib/usuarios'
import { COLUNAS_PERFIL, ROTULO_PAPEL, type Papel, type Perfil } from '@/types'

const SELO_PAPEL: Record<Papel, string> = {
  administrador: 'bg-marca-100 text-marca-800',
  distribuidor: 'bg-verde-100 text-verde-800',
  representante: 'bg-tinta-100 text-tinta-700',
}

export default function Usuarios() {
  const { perfil: eu } = useAuth()
  const { avisar, confirmar } = useFeedback()
  const [usuarios, setUsuarios] = useState<Perfil[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [convite, setConvite] = useState<Convite | null>(null)
  const [mostrarDesativados, setMostrarDesativados] = useState(false)
  const [busca, setBusca] = useState('')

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
    if (u.ativo) {
      const ok = await confirmar({
        titulo: `Desativar ${u.nome}?`,
        mensagem: 'A pessoa perde o acesso ao sistema. Você pode reativar quando quiser.',
        confirmar: 'Desativar',
        perigo: true,
      })
      if (!ok) return
    }
    setErro(null)
    setOcupado(u.id)
    const resposta = await definirAtivo(u.id, !u.ativo)
    if (resposta.dados === null) setErro(resposta.erro)
    else {
      setUsuarios((lista) => lista?.map((x) => (x.id === u.id ? { ...x, ativo: !u.ativo } : x)) ?? null)
      avisar(u.ativo ? 'Usuário desativado.' : 'Usuário reativado.')
    }
    setOcupado(null)
  }

  async function novoLink(id: string) {
    setErro(null)
    setConvite(null)
    setOcupado(id)
    const resposta = await gerarNovoLink(id)
    if (resposta.dados === null) setErro(resposta.erro)
    else {
      setConvite(resposta.dados)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    setOcupado(null)
  }

  const ativos = usuarios?.filter((u) => u.ativo).length ?? 0
  const desativados = (usuarios?.length ?? 0) - ativos

  const visiveis = useMemo(() => {
    const termo = semAcento(busca.trim())
    return (usuarios ?? []).filter(
      (u) =>
        (u.ativo || mostrarDesativados) &&
        (!termo || semAcento(`${u.nome} ${u.usuario ?? ''} ${u.email ?? ''}`).includes(termo)),
    )
  }, [usuarios, mostrarDesativados, busca])

  return (
    <>
      <CabecalhoPagina
        titulo="Usuários"
        descricao={usuarios ? `${ativos} ${ativos === 1 ? 'usuário ativo' : 'usuários ativos'}` : 'Carregando…'}
        acoes={
          <Link to="/usuarios/novo" className="btn-primario">
            <UserPlus className="size-5" aria-hidden /> Novo usuário
          </Link>
        }
      />

      {erro && <Aviso tom="erro">{erro}</Aviso>}
      {convite && <ConviteWhatsApp convite={convite} onFechar={() => setConvite(null)} />}

      {usuarios && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative sm:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-tinta-500" aria-hidden />
            <input
              type="search"
              className="campo pl-11"
              placeholder="Buscar por nome, usuário ou e-mail"
              aria-label="Buscar usuário"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          {desativados > 0 && (
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold text-tinta-700">
              <input
                type="checkbox"
                role="switch"
                className="peer sr-only"
                checked={mostrarDesativados}
                onChange={(e) => setMostrarDesativados(e.target.checked)}
              />
              <span
                aria-hidden
                className="relative h-6 w-11 rounded-full bg-tinta-300 transition peer-checked:bg-marca-600 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-marca-500 after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5"
              />
              Mostrar desativados ({desativados})
            </label>
          )}
        </div>
      )}

      {usuarios === null && !erro && (
        <div className="flex flex-col gap-3">
          {[0, 1, 2].map((i) => (
            <Esqueleto key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      )}

      {usuarios && visiveis.length === 0 && (
        <EstadoVazio icone={Users} titulo="Nenhum usuário encontrado">
          Tente outro termo de busca.
        </EstadoVazio>
      )}

      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {visiveis.map((u) => {
          const ehEu = u.id === eu?.id
          const desabilitado = ocupado === u.id
          return (
            <li key={u.id} className={`cartao flex flex-col gap-4 p-4 sm:p-5 ${u.ativo ? '' : 'bg-tinta-100/70 opacity-90'}`}>
              <div className="flex items-start gap-3.5">
                <Avatar nome={u.nome} papel={u.papel} className={`size-12 ${u.ativo ? '' : 'grayscale'}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="truncate font-semibold text-tinta">{u.nome}</p>
                    {ehEu && <span className="text-xs font-semibold text-tinta-500">(você)</span>}
                  </div>
                  <span className={`selo mt-1 ${u.ativo ? SELO_PAPEL[u.papel] : 'bg-tinta-200 text-tinta-700'}`}>
                    {u.ativo ? ROTULO_PAPEL[u.papel] : 'Desativado'}
                  </span>
                  <div className="mt-2 flex flex-col gap-0.5 text-sm text-tinta-600">
                    {u.usuario && <span>@{u.usuario}</span>}
                    {u.email && (
                      <span className="flex items-center gap-1.5 truncate">
                        <Mail className="size-3.5 shrink-0" aria-hidden /> {u.email}
                      </span>
                    )}
                    {u.whatsapp && (
                      <span className="flex items-center gap-1.5">
                        <MessageCircle className="size-3.5 shrink-0" aria-hidden /> {mascararWhatsapp(u.whatsapp)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-tinta-100 pt-3">
                <Link to={`/usuarios/${u.id}/editar`} className="btn-secundario btn-pequeno">
                  <Pencil className="size-4" aria-hidden /> Editar
                </Link>
                {u.ativo && u.usuario && u.whatsapp && (
                  <button type="button" disabled={desabilitado} onClick={() => void novoLink(u.id)} className="btn-secundario btn-pequeno">
                    <Link2 className="size-4" aria-hidden /> {desabilitado ? 'Gerando…' : 'Novo link'}
                  </button>
                )}
                {!ehEu && (
                  <button
                    type="button"
                    disabled={desabilitado}
                    onClick={() => void alternarAtivo(u)}
                    className={`btn-pequeno ${u.ativo ? 'btn-perigo' : 'btn-secundario'}`}
                  >
                    {u.ativo ? <UserX className="size-4" aria-hidden /> : <UserCheck className="size-4" aria-hidden />}
                    {u.ativo ? 'Desativar' : 'Reativar'}
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}
