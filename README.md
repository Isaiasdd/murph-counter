# Echo Box — Murph 2026 (PWA + Ranking TV em Tempo Real)

Aplicativo web PWA mobile-first e responsivo para acompanhar o treino **Murph 2026** do **Echo Box**, com sincronização em tempo real no **Supabase** para exibição do Ranking ao vivo em TV.

## Modalidades oficiais (`murph_2026.png`)

1. **Murph Completo**: Corrida 1,6 km → 100 Pull-ups → 200 Push-ups → 300 Air Squats → Corrida 1,6 km
2. **Murph Completo — 5 Rounds**: Corrida 1,6 km → 5x (20 Pull-ups, 40 Push-ups, 60 Air Squats) → Corrida 1,6 km
3. **Murph Completo — 10 Rounds**: Corrida 1,6 km → 10x (10 Pull-ups, 20 Push-ups, 30 Air Squats) → Corrida 1,6 km
4. **Meio Murph**: Corrida 800 m → 50 Pull-ups → 100 Push-ups → 150 Air Squats → Corrida 800 m

## Rodando localmente

```bash
npm install
npm run dev
```

- Tela do atleta (celular): `http://localhost:5173/`
- Painel da TV para o coach (com QR Code): `http://localhost:5173/ranking` (ou `#/ranking`)

> A tela do atleta não exibe botões para o Ranking — apenas o coach acessa diretamente `/ranking` na TV do box. No painel `/ranking` há um QR Code pronto (com opção de ampliar na tela cheia) para os atletas escanearem e iniciarem o treino.

## Publicação no GitHub Pages

1. Crie um repositório no GitHub e envie este código na branch `main`.
2. Em **Settings → Pages → Build and deployment**, selecione **Source: GitHub Actions**.
3. O workflow `.github/workflows/deploy.yml` compila e publica automaticamente o PWA com conexão pronta ao projeto Supabase `echo-box-murph`.
