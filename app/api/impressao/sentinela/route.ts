import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

// GET /api/impressao/sentinela?mes=1..12&ano=AAAA
export async function GET(request: NextRequest) {
  try {
    const mes = Number(request.nextUrl.searchParams.get("mes"))
    const ano = Number(request.nextUrl.searchParams.get("ano"))
    if (!Number.isInteger(mes) || mes < 1 || mes > 12 || !Number.isInteger(ano) || ano < 2000) {
      return NextResponse.json({ error: "Informe mês e ano válidos" }, { status: 400 })
    }

    const supabase = await createClient()

    const { data: meses, error: mesesError } = await supabase
      .from("sentinela_meses")
      .select("id")
      .eq("ano", ano)
      .eq("mes", mes)

    if (mesesError) {
      return NextResponse.json({ error: mesesError.message }, { status: 500 })
    }

    const mesIds = (meses ?? []).map((item) => item.id)
    if (!mesIds.length) {
      return NextResponse.json({ estudos: [], paragrafos: [] })
    }

    const { data: estudos, error: estudosError } = await supabase
      .from("sentinela_estudos")
      .select("id, numero_estudo, titulo, data_inicio, data_fim")
      .in("mes_id", mesIds)
      .order("data_inicio")

    if (estudosError) {
      return NextResponse.json({ error: estudosError.message }, { status: 500 })
    }

    const listaEstudos = estudos ?? []
    let paragrafos: unknown[] = []
    if (listaEstudos.length) {
      const { data: paragrafosData, error: paragrafosError } = await supabase
        .from("sentinela_paragrafos")
        .select("id, estudo_id, numero, texto_base, pergunta, resposta, imagem_url, imagem_descricao, imagem_explicacao, ordem")
        .in("estudo_id", listaEstudos.map((estudo) => estudo.id))
        .order("ordem")

      if (paragrafosError) {
        return NextResponse.json({ error: paragrafosError.message }, { status: 500 })
      }
      paragrafos = paragrafosData ?? []
    }

    return NextResponse.json({ estudos: listaEstudos, paragrafos })
  } catch (error) {
    console.error("Erro na rota de impressão da Sentinela:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
