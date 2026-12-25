import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/publicadores/contadores — totais usados nos badges das barras laterais
export async function GET() {
  try {
    const supabase = await createClient()

    const contarAtivos = () =>
      supabase.from("publicadores").select("*", { count: "exact", head: true }).eq("ativo", true)

    const [total, anciaos, servos, pioneiros] = await Promise.all([
      contarAtivos(),
      contarAtivos().eq("anciao", true),
      contarAtivos().eq("servo_ministerial", true),
      contarAtivos().eq("pioneiro_regular", true),
    ])

    const erro = total.error || anciaos.error || servos.error || pioneiros.error
    if (erro) {
      return NextResponse.json({ error: erro.message }, { status: 500 })
    }

    return NextResponse.json({
      totalPublicadores: total.count ?? 0,
      totalAnciaos: anciaos.count ?? 0,
      totalServos: servos.count ?? 0,
      totalPioneiros: pioneiros.count ?? 0,
    })
  } catch (error) {
    console.error("Erro na rota de contadores de publicadores:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
