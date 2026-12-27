"use client"

import { forwardRef } from "react"

// Tipos
interface Semana {
  id: string
  mes_id?: string
  data_inicio: string
  data_fim: string
  leitura_semanal: string
  livro_biblia?: string | null
  cantico_inicial: number | null
  cantico_inicial_nome?: string | null
  cantico_meio: number | null
  cantico_meio_nome?: string | null
  cantico_final: number | null
  cantico_final_nome?: string | null
  presidente?: string | null
  oracao_inicial?: string | null
  sem_reuniao: boolean
  motivo_sem_reuniao?: string | null
}

interface Parte {
  id: string
  semana_id: string
  secao: string
  titulo: string
  tempo: string | null
  participante_id?: string | null
  participante_nome: string | null
  ajudante_id?: string | null
  ajudante_nome: string | null
  sala: string
  ordem: number
  textos?: string[]
  licao?: string | null
  descricao?: string | null
  leitor_id?: string | null
  leitor_nome?: string | null
  oracao_final_id?: string | null
  oracao_final_nome?: string | null
}

interface Estudo {
  id: string
  numero_estudo: number
  titulo: string
  data_inicio: string
  data_fim: string
  sem_reuniao: boolean
  dirigente_nome?: string | null
  leitor_nome?: string | null
}

interface EquipeTecnica {
  id: string
  data: string
  dia_semana: string
  indicador1_nome: string | null
  indicador2_nome: string | null
  microvolante1_nome: string | null
  microvolante2_nome: string | null
  microvolante_palco: 1 | 2 | null
  som_nome: string | null
}

interface Grupo {
  id: number
  numero: number
}

interface Publicador {
  id: string
  nome: string
  grupo_id: number
  anciao: boolean
  servo_ministerial: boolean
  pioneiro_regular: boolean
  ativo: boolean
}

interface LimpezaSalao {
  id: string
  data: string
  grupo_numero: number
  responsavel_nome: string | null
}

interface ServicoCampo {
  id: string
  data: string
  dirigente_nome: string | null
  motivo: string | null
  tipo: "individual" | "grupo" | "salao" | "nao_tera"
  }

interface ReuniaoPublica {
  id: string
  data: string
  orador_nome: string | null
  tema: string | null
  presidente_nome: string | null
  sem_reuniao?: boolean
  motivo_sem_reuniao?: string | null
  }

// Utilitários
const formatarData = (data: string) => {
  const d = new Date(data + "T12:00:00")
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })
}

const formatarPeriodo = (inicio: string, fim: string) => {
  const dataInicio = new Date(inicio + "T12:00:00")
  const dataFim = new Date(fim + "T12:00:00")
  return `${dataInicio.getDate()}-${dataFim.getDate()} de ${dataInicio.toLocaleDateString("pt-BR", { month: "long" })}`
}

const getMesAno = (mes: number, ano: number) => {
  const meses = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"]
  return `${meses[mes - 1]} ${ano}`
}

// =====================================
// VIDA E MINISTÉRIO
// =====================================
interface Cantico {
  id: string
  numero: number
  descricao: string
}

interface VidaMinisterioProps {
  mes: number
  ano: number
  semanas: Semana[]
  partes: Parte[]
  canticos?: Cantico[]
}

// Função para formatar período da semana (ex: "9-15 de abril de 2026")
const formatarPeriodoPDF = (dataInicio: string, dataFim: string) => {
  const meses = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]
  const dInicio = new Date(dataInicio + "T12:00:00")
  const dFim = new Date(dataFim + "T12:00:00")
  
  const diaInicio = dInicio.getDate()
  const diaFim = dFim.getDate()
  const mesInicio = meses[dInicio.getMonth()]
  const mesFim = meses[dFim.getMonth()]
  const ano = dFim.getFullYear()
  
  // Se o mês for o mesmo
  if (dInicio.getMonth() === dFim.getMonth()) {
    return `${diaInicio}-${diaFim} de ${mesFim} de ${ano}`
  }
  // Se os meses forem diferentes
  return `${diaInicio} de ${mesInicio} - ${diaFim} de ${mesFim} de ${ano}`
}

export const PrintVidaMinisterio = forwardRef<HTMLDivElement, VidaMinisterioProps>(
  ({ mes, ano, semanas, partes, canticos = [] }, ref) => {
    const semanasComReuniao = semanas.filter(s => !s.sem_reuniao)
    
    // Função para buscar descrição do cântico pelo número
    const getCanticoDescricao = (numero: number | null) => {
      if (!numero) return ""
      const cantico = canticos.find(c => c.numero === numero)
      return cantico ? cantico.descricao : ""
    }

    return (
      <div ref={ref} className="vm-print-wrapper" style={{ width: "210mm", margin: "0 auto" }}>
{semanas.map((semana, idx) => {
 const partesSemanais = partes.filter(p => p.semana_id === semana.id)
 const tesouros = partesSemanais.filter(p => p.secao === "tesouros").sort((a, b) => a.ordem - b.ordem)
 const ministerio = partesSemanais.filter(p => p.secao === "ministerio").sort((a, b) => a.ordem - b.ordem)
 const vida = partesSemanais.filter(p => p.secao === "vida").sort((a, b) => a.ordem - b.ordem)
 const oracaoFinal = vida.find(p => p.oracao_final_nome)
 const isLastPage = idx === semanas.length - 1

          // Calcular datas reais da quinta e do domingo de reunião
          // data_inicio é o domingo anterior à quinta
          const domInicio = new Date(semana.data_inicio + "T12:00:00")
          const quintaDate = new Date(domInicio); quintaDate.setDate(domInicio.getDate() + 4)
          const domingoDate = new Date(domInicio); domingoDate.setDate(domInicio.getDate() + 7)
          const fmtDia = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })

          if (semana.sem_reuniao) {
            return (
              <div key={semana.id} className="vm-page" style={{ backgroundColor: "white", padding: "12mm 15mm", width: "210mm", height: "297mm", boxSizing: "border-box" }}>
                <div style={{ borderBottom: "3px solid #374151", paddingBottom: "12px", marginBottom: "24px" }}>
                  <div style={{ fontSize: "20px", fontWeight: 700, color: "#111827" }}>Congregação Pq. Sabará</div>
                  <div style={{ fontSize: "13px", color: "#6b7280", marginTop: "4px" }}>Vida e Ministério Cristão — Programação</div>
                </div>
                <div style={{ border: "2px solid #c69214", borderRadius: "12px", overflow: "hidden", marginTop: "38px", backgroundColor: "#fffbeb" }}>
                  <div style={{ backgroundColor: "#c69214", color: "white", padding: "16px 20px", fontSize: "18px", fontWeight: 700, letterSpacing: "0.2px" }}>
                    SEMANA ESPECIAL — SEM REUNIÃO
                  </div>
                  <div style={{ display: "flex", alignItems: "stretch", gap: "22px", padding: "22px", backgroundColor: "#fffbeb" }}>
                    <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", justifyContent: "center", textAlign: "center", padding: "10px 4px" }}>
                      <div style={{ fontSize: "22px", fontWeight: 700, color: "#92400e", marginBottom: "14px", lineHeight: 1.25 }}>
                        {formatarPeriodoPDF(semana.data_inicio, semana.data_fim)}
                      </div>
                      <div style={{ fontSize: "17px", color: "#374151", lineHeight: 1.45 }}>
                        Não haverá reunião nesta semana.
                      </div>
                      {semana.motivo_sem_reuniao && (
                        <div style={{ marginTop: "22px", padding: "14px 12px", borderRadius: "8px", backgroundColor: "#fef3c7", color: "#78350f", fontSize: "16px", fontWeight: 700, lineHeight: 1.35 }}>
                          Motivo: {semana.motivo_sem_reuniao}
                        </div>
                      )}
                      <div style={{ marginTop: "22px", fontSize: "12px", color: "#92400e", fontWeight: 600, lineHeight: 1.4 }}>
                        Aproveite esta ocasião especial para fortalecer sua fé e sua união cristã.
                      </div>
                    </div>
                    <div style={{ width: "72mm", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <img
                        src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/WhatsApp%20Image%202026-10-28%20at%2010.48.15-BC3hTjj6GPE7XLb2MGTldcXmivevco.jpeg"
                        alt="Convite da Assembleia de Circuito das Testemunhas de Jeová"
                        style={{ display: "block", width: "100%", maxHeight: "150mm", objectFit: "contain", borderRadius: "8px", boxShadow: "0 3px 10px rgba(120, 75, 20, 0.2)" }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )
          }

          return (
            <div 
              key={semana.id}
              className="vm-page"
              style={{ 
                backgroundColor: "white", 
                padding: "12mm 15mm", 
                width: "210mm",
                height: "297mm",
                boxSizing: "border-box",
                display: "flex",
                flexDirection: "column",
              }}
            >
              {/* Cabeçalho da Congregação */}
              <div style={{ 
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "3px solid #374151",
                paddingBottom: "12px",
                marginBottom: "15px",
                flexShrink: 0
              }}>
                <div style={{ 
                  fontSize: "16px", 
                  fontWeight: "bold", 
                  color: "#111827"
                }}>
                  Parque Sabará - Taubaté SP
                </div>
                <div style={{ 
                  fontSize: "16px", 
                  fontWeight: "bold", 
                  color: "#111827",
                  textAlign: "right"
                }}>
                  Reunião do meio de semana
                </div>
              </div>

              {/* Data e Leitura da Semana */}
              <div style={{ 
                backgroundColor: "#1f2937", 
                color: "white", 
                padding: "12px 18px",
                marginBottom: "15px",
                borderRadius: "6px",
                flexShrink: 0,
              }}>
                <div style={{ fontSize: "15px", fontWeight: "bold" }}>
                  {formatarPeriodoPDF(semana.data_inicio, semana.data_fim)}

                </div>
              </div>

              {/* Presidente e Oração */}
              <div style={{ 
                display: "flex", 
                justifyContent: "space-between",
                fontSize: "14px",
                marginBottom: "12px",
                padding: "10px 14px",
                backgroundColor: "#f3f4f6",
                borderRadius: "6px",
                flexShrink: 0
              }}>
                <div>
                  <span style={{ fontWeight: "700", color: "#374151" }}>Presidente:</span>
                  <span style={{ marginLeft: "8px", color: "#111827", fontWeight: "600" }}>
                    {semana.presidente || "-"}
                  </span>
                </div>
                <div>
                  <span style={{ fontWeight: "700", color: "#374151" }}>Oração:</span>
                  <span style={{ marginLeft: "8px", color: "#111827", fontWeight: "600" }}>
                    {semana.oracao_inicial || "-"}
                  </span>
                </div>
              </div>

              {/* Cântico Inicial */}
              {semana.cantico_inicial && (
                <div style={{ 
                  textAlign: "left", 
                  padding: "10px 14px", 
                  backgroundColor: "#e0e7ff",
                  color: "#3730a3",
                  fontSize: "14px",
                  fontWeight: "700",
                  marginBottom: "12px",
                  borderRadius: "6px",
                  flexShrink: 0
                }}>
                  Cântico {semana.cantico_inicial}: {getCanticoDescricao(semana.cantico_inicial) || semana.cantico_inicial_nome || ""}
                </div>
              )}

              {/* Comentários Iniciais */}
              <div style={{ 
                fontSize: "14px",
                fontWeight: "700",
                color: "#374151",
                padding: "8px 14px",
                marginBottom: "12px",
                flexShrink: 0
              }}>
                Comentários iniciais
              </div>

              {/* TESOUROS DA PALAVRA DE DEUS */}
              {tesouros.length > 0 && (
                <div style={{ marginBottom: "15px", flex: 1, display: "flex", flexDirection: "column" }}>
                  <div style={{ 
                    backgroundColor: "#2a6b77",
                    color: "white",
                    padding: "10px 14px",
                    fontWeight: "bold",
                    fontSize: "14px",
                    borderRadius: "6px 6px 0 0",
                    flexShrink: 0
                  }}>
                    TESOUROS DA PALAVRA DE DEUS
                  </div>
                  <div style={{ padding: "12px 14px", borderRadius: "0 0 6px 6px", border: "1px solid #d1d5db", borderTop: "none", flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-around" }}>
                    {tesouros.map((parte, i) => (
                      <div key={parte.id} style={{ 
                        display: "flex", 
                        justifyContent: "space-between",
                        padding: "8px 0",
                        borderBottom: i < tesouros.length - 1 ? "1px dotted #d1d5db" : "none",
                        fontSize: "14px"
                      }}>
                        <span style={{ color: "#374151" }}>
                          {parte.ordem}. {parte.titulo}
                          {parte.tempo && <span style={{ color: "#6b7280" }}> ({parte.tempo} min)</span>}
                        </span>
                        <span style={{ fontWeight: "700", color: "#111827" }}>
                          {parte.participante_nome || "-"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* FAÇA SEU MELHOR NO MINISTÉRIO */}
              {ministerio.length > 0 && (
                <div style={{ marginBottom: "15px", flex: 1, display: "flex", flexDirection: "column" }}>
                  <div style={{ 
                    backgroundColor: "#c69214",
                    color: "white",
                    padding: "10px 14px",
                    fontWeight: "bold",
                    fontSize: "14px",
                    borderRadius: "6px 6px 0 0",
                    flexShrink: 0
                  }}>
                    FAÇA SEU MELHOR NO MINISTÉRIO
                  </div>
                  <div style={{ padding: "12px 14px", borderRadius: "0 0 6px 6px", border: "1px solid #d1d5db", borderTop: "none", flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-around" }}>
                    {ministerio.map((parte, i) => (
                      <div key={parte.id} style={{ 
                        display: "flex", 
                        justifyContent: "space-between",
                        padding: "8px 0",
                        borderBottom: i < ministerio.length - 1 ? "1px dotted #d1d5db" : "none",
                        fontSize: "14px"
                      }}>
                        <span style={{ color: "#374151" }}>
                          {tesouros.length + i + 1}. {parte.titulo}
                          {parte.tempo && <span style={{ color: "#6b7280" }}> ({parte.tempo} min)</span>}
                        </span>
                        <span style={{ fontWeight: "700", color: "#111827" }}>
                          {parte.participante_nome || "-"}
                          {parte.ajudante_nome && <span> / {parte.ajudante_nome}</span>}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Cântico do Meio */}
              {semana.cantico_meio && (
                <div style={{ 
                  textAlign: "left", 
                  padding: "10px 14px", 
                  backgroundColor: "#e0e7ff",
                  color: "#3730a3",
                  fontSize: "14px",
                  fontWeight: "700",
                  marginBottom: "15px",
                  borderRadius: "6px",
                  flexShrink: 0
                }}>
                  Cântico {semana.cantico_meio}: {getCanticoDescricao(semana.cantico_meio) || semana.cantico_meio_nome || ""}
                </div>
              )}

              {/* NOSSA VIDA CRISTÃ */}
              {vida.length > 0 && (
                <div style={{ marginBottom: "15px", flex: 1, display: "flex", flexDirection: "column" }}>
                  <div style={{ 
                    backgroundColor: "#8b2332",
                    color: "white",
                    padding: "10px 14px",
                    fontWeight: "bold",
                    fontSize: "14px",
                    borderRadius: "6px 6px 0 0",
                    flexShrink: 0
                  }}>
                    NOSSA VIDA CRISTÃ
                  </div>
                  <div style={{ padding: "12px 14px", borderRadius: "0 0 6px 6px", border: "1px solid #d1d5db", borderTop: "none", flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-around" }}>
                    {vida.map((parte, i) => {
                      const numParte = tesouros.length + ministerio.length + i + 1
                      return (
                        <div key={parte.id} style={{ 
                          display: "flex", 
                          justifyContent: "space-between",
                          padding: "8px 0",
                          borderBottom: i < vida.length - 1 ? "1px dotted #d1d5db" : "none",
                          fontSize: "14px"
                        }}>
                          <span style={{ color: "#374151" }}>
                            {numParte}. {parte.titulo}
                            {parte.tempo && <span style={{ color: "#6b7280" }}> ({parte.tempo} min)</span>}
                          </span>
                          <span style={{ fontWeight: "700", color: "#111827" }}>
                            {parte.participante_nome || "-"}
                            {parte.leitor_nome && <span> / {parte.leitor_nome}</span>}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Comentários Finais */}
              <div style={{ 
                fontSize: "14px",
                fontWeight: "700",
                color: "#374151",
                padding: "8px 14px",
                marginBottom: "12px",
                flexShrink: 0
              }}>
                Comentários finais
              </div>

              {/* Cântico Final e Oração */}
              <div style={{ 
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "12px 14px",
                backgroundColor: "#e0e7ff",
                borderRadius: "6px",
                fontSize: "14px",
                flexShrink: 0,
                marginTop: "auto"
              }}>
                <div style={{ 
                  color: "#3730a3",
                  fontWeight: "700"
                }}>
                  {semana.cantico_final && `Cântico ${semana.cantico_final}: ${getCanticoDescricao(semana.cantico_final) || semana.cantico_final_nome || ""}`}
                </div>
                <div>
                  <span style={{ fontWeight: "700", color: "#374151" }}>Oração:</span>
                  <span style={{ marginLeft: "8px", color: "#111827", fontWeight: "600" }}>
                    {oracaoFinal?.oracao_final_nome || "-"}
                  </span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    )
  }
)
PrintVidaMinisterio.displayName = "PrintVidaMinisterio"

// =====================================
// ESTUDO SENTINELA
// =====================================
interface SentinelaParagrafo {
  id: string
  estudo_id: string
  numero: string
  texto_base: string | null
  pergunta: string | null
  resposta: string | null
  imagem_url: string | null
  imagem_descricao: string | null
  imagem_explicacao: string | null
  ordem: number
}

interface SentinelaProps {
  mes: number
  ano: number
  estudos: Estudo[]
  paragrafos?: SentinelaParagrafo[]
  estudoSelecionadoId?: string
}

const textoSentinela = (texto: string | null | undefined) => texto?.trim() || "—"

export const PrintSentinela = forwardRef<HTMLDivElement, SentinelaProps>(
  ({ mes, ano, estudos, paragrafos = [], estudoSelecionadoId = "todas" }, ref) => {
    const estudosParaImprimir = estudoSelecionadoId === "todas"
      ? estudos
      : estudos.filter((estudo) => estudo.id === estudoSelecionadoId)

    return (
      <div ref={ref} className="sentinela-print-wrapper" style={{ width: "210mm", margin: "0 auto", backgroundColor: "white", color: "#263238" }}>
        {estudosParaImprimir.map((estudo) => {
          const itens = paragrafos.filter((item) => item.estudo_id === estudo.id).sort((a, b) => a.ordem - b.ordem)
          return (
            <section key={estudo.id} className="sentinela-print-page" style={{ padding: "8mm 12mm", backgroundColor: "white" }}>
              <header style={{ backgroundColor: "#073b70", color: "white", padding: "4mm 6mm", display: "flex", justifyContent: "space-between", alignItems: "center", borderRadius: "3px" }}>
                <strong style={{ fontSize: "16pt" }}>{formatarPeriodo(estudo.data_inicio, estudo.data_fim).toUpperCase()}</strong>
                <span style={{ fontSize: "10pt" }}>{estudo.numero_estudo}</span>
              </header>
              <div style={{ padding: "10mm 0 5mm" }}>
                <p style={{ margin: 0, color: "#5074ad", fontSize: "13pt", fontWeight: 700 }}>A SENTINELA · ESTUDO {estudo.numero_estudo}</p>
                <h1 style={{ margin: "5mm 0 3mm", color: "#38565b", fontSize: "21pt", lineHeight: 1.15 }}>{estudo.titulo}</h1>
                {estudo.texto_tema && <p style={{ margin: 0, color: "#666", fontSize: "11pt", fontStyle: "italic", whiteSpace: "pre-line" }}>{estudo.texto_tema}</p>}
              </div>
              {estudo.objetivo && <div style={{ borderLeft: "2px solid #b87516", padding: "2mm 4mm", marginBottom: "6mm" }}><strong style={{ display: "block", fontSize: "10pt", color: "#555" }}>OBJETIVO</strong><span style={{ fontSize: "10pt", whiteSpace: "pre-line" }}>{estudo.objetivo}</span></div>}
              <div className="sentinela-print-grid" style={{ columnCount: 2, columnGap: "5mm" }}>
                {itens.map((item) => (
                  <article key={item.id} className="sentinela-print-entry" style={{ fontSize: "10pt", display: "inline-block", width: "100%", breakInside: "avoid", marginBottom: "4mm", verticalAlign: "top" }}>
                    <p style={{ margin: 0, fontWeight: 700, color: "#5074ad" }}>Parágrafo {item.numero}</p>
                    {item.texto_base && <p style={{ margin: "2mm 0", whiteSpace: "pre-line", lineHeight: 1.45 }}>{item.texto_base}</p>}
                    <div style={{ marginTop: "2mm" }}><strong>Pergunta</strong><p style={{ margin: "1mm 0 2mm", whiteSpace: "pre-line", lineHeight: 1.4 }}>{textoSentinela(item.pergunta)}</p><strong>Resposta</strong><p style={{ margin: "1mm 0", whiteSpace: "pre-line", lineHeight: 1.4 }}>{textoSentinela(item.resposta)}</p></div>
                    {item.imagem_url && <figure style={{ margin: "3mm 0 0" }}><img src={item.imagem_url} alt={item.imagem_descricao || `Imagem do parágrafo ${item.numero}`} style={{ display: "block", maxWidth: "100%", maxHeight: "65mm", margin: "0 auto", objectFit: "contain" }} />{item.imagem_descricao && <figcaption style={{ marginTop: "1mm", textAlign: "center", fontSize: "9pt", fontStyle: "italic" }}>{item.imagem_descricao}</figcaption>}{item.imagem_explicacao && <p style={{ margin: "2mm 0 0", whiteSpace: "pre-line", lineHeight: 1.4 }}>{item.imagem_explicacao}</p>}</figure>}
                  </article>
                ))}
              </div>
              <footer style={{ marginTop: "8mm", paddingTop: "2mm", borderTop: "1px solid #ccc", textAlign: "center", color: "#666", fontSize: "8pt" }}>Congregação Parque Sabará · A Sentinela · {getMesAno(mes, ano)}</footer>
            </section>
          )
        })}
      </div>
    )
  }
)
PrintSentinela.displayName = "PrintSentinela"

// =====================================
// REUNIÕES PÚBLICAS
// =====================================
interface ReunioesPublicasProps {
  mes: number
  ano: number
  reunioes: ReuniaoPublica[]
}

export const PrintReunioesPublicas = forwardRef<HTMLDivElement, ReunioesPublicasProps>(
  ({ mes, ano, reunioes }, ref) => {
    return (
      <div ref={ref} style={{
        width: "210mm",
        height: "297mm",
        maxHeight: "297mm",
        padding: "8mm 10mm",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "white",
        color: "black",
        overflow: "hidden"
      }}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          paddingBottom: "5px",
          marginBottom: "8px",
          borderBottom: "2px solid #333",
          flexShrink: 0
        }}>
          <h1 style={{ fontSize: "16px", fontWeight: "bold", margin: 0, color: "#000" }}>Parque Sabará - Taubaté SP</h1>
          <h2 style={{ fontSize: "16px", fontWeight: "bold", margin: 0, color: "#000" }}>Reuniões Públicas - {getMesAno(mes, ano)}</h2>
        </div>

        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", flex: 1 }}>
          <thead>
            <tr style={{ backgroundColor: "#8b2332" }}>
              <th style={{ padding: "5px 10px", border: "1px solid #999", color: "white", textAlign: "left", width: "15%" }}>Data</th>
              <th style={{ padding: "5px 10px", border: "1px solid #999", color: "white", textAlign: "left", width: "45%" }}>Tema do Discurso</th>
              <th style={{ padding: "5px 10px", border: "1px solid #999", color: "white", textAlign: "left", width: "20%" }}>Orador</th>
              <th style={{ padding: "5px 10px", border: "1px solid #999", color: "white", textAlign: "left", width: "20%" }}>Presidente</th>
            </tr>
          </thead>
          <tbody>
            {reunioes.map((reuniao, i) => (
              <tr key={reuniao.id} style={{ backgroundColor: i % 2 === 0 ? "white" : "#f5f5f5" }}>
                <td style={{ padding: "5px 10px", border: "1px solid #ddd" }}>{formatarData(reuniao.data)}</td>
                {reuniao.sem_reuniao ? (
                  <td colSpan={3} style={{ padding: "5px 10px", border: "1px solid #ddd", textAlign: "center", color: "#b91c1c", fontWeight: 700 }}>
                    Não terá reunião{reuniao.motivo_sem_reuniao ? ` — ${reuniao.motivo_sem_reuniao}` : ""}
                  </td>
                ) : (
                  <>
                    <td style={{ padding: "5px 10px", border: "1px solid #ddd" }}>{reuniao.tema || "-"}</td>
                    <td style={{ padding: "5px 10px", border: "1px solid #ddd" }}>{reuniao.orador_nome || "-"}</td>
                    <td style={{ padding: "5px 10px", border: "1px solid #ddd" }}>{reuniao.presidente_nome || "-"}</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ textAlign: "center", fontSize: "12px", color: "#666", padding: "5px", marginTop: "auto", borderTop: "1px solid #ccc", flexShrink: 0 }}>
          Congregação Pq. Sabará - {getMesAno(mes, ano)}
        </div>
      </div>
    )
  }
)
PrintReunioesPublicas.displayName = "PrintReunioesPublicas"

// =====================================
// EQUIPE TÉCNICA
// =====================================
interface EquipeTecnicaProps {
  mes: string
  mesLabel: string
  designacoes: EquipeTecnica[]
}

export const PrintEquipeTecnica = forwardRef<HTMLDivElement, EquipeTecnicaProps>(
  ({ mes, mesLabel, designacoes }, ref) => {
    return (
      <div ref={ref} style={{
        backgroundColor: "white",
        color: "black",
        padding: "5mm 8mm",
        width: "210mm",
        height: "297mm",
        maxHeight: "297mm",
        margin: "0 auto",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden"
      }}>
        {/* Header */}
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          paddingBottom: "5px",
          marginBottom: "6px",
          borderBottom: "2px solid #333",
          flexShrink: 0
        }}>
          <h1 style={{ fontSize: "13px", fontWeight: "bold", margin: 0, color: "#000" }}>Parque Sabará — Taubaté SP</h1>
          <h2 style={{ fontSize: "13px", fontWeight: "bold", margin: 0, color: "#000" }}>Programação da Congregação</h2>
        </div>

        {/* Banner do mês */}
        <div style={{
          backgroundColor: "#1f2937",
          color: "white",
          padding: "5px 10px",
          textAlign: "center",
          fontWeight: "bold",
          fontSize: "11px",
          marginBottom: "6px",
          borderRadius: "3px",
          flexShrink: 0,
          textTransform: "uppercase",
          letterSpacing: "1px"
        }}>
          {mesLabel.toUpperCase()}
        </div>

        {/* Título seção */}
        <div style={{
          backgroundColor: "#2a6b77",
          color: "white",
          padding: "5px 10px",
          fontWeight: "bold",
          fontSize: "10px",
          marginBottom: "1px",
          borderRadius: "3px 3px 0 0",
          flexShrink: 0
        }}>
          DESIGNAÇÕES TÉCNICAS
        </div>

        {/* Tabela */}
        <table style={{ 
          width: "100%", 
          borderCollapse: "collapse", 
          fontSize: "9px",
          flex: 1
        }}>
          <thead>
            <tr style={{ backgroundColor: "#f3f4f6" }}>
              <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", color: "#374151", textAlign: "center", width: "10%" }}>Data</th>
              <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", color: "#374151", textAlign: "center" }}>Indicadores</th>
              <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", color: "#374151", textAlign: "center" }}>Mic. Volante</th>
              <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", color: "#374151", textAlign: "center" }}>Áudio e Vídeo</th>
              <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", color: "#374151", textAlign: "center" }}>Palco</th>
            </tr>
          </thead>
          <tbody>
            {designacoes.map((d, i) => {
              const diaSemana = new Date(d.data + "T12:00:00").getDay()
              const isQuarta = diaSemana === 3
              const isSabado = diaSemana === 6
              const isQuinta = diaSemana === 4
              const isDomingo = diaSemana === 0
              const siglaDia = isQuarta ? "QUA" : isSabado ? "SÁB" : isQuinta ? "QUI" : isDomingo ? "DOM" : "—"
              const corDia = isQuarta ? "#2563eb" : isSabado ? "#16a34a" : isQuinta ? "#2563eb" : isDomingo ? "#16a34a" : "#6b7280"
              return (
              <tr key={d.id} style={{ backgroundColor: i % 2 === 0 ? "white" : "#f9fafb" }}>
                <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center", fontWeight: "bold", whiteSpace: "nowrap" }}>
                  <span style={{
                    display: "inline-block",
                    backgroundColor: corDia,
                    color: "white",
                    borderRadius: "3px",
                    padding: "0px 3px",
                    fontSize: "6.5px",
                    fontWeight: "800",
                    marginRight: "4px",
                    verticalAlign: "middle",
                  }}>
                    {siglaDia}
                  </span>
                  {formatarData(d.data)}
                </td>
                <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>
                  {d.indicador1_nome || "-"}{d.indicador2_nome ? ` / ${d.indicador2_nome}` : ""}
                </td>
                <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>
                  {d.microvolante1_nome || "-"}{d.microvolante2_nome ? ` / ${d.microvolante2_nome}` : ""}
                </td>
                <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>
                  {d.som_nome || "-"}
                </td>
                <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>
                  {d.microvolante_palco === 1
                    ? (d.microvolante1_nome || "-")
                    : d.microvolante_palco === 2
                    ? (d.microvolante2_nome || "-")
                    : "-"}
                </td>
              </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    )
  }
)
PrintEquipeTecnica.displayName = "PrintEquipeTecnica"

// =====================================
// GRUPOS DE ESTUDO
// =====================================
interface GruposEstudoProps {
  grupos: Grupo[]
  publicadores: Publicador[]
  getDirigente: (grupoId: number) => Publicador | undefined
  getAuxiliar: (grupoId: number) => Publicador | undefined
}

export const PrintGruposEstudo = forwardRef<HTMLDivElement, GruposEstudoProps>(
  ({ grupos, publicadores, getDirigente, getAuxiliar }, ref) => {
    const getPublicadoresPorGrupo = (grupoId: number) => {
      return publicadores.filter(p => p.grupo_id === grupoId && p.ativo)
    }

    // Calcula o número de colunas baseado na quantidade de grupos
    const numGrupos = grupos.length
    const gridCols = numGrupos <= 4 ? 2 : numGrupos <= 6 ? 3 : 3

    return (
      <div ref={ref} style={{
        backgroundColor: "white",
        color: "black",
        padding: "8mm 10mm",
        width: "210mm",
        height: "297mm",
        maxHeight: "297mm",
        margin: "0 auto",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden"
      }}>
        {/* Header */}
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          paddingBottom: "5px",
          marginBottom: "8px",
          borderBottom: "2px solid #333",
          flexShrink: 0
        }}>
          <h1 style={{ fontSize: "16px", fontWeight: "bold", margin: 0, color: "#000" }}>
            Parque Sabará - Taubaté SP
          </h1>
          <h2 style={{ fontSize: "16px", fontWeight: "bold", margin: 0, color: "#000" }}>
            Grupos de Estudos
          </h2>
        </div>

        {/* Grid de grupos */}
        <div style={{
          display: "grid",
          gridTemplateColumns: `repeat(${gridCols}, 1fr)`,
          gap: "6px",
          flex: 1,
          alignContent: "start"
        }}>
          {grupos.map((grupo) => {
            const dirigente = getDirigente(grupo.id)
            const auxiliar = getAuxiliar(grupo.id)
            const membros = getPublicadoresPorGrupo(grupo.id)

            return (
              <div key={grupo.id} style={{
                border: "1px solid #999",
                padding: "0",
                pageBreakInside: "avoid",
                borderRadius: "3px",
                overflow: "hidden"
              }}>
                {/* Header do grupo */}
                <div style={{
                  backgroundColor: "#059669",
                  color: "white",
                  padding: "4px 8px",
                  fontWeight: "bold",
                  fontSize: "11px",
                  textAlign: "center"
                }}>
                  GRUPO {grupo.numero}
                </div>
                
                <div style={{ padding: "5px 8px" }}>
                  {/* Dirigente e Auxiliar */}
                  {dirigente && (
                    <div style={{ fontSize: "10px", marginBottom: "2px", lineHeight: "1.4" }}>
                      <strong>Dir:</strong> {dirigente.nome}
                    </div>
                  )}
                  {auxiliar && (
                    <div style={{ fontSize: "10px", marginBottom: "4px", lineHeight: "1.4" }}>
                      <strong>Aux:</strong> {auxiliar.nome}
                    </div>
                  )}

                  {/* Lista de membros */}
                  <div style={{ borderTop: "1px solid #ddd", paddingTop: "4px" }}>
                    {membros.map((membro, idx) => (
                      <div key={membro.id} style={{
                        padding: "2px 0",
                        borderBottom: idx < membros.length - 1 ? "1px dotted #ddd" : "none",
                        fontSize: "9px",
                        lineHeight: "1.4"
                      }}>
                        {membro.nome}
                        {membro.anciao && <span style={{ color: "#1e40af", fontWeight: "bold" }}> (A)</span>}
                        {membro.servo_ministerial && <span style={{ color: "#92400e", fontWeight: "bold" }}> (SM)</span>}
                        {membro.pioneiro_regular && <span style={{ color: "#065f46", fontWeight: "bold" }}> (PR)</span>}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Legenda */}
        <div style={{
          display: "flex",
          gap: "12px",
          justifyContent: "center",
          padding: "6px",
          backgroundColor: "#f3f4f6",
          marginTop: "8px",
          fontSize: "11px",
          flexShrink: 0
        }}>
          <span style={{ display: "flex", alignItems: "center", gap: "3px" }}>
            <span style={{ backgroundColor: "#dbeafe", color: "#1e40af", padding: "1px 4px", borderRadius: "2px", fontWeight: "bold" }}>A</span>
            <span>Ancião</span>
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: "3px" }}>
            <span style={{ backgroundColor: "#fef3c7", color: "#92400e", padding: "1px 4px", borderRadius: "2px", fontWeight: "bold" }}>SM</span>
            <span>Servo Ministerial</span>
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: "3px" }}>
            <span style={{ backgroundColor: "#d1fae5", color: "#065f46", padding: "1px 4px", borderRadius: "2px", fontWeight: "bold" }}>PR</span>
            <span>Pioneiro Regular</span>
          </span>
        </div>

        {/* Rodapé */}
        <div style={{
          textAlign: "center",
          fontSize: "12px",
          color: "#666",
          padding: "5px",
          marginTop: "auto",
          borderTop: "1px solid #ccc",
          flexShrink: 0
        }}>
          Congregação Pq. Sabará - Grupos de Estudos
        </div>
      </div>
    )
  }
)
PrintGruposEstudo.displayName = "PrintGruposEstudo"

// =====================================
// LIMPEZA DO SALÃO (4 MESES)
// =====================================
interface LimpezaSalaoMes {
  mes: number
  ano: number
  escalas: LimpezaSalaoEscala[]
}

interface LimpezaSalaoEscala {
  id: string
  semana: number
  data_inicio: string
  data_fim: string
  grupo_nome: string | null
  grupo_local: string | null
  limpeza_semanal_grupo_nome: string | null
  limpeza_semanal_grupo_local: string | null
  sem_reuniao: boolean
  motivo_sem_reuniao: string | null
}

interface LimpezaSalaoProps {
  mes: number
  ano: number
  escalas: LimpezaSalao[]
  meses?: LimpezaSalaoMes[]
}

// Mostra os dias de reunião conforme a regra válida para a semana.
const formatarPeriodoSemana = (inicio: string, _fim: string) => {
  const inicioSemana = new Date(inicio + "T12:00:00")
  const novoCalendario = inicioSemana >= new Date(2027, 0, 1)
  const primeiroDia = new Date(inicioSemana)
  primeiroDia.setDate(inicioSemana.getDate() + (novoCalendario ? 3 : 4))
  const segundoDia = new Date(inicioSemana)
  segundoDia.setDate(inicioSemana.getDate() + (novoCalendario ? 6 : 7))
  const fmt = (d: Date) =>
    `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}`
  return `${novoCalendario ? "Qua" : "Qui"} ${fmt(primeiroDia)} / ${novoCalendario ? "Sáb" : "Dom"} ${fmt(segundoDia)}`
}

// Paleta de cores por mês — 4 variações distintas
const CORES_MES = [
  { bg: "#1e3a5f", accent: "#2563eb", light: "#eff6ff", border: "#bfdbfe", stripe: "#f8faff", text: "#1e3a5f" },
  { bg: "#14532d", accent: "#16a34a", light: "#f0fdf4", border: "#bbf7d0", stripe: "#f6fef8", text: "#14532d" },
  { bg: "#7c2d12", accent: "#ea580c", light: "#fff7ed", border: "#fed7aa", stripe: "#fffaf6", text: "#7c2d12" },
  { bg: "#4a1d96", accent: "#7c3aed", light: "#f5f3ff", border: "#ddd6fe", stripe: "#faf9ff", text: "#4a1d96" },
]

// Formata o local: se houver local cadastrado mostra ele, senão mostra "Salão do Reino"
const formatarLocal = (local: string | null) =>
  local && local.trim() ? local.trim() : "Sal��o do Reino"

export const PrintLimpezaSalao = forwardRef<HTMLDivElement, LimpezaSalaoProps>(
  ({ mes, ano, escalas, meses }, ref) => {
    const mesesParaImprimir = meses && meses.length > 0 ? meses : []

    const nomeMesInicio = mesesParaImprimir.length > 0
      ? getMesAno(mesesParaImprimir[0].mes, mesesParaImprimir[0].ano)
      : getMesAno(mes, ano)
    const nomeMesFim = mesesParaImprimir.length > 1
      ? getMesAno(mesesParaImprimir[mesesParaImprimir.length - 1].mes, mesesParaImprimir[mesesParaImprimir.length - 1].ano)
      : nomeMesInicio

    return (
      <div ref={ref} style={{
        backgroundColor: "#ffffff",
        color: "#111827",
        padding: "12mm 14mm 10mm 14mm",
        width: "210mm",
        minHeight: "297mm",
        maxHeight: "297mm",
        margin: "0 auto",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        fontFamily: "'Arial', 'Helvetica Neue', sans-serif",
      }}>

        {/* ── Cabeçalho ── */}
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingBottom: "8px",
          marginBottom: "10px",
          borderBottom: "3px solid #111827",
          flexShrink: 0,
        }}>
          {/* Lado esquerdo — identidade */}
          <div>
            <div style={{ fontSize: "16px", fontWeight: "800", color: "#111827", letterSpacing: "-0.3px", lineHeight: 1.2 }}>
              Congregação Parque Sabará
            </div>
            <div style={{ fontSize: "10.5px", color: "#6b7280", marginTop: "2px", letterSpacing: "0.2px" }}>
              Testemunhas de Jeová — Taubaté, SP
            </div>
          </div>
          {/* Lado direito — título do documento */}
          <div style={{ textAlign: "right" }}>
            <div style={{
              fontSize: "13px", fontWeight: "800", color: "#111827",
              textTransform: "uppercase", letterSpacing: "0.8px",
            }}>
              Escala de Limpeza
            </div>
            <div style={{ fontSize: "11px", color: "#6b7280", marginTop: "2px" }}>
              {nomeMesInicio}{nomeMesFim !== nomeMesInicio ? ` — ${nomeMesFim}` : ""}
            </div>
          </div>
        </div>

        {/* ── Legenda de colunas ── */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "22% 39% 39%",
          gap: "0",
          marginBottom: "8px",
          padding: "4px 8px",
          backgroundColor: "#f3f4f6",
          borderRadius: "4px",
          flexShrink: 0,
        }}>
          {["Período", "Limpeza do Salão do Reino", "Limpeza Semanal"].map((col) => (
            <div key={col} style={{
              fontSize: "9px", fontWeight: "700", color: "#374151",
              textTransform: "uppercase", letterSpacing: "0.6px",
            }}>{col}</div>
          ))}
        </div>

        {/* ── Blocos de meses ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: "10px", flex: 1, overflow: "hidden" }}>
          {mesesParaImprimir.map((mesData, idx) => {
            const cor = CORES_MES[idx % CORES_MES.length]
            return (
              <div key={`${mesData.ano}-${mesData.mes}`} style={{
                flexShrink: 0,
                borderRadius: "6px",
                overflow: "hidden",
                border: `1.5px solid ${cor.border}`,
              }}>

                {/* Cabeçalho do mês */}
                <div style={{
                  backgroundColor: cor.bg,
                  color: "white",
                  padding: "5px 10px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}>
                  <span style={{
                    fontWeight: "800", fontSize: "11px",
                    letterSpacing: "1px", textTransform: "uppercase",
                  }}>
                    {getMesAno(mesData.mes, mesData.ano)}
                  </span>
                  <span style={{
                    fontSize: "9px", fontWeight: "500",
                    backgroundColor: "rgba(255,255,255,0.2)",
                    padding: "1px 7px", borderRadius: "8px",
                  }}>
                    {mesData.escalas.length} {mesData.escalas.length === 1 ? "semana" : "semanas"}
                  </span>
                </div>

                {mesData.escalas.length === 0 ? (
                  <div style={{
                    padding: "7px 10px", fontSize: "10.5px",
                    color: "#9ca3af", textAlign: "center",
                    fontStyle: "italic", backgroundColor: "#fafafa",
                  }}>
                    Nenhuma designação cadastrada.
                  </div>
                ) : (
                  <div>
                    {mesData.escalas.map((escala, i) => {
                      const isLast = i === mesData.escalas.length - 1
                      const bgRow = i % 2 === 0 ? "white" : cor.stripe
                      const borderRow = isLast ? "none" : `1px solid ${cor.border}`
                      return (
                        <div key={escala.id} style={{
                          display: "grid",
                          gridTemplateColumns: "22% 39% 39%",
                          backgroundColor: bgRow,
                          borderBottom: borderRow,
                        }}>
                          {/* Período */}
                          <div style={{
                            padding: "6px 10px",
                            borderRight: `1px solid ${cor.border}`,
                          }}>
                            <div style={{ fontSize: "10.5px", fontWeight: "700", color: "#111827", lineHeight: 1.3 }}>
                              {formatarPeriodoSemana(escala.data_inicio, escala.data_fim)}
                            </div>
                          </div>

                          {/* Limpeza do Salão */}
                          <div style={{
                            padding: "6px 10px",
                            borderRight: `1px solid ${cor.border}`,
                          }}>
                            {escala.sem_reuniao ? (
                              <div style={{ padding: "5px 7px", borderRadius: "4px", backgroundColor: "#fff7ed", border: "1px solid #fed7aa" }}>
                                <div style={{ fontSize: "10px", fontWeight: "800", color: "#c2410c", lineHeight: 1.3 }}>Não haverá reunião nesta semana</div>
                                {escala.motivo_sem_reuniao && <div style={{ fontSize: "9px", color: "#9a3412", marginTop: "3px", lineHeight: 1.3 }}>{escala.motivo_sem_reuniao}</div>}
                              </div>
                            ) : escala.grupo_nome ? (
                              <>
                                <div style={{ fontSize: "11px", fontWeight: "700", color: "#111827", lineHeight: 1.3 }}>
                                  {escala.grupo_nome}
                                </div>
                                <div style={{
                                  fontSize: "9.5px", color: cor.accent,
                                  fontWeight: "600", marginTop: "1px",
                                  letterSpacing: "0.1px",
                                }}>
                                  {formatarLocal(escala.grupo_local)}
                                </div>
                              </>
                            ) : (
                              <div style={{ fontSize: "10.5px", color: "#9ca3af", fontStyle: "italic" }}>—</div>
                            )}
                          </div>

                          {/* Limpeza Semanal */}
                          <div style={{ padding: "6px 10px" }}>
                            {escala.sem_reuniao ? (
                              <div style={{ fontSize: "10.5px", color: "#9ca3af", fontStyle: "italic" }}>—</div>
                            ) : escala.limpeza_semanal_grupo_nome ? (
                              <>
                                <div style={{ fontSize: "11px", fontWeight: "700", color: "#111827", lineHeight: 1.3 }}>
                                  {escala.limpeza_semanal_grupo_nome}
                                </div>
                                <div style={{
                                  fontSize: "9.5px", color: cor.accent,
                                  fontWeight: "600", marginTop: "1px",
                                  letterSpacing: "0.1px",
                                }}>
                                  {formatarLocal(escala.limpeza_semanal_grupo_local ?? null)}
                                </div>
                              </>
                            ) : (
                              <div style={{ fontSize: "10.5px", color: "#9ca3af", fontStyle: "italic" }}>—</div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* ── Rodapé ── */}
        <div style={{
          marginTop: "auto",
          paddingTop: "7px",
          borderTop: "1px solid #e5e7eb",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexShrink: 0,
        }}>
          <span style={{ fontSize: "8.5px", color: "#9ca3af" }}>
            Congregação Pq. Sabará — Escala de Limpeza do Salão
          </span>
          <span style={{ fontSize: "8.5px", color: "#9ca3af" }}>
            Impresso em {new Date().toLocaleDateString("pt-BR")}
          </span>
        </div>
      </div>
    )
  }
)
PrintLimpezaSalao.displayName = "PrintLimpezaSalao"

// =====================================
// SERVIÇO DE CAMPO
// =====================================
interface ServicoCampoProps {
  mes: number
  ano: number
  escalas: ServicoCampo[]
}

export const PrintServicoCampo = forwardRef<HTMLDivElement, ServicoCampoProps>(
  ({ mes, ano, escalas }, ref) => {
    return (
      <div ref={ref} style={{
        backgroundColor: "white",
        color: "black",
        padding: "8mm 10mm",
        width: "210mm",
        height: "297mm",
        maxHeight: "297mm",
        margin: "0 auto",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden"
      }}>
        {/* Header */}
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          paddingBottom: "5px",
          marginBottom: "8px",
          borderBottom: "2px solid #333",
          flexShrink: 0
        }}>
          <h1 style={{ fontSize: "13px", fontWeight: "bold", margin: 0, color: "#000" }}>Parque Sabará - Taubaté SP</h1>
          <h2 style={{ fontSize: "13px", fontWeight: "bold", margin: 0, color: "#000" }}>Dirigentes de Campo - {getMesAno(mes, ano)}</h2>
        </div>

        {/* Tabela */}
        <table style={{ 
          width: "100%", 
          borderCollapse: "collapse", 
          fontSize: "9px",
          flex: 1
        }}>
          <thead>
            <tr style={{ backgroundColor: "#059669" }}>
              <th style={{ padding: "5px 8px", border: "1px solid #999", color: "white", textAlign: "left", width: "25%" }}>Data</th>
              <th style={{ padding: "5px 8px", border: "1px solid #999", color: "white", textAlign: "left", width: "75%" }}>Dirigente / situação</th>
            </tr>
          </thead>
          <tbody>
            {escalas.map((escala, i) => (
              <tr key={escala.id} style={{ backgroundColor: i % 2 === 0 ? "white" : "#f5f5f5" }}>
                <td style={{ padding: "5px 8px", border: "1px solid #ddd", fontWeight: "500" }}>{formatarData(escala.data)}</td>
                <td style={{ padding: "5px 8px", border: "1px solid #ddd" }}>
                  {escala.tipo === "nao_tera" ? `Não terá${escala.motivo ? ` — ${escala.motivo}` : ""}` : escala.tipo === "grupo" ? "GRUPO" : escala.tipo === "salao" ? `Salão${escala.dirigente_nome ? ` — ${escala.dirigente_nome}` : ""}` : escala.dirigente_nome || "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Rodapé */}
        <div style={{
          textAlign: "center",
          fontSize: "8px",
          color: "#666",
          padding: "5px",
          marginTop: "auto",
          borderTop: "1px solid #ccc",
          flexShrink: 0
        }}>
          Congregação Pq. Sabará - {getMesAno(mes, ano)}
        </div>
      </div>
    )
  }
)
PrintServicoCampo.displayName = "PrintServicoCampo"

// =====================================
// VISITA DO SUPERINTENDENTE DE SERVIÇO
// =====================================
interface VisitaSupServicoPrint {
  id: string
  data: string
  anciao?: { nome?: string | null } | null
  grupo?: { nome?: string | null } | null
}

interface VisitasSupServicoProps {
  mes: number
  ano: number
  visitas: VisitaSupServicoPrint[]
}

export const PrintVisitasSupServico = forwardRef<HTMLDivElement, VisitasSupServicoProps>(
  ({ mes, ano, visitas }, ref) => {
    const formatarDataCompleta = (data: string) => new Date(`${data}T12:00:00`).toLocaleDateString("pt-BR", {
      weekday: "long", day: "2-digit", month: "long", year: "numeric",
    })

    return (
      <div ref={ref} style={{ backgroundColor: "#ffffff", color: "#172033", width: "210mm", minHeight: "297mm", padding: "14mm", margin: "0 auto", boxSizing: "border-box", fontFamily: "Arial, sans-serif" }}>
        <header style={{ borderBottom: "3px solid #163f67", paddingBottom: "14px", display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "20px" }}>
          <div>
            <div style={{ color: "#c58b12", fontSize: "11px", fontWeight: 700, letterSpacing: "1.5px", textTransform: "uppercase" }}>Quadro de Anúncios</div>
            <h1 style={{ margin: "6px 0 0", color: "#163f67", fontSize: "27px", lineHeight: 1.1 }}>Visita do Sup. Serviço</h1>
            <p style={{ margin: "7px 0 0", color: "#667085", fontSize: "14px" }}>Programação das visitas aos grupos de campo</p>
          </div>
        </header>

        <section style={{ marginTop: "24px", padding: "18px 20px", border: "1px solid #d7dee8", borderRadius: "8px", backgroundColor: "#f7f9fc" }}>
          <div style={{ color: "#163f67", fontSize: "13px", fontWeight: 700, letterSpacing: "0.8px", textTransform: "uppercase" }}>Visitas cadastradas</div>
          <p style={{ margin: "7px 0 0", color: "#667085", fontSize: "14px" }}>Confira todas as visitas na ordem em que foram cadastradas.</p>
        </section>

        <main style={{ marginTop: "20px" }}>
          {visitas.length === 0 ? (
            <div style={{ border: "1px dashed #b8c4d3", borderRadius: "8px", padding: "42px 20px", textAlign: "center", color: "#667085" }}>Nenhuma visita cadastrada.</div>
          ) : (
            <div style={{ display: "grid", gap: "10px" }}>
              {visitas.map((visita, index) => (
                <article key={visita.id} style={{ display: "grid", gridTemplateColumns: "34% 33% 33%", alignItems: "center", minHeight: "65px", border: "1px solid #d7dee8", borderRadius: "8px", overflow: "hidden", backgroundColor: index % 2 === 0 ? "#ffffff" : "#f8fafc" }}>
                  <div style={{ padding: "14px 16px", backgroundColor: "#163f67", color: "#ffffff", height: "100%", boxSizing: "border-box" }}>
                    <div style={{ fontSize: "11px", opacity: 0.8, textTransform: "uppercase", letterSpacing: "0.7px" }}>Data da visita</div>
                    <div style={{ marginTop: "5px", fontSize: "15px", fontWeight: 700 }}>{formatarDataCompleta(visita.data)}</div>
                  </div>
                  <div style={{ padding: "12px 16px", borderRight: "1px solid #d7dee8" }}>
                    <div style={{ fontSize: "10px", color: "#667085", textTransform: "uppercase", letterSpacing: "0.7px" }}>Grupo de campo</div>
                    <div style={{ marginTop: "5px", fontSize: "15px", fontWeight: 700, color: "#172033" }}>{visita.grupo?.nome || "Não informado"}</div>
                  </div>
                  <div style={{ padding: "12px 16px" }}>
                    <div style={{ fontSize: "10px", color: "#667085", textTransform: "uppercase", letterSpacing: "0.7px" }}>Ancião responsável</div>
                    <div style={{ marginTop: "5px", fontSize: "15px", fontWeight: 700, color: "#172033" }}>{visita.anciao?.nome || "Não informado"}</div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </main>

        <footer style={{ marginTop: "30px", paddingTop: "12px", borderTop: "1px solid #d7dee8", color: "#667085", fontSize: "11px", textAlign: "center" }}>Congregação Pq. Sabará · Quadro de Anúncios</footer>
      </div>
    )
  },
)
PrintVisitasSupServico.displayName = "PrintVisitasSupServico"

// =====================================
// PROGRAMAÇÃO DA CONGREGAÇÃO (EQUIPE TÉCNICA)
// =====================================
interface DesignacaoTecnica {
  id: string
  data: string
  dia_semana: string
  indicador1: string | null
  indicador2: string | null
  mic_volante1: string | null
  mic_volante2: string | null
  audio_video: string | null
  palco: string | null
}

interface ReuniaoPublicaDesig {
  id: string
  data: string
  presidente: string | null
  leitor_sentinela: string | null
  sem_reuniao?: boolean
  motivo_sem_reuniao?: string | null
}

interface ArranjoDiscurso {
  id: string
  data: string
  tema: string | null
  orador: string | null
  congregacao: string | null
  salao: string | null
  sem_reuniao?: boolean
  motivo_sem_reuniao?: string | null
  }

interface AssistenciaReuniao {
  id: string
  data: string
  dia_semana: string
  presencial: number
  zoom: number
}

interface ProgramacaoCongregacaoProps {
  mes: number
  ano: number
  designacoesTecnicas: DesignacaoTecnica[]
  reunioesPublicas: ReuniaoPublicaDesig[]
  discursos: ArranjoDiscurso[]
  assistencias: AssistenciaReuniao[]
}

// Função para formatar data curta (ex: "02/04")
const formatarDataCurta = (data: string) => {
  const d = new Date(data + "T12:00:00")
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}`
}

// Função para formatar dia da semana
const formatarDiaSemana = (data: string) => {
  const d = new Date(data + "T12:00:00")
  const dias = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"]
  return dias[d.getDay()]
}

export const PrintProgramacaoCongregacao = forwardRef<HTMLDivElement, ProgramacaoCongregacaoProps>(
  ({ mes, ano, designacoesTecnicas, reunioesPublicas, discursos, assistencias }, ref) => {
    
    // Agrupar por semanas (quinta + domingo)
    const semanas: { quinta?: DesignacaoTecnica; domingo?: DesignacaoTecnica; reuniaoPublica?: ReuniaoPublicaDesig; discurso?: ArranjoDiscurso }[] = []
    
    // Ordenar por data
    const todasDatas = [...designacoesTecnicas].sort((a, b) => a.data.localeCompare(b.data))
    
    // Agrupar quinta com seu domingo seguinte
    let semanaAtual: typeof semanas[0] = {}
    todasDatas.forEach(d => {
      if (d.dia_semana === 'QUINTA') {
        if (semanaAtual.quinta) {
          semanas.push(semanaAtual)
          semanaAtual = {}
        }
        semanaAtual.quinta = d
      } else if (d.dia_semana === 'DOMINGO') {
        semanaAtual.domingo = d
        // Buscar reunião pública e discurso para este domingo
        semanaAtual.reuniaoPublica = reunioesPublicas.find(r => r.data === d.data)
        semanaAtual.discurso = discursos.find(disc => disc.data === d.data)
        semanas.push(semanaAtual)
        semanaAtual = {}
      }
    })
    if (semanaAtual.quinta || semanaAtual.domingo) {
      semanas.push(semanaAtual)
    }

    return (
      <div ref={ref} className="programacao-print" style={{ 
        backgroundColor: "white", 
        padding: "5mm 8mm", 
        width: "210mm",
        height: "297mm",
        maxHeight: "297mm",
        margin: "0 auto",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden"
      }}>
        {/* Cabeçalho */}
        <div style={{ 
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "2px solid #374151",
          paddingBottom: "5px",
          marginBottom: "8px",
          flexShrink: 0
        }}>
          <div style={{ fontSize: "13px", fontWeight: "bold", color: "#111827" }}>
            Parque Sabará — Taubaté SP
          </div>
          <div style={{ fontSize: "13px", fontWeight: "bold", color: "#111827" }}>
            Programação da Congregação
          </div>
        </div>

        {/* Banner do mês */}
        <div style={{
          backgroundColor: "#1f2937",
          color: "white",
          padding: "6px 10px",
          textAlign: "center",
          fontWeight: "bold",
          fontSize: "11px",
          marginBottom: "8px",
          borderRadius: "3px",
          flexShrink: 0,
          textTransform: "uppercase",
          letterSpacing: "1px"
        }}>
          {getMesAno(mes, ano).toUpperCase()}
        </div>

        {/* Tabela de Equipe Técnica */}
        <div style={{ marginBottom: "8px" }}>
          <div style={{ 
            backgroundColor: "#2a6b77",
            color: "white",
            padding: "5px 10px",
            fontWeight: "bold",
            fontSize: "10px",
            marginBottom: "1px",
            borderRadius: "3px 3px 0 0"
          }}>
            DESIGNAÇÕES TÉCNICAS
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "8px" }}>
            <thead>
              <tr style={{ backgroundColor: "#f3f4f6" }}>
                <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center", width: "10%" }}>Data</th>
                <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>Indicadores</th>
                <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>Mic. Volante</th>
                <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>Áudio e Vídeo</th>
                <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>Palco</th>
              </tr>
            </thead>
            <tbody>
              {designacoesTecnicas.map((d, i) => {
                const diaSemana = new Date(d.data + "T12:00:00").getDay()
                const isQuarta = diaSemana === 3
                const isSabado = diaSemana === 6
                const isQuinta = diaSemana === 4
                const isDomingo = diaSemana === 0
                const corDia = isQuarta || isQuinta ? "#2563eb" : isSabado || isDomingo ? "#16a34a" : "#6b7280"
                const siglaDia = isQuarta ? "QUA" : isSabado ? "SÁB" : isQuinta ? "QUI" : isDomingo ? "DOM" : "—"
                return (
                <tr key={d.id} style={{ backgroundColor: i % 2 === 0 ? "white" : "#f9fafb" }}>
                  <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center", fontWeight: "bold" }}>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2px" }}>
                      <span style={{
                        display: "inline-block",
                    backgroundColor: corDia,
                        color: "white",
                        borderRadius: "4px",
                        padding: "0px 4px",
                        fontSize: "7px",
                        fontWeight: "800",
                        letterSpacing: "0.3px",
                      }}>
                        {siglaDia}
                      </span>
                      {formatarDataCurta(d.data)}
                    </div>
                  </td>
                  <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>
                    {d.indicador1}{d.indicador2 ? ` / ${d.indicador2}` : ""}
                  </td>
                  <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>
                    {d.mic_volante1}{d.mic_volante2 ? ` / ${d.mic_volante2}` : ""}
                  </td>
                  <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>{d.audio_video || "-"}</td>
                  <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>{d.palco || "-"}</td>
                </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Reunião Pública */}
        <div style={{ marginBottom: "8px" }}>
          <div style={{ 
            backgroundColor: "#c69214",
            color: "white",
            padding: "5px 10px",
            fontWeight: "bold",
            fontSize: "10px",
            marginBottom: "1px",
            borderRadius: "3px 3px 0 0"
          }}>
            REUNIÃO PÚBLICA — PRESIDENTE E LEITOR
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "8px" }}>
            <thead>
              <tr style={{ backgroundColor: "#f3f4f6" }}>
                <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center", width: "18%" }}>Data</th>
                <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center", width: "41%" }}>Presidente de Conferência</th>
                <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center", width: "41%" }}>Leitor de A Sentinela</th>
              </tr>
            </thead>
            <tbody>
              {reunioesPublicas.map((r, i) => (
                <tr key={r.id} style={{ backgroundColor: i % 2 === 0 ? "white" : "#f9fafb" }}>
                  <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center", fontWeight: "bold" }}>
                    {formatarDataCurta(r.data)}
                  </td>
{r.sem_reuniao ? (
              <td colSpan={2} style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center", color: "#b91c1c", fontWeight: 700 }}>
                Não terá reunião{r.motivo_sem_reuniao ? ` — ${r.motivo_sem_reuniao}` : ""}
              </td>
            ) : (
              <>
                <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>{r.presidente || "-"}</td>
                <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>{r.leitor_sentinela || "-"}</td>
              </>
            )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Arranjo de Discursos */}
        <div style={{ marginBottom: "8px" }}>
          <div style={{ 
            backgroundColor: "#8b2332",
            color: "white",
            padding: "5px 10px",
            fontWeight: "bold",
            fontSize: "10px",
            marginBottom: "1px",
            borderRadius: "3px 3px 0 0"
          }}>
            ARRANJO DE DISCURSOS
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "8px" }}>
            <thead>
              <tr style={{ backgroundColor: "#f3f4f6" }}>
                <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center", width: "12%" }}>Data</th>
                <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center", width: "40%" }}>Tema</th>
                <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center", width: "24%" }}>Orador</th>
                <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center", width: "24%" }}>Salão</th>
              </tr>
            </thead>
            <tbody>
              {discursos.map((d, i) => {
                const statusReuniao = reunioesPublicas.find((r) => r.data === d.data)
                const semReuniao = d.sem_reuniao || statusReuniao?.sem_reuniao
                const motivoSemReuniao = d.motivo_sem_reuniao || statusReuniao?.motivo_sem_reuniao
                return (
                <tr key={d.id} style={{ backgroundColor: i % 2 === 0 ? "white" : "#f9fafb" }}>
                  <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center", fontWeight: "bold" }}>
                    {formatarDataCurta(d.data)}
                  </td>
                  {semReuniao ? (
                    <td colSpan={3} style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center", color: "#b91c1c", fontWeight: 700 }}>
                      Não terá reunião{motivoSemReuniao ? ` — ${motivoSemReuniao}` : ""}
                    </td>
                  ) : (
                    <>
                      <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb" }}>{d.tema || "-"}</td>
                      <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>
                        {d.orador || "-"}
                        {d.congregacao && (
                          <div style={{ fontSize: "7px", color: "#6b7280", marginTop: "1px" }}>{d.congregacao}</div>
                        )}
                      </td>
                      <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center", color: d.salao ? "#1e3a5f" : "#9ca3af", fontStyle: d.salao ? "normal" : "italic" }}>
                        {d.salao || "—"}
                      </td>
                    </>
                  )}
                </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Assistência às Reuniões */}
        {assistencias.length > 0 && (
          <div style={{ marginBottom: "8px", flex: 1 }}>
            <div style={{ 
              backgroundColor: "#374151",
              color: "white",
              padding: "5px 10px",
              fontWeight: "bold",
              fontSize: "10px",
              marginBottom: "1px",
              borderRadius: "3px 3px 0 0"
            }}>
              ASSISTÊNCIA ÀS REUNIÕES
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "8px" }}>
              <thead>
                <tr style={{ backgroundColor: "#f3f4f6" }}>
                  <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>Data</th>
                  <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>Dia</th>
                  <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>Presencial</th>
                  <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>Zoom</th>
                  <th style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {assistencias.map((a, i) => (
                  <tr key={a.id} style={{ backgroundColor: i % 2 === 0 ? "white" : "#f9fafb" }}>
                    <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>{formatarDataCurta(a.data)}</td>
                    <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>{a.dia_semana}</td>
                    <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>{a.presencial}</td>
                    <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center" }}>{a.zoom}</td>
                    <td style={{ padding: "4px 6px", border: "1px solid #e5e7eb", textAlign: "center", fontWeight: "bold" }}>{a.presencial + a.zoom}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    )
  }
)
PrintProgramacaoCongregacao.displayName = "PrintProgramacaoCongregacao"

// =====================================
// ROTEIRO DO PRESIDENTE (REUNIÃO DE MEIO DE SEMANA)
// =====================================
interface RoteiroPresidenteProps {
  mes: number
  ano: number
  semanas: Semana[]
  partes: Parte[]
  canticos?: Cantico[]
}

export const PrintRoteiroPresidente = forwardRef<HTMLDivElement, RoteiroPresidenteProps>(
  ({ mes, ano, semanas, partes, canticos = [] }, ref) => {
    const semanasComReuniao = semanas.filter(s => !s.sem_reuniao)

    const getCanticoDescricao = (numero: number | null) => {
      if (!numero) return ""
      const c = canticos.find(c => c.numero === numero)
      return c ? c.descricao : ""
    }

    // Caixa de anotações reutilizável
    const CaixaAnotacoes = ({ altura = "28px", label }: { altura?: string; label?: string }) => (
      <div style={{
        border: "1px dashed #9ca3af",
        borderRadius: "4px",
        minHeight: altura,
        marginTop: label ? "4px" : "6px",
        padding: "4px 8px",
        backgroundColor: "#fafafa",
        fontSize: "10px",
        color: "#9ca3af",
        fontStyle: "italic",
      }}>
        {label || ""}
      </div>
    )

    return (
      <div ref={ref} className="vm-print-wrapper" style={{ width: "210mm", margin: "0 auto" }}>
        {semanasComReuniao.map((semana, idx) => {
          const partesSemanais = partes.filter(p => p.semana_id === semana.id)
          const tesouros = partesSemanais.filter(p => p.secao === "tesouros").sort((a, b) => a.ordem - b.ordem)
          const ministerio = partesSemanais.filter(p => p.secao === "ministerio").sort((a, b) => a.ordem - b.ordem)
          const vida = partesSemanais.filter(p => p.secao === "vida").sort((a, b) => a.ordem - b.ordem)
          const oracaoFinal = vida.find(p => p.oracao_final_nome)

          // Reunião de meio de semana: quinta até 2026, quarta a partir de 2027.
          const quartaSemana = new Date(semana.data_inicio + "T12:00:00")
          quartaSemana.setDate(quartaSemana.getDate() + ((3 - quartaSemana.getDay() + 7) % 7))
          const diaReuniao = quartaSemana.getFullYear() >= 2027 ? "Quarta-feira" : "Quinta-feira"

          // Índice global de cada parte
          let numGlobal = 0
          const getNum = () => { numGlobal++; return numGlobal }

          return (
            <div
              key={semana.id}
              className="vm-page"
              style={{
                backgroundColor: "white",
                padding: "10mm 14mm",
                width: "210mm",
                minHeight: "297mm",
                boxSizing: "border-box",
                display: "flex",
                flexDirection: "column",
                pageBreakAfter: idx < semanasComReuniao.length - 1 ? "always" : "auto",
              }}
            >
              {/* Cabeçalho */}
              <div style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "3px solid #374151",
                paddingBottom: "10px",
                marginBottom: "12px",
                flexShrink: 0,
              }}>
                <div style={{ fontSize: "15px", fontWeight: "bold", color: "#111827" }}>
                  Parque Sabará — Taubaté SP
                </div>
                <div style={{ fontSize: "13px", fontWeight: "bold", color: "#111827", textAlign: "right" }}>
                  Roteiro do Presidente — {diaReuniao}
                </div>
              </div>

              {/* Banner da semana */}
              <div style={{
                backgroundColor: "#1f2937",
                color: "white",
                padding: "10px 16px",
                borderRadius: "6px",
                marginBottom: "12px",
                fontSize: "14px",
                fontWeight: "bold",
                flexShrink: 0,
              }}>
                {formatarPeriodoPDF(semana.data_inicio, semana.data_fim)}

              </div>

              {/* Presidente e Oração */}
              <div style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "12px",
                marginBottom: "10px",
                flexShrink: 0,
              }}>
                <div style={{ flex: 1, backgroundColor: "#f3f4f6", borderRadius: "6px", padding: "8px 12px" }}>
                  <span style={{ fontSize: "11px", fontWeight: "700", color: "#6b7280", textTransform: "uppercase" }}>Presidente</span>
                  <div style={{ fontSize: "13px", fontWeight: "700", color: "#111827", marginTop: "2px" }}>
                    {semana.presidente || "—"}
                  </div>
                </div>
                <div style={{ flex: 1, backgroundColor: "#f3f4f6", borderRadius: "6px", padding: "8px 12px" }}>
                  <span style={{ fontSize: "11px", fontWeight: "700", color: "#6b7280", textTransform: "uppercase" }}>Oração Inicial</span>
                  <div style={{ fontSize: "13px", fontWeight: "700", color: "#111827", marginTop: "2px" }}>
                    {semana.oracao_inicial || "—"}
                  </div>
                </div>
              </div>

              {/* Cântico Inicial */}
              {semana.cantico_inicial && (
                <div style={{
                  backgroundColor: "#e0e7ff",
                  color: "#3730a3",
                  padding: "8px 14px",
                  borderRadius: "6px",
                  fontSize: "13px",
                  fontWeight: "700",
                  marginBottom: "10px",
                  flexShrink: 0,
                }}>
                  Cântico {semana.cantico_inicial}: {getCanticoDescricao(semana.cantico_inicial) || semana.cantico_inicial_nome || ""}
                </div>
              )}

              {/* Comentários Iniciais */}
              <div style={{ fontSize: "13px", fontWeight: "700", color: "#374151", padding: "4px 0", marginBottom: "4px", flexShrink: 0 }}>
                Comentários iniciais
              </div>

              {/* ── TESOUROS DA PALAVRA DE DEUS ── */}
              {tesouros.length > 0 && (
                <div style={{ marginBottom: "10px", flexShrink: 0 }}>
                  <div style={{
                    backgroundColor: "#2a6b77",
                    color: "white",
                    padding: "7px 12px",
                    fontWeight: "bold",
                    fontSize: "12px",
                    borderRadius: "5px 5px 0 0",
                  }}>
                    TESOUROS DA PALAVRA DE DEUS
                  </div>
                  <div style={{ border: "1px solid #d1d5db", borderTop: "none", borderRadius: "0 0 5px 5px", padding: "8px 12px" }}>
                    {tesouros.map((parte) => {
                      const n = getNum()
                      const isLeituraBiblia = parte.titulo.toLowerCase().includes("leitura da bíblia") || parte.titulo.toLowerCase().includes("leitura da biblia")
                      return (
                        <div key={parte.id} style={{ marginBottom: "8px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: "13px" }}>
                            <span style={{ fontWeight: "700", color: "#111827" }}>
                              {n}. {parte.titulo}
                              {parte.tempo && <span style={{ fontWeight: "400", color: "#6b7280", fontSize: "11px" }}> ({parte.tempo} min)</span>}
                            </span>
                            <span style={{ fontWeight: "700", color: "#1e40af", fontSize: "13px", whiteSpace: "nowrap", marginLeft: "8px" }}>
                              {parte.participante_nome || "—"}
                            </span>
                          </div>
                          {isLeituraBiblia && (
                            // Leitura da Bíblia: leitura, lição, ponto + moldura de anotações
                            <div style={{ marginTop: "4px" }}>
                              <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", fontSize: "11px", color: "#374151", marginBottom: "4px" }}>
                                {parte.textos && parte.textos.length > 0 && (
                                  <span><strong>Leitura:</strong> {parte.textos.join(", ")}</span>
                                )}
                                {parte.licao && (
                                  <span><strong>Lição:</strong> {parte.licao}</span>
                                )}
                                {parte.descricao && (
                                  <span><strong>Ponto:</strong> {parte.descricao}</span>
                                )}
                              </div>
                              <CaixaAnotacoes altura="30px" label="Espaço para anotações..." />
                            </div>
                          )}
                          {/* Partes 1 e 2 (não Leitura da Bíblia): sem moldura */}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* ���─ FAÇA SEU MELHOR NO MINISTÉRIO ── */}
              {ministerio.length > 0 && (
                <div style={{ marginBottom: "10px", flexShrink: 0 }}>
                  <div style={{
                    backgroundColor: "#c69214",
                    color: "white",
                    padding: "7px 12px",
                    fontWeight: "bold",
                    fontSize: "12px",
                    borderRadius: "5px 5px 0 0",
                  }}>
                    FAÇA SEU MELHOR NO MINISTÉRIO
                  </div>
                  <div style={{ border: "1px solid #d1d5db", borderTop: "none", borderRadius: "0 0 5px 5px", padding: "8px 12px" }}>
                    {ministerio.map((parte) => {
                      const n = getNum()
                      return (
                        <div key={parte.id} style={{ marginBottom: "8px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: "13px" }}>
                            <span style={{ fontWeight: "700", color: "#111827" }}>
                              {n}. {parte.titulo}
                              {parte.tempo && <span style={{ fontWeight: "400", color: "#6b7280", fontSize: "11px" }}> ({parte.tempo} min)</span>}
                            </span>
                            <span style={{ fontWeight: "700", color: "#92400e", fontSize: "13px", whiteSpace: "nowrap", marginLeft: "8px" }}>
                              {parte.participante_nome || "—"}
                              {parte.ajudante_nome && <span style={{ fontWeight: "400", color: "#6b7280" }}> / {parte.ajudante_nome}</span>}
                            </span>
                          </div>
                          {/* Lição e Ponto */}
                          {(parte.licao || parte.descricao) && (
                            <div style={{ fontSize: "11px", color: "#374151", marginTop: "2px", display: "flex", gap: "10px" }}>
                              {parte.licao && <span><strong>Lição:</strong> {parte.licao}</span>}
                              {parte.descricao && <span><strong>Ponto:</strong> {parte.descricao}</span>}
                            </div>
                          )}
                          {/* Moldura de anotações para todas as partes do ministério */}
                          <CaixaAnotacoes altura="26px" label="Espaço para anotações..." />
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* ── Cântico do Meio ── */}
              {semana.cantico_meio && (
                <div style={{
                  backgroundColor: "#e0e7ff",
                  color: "#3730a3",
                  padding: "8px 14px",
                  borderRadius: "6px",
                  fontSize: "13px",
                  fontWeight: "700",
                  marginBottom: "10px",
                  flexShrink: 0,
                }}>
                  Cântico {semana.cantico_meio}: {getCanticoDescricao(semana.cantico_meio) || semana.cantico_meio_nome || ""}
                </div>
              )}

              {/* ── NOSSA VIDA CRISTÃ ── */}
              {vida.length > 0 && (
                <div style={{ marginBottom: "10px", flexShrink: 0 }}>
                  <div style={{
                    backgroundColor: "#8b2332",
                    color: "white",
                    padding: "7px 12px",
                    fontWeight: "bold",
                    fontSize: "12px",
                    borderRadius: "5px 5px 0 0",
                  }}>
                    NOSSA VIDA CRISTÃ
                  </div>
                  <div style={{ border: "1px solid #d1d5db", borderTop: "none", borderRadius: "0 0 5px 5px", padding: "8px 12px" }}>
                    {vida.map((parte) => {
                      const n = getNum()
                      const tituloLower = parte.titulo.toLowerCase()
                      const isEstudoCongregacao =
                        tituloLower.includes("estudo b") && // cobre "bíblico" e "biblico"
                        (tituloLower.includes("congreg") || tituloLower.includes("livro"))
                      return (
                        <div key={parte.id} style={{ marginBottom: "8px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: "13px" }}>
                            <span style={{ fontWeight: "700", color: "#111827" }}>
                              {n}. {parte.titulo}
                              {parte.tempo && <span style={{ fontWeight: "400", color: "#6b7280", fontSize: "11px" }}> ({parte.tempo} min)</span>}
                            </span>
                            <div style={{ textAlign: "right", whiteSpace: "nowrap", marginLeft: "8px" }}>
                              {isEstudoCongregacao ? (
                                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "2px" }}>
                                  {parte.participante_nome && (
                                    <span style={{ fontSize: "12px", fontWeight: "700", color: "#7f1d1d" }}>
                                      Dirigente: {parte.participante_nome}
                                    </span>
                                  )}
                                  {parte.leitor_nome && (
                                    <span style={{ fontSize: "11px", fontWeight: "600", color: "#374151" }}>
                                      Leitor: {parte.leitor_nome}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span style={{ fontWeight: "700", color: "#7f1d1d", fontSize: "13px" }}>
                                  {parte.participante_nome || "—"}
                                  {parte.ajudante_nome && <span style={{ fontWeight: "400", color: "#6b7280" }}> / {parte.ajudante_nome}</span>}
                                </span>
                              )}
                            </div>
                          </div>
                          {/* Sem moldura de anotações na seção Vida Cristã */}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Comentários Finais */}
              <div style={{ fontSize: "13px", fontWeight: "700", color: "#374151", padding: "4px 0", marginBottom: "6px", flexShrink: 0 }}>
                Comentários finais
              </div>

              {/* Cântico Final e Oração Final */}
              <div style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "10px 14px",
                backgroundColor: "#e0e7ff",
                borderRadius: "6px",
                fontSize: "13px",
                flexShrink: 0,
                marginBottom: "12px",
              }}>
                <div style={{ color: "#3730a3", fontWeight: "700" }}>
                  {semana.cantico_final && `Cântico ${semana.cantico_final}: ${getCanticoDescricao(semana.cantico_final) || semana.cantico_final_nome || ""}`}
                </div>
                <div>
                  <span style={{ fontWeight: "700", color: "#374151" }}>Oração:</span>
                  <span style={{ marginLeft: "8px", fontWeight: "700", color: "#111827" }}>
                    {oracaoFinal?.oracao_final_nome || "—"}
                  </span>
                </div>
              </div>

              {/* Área de Anotações Gerais */}
              <div style={{ marginTop: "auto", flexShrink: 0 }}>
                <div style={{
                  fontSize: "11px",
                  fontWeight: "700",
                  color: "#6b7280",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginBottom: "4px",
                }}>
                  Anotações gerais
                </div>
                <div style={{
                  border: "1px dashed #9ca3af",
                  borderRadius: "6px",
                  minHeight: "90px",
                  padding: "6px 10px",
                  backgroundColor: "#fafafa",
                  lineHeight: "1.8",
                  backgroundImage: "repeating-linear-gradient(transparent, transparent 23px, #e5e7eb 23px, #e5e7eb 24px)",
                  backgroundPositionY: "6px",
                }}>
                  &nbsp;
                </div>
              </div>

            </div>
          )
        })}
      </div>
    )
  }
)
PrintRoteiroPresidente.displayName = "PrintRoteiroPresidente"
