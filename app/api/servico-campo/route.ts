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
  semana: ["mes", "dia_semana", "dirigente_id", "dirigente_nome", "periodo", "horario", "local_tipo", "local", "ativo"],
  cartas: ["data", "mes", "dia_semana", "descricao", "periodo", "horario", "responsavel_id", "responsavel_nome", "ativo"],
  sabado: ["data", "mes", "periodo", "horario", "local_tipo", "local", "dirigente_id", "dirigente_nome"],
  domingo: ["data", "mes", "horario", "dirigente_id", "dirigente_nome", "motivo", "tipo"],
}

function jsonErro(mensagem: string, status = 400) {
  return NextResponse.json({ error: mensagem }, { status })
}

export async function GET(request: NextRequest) {
  const tipo = request.nextUrl.searchParams.get("tipo")
  const mes = request.nextUrl.searchParams.get("mes")
  if (!tipo || !mes) return jsonErro("Parâmetros tipo e mes são obrigatórios")

  const supabase = await createClient()

  if (tipo === "impressao") {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) return jsonErro("Mês inválido")

    const [ano, numeroMes] = mes.split("-").map(Number)
    const proximoMes = numeroMes === 12 ? `${ano + 1}-01` : `${ano}-${String(numeroMes + 1).padStart(2, "0")}`
    const [semana, sabado, domingo, cartas, visitas] = await Promise.all([
      supabase.from("servico_campo_semana").select("*").eq("mes", mes).eq("ativo", true).not("dia_semana", "is", null).neq("dia_semana", ""),
      supabase.from("servico_campo_sabado").select("*").eq("mes", mes).order("data"),
      supabase.from("servico_campo_domingo").select("*").eq("mes", mes).order("data"),
      supabase.from("servico_campo_cartas").select("*").eq("mes", mes).eq("ativo", true).order("data"),
      supabase.from("visitas_sup_servico").select("id, data, grupo:grupos!grupo_id(nome)").gte("data", `${mes}-01`).lt("data", `${proximoMes}-01`).order("data"),
    ])

    const erro = semana.error || sabado.error || domingo.error || cartas.error || visitas.error
    if (erro) return jsonErro(erro.message, 500)

    return NextResponse.json({
      semana: semana.data ?? [],
      sabado: sabado.data ?? [],
      domingo: domingo.data ?? [],
      cartas: cartas.data ?? [],
      visitas: visitas.data ?? [],
    })
  }

  if (!(tipo in tabelas)) return jsonErro("Tipo de serviço inválido")
  const tipoCampo = tipo as TipoCampo
  const colunaOrdenacao = tipoCampo === "semana" ? "dia_semana" : "data"
  const { data, error } = await supabase
    .from(tabelas[tipoCampo])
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
