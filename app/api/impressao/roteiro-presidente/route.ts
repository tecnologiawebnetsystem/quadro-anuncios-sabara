import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

// GET /api/impressao/roteiro-presidente?mes=AAAA-MM
export async function GET(request: NextRequest) {
  try {
    const mesParam = request.nextUrl.searchParams.get("mes")
    const match = mesParam?.match(/^(\d{4})-(0[1-9]|1[0-2])$/)
    if (!match) {
      return NextResponse.json({ error: "Informe o mês no formato AAAA-MM" }, { status: 400 })
    }

    const ano = Number(match[1])
    const mes = Number(match[2])
    const supabase = await createClient()

    const [canticosResult, mesResult] = await Promise.all([
      supabase.from("canticos").select("id, numero, descricao").order("numero"),
      supabase.from("vida_ministerio_meses").select("id").eq("mes", mes).eq("ano", ano).maybeSingle(),
    ])

    if (canticosResult.error) {
      return NextResponse.json({ error: canticosResult.error.message }, { status: 500 })
    }
    if (mesResult.error) {
      return NextResponse.json({ error: mesResult.error.message }, { status: 500 })
    }

    const canticos = canticosResult.data ?? []
    if (!mesResult.data) {
      return NextResponse.json({ canticos, semanas: [], partes: [] })
    }

    const { data: semanas, error: semanasError } = await supabase
      .from("vida_ministerio_semanas")
      .select("*")
      .eq("mes_id", mesResult.data.id)
      .order("data_inicio")

    if (semanasError) {
      return NextResponse.json({ error: semanasError.message }, { status: 500 })
    }

    const listaSemanas = semanas ?? []
    let partes: unknown[] = []
    if (listaSemanas.length) {
      const { data: partesData, error: partesError } = await supabase
        .from("vida_ministerio_partes")
        .select("*")
        .in("semana_id", listaSemanas.map((semana) => semana.id))
        .order("ordem")

      if (partesError) {
        return NextResponse.json({ error: partesError.message }, { status: 500 })
      }
      partes = partesData ?? []
    }

    return NextResponse.json({ canticos, semanas: listaSemanas, partes })
  } catch (error) {
    console.error("Erro na rota do roteiro do presidente:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
