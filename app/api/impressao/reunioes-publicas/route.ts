import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

// GET /api/impressao/reunioes-publicas?mes=AAAA-MM
export async function GET(request: NextRequest) {
  try {
    const mes = request.nextUrl.searchParams.get("mes")
    const match = mes?.match(/^(\d{4})-(0[1-9]|1[0-2])$/)
    if (!match) {
      return NextResponse.json({ error: "Informe o mês no formato AAAA-MM" }, { status: 400 })
    }

    const ano = Number(match[1])
    const numeroMes = Number(match[2])
    const dataFim = `${mes}-${String(new Date(ano, numeroMes, 0).getDate()).padStart(2, "0")}`

    const supabase = await createClient()
    const { data, error } = await supabase
      .from("reunioes_publicas")
      .select("*")
      .gte("data", `${mes}-01`)
      .lte("data", dataFim)
      .order("data", { ascending: true })

    if (error) {
      // A central /impressao legada usa a tabela antiga reunioes_publicas, que pode não existir
      if (error.code === "PGRST205" || error.code === "42P01") {
        console.warn("Tabela legada reunioes_publicas indisponível:", error.message)
        return NextResponse.json([])
      }
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    return NextResponse.json(data ?? [])
  } catch (error) {
    console.error("Erro na rota de reuniões públicas:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
