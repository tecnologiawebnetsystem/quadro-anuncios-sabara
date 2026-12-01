import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

const camposSemana = [
  "data_inicio", "data_fim", "leitura_semanal", "livro_biblia", "cantico_inicial", "cantico_inicial_nome",
  "cantico_meio", "cantico_meio_nome", "cantico_final", "cantico_final_nome", "presidente", "oracao_inicial",
  "sem_reuniao", "motivo_sem_reuniao",
]
const camposParte = [
  "secao", "titulo", "tempo", "participante_id", "participante_nome", "ajudante_id", "ajudante_nome", "sala",
  "ordem", "textos", "descricao", "leitor_id", "leitor_nome", "oracao_final_id", "oracao_final_nome",
  "pergunta1", "resposta1", "pergunta2", "resposta2", "texto_biblia", "licao", "texto_ministerio",
  "licao_ministerio", "ponto_ministerio",
]

function erro(mensagem: string, status = 400, code?: string) {
  return NextResponse.json({ error: mensagem, ...(code ? { code } : {}) }, { status })
}

function filtrarCampos(value: unknown, permitidos: string[]) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  return Object.fromEntries(Object.entries(value).filter(([chave]) => permitidos.includes(chave)))
}

export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams
  const acao = search.get("acao")
  const supabase = await createClient()

  if (acao === "semanas-anteriores") {
    const antesDe = search.get("antesDe")
    if (!antesDe) return erro("Informe a data limite")
    const { data, error } = await supabase
      .from("vida_ministerio_semanas")
      .select("data_inicio, data_fim")
      .lte("data_inicio", antesDe)
      .order("data_fim", { ascending: false })
      .limit(100)
    if (error) return erro(error.message, 500, error.code)
    return NextResponse.json(data ?? [])
  }

  const mes = Number(search.get("mes"))
  const ano = Number(search.get("ano"))
  if (!Number.isInteger(mes) || mes < 1 || mes > 12 || !Number.isInteger(ano) || ano < 2000 || ano > 2200) {
    return erro("Informe mês e ano válidos")
  }

  const [publicadoresResult, canticosResult, mesResult] = await Promise.all([
    supabase.from("publicadores").select("id, nome").order("nome"),
    supabase.from("canticos").select("id, numero, descricao").order("numero"),
    supabase.from("vida_ministerio_meses").select("*").eq("mes", mes).eq("ano", ano).maybeSingle(),
  ])

  const inicialError = publicadoresResult.error || canticosResult.error || mesResult.error
  if (inicialError) return erro(inicialError.message, 500, inicialError.code)

  let mesData = mesResult.data
  if (!mesData && search.get("somenteLeitura") !== "true") {
    const { data, error } = await supabase.from("vida_ministerio_meses").insert({ mes, ano }).select().single()
    if (error) return erro(error.message, 500, error.code)
    mesData = data
  }

  if (!mesData) {
    return NextResponse.json({
      publicadores: publicadoresResult.data ?? [],
      canticos: canticosResult.data ?? [],
      mes: null,
      semanas: [],
      partes: [],
    })
  }

  const { data: semanas, error: semanasError } = await supabase
    .from("vida_ministerio_semanas")
    .select("*")
    .eq("mes_id", mesData.id)
    .order("data_inicio")
  if (semanasError) return erro(semanasError.message, 500, semanasError.code)

  const idsSemanas = (semanas ?? []).map((semana) => semana.id)
  let partes: unknown[] = []
  if (idsSemanas.length) {
    const { data, error } = await supabase.from("vida_ministerio_partes").select("*").in("semana_id", idsSemanas).order("ordem")
    if (error) return erro(error.message, 500, error.code)
    partes = data ?? []
  }

  return NextResponse.json({
    publicadores: publicadoresResult.data ?? [],
    canticos: canticosResult.data ?? [],
    mes: mesData,
    semanas: semanas ?? [],
    partes,
  })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const supabase = await createClient()
    const id = typeof body.id === "string" ? body.id : null

    switch (body.acao) {
      case "criar-semana": {
        const dados = filtrarCampos(body.dados, ["mes_id", ...camposSemana])
        if (!dados?.mes_id || !dados.data_inicio || !dados.data_fim || dados.leitura_semanal === undefined) return erro("Dados obrigatórios da semana ausentes")
        const { data, error } = await supabase.from("vida_ministerio_semanas").insert(dados).select().single()
        if (error) return erro(error.message, 500, error.code)
        return NextResponse.json(data, { status: 201 })
      }
      case "atualizar-semana": {
        const dados = filtrarCampos(body.dados, camposSemana)
        if (!id || !dados || !Object.keys(dados).length) return erro("Semana ou campos de atualização inválidos")
        const { data, error } = await supabase.from("vida_ministerio_semanas").update(dados).eq("id", id).select().single()
        if (error) return erro(error.message, 500, error.code)
        return NextResponse.json(data)
      }
      case "excluir-semana": {
        if (!id) return erro("Informe a semana a excluir")
        const { error } = await supabase.from("vida_ministerio_semanas").delete().eq("id", id)
        if (error) return erro(error.message, 500, error.code)
        return NextResponse.json({ ok: true })
      }
      case "criar-parte": {
        const dados = filtrarCampos(body.dados, ["semana_id", ...camposParte])
        if (!dados?.semana_id || !dados.secao || dados.titulo === undefined || dados.ordem === undefined) return erro("Dados obrigatórios da parte ausentes")
        const { data, error } = await supabase.from("vida_ministerio_partes").insert(dados).select().single()
        if (error) return erro(error.message, 500, error.code)
        return NextResponse.json(data, { status: 201 })
      }
      case "atualizar-parte": {
        const dados = filtrarCampos(body.dados, camposParte)
        if (!id || !dados || !Object.keys(dados).length) return erro("Parte ou campos de atualização inválidos")
        const { data, error } = await supabase.from("vida_ministerio_partes").update(dados).eq("id", id).select().single()
        if (error) return erro(error.message, 500, error.code)
        return NextResponse.json(data)
      }
      case "excluir-parte": {
        if (!id) return erro("Informe a parte a excluir")
        const { error } = await supabase.from("vida_ministerio_partes").delete().eq("id", id)
        if (error) return erro(error.message, 500, error.code)
        return NextResponse.json({ ok: true })
      }
      default:
        return erro("Ação inválida")
    }
  } catch {
    return erro("Não foi possível processar a gravação", 400)
  }
}
