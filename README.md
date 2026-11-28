# Treni Ciampino ⇄ Roma Termini (PWA)

Progressive Web App per consultare in tempo reale orari, ritardi, binari e stato dei treni sulla tratta **Ciampino ⇄ Roma Termini** (linee FL4, FL6, RV).

## Stack
- **Frontend**: React + TypeScript + Vite + `vite-plugin-pwa`
- **Backend / Proxy**: Vercel Serverless Function (`api/trains.ts`) verso Viaggiatreno con caching CDN e fallback offline locale

## Sviluppo locale
```bash
npm install
npm run dev
```

## Build di produzione
```bash
npm run build
```

## Deploy su Vercel + GitHub
1. Fai push di questo repository su GitHub.
2. Importa il repository su [Vercel](https://vercel.com/new): Vercel rileva automaticamente Vite per il frontend e `api/trains.ts` come serverless function.
