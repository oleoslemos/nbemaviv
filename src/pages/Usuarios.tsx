import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { ROTULO_PAPEL, type Papel, type Perfil } from '@/types'

const PAPEIS = Object.keys(ROTULO_PAPEL) as Papel[]

export default function Usuarios() {
  const { perfil: eu } = useAuth()
  const [usuarios, setUsuarios] = useState<Perfil[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState<string | null>(null)

  const carregar = useCallback(async () => {
    const { data, error } = await supabase
      .from('bemaviv_perfis')
      .select('id, nome, email, papel, ativo, criado_em')
      .order('ativo', { ascending: true })
      .order('criado_em', { ascending: false })
    if (error) setErro('Não foi possível carregar os usuários.')
    else setUsuarios(data as Perfil[])
  }, [])

  useEffect(() => {
    void carregar()
  }, [carregar])

  async function atualizar(id: string, mudanca: Partial<Pick<Perfil, 'papel' | 'ativo'>>) {
    setErro(null)
    setSalvando(id)
    const { error } = await supabase.from('bemaviv_perfis').update(mudanca).eq('id', id)
    if (error) setErro('Não foi possível salvar a alteração.')
    else setUsuarios((lista) => lista?.map((u) => (u.id === id ? { ...u, ...mudanca } : u)) ?? null)
    setSalvando(null)
  }

  if (!usuarios && !erro) return <p className="text-slate-500">Carregando…</p>

  const pendentes = usuarios?.filter((u) => !u.ativo).length ?? 0

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold">Usuários</h1>
        <p className="text-sm text-slate-600">
          {pendentes > 0
            ? `${pendentes} aguardando liberação (aparecem primeiro).`
            : 'Nenhum usuário aguardando liberação.'}
        </p>
      </div>

      {erro && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{erro}</p>}

      <ul className="flex flex-col gap-3">
        {usuarios?.map((u) => {
          const ehEu = u.id === eu?.id
          return (
            <li key={u.id} className="rounded border border-slate-200 bg-white p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium">
                    {u.nome} {ehEu && <span className="text-xs text-slate-500">(você)</span>}
                  </p>
                  <p className="text-sm text-slate-600">{u.email}</p>
                </div>
                {!u.ativo && (
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                    Aguardando liberação
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-sm">
                  Papel
                  <select
                    value={u.papel}
                    disabled={ehEu || salvando === u.id}
                    onChange={(e) => void atualizar(u.id, { papel: e.target.value as Papel })}
                    className="rounded border border-slate-300 bg-white px-2 py-1"
                  >
                    {PAPEIS.map((p) => (
                      <option key={p} value={p}>
                        {ROTULO_PAPEL[p]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={u.ativo}
                    disabled={ehEu || salvando === u.id}
                    onChange={(e) => void atualizar(u.id, { ativo: e.target.checked })}
                  />
                  Acesso liberado
                </label>
                {ehEu && (
                  <span className="text-xs text-slate-500">
                    Você não pode alterar o próprio papel nem desativar a si mesmo.
                  </span>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
