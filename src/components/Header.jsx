import ThemeToggle from './ThemeToggle.jsx'

const BASE = import.meta.env.BASE_URL
const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''

export default function Header({ updatedAt }) {
  return (
    <header className="header">
      <div className="container topbar">
        <a href="https://maxstack.com.br" className="brand-link" aria-label="Max Stack">
          <img className="logo logo-dark" src={`${BASE}brand/maxstack-logo-dark.svg`} alt="Max Stack" />
          <img className="logo logo-light" src={`${BASE}brand/maxstack-logo-light.svg`} alt="Max Stack" />
        </a>
        <ThemeToggle />
      </div>

      <div className="container hero">
        <p className="eyebrow">Torneio de tênis · quartas de 02 a 12/dez · finais em 13 de dezembro de 2026</p>
        <h1>Master Ibi Aram 2026</h1>
        <p className="hero-sub">
          Chaves das Categorias A e B com horários, quadras e resultados oficiais. Nos jogos que ainda vão acontecer,
          toque no vencedor para simular quem avança até a final.
        </p>

        {updatedAt && (
          <div className="updated" role="status">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            <span>
              Resultados atualizados em <strong>{fmtDate(updatedAt)}</strong>
            </span>
          </div>
        )}
      </div>
    </header>
  )
}
