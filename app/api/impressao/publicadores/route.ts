import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

// GET /api/impressao/publicadores?tipo=publicadores|pioneiros|lideranca
export async function GET(request: NextRequest) {
  try {
    const tipo = request.nextUrl.searchParams.get("tipo") ?? "publicadores"
    const supabase = await createClient()

    if (tipo === "pioneiros") {
      const { data, error } = await supabase
        .from("publicadores")
        .select("id, nome, telefone, anciao, servo_ministerial")
        .eq("ativo", true)
        .eq("pioneiro_regular", true)
        .order("nome", { ascending: true })

      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json(data ?? [])
    }

    if (tipo === "lideranca") {
      const { data, error } = await supabase
        .from("publicadores")
        .select("id, nome, telefone, data_batismo, anciao, servo_ministerial")
        .eq("ativo", true)
        .or("anciao.eq.true,servo_ministerial.eq.true")
        .order("nome", { ascending: true })

      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json(data ?? [])
    }

    if (tipo === "publicadores") {
      const { data, error } = await supabase
        .from("publicadores")
        .select("id, nome, anciao, servo_ministerial, pioneiro_regular, ativo")
        .eq("ativo", true)
        .order("nome", { ascending: true })

      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json(data ?? [])
    }

    return NextResponse.json({ error: "Tipo inválido" }, { status: 400 })
  } catch (error) {
    console.error("Erro na rota de impressão de publicadores:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
