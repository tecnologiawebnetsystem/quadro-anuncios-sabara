const NOMES_MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
]

const ANO_INICIAL = 2026
const QUANTIDADE_ANOS = 10

export const mesesDisponiveis = Array.from({ length: QUANTIDADE_ANOS * 12 }, (_, indice) => {
  const ano = ANO_INICIAL + Math.floor(indice / 12)
  const mes = indice % 12
  return {
    valor: `${ano}-${String(mes + 1).padStart(2, "0")}`,
    label: `${NOMES_MESES[mes]} ${ano}`,
  }
})
