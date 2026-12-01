import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

const tabelas = {
  semana: "servico_campo_semana",
  cartas: "servico_campo_cartas",
  sabado: "servico_campo_sabado",
  domingo: "servico_campo_domingo",
} as const

type TipoCampo = keyof typeof tabelas
const camposPermitidos: Record<TipoCampo, string[]> = {
  semana: ["mes", "dia_semana", "dirigente_id", "dirigente_nome", "periodo", "horario", "ativo"],
  cartas: ["data", "mes", "dia_semana", "descricao", "periodo", "horario", "responsavel_id", "responsavel_nome", "ativo"],
  sabado: ["data", "mes", "periodo", "horario", "dirigente_id", "dirigente_nome"],
  domingo: ["data", "mes", "horario", "dirigente_id", "dirigente_nome", "motivo", "tipo"],
}

function jsonErro(mensagem: string, status = 400) {
  return NextResponse.json({ error: mensagem }, { status })
}

export async function GET(request: NextRequest) {
  const tipo = request.nextUrl.searchParams.get("tipo") as TipoCampo | null
  const mes = request.nextUrl.searchParams.get("mes")
  if (!tipo || !(tipo in tabelas) || !mes) return jsonErro("Parâmetros tipo e mes são obrigatórios")

  const supabase = await createClient()
  const colunaOrdenacao = tipo === "semana" ? "dia_semana" : "data"
  const { data, error } = await supabase
    .from(tabelas[tipo])
    .select("*")
    .eq("mes", mes)
    .order(colunaOrdenacao, { ascending: true })

  if (error) return jsonErro(error.message, 500)
  return NextResponse.json(data ?? [])
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const tipo = body.tipo as TipoCampo
    if (!tipo || !(tipo in tabelas)) return jsonErro("Tipo de serviço inválido")
    if (!body.dados || typeof body.dados !== "object" || Array.isArray(body.dados)) return jsonErro("Dados inválidos")

    const dados = Object.fromEntries(
      Object.entries(body.dados).filter(([chave]) => camposPermitidos[tipo].includes(chave)),
    )
    if (!Object.keys(dados).length) return jsonErro("Nenhum campo válido para salvar")

    const supabase = await createClient()
    const query = body.id
      ? supabase.from(tabelas[tipo]).update(dados).eq("id", body.id)
      : supabase.from(tabelas[tipo]).insert(dados)
    const { data, error } = await query.select().single()

    if (error) return jsonErro(error.message, 500)
    return NextResponse.json(data, { status: body.id ? 200 : 201 })
  } catch {
    return jsonErro("Não foi possível processar a gravação", 400)
  }
}
