import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

const campos = {
  designacao: ["data", "mes", "presidente_id", "presidente_nome", "leitor_sentinela_id", "leitor_sentinela_nome", "sem_reuniao", "motivo_sem_reuniao"],
  discurso: ["data", "tema", "orador_nome", "orador_congregacao", "orador_salao", "observacoes"],
  assistencia: ["data", "mes", "dia_semana", "presencial", "zoom"],
} as const

type Entidade = keyof typeof campos
const tabelas = {
  designacao: "reuniao_publica_designacoes",
  discurso: "discursos_publicos",
  assistencia: "assistencia_reunioes",
} as const

function erro(mensagem: string, status = 400) {
  return NextResponse.json({ error: mensagem }, { status })
}

export async function GET(request: NextRequest) {
  const mes = request.nextUrl.searchParams.get("mes")
  if (!mes || !/^\d{4}-\d{2}$/.test(mes)) return erro("Informe um mês válido no formato AAAA-MM")

  const ano = Number(mes.slice(0, 4))
  const numeroMes = Number(mes.slice(5, 7))
  const dataInicio = `${mes}-01`
  const dataFim = `${mes}-${String(new Date(ano, numeroMes, 0).getDate()).padStart(2, "0")}`
  const supabase = await createClient()

  const [designacoes, discursos, assistencia] = await Promise.all([
    supabase.from("reuniao_publica_designacoes").select("*").eq("mes", mes).gte("data", dataInicio).lte("data", dataFim).order("data"),
    supabase.from("discursos_publicos").select("*").gte("data", dataInicio).lte("data", dataFim).order("data"),
    supabase.from("assistencia_reunioes").select("*").eq("mes", mes).gte("data", dataInicio).lte("data", dataFim).order("data"),
  ])

  const falha = designacoes.error || discursos.error || assistencia.error
  if (falha) return erro(falha.message, 500)
  return NextResponse.json({ designacoes: designacoes.data ?? [], discursos: discursos.data ?? [], assistencia: assistencia.data ?? [] })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const entidade = body.entidade as Entidade
    if (!entidade || !(entidade in tabelas)) return erro("Tipo de registro inválido")
    if (!body.dados || typeof body.dados !== "object" || Array.isArray(body.dados)) return erro("Dados inválidos")

    const dados = Object.fromEntries(Object.entries(body.dados).filter(([chave]) => campos[entidade].includes(chave as never)))
    if (!dados.data) return erro("A data da reunião é obrigatória")
    if (entidade === "discurso" && !dados.tema && !body.id) return erro("O tema do discurso é obrigatório")

    const supabase = await createClient()
    let registroQuery
    if (body.id) {
      registroQuery = supabase.from(tabelas[entidade]).update(dados).eq("id", body.id)
    } else if (entidade === "assistencia") {
      const { data: existente, error: buscaErro } = await supabase.from(tabelas.assistencia).select("id").eq("data", dados.data).eq("dia_semana", dados.dia_semana).limit(1).maybeSingle()
      if (buscaErro) return erro(buscaErro.message, 500)
      registroQuery = existente
        ? supabase.from(tabelas.assistencia).update(dados).eq("id", existente.id)
        : supabase.from(tabelas.assistencia).insert(dados)
    } else {
      const { data: existente, error: buscaErro } = await supabase.from(tabelas[entidade]).select("id").eq("data", dados.data).limit(1).maybeSingle()
      if (buscaErro) return erro(buscaErro.message, 500)
      registroQuery = existente
        ? supabase.from(tabelas[entidade]).update(dados).eq("id", existente.id)
        : supabase.from(tabelas[entidade]).insert(dados)
    }

    const { data, error: salvarErro } = await registroQuery.select().single()
    if (salvarErro) return erro(salvarErro.message, 500)
    return NextResponse.json(data, { status: body.id ? 200 : 201 })
  } catch {
    return erro("Não foi possível processar a gravação", 400)
  }
}
