import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

const SELECT_VISITAS = "id, data, created_at, anciao:publicadores!anciao_id(nome), grupo:grupos!grupo_id(nome)"

// GET /api/impressao/visitas-sup-servico — todas as visitas
// GET /api/impressao/visitas-sup-servico?mes=AAAA-MM — visitas do mês
export async function GET(request: NextRequest) {
  try {
    const mes = request.nextUrl.searchParams.get("mes")
    const supabase = await createClient()

    if (mes) {
      const match = mes.match(/^(\d{4})-(0[1-9]|1[0-2])$/)
      if (!match) {
        return NextResponse.json({ error: "Informe o mês no formato AAAA-MM" }, { status: 400 })
      }
      const ano = Number(match[1])
      const numeroMes = Number(match[2])
      const dataFim = `${mes}-${String(new Date(ano, numeroMes, 0).getDate()).padStart(2, "0")}`

      const { data, error } = await supabase
        .from("visitas_sup_servico")
        .select(SELECT_VISITAS)
        .gte("data", `${mes}-01`)
        .lte("data", dataFim)
        .order("data", { ascending: true })

      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json(data ?? [])
    }

    const { data, error } = await supabase
      .from("visitas_sup_servico")
      .select(SELECT_VISITAS)
      .order("created_at", { ascending: true })

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json(data ?? [])
  } catch (error) {
    console.error("Erro na rota de visitas do superintendente:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
